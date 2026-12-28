"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, Heart, ClipboardList, User } from "lucide-react";
import { useCartStore } from "@/frontend/store/cart.store";

export function BottomNav() {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const wishlistCount = useCartStore((s) => s.wishlistIds.length);
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

  const navItems = [
    { href: "/", label: "Home", icon: Home, badge: 0 },
    { href: "/cart", label: "Cart", icon: ShoppingBag, badge: totalQty },
    { href: "/wishlist", label: "Favorites", icon: Heart, badge: wishlistCount },
    { href: "/orders", label: "Orders", icon: ClipboardList, badge: 0 },
    { href: "/profile", label: "Akun", icon: User, badge: 0 },
  ];

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-40 rounded-t-3xl border-t border-[#E5E0D5] bg-white/95 px-4 py-2.5 shadow-[0_-8px_24px_rgba(26,34,51,0.06)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-center justify-around">
        {navItems.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`relative flex flex-col items-center gap-1 rounded-2xl px-3 py-1 text-[11px] font-semibold transition ${
                  isActive ? "text-[#24354F]" : "text-gray-400 hover:text-[#1A2233]"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? "fill-[#24354F]/15 stroke-[2.4]" : ""}`}
                />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="absolute right-1.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F7D3B5] px-1 text-[10px] font-bold text-[#1A2233]">
                    {item.badge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
