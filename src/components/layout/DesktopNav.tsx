"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, Heart, ClipboardList } from "lucide-react";
import { CATEGORIES, STORE_NAME, STORE_TAGLINE } from "@/lib/catalog/catalog-data";
import { useCartStore } from "@/store/cart-store";

const LazyCartDrawer = dynamic(
  () => import("./CartDrawer").then((m) => m.CartDrawer),
  { ssr: false }
);

export function DesktopNav() {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const wishlistCount = useCartStore((s) => s.wishlistIds.length);
  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <header className="hidden md:block sticky top-0 z-40 border-b border-[#E5E0D5] bg-[#F5F3EE]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-3.5 lg:px-8">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#24354F] text-sm font-extrabold tracking-tighter text-white transition group-hover:bg-[#19263A]">
              {"//"}
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-[#1A2233] leading-none">
                {STORE_NAME}
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-gray-500">
                {STORE_TAGLINE}
              </span>
            </div>
          </Link>

          {/* Center Category & Home Links */}
          <nav aria-label="Navigasi desktop" className="flex items-center gap-1 lg:gap-1.5">
            <Link
              href="/"
              className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                pathname === "/"
                  ? "bg-[#24354F] text-white"
                  : "text-gray-600 hover:bg-[#EAE5DC] hover:text-[#1A2233]"
              }`}
            >
              Semua Koleksi
            </Link>
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/?category=${cat.slug}`}
                className="rounded-full px-3.5 py-2 text-sm font-semibold text-gray-600 transition hover:bg-[#EAE5DC] hover:text-[#1A2233]"
              >
                {cat.name}
              </Link>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/orders"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                pathname.startsWith("/orders")
                  ? "bg-[#24354F] text-white"
                  : "text-gray-700 hover:bg-[#EAE5DC]"
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              <span>Orders</span>
            </Link>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className={`relative inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                pathname.startsWith("/wishlist")
                  ? "border-[#24354F] bg-[#24354F] text-white"
                  : "border-[#E5E0D5] bg-white text-[#1A2233] hover:border-[#24354F]"
              }`}
            >
              <Heart className="h-4 w-4" />
              <span>Wishlist</span>
              {wishlistCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F7D3B5] px-1.5 text-[11px] font-bold text-[#1A2233]">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Buka keranjang belanja"
              className="relative inline-flex items-center gap-2 rounded-full bg-[#24354F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#19263A]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Keranjang</span>
              {totalQty > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F7D3B5] px-1.5 text-[11px] font-bold text-[#1A2233]">
                  {totalQty}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {isDrawerOpen && <LazyCartDrawer />}
    </>
  );
}
