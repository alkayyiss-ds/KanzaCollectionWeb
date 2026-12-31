import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  isAllowedLocalOrigin,
  isAllowedLoopbackHost,
} from "./admin-analytics.mjs";
import {
  closeAdminDb,
  getDashboardSnapshot,
  updateOrderTracking,
} from "./admin-service.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const ADMIN_PUBLIC_DIR = path.join(__dirname, "public");
const STORE_PUBLIC_DIR = path.join(ROOT_DIR, "public");

const PORT = Number(process.env.LOCAL_ADMIN_PORT || "4100");
const HOST = "127.0.0.1";
const MAX_JSON_BYTES = 32 * 1024;

const ALLOWED_STORE_ASSET_DIRS = ["/images/", "/sample-product/", "/uploads/"];

const trackingUpdateSchema = z.object({
  status: z.enum([
    "PENDING",
    "PAID",
    "PACKING",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
    "REFUNDED",
  ]),
  trackingNumber: z.string().trim().max(80).optional(),
  title: z.string().trim().max(120).optional(),
  description: z.string().trim().max(400).optional(),
  location: z.string().trim().max(120).optional(),
});

const orderNumberSchema = z
  .string()
  .trim()
  .min(3)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

function applyHeaders(res, contentType, cacheControl = "no-store") {
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", cacheControl);
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "img-src 'self' https://images.unsplash.com https://res.cloudinary.com data:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "script-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
    ].join("; ")
  );
}

function sendJson(res, statusCode, payload) {
  applyHeaders(res, "application/json; charset=utf-8");
  res.writeHead(statusCode);
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_JSON_BYTES) {
        reject(new Error("PAYLOAD_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", () => reject(new Error("READ_ERROR")));
  });
}

async function serveSafeFile(res, baseDir, relativePath) {
  const safeRel = relativePath.replace(/^\/+/, "");
  const resolved = path.resolve(baseDir, safeRel);
  if (!resolved.startsWith(baseDir + path.sep)) {
    sendJson(res, 403, { error: "Forbidden path" });
    return;
  }

  try {
    const content = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    applyHeaders(
      res,
      CONTENT_TYPES[ext] ?? "application/octet-stream",
      ext === ".html" ? "no-store" : "public, max-age=300"
    );
    res.writeHead(200);
    res.end(content);
  } catch {
    sendJson(res, 404, { error: "Not found" });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (!isAllowedLoopbackHost(req.headers.host, PORT)) {
      sendJson(res, 403, { error: "Host tidak diizinkan (khusus localhost)." });
      return;
    }

    const reqUrl = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    const pathname = reqUrl.pathname;

    if (req.method === "GET" && pathname === "/") {
      await serveSafeFile(res, ADMIN_PUBLIC_DIR, "index.html");
      return;
    }

    if (req.method === "GET" && (pathname === "/styles.css" || pathname === "/app.js")) {
      await serveSafeFile(res, ADMIN_PUBLIC_DIR, pathname);
      return;
    }

    if (
      req.method === "GET" &&
      ALLOWED_STORE_ASSET_DIRS.some((prefix) => pathname.startsWith(prefix))
    ) {
      await serveSafeFile(res, STORE_PUBLIC_DIR, pathname);
      return;
    }

    if (req.method === "GET" && pathname === "/api/overview") {
      const snapshot = await getDashboardSnapshot();
      sendJson(res, 200, {
        mode: "LOCAL_ONLY",
        storeOrigin: "Kab. Situbondo (68312)",
        snapshot,
      });
      return;
    }

    const trackingMatch = pathname.match(/^\/api\/orders\/([^/]+)\/tracking$/);
    if (req.method === "PATCH" && trackingMatch) {
      if (!isAllowedLocalOrigin(req.headers.origin, PORT)) {
        sendJson(res, 403, { error: "Origin tidak diizinkan." });
        return;
      }

      const parsedOrderNumber = orderNumberSchema.safeParse(
        decodeURIComponent(trackingMatch[1])
      );
      if (!parsedOrderNumber.success) {
        sendJson(res, 400, { error: "Format nomor pesanan tidak valid." });
        return;
      }

      let rawBody;
      try {
        rawBody = await readJsonBody(req);
      } catch (err) {
        const msg =
          err instanceof Error && err.message === "PAYLOAD_TOO_LARGE"
            ? "Payload terlalu besar."
            : "JSON tidak valid.";
        sendJson(res, 400, { error: msg });
        return;
      }

      const parsedBody = trackingUpdateSchema.safeParse(rawBody);
      if (!parsedBody.success) {
        sendJson(res, 400, {
          error:
            parsedBody.error.issues[0]?.message ?? "Data tracking tidak valid.",
        });
        return;
      }

      const result = await updateOrderTracking({
        orderNumber: parsedOrderNumber.data,
        status: parsedBody.data.status,
        trackingNumber: parsedBody.data.trackingNumber,
        title: parsedBody.data.title,
        description: parsedBody.data.description,
        location: parsedBody.data.location,
      });

      if (!result) {
        sendJson(res, 404, { error: "Pesanan tidak ditemukan." });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        orderNumber: result.updated.orderNumber,
        status: result.updated.status,
        trackingNumber: result.updated.trackingNumber,
      });
      return;
    }

    sendJson(res, 404, { error: "Endpoint tidak ditemukan." });
  } catch (err) {
    console.error("[local-admin] Request error:", err);
    sendJson(res, 500, { error: "Terjadi kesalahan server lokal." });
  }
});

server.listen(PORT, HOST, () => {
  console.log("");
  console.log("=========================================================");
  console.log("  KANZA COLLECTION — LOCAL ADMIN DASHBOARD (ISOLATED)");
  console.log(`  URL    : http://${HOST}:${PORT}`);
  console.log("  Akses  : Khusus Loopback Lokal (Tidak tampil di web toko)");
  console.log("  DB     : Sinkron langsung dengan PostgreSQL (.env)");
  console.log("=========================================================");
  console.log("");
});

async function shutdown() {
  server.close(async () => {
    await closeAdminDb();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
