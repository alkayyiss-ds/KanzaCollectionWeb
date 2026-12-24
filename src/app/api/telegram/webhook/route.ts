import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  advanceTelegramSession,
  clearTelegramSession,
  isAuthorizedTelegramUser,
  startOrAppendPhotoSession,
} from "@/lib/telegram/telegram-session";
import { syncNewProductToWorkspace } from "@/lib/integrations/google-workspace";
import { prisma } from "@/lib/db/prisma";

interface TelegramUpdate {
  readonly message?: {
    readonly from?: { readonly id: number };
    readonly chat?: { readonly id: number };
    readonly text?: string;
    readonly photo?: readonly { readonly file_id: string }[];
  };
}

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
      `https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`
    );
    const info = (await infoRes.json()) as {
      ok?: boolean;
      result?: { file_path?: string };
    };
    const filePath = info.result?.file_path;
    if (!info.ok || !filePath) return fallback;

    const imgRes = await fetch(
      `https://api.telegram.org/file/bot${token}/${filePath}`
    );
    if (!imgRes.ok) return fallback;

    const buffer = Buffer.from(await imgRes.arrayBuffer());
    const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const filename = `${prefix}.jpg`;
    await fs.writeFile(path.join(uploadsDir, filename), buffer);
    return `/uploads/${filename}`;
  } catch {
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
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const incomingSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token");

  if (expectedSecret && incomingSecret !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 });
  }

  const update = (await request.json()) as TelegramUpdate;
  const fromId = update.message?.from?.id;
  const chatId = update.message?.chat?.id;

  if (!fromId || !isAuthorizedTelegramUser(fromId)) {
    return NextResponse.json({ ignored: true, reason: "Unauthorized user" }, { status: 200 });
  }

  const userKey = String(fromId);
  const photos = update.message?.photo;

  if (photos && photos.length > 0) {
    const bestPhoto = photos[photos.length - 1];
    const session = startOrAppendPhotoSession(userKey, bestPhoto.file_id);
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
    const result = advanceTelegramSession(userKey, text);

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
            description: `${productName} dari ${brandName}. Diunggah via Admin Telegram Bot.`,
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

      clearTelegramSession(userKey);
    }

    await sendTelegramReply(chatId, result.reply);
    return NextResponse.json({ reply: result.reply });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Input tidak valid.";
    await sendTelegramReply(chatId, message);
    return NextResponse.json({ reply: message });
  }
}
