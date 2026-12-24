import Link from "next/link";
import { CATEGORIES, STORE_NAME, STORE_TAGLINE } from "@/lib/catalog/catalog-data";

export function StoreFooter() {
  return (
    <footer className="hidden md:block border-t border-[#E5E0D5] bg-[#24354F] text-white mt-20">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7D3B5] text-sm font-extrabold tracking-tighter text-[#1A2233]">
                {"//"}
              </div>
              <div>
                <p className="text-base font-extrabold tracking-tight text-white">{STORE_NAME}</p>
                <p className="text-xs text-[#F7D3B5]">{STORE_TAGLINE}</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
              Destinasi belanja busana muslim modern untuk pria dan wanita, dilengkapi koleksi tas muslimah dan parfume bebas alkohol yang nyaman digunakan sehari-hari.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F7D3B5]">
              Kategori
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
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

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#F7D3B5]">
              Layanan
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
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
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6 flex items-center justify-between text-xs text-white/60">
          <span>© 2026 {STORE_NAME}. Seluruh hak cipta dilindungi.</span>
          <span>Pembayaran Aman &amp; Terverifikasi</span>
        </div>
      </div>
    </footer>
  );
}
