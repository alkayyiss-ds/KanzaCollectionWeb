import {
  ParsedVariantInput,
  parsePriceInput,
  parseSizeAndStockInput,
  validatePromoAgainstOriginal,
} from "@/domain/telegram/telegram.parser";
import { PricingService } from "@/domain/pricing/pricing.service";
import { redisCache } from "@/backend/cache/redis";

export type TelegramStep =
  | "WAIT_PRODUCT_NAME"
  | "WAIT_BRAND"
  | "WAIT_DESCRIPTION"
  | "WAIT_SIZE_STOCK"
  | "WAIT_ORIGINAL_PRICE"
  | "WAIT_DISCOUNT_PRICE"
  | "WAIT_CONFIRM";

export interface TelegramDraftSession {
  readonly step: TelegramStep;
  readonly photoFileIds: readonly string[];
  readonly productName?: string;
  readonly brandName?: string;
  readonly description?: string;
  readonly variants?: readonly ParsedVariantInput[];
  readonly originalPrice?: number;
  readonly promoPrice?: number | null;
  readonly updatedAt: number;
}

export interface TelegramAdvanceResult {
  readonly reply: string;
  readonly session?: TelegramDraftSession;
  readonly completed?: boolean;
}

const REDIS_SESSION_TTL_SEC = 1800; // 30 minutes

/**
 * OOP State Machine Manager for Telegram admin product upload flow.
 * Supports Redis persistence for serverless deployments with in-memory fallback.
 */
export class TelegramSessionManager {
  private readonly sessions = new Map<string, TelegramDraftSession>();

  isAuthorized(
    userId: string | number,
    allowedIdsEnv = process.env.TELEGRAM_ADMIN_IDS ?? ""
  ): boolean {
    const allowed = allowedIdsEnv
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
    return allowed.length > 0 && allowed.includes(String(userId));
  }

  get(userId: string): TelegramDraftSession | undefined {
    return this.sessions.get(userId);
  }

  async getAsync(userId: string): Promise<TelegramDraftSession | undefined> {
    const local = this.sessions.get(userId);
    if (local) return local;
    if (process.env.REDIS_URL?.trim()) {
      const remote = await redisCache
        .getJson<TelegramDraftSession>(`tg:session:${userId}`)
        .catch(() => null);
      if (remote) {
        this.sessions.set(userId, remote);
        return remote;
      }
    }
    return undefined;
  }

  clear(userId: string): void {
    this.sessions.delete(userId);
  }

  async clearAsync(userId: string): Promise<void> {
    this.sessions.delete(userId);
    if (process.env.REDIS_URL?.trim()) {
      await redisCache.del(`tg:session:${userId}`).catch(() => {});
    }
  }

  startOrAppendPhoto(userId: string, fileId: string): TelegramDraftSession {
    const existing = this.sessions.get(userId);
    const next: TelegramDraftSession = existing
      ? {
          ...existing,
          photoFileIds: [...existing.photoFileIds, fileId],
          updatedAt: Date.now(),
        }
      : {
          step: "WAIT_PRODUCT_NAME",
          photoFileIds: [fileId],
          updatedAt: Date.now(),
        };
    this.sessions.set(userId, next);
    return next;
  }

  async startOrAppendPhotoAsync(
    userId: string,
    fileId: string
  ): Promise<TelegramDraftSession> {
    await this.getAsync(userId);
    const next = this.startOrAppendPhoto(userId, fileId);
    if (process.env.REDIS_URL?.trim()) {
      await redisCache
        .setJson(`tg:session:${userId}`, next, REDIS_SESSION_TTL_SEC)
        .catch(() => {});
    }
    return next;
  }

  private saveNext(
    userId: string,
    current: TelegramDraftSession,
    patch: Partial<TelegramDraftSession>
  ): TelegramDraftSession {
    const next: TelegramDraftSession = { ...current, ...patch, updatedAt: Date.now() };
    this.sessions.set(userId, next);
    return next;
  }

  advance(userId: string, text: string): TelegramAdvanceResult {
    const current = this.sessions.get(userId);
    if (!current) {
      return {
        reply: "Kirim foto baju terlebih dahulu untuk mulai menambahkan produk baru.",
      };
    }

    const trimmed = text.trim();
    if (trimmed.toLowerCase() === "/batal") {
      this.clear(userId);
      return { reply: "Input produk dibatalkan. Kirim foto untuk mulai lagi." };
    }

    switch (current.step) {
      case "WAIT_PRODUCT_NAME": {
        if (trimmed.length < 3) {
          return { reply: "Nama produk minimal 3 karakter. Silakan ketik ulang:" };
        }
        const session = this.saveNext(userId, current, {
          productName: trimmed,
          step: "WAIT_BRAND",
        });
        return { session, reply: "Ketik atau pilih Nama Brand (contoh: Kanza Collection):" };
      }

      case "WAIT_BRAND": {
        if (trimmed.length < 2) {
          return { reply: "Nama brand minimal 2 karakter. Silakan ketik ulang:" };
        }
        const session = this.saveNext(userId, current, {
          brandName: trimmed,
          step: "WAIT_DESCRIPTION",
        });
        return {
          session,
          reply:
            'Masukkan Deskripsi Produk (bahan, detail model/ukuran, keunggulan).\nKetik "-" jika ingin memakai deskripsi standar otomatis:',
        };
      }

      case "WAIT_DESCRIPTION": {
        const useDefault = trimmed === "-" || trimmed.toLowerCase() === "skip";
        if (!useDefault && trimmed.length < 10) {
          return {
            reply:
              'Deskripsi minimal 10 karakter agar jelas bagi pembeli (atau ketik "-" untuk deskripsi otomatis):',
          };
        }
        const session = this.saveNext(userId, current, {
          ...(useDefault ? {} : { description: trimmed.slice(0, 2000) }),
          step: "WAIT_SIZE_STOCK",
        });
        return {
          session,
          reply:
            'Masukkan Ukuran dan Stok Tersedia.\nContoh 1 ukuran: "L, 15"\nContoh banyak ukuran: "S:5, M:10, L:8"',
        };
      }

      case "WAIT_SIZE_STOCK": {
        const session = this.saveNext(userId, current, {
          variants: parseSizeAndStockInput(trimmed),
          step: "WAIT_ORIGINAL_PRICE",
        });
        return {
          session,
          reply: "Masukkan Harga Awal sebelum potongan (angka saja, contoh: 250000):",
        };
      }

      case "WAIT_ORIGINAL_PRICE": {
        const originalPrice = parsePriceInput(trimmed);
        if (originalPrice <= 0) {
          return { reply: "Harga awal harus lebih dari 0. Contoh: 250000" };
        }
        const session = this.saveNext(userId, current, {
          originalPrice,
          step: "WAIT_DISCOUNT_PRICE",
        });
        return {
          session,
          reply:
            'Masukkan Harga Jual Sekarang setelah potongan (contoh: 175000). Ketik "0" atau "sama" jika tanpa diskon:',
        };
      }

      case "WAIT_DISCOUNT_PRICE": {
        const originalPrice = current.originalPrice ?? 0;
        const promoPrice = validatePromoAgainstOriginal(
          originalPrice,
          parsePriceInput(trimmed)
        );
        const session = this.saveNext(userId, current, {
          promoPrice,
          step: "WAIT_CONFIRM",
        });

        const priceInfo = PricingService.calculateDisplay(originalPrice, promoPrice);
        const variantText = (current.variants ?? [])
          .map((v) => `${v.size} (${v.stock} pcs)`)
          .join(", ");

        const descPreview = current.description
          ? current.description.slice(0, 90) +
            (current.description.length > 90 ? "..." : "")
          : "(Deskripsi standar otomatis)";

        return {
          session,
          reply: [
            "Konfirmasi Data Produk:",
            `- Nama: ${current.productName}`,
            `- Brand: ${current.brandName}`,
            `- Deskripsi: ${descPreview}`,
            `- Ukuran & Stok: ${variantText}`,
            `- Harga Awal: ${PricingService.formatRupiah(priceInfo.originalPrice)}`,
            `- Harga Jual Sekarang: ${PricingService.formatRupiah(priceInfo.effectivePrice)}${
              priceInfo.hasDiscount ? ` (Diskon ${priceInfo.discountPercent}%)` : ""
            }`,
            `- Foto: ${current.photoFileIds.length} gambar`,
            "",
            'Balas "SIMPAN" untuk menayangkan ke web, atau "/batal" untuk membatalkan.',
          ].join("\n"),
        };
      }

      case "WAIT_CONFIRM": {
        if (trimmed.toUpperCase() === "SIMPAN") {
          return {
            session: current,
            completed: true,
            reply: "Produk disimpan dan disinkronkan ke web & Google Sheets!",
          };
        }
        return {
          reply: 'Balas "SIMPAN" untuk menayangkan, atau "/batal" untuk membatalkan.',
        };
      }
    }
  }

  async advanceAsync(userId: string, text: string): Promise<TelegramAdvanceResult> {
    await this.getAsync(userId);
    const result = this.advance(userId, text);
    if (process.env.REDIS_URL?.trim()) {
      if (result.completed || !result.session) {
        if (text.trim().toLowerCase() === "/batal") {
          await redisCache.del(`tg:session:${userId}`).catch(() => {});
        }
      } else {
        await redisCache
          .setJson(`tg:session:${userId}`, result.session, REDIS_SESSION_TTL_SEC)
          .catch(() => {});
      }
    }
    return result;
  }
}

export const telegramSessionManager = new TelegramSessionManager();

// Backward-compatible functional exports
export const isAuthorizedTelegramUser = (
  userId: string | number,
  allowedIdsEnv?: string
) => telegramSessionManager.isAuthorized(userId, allowedIdsEnv);

export const getTelegramSession = (userId: string) =>
  telegramSessionManager.get(userId);

export const clearTelegramSession = (userId: string) =>
  telegramSessionManager.clear(userId);

export const clearTelegramSessionAsync = (userId: string) =>
  telegramSessionManager.clearAsync(userId);

export const startOrAppendPhotoSession = (userId: string, fileId: string) =>
  telegramSessionManager.startOrAppendPhoto(userId, fileId);

export const startOrAppendPhotoSessionAsync = (userId: string, fileId: string) =>
  telegramSessionManager.startOrAppendPhotoAsync(userId, fileId);

export const advanceTelegramSession = (userId: string, text: string) =>
  telegramSessionManager.advance(userId, text);

export const advanceTelegramSessionAsync = (userId: string, text: string) =>
  telegramSessionManager.advanceAsync(userId, text);
