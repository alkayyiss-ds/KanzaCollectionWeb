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
        const profileRes = await fetch("/api/profile");
        if (!active) return;

        if (!profileRes.ok) {
          hydrateForUser(null);
          return;
        }

        const profileData = await profileRes.json();
        const userId: string | undefined = profileData.user?.id;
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
