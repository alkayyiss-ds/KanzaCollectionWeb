# DONE.md — Catatan Pekerjaan yang Sudah Diselesaikan

Dokumen ini mencatat seluruh progres yang telah dikerjakan dan diverifikasi pada proyek **Velora Fashion Web**.

---

## [2026-12-24] Inisialisasi Proyek & Dokumentasi Inti
- [x] Membuat folder proyek `velora-fashion-web` dan menginisialisasi **Next.js 16 (App Router, TypeScript, Tailwind CSS, ESLint)**.
- [x] Menginstal dependensi inti (`lucide-react`, `zod`, `zustand`, `@prisma/client`, `prisma`, `vitest`, `vite`).
- [x] Membuat `PRD.md` — Spesifikasi produk, masalah, fitur, dan kebutuhan non-fungsional.
- [x] Membuat `DESIGN-SYSTEM.md` — Token warna, tipografi, dan komponen UI mobile-first sesuai referensi.
- [x] Membuat `WORKFLOW.md` — Alur pengembangan, transaksi Payment Gateway, dan input produk Bot Telegram.
- [x] Membuat `SKILLS.md` — Daftar keahlian teknis yang dibutuhkan.
- [x] Membuat `AGENTS.md` — Aturan main dan peran AI Agent pembantu developer.

## [2026-12-24] Skema Database, Utilitas Inti & Frontend Mobile-First
- [x] Membuat `prisma/schema.prisma` (User, Address, Brand, Category, Product, ProductImage, ProductVariant, Order, OrderItem, Payment, AuditLog) & `.env.example`.
- [x] Membuat utilitas domain: `src/lib/pricing.ts` (format Rupiah, kalkulasi diskon & total order server-side), `src/lib/telegram-parser.ts` (parser ukuran/stok & harga), `src/lib/payment-security.ts` (verifikasi SHA-512 Midtrans), `src/lib/telegram-session.ts` (state machine Bot Telegram), dan `src/lib/google-workspace.ts` (webhook sync Google Workspace/n8n).
- [x] Membuat `src/store/cart-store.ts` (Zustand cart & wishlist dengan `localStorage` persistence).
- [x] Membangun halaman & komponen Mobile-First UI sesuai referensi:
  - `src/app/page.tsx` & `src/components/HomeClient.tsx` (Search, Filter Brand/Kategori, Banner Promo, Categories, Grid 2 Kolom New Arrival, Floating Bottom Nav).
  - `src/app/produk/[slug]/page.tsx` & `src/components/ProductDetailClient.tsx` (Galeri foto, info Brand terverifikasi, Size chips dengan state stok 0, Stepper QTY, Harga Awal coret & Harga Promo, Sticky Add to Cart bar).
  - `src/app/cart/page.tsx`, `src/app/wishlist/page.tsx`, `src/app/orders/page.tsx`.

## [2026-12-24] API Routes & Verifikasi
- [x] Membuat API routes: `src/app/api/health/route.ts`, `src/app/api/checkout/route.ts` (Zod validation, Idempotency-Key, Zero-Trust Price, Stock check), `src/app/api/webhooks/payment/route.ts`, dan `src/app/api/telegram/webhook/route.ts`.
- [x] Menulis unit test `tests/core.test.ts` (9 test cases) — **PASSED** (`npm test`).
- [x] Verifikasi TypeScript (`npm run typecheck`) — **PASSED** (0 errors).
- [x] Verifikasi ESLint (`npm run lint`) — **PASSED**.
- [x] Verifikasi Build Produksi (`npm run build`) — **PASSED**.
