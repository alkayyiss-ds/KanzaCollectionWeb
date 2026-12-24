# Product Requirements Document (PRD) — Velora Fashion Web

## 1. Ringkasan Produk
**Velora Fashion Web** adalah platform *e-commerce* retail fashion berbasis **Mobile-First Web** yang dirancang untuk memperluas jangkauan pemasaran toko baju, mengotomatiskan transaksi melalui **Payment Gateway**, menyederhanakan input produk bagi tim non-teknis via **Bot Telegram**, dan menyinkronkan operasional ke **Google Workspace**.

## 2. Masalah yang Diselesaikan
- **Jangkauan & Jam Operasional Terbatas:** Toko fisik hanya menjangkau area sekitar dan jam buka tertentu.
- **Katalog & Stok Tidak Real-Time:** Pemasaran via chat manual membuat admin kewalahan menjawab ketersediaan ukuran/warna dan rawan salah catat (*overselling*).
- **Input Produk Sulit bagi Non-Teknis:** Tim foto/admin kesulitan mengunggah gambar dan mengisi form CMS yang rumit.

## 3. Target Pengguna
1. **Pembeli (Public Mobile Web):** Mengakses melalui browser HP untuk mencari baju, melihat foto & harga diskon, memilih ukuran/warna, dan membayar langsung via QRIS/VA/E-Wallet.
2. **Tim Non-Teknis (Admin / Tim Foto):** Mengunggah produk baru lewat **Bot Telegram** (kirim foto -> isi brand, ukuran, stok, harga awal, harga promo) dan memantau laporan di **Google Sheets**.
3. **Developer / Maintainer:** Mengelola codebase Next.js Fullstack, database PostgreSQL, dan integrasi API.

## 4. Fitur Utama (MVP & Core)

### A. Sisi Pembeli (Mobile Web)
- **Beranda & Pencarian:** Search bar, filter kategori/brand/harga, banner promo, daftar kategori horizontal, dan grid produk *New Arrival* (2 kolom di mobile).
- **Detail Produk:** Galeri foto *swipeable*, info **Brand** terverifikasi, **Harga Awal (coret)** & **Harga Jual Setelah Potongan**, pemilih **Ukuran** (nonaktif otomatis jika stok 0), **Stepper QTY** (dibatasi stok), deskripsi bahan, dan tombol **Add to Cart**.
- **Keranjang & Checkout:** Perhitungan subtotal otomatis, validasi stok *real-time* (anti-*overselling*), estimasi ongkir, dan pembayaran via **Payment Gateway** (Midtrans/Xendit).
- **Lacak Pesanan:** Halaman status order (`PENDING`, `PAID`, `PACKING`, `SHIPPED`, `COMPLETED`, `CANCELLED`).

### B. Sisi Admin & Otomatisasi
- **Bot Telegram Input Produk:** Menerima album foto -> tanya Nama Produk, Nama Brand, Ukuran & Stok, Harga Awal, Harga Jual Setelah Potongan -> konfirmasi -> simpan ke DB + upload CDN + append ke Google Sheets.
- **Google Workspace Sync:** Laporan omzet otomatis ke **Google Sheets**, arsip invoice **Google Docs/Drive**, notifikasi **Gmail** & **Google Chat**.

## 5. Persyaratan Non-Fungsional
- **Mobile-First Performance:** Gambar terkompresi WebP/AVIF, *lazy loading*, halaman cepat di jaringan seluler 4G.
- **Data Integrity (Anti-Overselling):** Pengurangan stok menggunakan *atomic conditional update* / *row-level lock* di PostgreSQL.
- **Security:** *Zero-trust price* (harga dihitung ulang di server), verifikasi *signature webhook* Payment Gateway, *idempotency key*, dan *whitelist* `telegram_user_id` pada Bot Telegram.
