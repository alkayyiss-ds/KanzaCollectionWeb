# Skills — Keahlian Teknis yang Dibutuhkan

Daftar keahlian yang diperlukan untuk membangun, menguji, dan memelihara **Velora Fashion Web**:

1. **Frontend Mobile-First (Next.js App Router + React + Tailwind CSS)**
   - Implementasi SSR/ISR untuk performa mobile web dan SEO.
   - Optimasi gambar (`next/image`, WebP/AVIF, *lazy loading*).
   - State management keranjang belanja (`Zustand` + `localStorage` persistence).
2. **Backend & API Design (Next.js Route Handlers + Zod)**
   - Validasi skema ketat di batas sistem.
   - Penanganan *idempotency key* dan *zero-trust price calculation* di server.
3. **Database & Concurrency Control (PostgreSQL + Prisma ORM)**
   - Desain relasi Produk, Brand, Kategori, Varian, Order, dan Payment.
   - Transaksi ACID dan *atomic conditional update* untuk mencegah *overselling*.
4. **Caching & State Management (Redis)**
   - Caching katalog/ongkir, *rate limiting*, dan penyimpanan sesi percakapan Bot Telegram (*album debounce* & *state machine*).
5. **Integrasi Payment Gateway (Midtrans / Xendit)**
   - Pembuatan tagihan QRIS/VA/E-Wallet dan verifikasi *cryptographic webhook signature*.
6. **Pengembangan Bot Telegram (grammY / Telegraf)**
   - Penanganan *media_group_id* (album multi-foto), *inline keyboard*, dan *whitelist* keamanan admin.
7. **Google Workspace Automation (Google Sheets, Drive, Docs, Gmail API / n8n)**
   - Autentikasi *Service Account* (*least privilege*) dan sinkronisasi asinkron dengan *retry backoff*.
8. **Testing & Quality Assurance (Vitest + Playwright)**
   - Unit test logika harga/stok/bot dan E2E test alur mobile checkout.
