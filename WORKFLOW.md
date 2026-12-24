# Workflow — Alur Pengembangan & Operasional Sistem

## 1. Workflow Pengembangan (Developer)
1. **Plan & Spec:** Perbarui `PRD.md` / `DESIGN-SYSTEM.md` sebelum menambah fitur besar.
2. **Schema First:** Definisikan model di `prisma/schema.prisma` dan validasi input dengan `zod`.
3. **TDD (Test-Driven Development):** Tulis unit test (`vitest`) untuk logika bisnis (perhitungan diskon, validasi stok, parser input Telegram) sebelum atau bersamaan dengan implementasi.
4. **Verify Before Done:** Jalankan `npm run lint`, `npm run typecheck` (`tsc --noEmit`), `npm test`, dan `npm run build`.
5. **Catat Progres:** Setiap fitur selesai dan terverifikasi, catat ke `DONE.md`.

## 2. Workflow Transaksi Pembeli (End-to-End)
1. Pembeli browsing katalog di Mobile Web -> pilih varian (ukuran/warna) -> tambah ke keranjang.
2. Pembeli isi alamat pengiriman -> sistem hitung ongkir.
3. Klik Bayar -> Backend menjalankan **Atomic Stock Reservation** (`stock = stock - qty WHERE stock >= qty`) dan membuat Order `PENDING` (batas bayar 15 menit).
4. Backend membuat transaksi ke **Payment Gateway** (Midtrans/Xendit) -> tampilkan QRIS/VA.
5. Pembeli membayar -> Payment Gateway mengirim **Webhook** -> Backend verifikasi *signature* -> ubah status `PAID`.
6. Worker menjalankan **Google Workspace Sync**: tambah baris ke Google Sheets, buat invoice PDF, kirim email Gmail, dan kirim notifikasi ke Google Chat gudang.
7. Jika tidak dibayar > 15 menit -> Worker menjalankan *auto-cancel* dan mengembalikan stok (`stock = stock + qty`).

## 3. Workflow Input Produk Tim Non-Teknis (Bot Telegram)
1. Staf non-teknis mengirim 1 atau beberapa foto baju ke **Bot Telegram Toko**.
2. Bot membalas berurutan meminta: **Nama Produk**, **Nama Brand**, **Ukuran & Stok Tersedia**, **Harga Awal**, dan **Harga Jual Sekarang (Setelah Potongan)**.
3. Bot menampilkan ringkasan + tombol konfirmasi.
4. Setelah dikonfirmasi -> Backend mengunggah foto ke CDN, menyimpan ke PostgreSQL, menyinkronkan ke Google Sheets, dan membalas link produk yang sudah tayang di web.
