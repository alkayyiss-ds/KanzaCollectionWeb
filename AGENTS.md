# AGENTS.md — Panduan Developer & AI Agent

Dokumen ini menjadi aturan main bagi developer dan AI coding agent yang bekerja pada proyek **Velora Fashion Web**.

## 1. Aturan Wajib Proyek (Non-Negotiable)
- **Zero-Trust Price:** Server tidak boleh mempercayai harga atau total bayar dari browser. Semua harga dihitung ulang dari database.
- **Anti-Overselling:** Pengurangan stok wajib dilakukan di dalam transaksi database dengan kondisi `stock >= qty`.
- **Immutability:** Jangan memutasi objek/state secara langsung; selalu kembalikan salinan baru.
- **Type Safety & Validation:** Semua input API dan webhook wajib divalidasi dengan `zod`.
- **Rahasia & Kredensial:** API Key Payment Gateway, Token Bot Telegram, dan JSON Service Account Google wajib di `.env` (dilarang keras *hardcode* di kode).

## 2. Peran Agent Pembantu Developer
| Peran Agent | Tanggung Jawab | Fokus Review |
| :--- | :--- | :--- |
| **Planner / Architect** | Merancang fitur baru, skema DB, dan kontrak API sebelum coding. | Skalabilitas, batas modul, dan konsistensi arsitektur. |
| **Frontend UI Builder** | Membangun komponen React/Tailwind sesuai `DESIGN-SYSTEM.md`. | Responsivitas mobile, aksesibilitas, dan optimasi gambar. |
| **Backend & DB Engineer** | Mengimplementasikan API checkout, webhook, Telegram Bot, dan Prisma. | Transaksi atomik, *idempotency*, dan *error handling*. |
| **Security & Payment Reviewer** | Mengaudit endpoint pembayaran, autentikasi bot, dan validasi input. | *Webhook signature*, *rate limiting*, dan *zero-trust price*. |
| **QA / TDD Engineer** | Menulis test di `tests/` dan memverifikasi build. | Coverage logika kritis >= 80%, bebas regresi. |

## 3. Perintah Penting
- `npm run dev` — Menjalankan server development lokal.
- `npm test` — Menjalankan unit test (Vitest).
- `npm run lint` — Memeriksa standar kode ESLint.
- `npm run build` — Memverifikasi build produksi Next.js.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
