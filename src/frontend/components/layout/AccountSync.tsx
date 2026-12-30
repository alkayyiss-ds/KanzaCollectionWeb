"use client";

import { useEffect } from "react";
import { useCartStore } from "@/frontend/store/cart.store";

/**
 * Synchronizes client cart & wishlist store with the authenticated user's
 * isolated PostgreSQL space once on mount (and on explicit auth changes)
 * without re-fetching on every route navigation.
 */
export function AccountSync() {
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

        const currentOwner = useCartStore.getState().ownerUserId;
        if (currentOwner !== userId) {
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
    window.addEventListener("kanza-auth-changed", sync);
    return () => {
      active = false;
      window.removeEventListener("kanza-auth-changed", sync);
    };
  }, [hydrateForUser]);

  return null;
}
