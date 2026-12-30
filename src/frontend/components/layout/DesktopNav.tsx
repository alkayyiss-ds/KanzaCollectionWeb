"use client";

import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShoppingBag,
  Heart,
  ClipboardList,
  User,
  ChevronDown,
  LayoutGrid,
} from "lucide-react";
import { CATEGORIES, STORE_NAME, STORE_TAGLINE } from "@/data/catalog.data";
import { useCartStore } from "@/frontend/store/cart.store";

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

  const [catOpen, setCatOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCatOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <header className="hidden md:block sticky top-0 z-40 border-b border-[#E5E0D5] bg-[#F5F3EE]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5 lg:px-8">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#4A0E17] shadow-2xs transition group-hover:scale-105">
              <Image
                src="/images/kanza-logo-burgundy.png"
                alt={STORE_NAME}
                fill
                sizes="40px"
                className="object-cover scale-[1.45]"
              />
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

          {/* Top Navigation: Dropdown Kategori, Wishlist, Keranjang, Orders, Akun (paling kanan) */}
          <nav
            aria-label="Navigasi desktop"
            className="flex items-center gap-2.5 shrink-0"
          >
            {/* 1. Dropdown Kategori */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={catOpen}
                aria-haspopup="menu"
                onClick={() => setCatOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                  catOpen || pathname === "/"
                    ? "border-[#24354F] bg-white text-[#24354F]"
                    : "border-[#E5E0D5] bg-white text-[#1A2233] hover:border-[#24354F]"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                <span>Kategori</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    catOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {catOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-[#E5E0D5] bg-white p-1.5 shadow-xl z-50"
                >
                  <Link
                    href="/"
                    role="menuitem"
                    onClick={() => setCatOpen(false)}
                    className="block rounded-xl px-3.5 py-2 text-sm font-semibold text-[#1A2233] hover:bg-[#F5F3EE] transition"
                  >
                    Semua Koleksi
                  </Link>
                  <div className="my-1 border-t border-[#F5F3EE]" />
                  {CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/?category=${cat.slug}`}
                      role="menuitem"
                      onClick={() => setCatOpen(false)}
                      className="block rounded-xl px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-[#F5F3EE] hover:text-[#24354F] transition"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Wishlist */}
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

            {/* 3. Keranjang */}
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

            {/* 4. Orders */}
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

            {/* 5. Akun (paling kanan) */}
            <Link
              href="/profile"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                pathname.startsWith("/profile") ||
                pathname.startsWith("/login") ||
                pathname.startsWith("/register")
                  ? "border-[#24354F] bg-[#24354F] text-white"
                  : "border-[#E5E0D5] bg-white text-[#1A2233] hover:border-[#24354F]"
              }`}
            >
              <User className="h-4 w-4" />
              <span>Akun</span>
            </Link>
          </nav>
        </div>
      </header>

      {isDrawerOpen && <LazyCartDrawer />}
    </>
  );
}
