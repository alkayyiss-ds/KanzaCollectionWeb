"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  readonly productId: string;
  readonly productSlug: string;
  readonly productName: string;
  readonly brandName: string;
  readonly variantId: string;
  readonly sku: string;
  readonly size: string;
  readonly color: string;
  readonly imageUrl: string;
  readonly unitPrice: number;
  readonly originalPrice: number;
  readonly quantity: number;
  readonly maxStock: number;
}

interface CartStore {
  readonly ownerUserId: string | null;
  readonly items: readonly CartItem[];
  readonly wishlistIds: readonly string[];
  readonly isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  hydrateForUser: (
    userId: string | null,
    serverItems?: readonly CartItem[],
    serverWishlistIds?: readonly string[]
  ) => void;
}

function syncCartItemToServer(variantId: string, quantity: number) {
  fetch("/api/cart", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ variantId, quantity }),
  }).catch(() => {});
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      ownerUserId: null,
      items: [],
      wishlistIds: [],
      isDrawerOpen: false,
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      addItem: (incoming) => {
        const state = get();
        const existing = state.items.find((i) => i.variantId === incoming.variantId);
        const nextQty = existing
          ? Math.min(existing.quantity + incoming.quantity, incoming.maxStock)
          : Math.min(incoming.quantity, incoming.maxStock);

        set({
          items: existing
            ? state.items.map((i) =>
                i.variantId === incoming.variantId ? { ...i, quantity: nextQty } : i
              )
            : [...state.items, { ...incoming, quantity: nextQty }],
        });

        if (state.ownerUserId) {
          syncCartItemToServer(incoming.variantId, nextQty);
        }
      },
      updateQuantity: (variantId, quantity) => {
        const state = get();
        const target = state.items.find((i) => i.variantId === variantId);
        const clamped = target ? Math.min(quantity, target.maxStock) : quantity;

        set({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.variantId !== variantId)
              : state.items.map((i) =>
                  i.variantId === variantId ? { ...i, quantity: clamped } : i
                ),
        });

        if (state.ownerUserId) {
          syncCartItemToServer(variantId, Math.max(0, clamped));
        }
      },
      removeItem: (variantId) => {
        const state = get();
        set({
          items: state.items.filter((i) => i.variantId !== variantId),
        });
        if (state.ownerUserId) {
          syncCartItemToServer(variantId, 0);
        }
      },
      clearCart: () => {
        const state = get();
        set({ items: [] });
        if (state.ownerUserId) {
          fetch("/api/cart", { method: "DELETE" }).catch(() => {});
        }
      },
      toggleWishlist: (productId) => {
        const state = get();
        set({
          wishlistIds: state.wishlistIds.includes(productId)
            ? state.wishlistIds.filter((id) => id !== productId)
            : [...state.wishlistIds, productId],
        });
        if (state.ownerUserId) {
          fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          }).catch(() => {});
        }
      },
      hydrateForUser: (userId, serverItems = [], serverWishlistIds = []) => {
        const state = get();
        // Logged out: clear any previous user's data so accounts never mix
        if (!userId) {
          if (state.ownerUserId !== null) {
            set({ ownerUserId: null, items: [], wishlistIds: [] });
          }
          return;
        }

        // Different account or first login: replace local state with this user's DB space
        set({
          ownerUserId: userId,
          items: serverItems,
          wishlistIds: serverWishlistIds,
        });
      },
    }),
    {
      name: "kanza-cart-storage",
      partialize: (state) => ({
        ownerUserId: state.ownerUserId,
        items: state.items,
        wishlistIds: state.wishlistIds,
      }),
    }
  )
);
