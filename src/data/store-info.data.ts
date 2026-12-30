export const STORE_BUSINESS_INFO = {
  name: "Kanza Collection",
  tagline: "Busana Muslim, Modest Wear & Parfume",
  address:
    "Jalan Anggrek GG 10 No 12, Kab. Situbondo, Jawa Timur 68312, Indonesia",
  whatsapp:
    process.env.NEXT_PUBLIC_BUSINESS_PHONE?.trim() || "0852-2589-0900",
  email:
    process.env.NEXT_PUBLIC_BUSINESS_EMAIL?.trim() ||
    "kanzacollection11@gmail.com",
  operatingHours: "Senin – Sabtu, 08.00 – 17.00 WIB",
  currencyLabel: "Rupiah (IDR)",
} as const;
