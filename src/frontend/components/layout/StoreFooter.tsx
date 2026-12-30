import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { CATEGORIES, STORE_NAME, STORE_TAGLINE } from "@/data/catalog.data";
import { STORE_BUSINESS_INFO } from "@/data/store-info.data";

export function StoreFooter() {
  return (
    <footer className="border-t border-[#E5E0D5] bg-[#24354F] text-white mt-16 pb-24 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#4A0E17]">
                <Image
                  src="/images/kanza-logo-burgundy.png"
                  alt={STORE_NAME}
                  fill
                  sizes="44px"
                  className="object-cover scale-[1.45]"
                />
              </div>
              <div>
                <p className="text-base font-extrabold tracking-tight text-white">
                  {STORE_NAME}
                </p>
                <p className="text-xs text-[#F7D3B5]">{STORE_TAGLINE}</p>
              </div>
            </div>

            <p className="max-w-md text-xs sm:text-sm leading-relaxed text-white/75">
              Destinasi belanja busana muslim modern untuk pria dan wanita, dilengkapi koleksi tas muslimah dan parfume bebas alkohol yang nyaman digunakan sehari-hari.
            </p>

            <div className="space-y-2 pt-1 text-xs text-white/80">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F7D3B5]" />
                <span>{STORE_BUSINESS_INFO.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#F7D3B5]" />
                <span>{STORE_BUSINESS_INFO.whatsapp}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#F7D3B5]" />
                <a
                  href={`mailto:${STORE_BUSINESS_INFO.email}`}
                  className="hover:underline"
                >
                  {STORE_BUSINESS_INFO.email}
                </a>
              </p>
            </div>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F7D3B5]">
              Kategori
            </h3>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm text-white/80">
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/?category=${cat.slug}`}
                    className="transition hover:text-white"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F7D3B5]">
              Layanan
            </h3>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm text-white/80">
              <li>
                <Link href="/cart" className="transition hover:text-white">
                  Keranjang Belanja
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="transition hover:text-white">
                  Favorites Saya
                </Link>
              </li>
              <li>
                <Link href="/orders" className="transition hover:text-white">
                  Lacak Pesanan
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="transition hover:text-white">
                  Kontak Bisnis
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F7D3B5]">
              Kebijakan &amp; Informasi
            </h3>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm text-white/80">
              <li>
                <Link
                  href="/syarat-ketentuan"
                  className="transition hover:text-white"
                >
                  Syarat &amp; Ketentuan
                </Link>
              </li>
              <li>
                <Link
                  href="/kebijakan-pengembalian"
                  className="transition hover:text-white"
                >
                  Kebijakan Pengembalian &amp; Dana
                </Link>
              </li>
              <li>
                <Link
                  href="/kebijakan-privasi"
                  className="transition hover:text-white"
                >
                  Kebijakan Privasi
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="transition hover:text-white">
                  Hubungi Kami ({STORE_BUSINESS_INFO.operatingHours})
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-white/70">
          <span>© 2026 {STORE_NAME}. Seluruh hak cipta dilindungi.</span>
          <span>
            Mata Uang Resmi: {STORE_BUSINESS_INFO.currencyLabel} • Pembayaran Aman &amp; Terverifikasi
          </span>
        </div>
      </div>
    </footer>
  );
}
