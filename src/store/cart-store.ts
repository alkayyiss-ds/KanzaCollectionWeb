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
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      items: [],
      wishlistIds: [],
      isDrawerOpen: false,
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      addItem: (incoming) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === incoming.variantId);
          if (existing) {
            const nextQty = Math.min(existing.quantity + incoming.quantity, incoming.maxStock);
            return {
              items: state.items.map((i) =>
                i.variantId === incoming.variantId ? { ...i, quantity: nextQty } : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { ...incoming, quantity: Math.min(incoming.quantity, incoming.maxStock) },
            ],
          };
        }),
      updateQuantity: (variantId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.variantId !== variantId)
              : state.items.map((i) =>
                  i.variantId === variantId
                    ? { ...i, quantity: Math.min(quantity, i.maxStock) }
                    : i
                ),
        })),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      clearCart: () => set({ items: [] }),
      toggleWishlist: (productId) =>
        set((state) => ({
          wishlistIds: state.wishlistIds.includes(productId)
            ? state.wishlistIds.filter((id) => id !== productId)
            : [...state.wishlistIds, productId],
        })),
    }),
    {
      name: "kanza-cart-storage",
      partialize: (state) => ({
        items: state.items,
        wishlistIds: state.wishlistIds,
      }),
    }
  )
);
