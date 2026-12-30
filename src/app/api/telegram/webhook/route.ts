import fs from "node:fs/promises";
import path from "node:path";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  advanceTelegramSessionAsync,
  clearTelegramSessionAsync,
  isAuthorizedTelegramUser,
  startOrAppendPhotoSessionAsync,
} from "@/backend/telegram/telegram.session";
import { syncNewProductToWorkspace } from "@/backend/integrations/google-workspace.client";
import { prisma } from "@/backend/db/prisma";
import { timingSafeEqualStrings } from "@/security/crypto";
import { detectImageFormat } from "@/security/image-validation";

const telegramUpdateSchema = z.object({
  message: z
    .object({
      from: z.object({ id: z.number().int().positive() }).optional(),
      chat: z.object({ id: z.number().int() }).optional(),
      text: z.string().max(1000).optional(),
      photo: z
        .array(z.object({ file_id: z.string().min(1).max(256) }))
        .max(10)
        .optional(),
    })
    .optional(),
});

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

async function sendTelegramReply(chatId: number | undefined, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId) return;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  } catch {
    // Non-blocking fallback
  }
}

async function downloadTelegramPhoto(fileId: string, prefix: string): Promise<string> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const fallback = "/sample-product/product-04.jpeg";
  if (!token) return fallback;

  try {
    const infoRes = await fetch(
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`,
      { signal: AbortSignal.timeout(10000) }
    );
    const info = (await infoRes.json()) as {
      ok?: boolean;
      result?: { file_path?: string };
    };
    const filePath = info.result?.file_path;
    if (
      !info.ok ||
      !filePath ||
      filePath.includes("..") ||
      !/^[a-zA-Z0-9/_.-]+$/.test(filePath)
    ) {
      console.error("[TG_PHOTO] Invalid getFile response for prefix:", prefix);
      return fallback;
    }

    const imgRes = await fetch(
      `https://api.telegram.org/file/bot${token}/${filePath}`,
      { signal: AbortSignal.timeout(15000) }
    );
    if (!imgRes.ok) {
      console.error("[TG_PHOTO] File download HTTP status:", imgRes.status);
      return fallback;
    }

    const contentLength = Number(imgRes.headers.get("content-length") ?? "0");
    if (contentLength > MAX_PHOTO_BYTES) {
      console.error("[TG_PHOTO] File exceeds 5MB limit:", contentLength);
      return fallback;
    }

    const buffer = Buffer.from(await imgRes.arrayBuffer());
    if (buffer.byteLength > MAX_PHOTO_BYTES) {
      console.error("[TG_PHOTO] Buffer exceeds 5MB limit:", buffer.byteLength);
      return fallback;
    }

    // Validate actual binary image magic bytes (Telegram often sends application/octet-stream)
    const detected = detectImageFormat(buffer);
    if (!detected) {
      console.error("[TG_PHOTO] Unsupported binary format for prefix:", prefix);
      return fallback;
    }

    // Optional Cloudinary upload for production/serverless persistence
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();
    if (cloudName && uploadPreset) {
      const form = new FormData();
      form.append(
        "file",
        new Blob([buffer], { type: detected.mime }),
        `${prefix}.${detected.ext}`
      );
      form.append("upload_preset", uploadPreset);
      const cloudRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        { method: "POST", body: form, signal: AbortSignal.timeout(15000) }
      );
      if (cloudRes.ok) {
        const cloudData = (await cloudRes.json()) as { secure_url?: string };
        if (cloudData.secure_url) return cloudData.secure_url;
      }
    }

    const safePrefix = prefix.replace(/[^a-z0-9_-]/gi, "");
    const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const filename = `${safePrefix || "upload"}.${detected.ext}`;
    await fs.writeFile(path.join(uploadsDir, filename), buffer);
    return `/uploads/${filename}`;
  } catch (err) {
    console.error("[TG_PHOTO] Exception:", err instanceof Error ? err.message : "unknown");
    return fallback;
  }
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "";
  const incomingSecret =
    request.headers.get("X-Telegram-Bot-Api-Secret-Token")?.trim() ?? "";

  // Fail closed: webhook secret must be configured and match in constant time
  if (!expectedSecret || !timingSafeEqualStrings(incomingSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = telegramUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const update = parsed.data;
  const fromId = update.message?.from?.id;
  const chatId = update.message?.chat?.id;

  if (!fromId || !isAuthorizedTelegramUser(fromId)) {
    return NextResponse.json({ ignored: true, reason: "Unauthorized user" }, { status: 200 });
  }

  const userKey = String(fromId);
  const photos = update.message?.photo;

  if (photos && photos.length > 0) {
    const bestPhoto = photos[photos.length - 1];
    const session = await startOrAppendPhotoSessionAsync(userKey, bestPhoto.file_id);
    const reply = `${session.photoFileIds.length} foto diterima! Silakan ketik Nama Produk:`;
    await sendTelegramReply(chatId, reply);
    return NextResponse.json({ reply });
  }

  const text = update.message?.text;
  if (!text) {
    const reply = "Kirim foto produk terlebih dahulu atau ketik teks yang valid.";
    await sendTelegramReply(chatId, reply);
    return NextResponse.json({ reply });
  }

  try {
    const result = await advanceTelegramSessionAsync(userKey, text);

    if (result.completed && result.session) {
      const productCode = `TG-${Date.now().toString().slice(-5)}`;
      const productName = result.session.productName ?? "Produk Baru";
      const brandName = result.session.brandName ?? "Kanza Collection";
      const brandSlug = slugify(brandName) || "kanza-collection";
      const productSlug = `${slugify(productName) || "produk"}-${productCode.toLowerCase()}`;

      const variantsSummary = (result.session.variants ?? [])
        .map((v) => `${v.size}:${v.stock}`)
        .join(", ");

      // 1. Download photos locally so they render immediately on the web
      const imageUrls: string[] = [];
      for (let i = 0; i < result.session.photoFileIds.length; i++) {
        const url = await downloadTelegramPhoto(
          result.session.photoFileIds[i],
          `${productCode.toLowerCase()}-${i + 1}`
        );
        imageUrls.push(url);
      }

      // 2. Save product to Neon PostgreSQL
      const brand = await prisma.brand.upsert({
        where: { slug: brandSlug },
        update: { name: brandName },
        create: { name: brandName, slug: brandSlug },
      });

      const category =
        (await prisma.category.findFirst({ where: { slug: "women-outfit" } })) ??
        (await prisma.category.findFirst());

      if (category) {
        await prisma.product.create({
          data: {
            productCode,
            name: productName,
            slug: productSlug,
            description:
              result.session.description ||
              `${productName} dari ${brandName}. Koleksi busana muslim & modest wear Kanza Collection.`,
            basePrice: result.session.originalPrice ?? 0,
            promoPrice: result.session.promoPrice ?? null,
            weightGrams: 350,
            status: "PUBLISHED",
            brandId: brand.id,
            categoryId: category.id,
            images: {
              create: imageUrls.map((cdnUrl, sortOrder) => ({
                cdnUrl,
                sortOrder,
              })),
            },
            variants: {
              create: (result.session.variants ?? []).map((v) => ({
                sku: `${productCode}-${v.size}`,
                size: v.size,
                color: "Default",
                stock: v.stock,
              })),
            },
          },
        });
      }

      // 3. Sync to Google Sheets via Apps Script Web App
      await syncNewProductToWorkspace({
        productCode,
        name: productName,
        brand: brandName,
        basePrice: result.session.originalPrice ?? 0,
        promoPrice: result.session.promoPrice ?? null,
        variantsSummary,
        imageCount: result.session.photoFileIds.length,
      });

      await clearTelegramSessionAsync(userKey);
      revalidateTag("catalog", { expire: 0 });
    }

    await sendTelegramReply(chatId, result.reply);
    return NextResponse.json({ reply: result.reply });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Input tidak valid.";
    await sendTelegramReply(chatId, message);
    return NextResponse.json({ reply: message });
  }
}
