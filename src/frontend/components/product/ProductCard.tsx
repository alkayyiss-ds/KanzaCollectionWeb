"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Plus, Check, Star } from "lucide-react";
import { CatalogProduct } from "@/data/catalog.data";
import { ProductModel } from "@/domain/catalog/catalog.models";
import { formatRupiah } from "@/domain/pricing/pricing.service";
import { useCartStore } from "@/frontend/store/cart.store";

interface ProductCardProps {
  readonly product: CatalogProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const wishlistIds = useCartStore((s) => s.wishlistIds);
  const toggleWishlist = useCartStore((s) => s.toggleWishlist);
  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const model = new ProductModel(product);
  const { price, coverImage } = model;
  const isWishlisted = wishlistIds.includes(product.id);

  const handleQuickAdd = (variantId: string) => {
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant || variant.stock <= 0) return;

    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brandName: product.brand.name,
      variantId: variant.id,
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      imageUrl: coverImage,
      unitPrice: price.effectivePrice,
      originalPrice: price.originalPrice,
      quantity: 1,
      maxStock: variant.stock,
    });
    setJustAddedId(variant.id);
    setTimeout(() => setJustAddedId(null), 1200);
    openDrawer();
  };

  return (
    <article className="product-grid-item group flex flex-col justify-between rounded-2xl bg-white p-2.5 shadow-xs transition hover:shadow-md hover:shadow-[#1A2233]/8 md:p-3">
      <div>
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#EFECE6]">
          <Link href={`/produk/${product.slug}`} className="relative block h-full w-full">
            <Image
              src={coverImage}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          </Link>

          {price.hasDiscount && (
            <span className="absolute left-2 top-2 rounded-full bg-[#24354F] px-2.5 py-0.5 text-[10px] font-bold text-[#F7D3B5]">
              -{price.discountPercent}%
            </span>
          )}

          <button
            type="button"
            aria-label={`Simpan ${product.name} ke wishlist`}
            onClick={() => toggleWishlist(product.id)}
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-700 shadow-xs transition hover:scale-105"
          >
            <Heart
              className={`h-4 w-4 ${
                isWishlisted ? "fill-rose-500 text-rose-500" : "text-[#1A2233]"
              }`}
            />
          </button>
        </div>

        <Link href={`/produk/${product.slug}`} className="mt-2.5 flex flex-col gap-0.5">
          <h3 className="line-clamp-1 text-sm font-bold tracking-tight text-[#1A2233] group-hover:text-[#24354F]">
            {product.name}
          </h3>
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-[#1A2233]">4.9</span>
              <span>• {product.category.name}</span>
            </span>
            {model.isLowStock() && (
              <span className="text-[10px] font-semibold text-amber-700 shrink-0">
                Sisa {model.totalStock}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-sm font-extrabold text-[#1A2233]">
              {formatRupiah(price.effectivePrice)}
            </span>
            {price.hasDiscount && (
              <span className="text-[11px] text-gray-400 line-through">
                {formatRupiah(price.originalPrice)}
              </span>
            )}
          </div>
        </Link>
      </div>

      {/* Quick-Add Size Bar */}
      <div className="mt-2.5 border-t border-[#F5F3EE] pt-2">
        {product.variants.length === 1 ? (
          <button
            type="button"
            disabled={product.variants[0].stock <= 0}
            onClick={() => handleQuickAdd(product.variants[0].id)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#EAE5DC] py-1.5 text-xs font-bold text-[#1A2233] transition active:scale-[0.98] hover:bg-[#24354F] hover:text-white disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
          >
            {justAddedId === product.variants[0].id ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Ditambahkan</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {product.variants[0].stock > 0 ? "Tambah Cepat" : "Stok Habis"}
                </span>
              </>
            )}
          </button>
        ) : (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-semibold text-gray-400 shrink-0 mr-0.5">
              +Pilih:
            </span>
            {product.variants.map((variant) => {
              const outOfStock = variant.stock <= 0;
              const isAdded = justAddedId === variant.id;
              return (
                <button
                  type="button"
                  key={variant.id}
                  disabled={outOfStock}
                  title={
                    outOfStock
                      ? `${variant.size} habis`
                      : `Tambah ukuran ${variant.size} ke keranjang`
                  }
                  onClick={() => handleQuickAdd(variant.id)}
                  className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    outOfStock
                      ? "cursor-not-allowed bg-gray-100 text-gray-300 line-through"
                      : isAdded
                      ? "bg-[#24354F] text-[#F7D3B5]"
                      : "bg-[#F5F3EE] text-[#1A2233] hover:bg-[#24354F] hover:text-white"
                  }`}
                >
                  {isAdded ? "✓" : variant.size}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}
