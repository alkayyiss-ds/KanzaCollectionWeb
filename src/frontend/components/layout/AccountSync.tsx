"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/frontend/store/cart.store";

/**
 * Synchronizes client cart & wishlist store with the authenticated user's
 * isolated PostgreSQL space so accounts never share or leak state.
 */
export function AccountSync() {
  const pathname = usePathname();
  const ownerUserId = useCartStore((s) => s.ownerUserId);
  const hydrateForUser = useCartStore((s) => s.hydrateForUser);

  useEffect(() => {
    let active = true;

    async function sync() {
      try {
        const sessionRes = await fetch("/api/auth/session", {
          cache: "no-store",
        });
        if (!active) return;

        if (!sessionRes.ok) {
          hydrateForUser(null);
          return;
        }

        const sessionData = (await sessionRes.json()) as {
          user?: { id?: string };
        } | null;
        const userId = sessionData?.user?.id;
        if (!userId) {
          hydrateForUser(null);
          return;
        }

        // Only re-fetch full cart & wishlist when switching accounts or logging in
        if (ownerUserId !== userId) {
          const [cartRes, wishlistRes] = await Promise.all([
            fetch("/api/cart"),
            fetch("/api/wishlist"),
          ]);
          if (!active) return;

          const cartData = cartRes.ok ? await cartRes.json() : { items: [] };
          const wishlistData = wishlistRes.ok
            ? await wishlistRes.json()
            : { productIds: [] };

          hydrateForUser(
            userId,
            cartData.items ?? [],
            wishlistData.productIds ?? []
          );
        }
      } catch {
        // Non-blocking fallback
      }
    }

    sync();
    return () => {
      active = false;
    };
  }, [pathname, ownerUserId, hydrateForUser]);

  return null;
}
