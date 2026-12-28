"use client";

import { CatalogProduct } from "@/data/catalog.data";
import { useCartStore } from "@/frontend/store/cart.store";
import { ProductCard } from "@/frontend/components/product/ProductCard";
import { EmptyState } from "@/frontend/components/layout/EmptyState";

interface WishlistClientProps {
  readonly products: readonly CatalogProduct[];
}

export function WishlistClient({ products }: WishlistClientProps) {
  const wishlistIds = useCartStore((s) => s.wishlistIds);
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  if (savedProducts.length === 0) {
    return (
      <div className="mt-8 md:mt-0">
        <EmptyState
          title="Belum ada produk di wishlist"
          description="Simpan busana muslim, tas, atau parfume favoritmu untuk nanti."
          actionLabel="Jelajahi Koleksi"
          actionHref="/"
        />
      </div>
    );
  }

  return (
    <div className="mt-3 md:mt-0 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 md:gap-6">
      {savedProducts.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
