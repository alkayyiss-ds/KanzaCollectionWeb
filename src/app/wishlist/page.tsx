"use client";

import { INITIAL_PRODUCTS } from "@/lib/catalog/catalog-data";
import { useCartStore } from "@/store/cart-store";
import { ProductCard } from "@/components/product/ProductCard";
import { BottomNav } from "@/components/layout/BottomNav";
import { MobilePageHeader } from "@/components/layout/MobilePageHeader";
import { EmptyState } from "@/components/layout/EmptyState";

export default function WishlistPage() {
  const wishlistIds = useCartStore((s) => s.wishlistIds);
  const savedProducts = INITIAL_PRODUCTS.filter((p) =>
    wishlistIds.includes(p.id)
  );

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Favorites" />

      <div className="mx-auto max-w-7xl px-4 md:px-6 md:pt-8 lg:px-8">
        <h1 className="hidden md:block text-2xl font-extrabold tracking-tight text-[#1A2233] mb-6">
          Favorites Saya
        </h1>
        {savedProducts.length === 0 ? (
          <div className="mt-8 md:mt-0">
            <EmptyState
              title="Belum ada produk di wishlist"
              description="Simpan busana muslim, tas, atau parfume favoritmu untuk nanti."
              actionLabel="Jelajahi Koleksi"
              actionHref="/"
            />
          </div>
        ) : (
          <div className="mt-3 md:mt-0 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 md:gap-6">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
