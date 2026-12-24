# Design System — Velora Fashion Mobile Web

## 1. Prinsip Desain
- **Mobile-First & Thumb-Friendly:** Seluruh aksi utama (navigasi, pilih ukuran, *Add to Cart*) berada di area jangkauan ibu jari dengan ukuran target sentuh minimal `44x44px`.
- **Clean, Airy & High Contrast:** Latar putih bersih dengan kartu abu-abu lembut dan aksen hijau lime segar untuk memandu mata pengguna ke tombol aksi utama.

## 2. Palet Warna (Color Tokens)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--color-primary` | `#8EC641` | Tombol `Add to Cart`, ukuran terpilih, pill navigasi aktif, link `See all`, banner promo. |
| `--color-primary-dark` | `#7AB32E` | State hover/active tombol utama. |
| `--color-ink-dark` | `#141414` | Badge `Limited Offer`, tombol `Shop Now`, badge `Official Brand`. |
| `--color-bg` | `#FFFFFF` | Latar belakang utama halaman. |
| `--color-surface` | `#F2F3F5` | Kontainer foto produk, chip ukuran default, input search. |
| `--color-text` | `#111827` | Judul produk, harga jual sekarang. |
| `--color-muted` | `#6B7280` | Label kategori/brand, label `Total price`, harga awal dicoret. |
| `--color-danger` | `#EF4444` | Badge persentase diskon dan indikator stok habis. |

## 3. Tipografi & Radius
- **Font Family:** `Plus Jakarta Sans` (Google Fonts) dengan fallback `Inter, sans-serif`.
- **Angka Harga:** Menggunakan `tabular-nums` agar nominal Rupiah rapi dan sejajar.
- **Border Radius:**
  - Kartu Produk & Banner: `16px` – `24px` (`rounded-2xl` / `rounded-3xl`)
  - Chip Ukuran: `12px` (`rounded-xl`)
  - Search Bar, Tombol CTA, Floating Bottom Nav: `9999px` (`rounded-full`)

## 4. Komponen Inti
1. **Top App Bar:** Tombol menu/back bulat (`40x40px`) + ikon tas belanja dengan badge jumlah item.
2. **Search Pill + Filter:** Input kapsul dengan ikon kaca pembesar dan tombol filter di kanan.
3. **Promo Banner Card:** Kartu hijau dengan badge hitam, CTA `Shop Now`, dan pagination dots.
4. **Category Pill:** Kapsul horizontal berisi nama kategori dan thumbnail mini.
5. **Product Card (Grid 2 Kolom):** Foto rasio `1:1` / `4:5`, tombol wishlist mengambang, badge diskon, nama produk, harga jual, dan harga awal coret.
6. **Size Selector & QTY Stepper:** Chip ukuran (`S`, `M`, `L`, `XL`) dengan state `active` (hijau) dan `disabled` (stok 0), serta tombol `- qty +`.
7. **Floating Bottom Nav & Sticky Checkout Bar:** Kapsul putih mengambang (`shadow-lg`) di bagian bawah viewport.
