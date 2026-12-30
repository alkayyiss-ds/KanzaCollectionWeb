"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Heart,
  BadgeCheck,
  Minus,
  Plus,
  Check,
  ChevronRight,
  Ruler,
  ShieldCheck,
  RefreshCw,
  Star,
} from "lucide-react";
import { CatalogProduct } from "@/data/catalog.data";
import { ProductModel } from "@/domain/catalog/catalog.models";
import { RecommendedProduct } from "@/domain/recommendation/recommender";
import { formatRupiah } from "@/domain/pricing/pricing.service";
import { useCartStore } from "@/frontend/store/cart.store";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";
import { ProductCard } from "@/frontend/components/product/ProductCard";

const LazySizeGuideModal = dynamic(
  () => import("./SizeGuideModal").then((m) => m.SizeGuideModal),
  { ssr: false }
);

interface ProductDetailClientProps {
  readonly product: CatalogProduct;
  readonly relatedRecommendations?: readonly RecommendedProduct[];
  readonly isLoggedIn?: boolean;
}

export function ProductDetailClient({
  product,
  relatedRecommendations = [],
  isLoggedIn = false,
}: ProductDetailClientProps) {
  const router = useRouter();
  const model = new ProductModel(product);
  const firstAvailable = model.firstAvailableVariant;
  const [selectedVariantId, setSelectedVariantId] = useState(firstAvailable.id);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [addedToast, setAddedToast] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [product.id]);

  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const cartItems = useCartStore((s) => s.items);
  const wishlistIds = useCartStore((s) => s.wishlistIds);
  const toggleWishlist = useCartStore((s) => s.toggleWishlist);
  const totalCartQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? firstAvailable;
  const isWishlisted = wishlistIds.includes(product.id);
  const { price } = model;
  const maxStock = selectedVariant.stock;
  const isOutfitCategory = model.isOutfit;

  const handleSelectVariant = (variantId: string, stock: number) => {
    if (stock <= 0) return;
    setSelectedVariantId(variantId);
    setQty((prev) => Math.min(prev, stock));
  };

  const pushToCart = () => {
    if (maxStock <= 0) return false;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brandName: product.brand.name,
      variantId: selectedVariant.id,
      sku: selectedVariant.sku,
      size: selectedVariant.size,
      color: selectedVariant.color,
      imageUrl: product.images[0] ?? "",
      unitPrice: price.effectivePrice,
      originalPrice: price.originalPrice,
      quantity: qty,
      maxStock,
    });
    return true;
  };

  const handleAddToCart = () => {
    if (!pushToCart()) return;
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2500);
    openDrawer();
  };

  const handleBuyNow = () => {
    if (!pushToCart()) return;
    if (!isLoggedIn) {
      router.push("/login?next=/cart");
      return;
    }
    router.push("/cart");
  };

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-32 md:pb-12">
      <MobilePageHeader
        title="Detail Produk"
        rightSlot={
          <>
            <button
              type="button"
              aria-label="Toggle wishlist"
              onClick={() => toggleWishlist(product.id)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#1A2233] transition active:scale-95"
            >
              <Heart
                className={`h-5 w-5 ${
                  isWishlisted ? "fill-rose-500 text-rose-500" : "text-[#1A2233]"
                }`}
              />
            </button>
            <Link
              href="/cart"
              aria-label="Buka keranjang"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#1A2233] transition active:scale-95"
            >
              <ShoppingBag className="h-5 w-5" />
              {totalCartQty > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#24354F] px-1 text-[10px] font-bold text-[#F7D3B5]">
                  {totalCartQty}
                </span>
              )}
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl px-4 pt-3 md:px-6 md:pt-8 lg:px-8">
        {/* Desktop Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="hidden md:flex items-center gap-2 text-xs font-medium text-gray-500 mb-6"
        >
          <Link href="/" className="hover:text-[#24354F]">
            Beranda
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link
            href={`/?category=${product.category.slug}`}
            className="hover:text-[#24354F]"
          >
            {product.category.name}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-[#1A2233] font-semibold">{product.name}</span>
        </nav>

        <div className="lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
          {/* Left Column: Main Product Image & Thumbnails */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-3xl bg-[#EFECE6] lg:max-w-[400px]">
              <Image
                src={product.images[activeImageIdx] ?? product.images[0] ?? ""}
                alt={product.name}
                width={800}
                height={1200}
                sizes="(max-width: 1024px) 360px, 400px"
                priority
                className="h-auto w-full block"
              />
              {price.hasDiscount && (
                <span className="absolute left-3.5 top-3.5 rounded-full bg-[#24354F] px-3.5 py-1 text-xs font-bold text-[#F7D3B5]">
                  Hemat {price.discountPercent}%
                </span>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="mt-3 flex justify-center gap-2.5">
                {product.images.map((imgUrl, idx) => (
                  <button
                    type="button"
                    key={`${imgUrl}-${idx}`}
                    aria-label={`Pilih foto ${idx + 1}`}
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative h-16 w-16 overflow-hidden rounded-xl border-2 transition ${
                      activeImageIdx === idx
                        ? "border-[#24354F] shadow-xs"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={imgUrl}
                      alt={`${product.name} ${idx + 1}`}
                      fill
                      sizes="64px"
                      className="object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Product Info & Actions */}
          <div className="lg:col-span-7 lg:rounded-3xl lg:bg-white lg:p-6 lg:shadow-xs">
            {/* Product Title, Rating & Price */}
            <div className="mt-4 lg:mt-0 flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  {product.category.name}
                </span>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1A2233] md:text-3xl">
                  {product.name}
                </h1>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-[#1A2233]">4.9</span>
                  <span>(128 ulasan)</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Toggle wishlist"
                onClick={() => toggleWishlist(product.id)}
                className="hidden lg:flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5E0D5] bg-white transition hover:border-[#24354F]"
              >
                <Heart
                  className={`h-5 w-5 ${
                    isWishlisted ? "fill-rose-500 text-rose-500" : "text-gray-600"
                  }`}
                />
              </button>
            </div>

            {/* Price Block */}
            <div className="mt-3 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-extrabold text-[#1A2233]">
                {formatRupiah(price.effectivePrice)}
              </span>
              {price.hasDiscount && (
                <>
                  <span className="text-sm text-gray-400 line-through">
                    {formatRupiah(price.originalPrice)}
                  </span>
                  <span className="rounded-full bg-[#F7D3B5] px-2.5 py-0.5 text-xs font-bold text-[#1A2233]">
                    -{price.discountPercent}%
                  </span>
                </>
              )}
            </div>

            {/* Brand / Store Info */}
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#F5F3EE] p-3">
              <div className="flex items-center gap-3">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#4A0E17]">
                  <Image
                    src="/images/kanza-logo-burgundy.png"
                    alt="Kanza Collection"
                    fill
                    sizes="40px"
                    className="object-cover scale-[1.45]"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-[#1A2233]">
                      {product.brand.name}
                    </span>
                    {product.brand.isOfficial && (
                      <BadgeCheck className="h-4 w-4 fill-[#24354F] text-white" />
                    )}
                  </div>
                  <span className="text-xs text-gray-500">Official Store</span>
                </div>
              </div>
              <span className="rounded-full bg-[#24354F] px-3.5 py-1 text-xs font-semibold text-white">
                Verified
              </span>
            </div>

            {/* Select Size & QTY */}
            <div className="mt-5 flex items-end justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-gray-700 md:text-sm">
                      Pilih Ukuran
                    </span>
                    {isOutfitCategory && (
                      <button
                        type="button"
                        onClick={() => setShowSizeGuide(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#24354F] underline-offset-2 hover:underline"
                      >
                        <Ruler className="h-3 w-3" />
                        <span>Panduan Ukuran</span>
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-gray-500 md:text-xs">
                    Stok: {maxStock} pcs
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = variant.id === selectedVariant.id;
                    const outOfStock = variant.stock <= 0;
                    return (
                      <button
                        type="button"
                        key={variant.id}
                        disabled={outOfStock}
                        onClick={() =>
                          handleSelectVariant(variant.id, variant.stock)
                        }
                        className={`min-w-11 rounded-xl px-3.5 py-2 text-xs font-bold transition md:text-sm border ${
                          outOfStock
                            ? "cursor-not-allowed border-gray-100 bg-gray-100 text-gray-300 line-through"
                            : isSelected
                            ? "border-[#24354F] bg-[#24354F] text-white shadow-xs"
                            : "border-[#E5E0D5] bg-white text-[#1A2233] hover:border-[#24354F]"
                        }`}
                      >
                        {variant.size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-right text-xs font-semibold text-gray-700 md:text-sm">
                  QTY
                </span>
                <div className="flex items-center gap-2 rounded-xl border border-[#E5E0D5] bg-white px-2 py-1.5">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-600 hover:bg-[#F5F3EE]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Tambah jumlah"
                    onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-600 hover:bg-[#F5F3EE]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="mt-4 border-t border-[#F5F3EE] pt-4">
              <h2 className="text-sm font-bold text-[#1A2233] md:text-base">
                Deskripsi Produk
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                {product.description}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                Kode: {selectedVariant.sku} • Warna: {selectedVariant.color} •
                Berat: {product.weightGrams}g
              </p>
            </div>

            {/* Guarantees */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2 rounded-xl bg-[#F5F3EE] p-2.5 text-xs text-gray-700">
                <RefreshCw className="h-4 w-4 shrink-0 text-[#24354F]" />
                <span>Garansi tukar ukuran 7 hari</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-[#F5F3EE] p-2.5 text-xs text-gray-700">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#24354F]" />
                <span>Pembayaran QRIS / VA aman</span>
              </div>
            </div>

            {/* Desktop Dual CTA Action (Shopee / Tokopedia style) */}
            <div className="hidden md:mt-6 md:grid md:grid-cols-2 md:gap-3">
              <button
                type="button"
                disabled={maxStock <= 0}
                onClick={handleAddToCart}
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#24354F] bg-white px-6 py-3.5 text-sm font-bold text-[#24354F] transition hover:bg-[#F5F3EE] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addedToast ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Masuk Keranjang</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>+ Keranjang</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={maxStock <= 0}
                onClick={handleBuyNow}
                className="inline-flex items-center justify-center rounded-full bg-[#24354F] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#19263A] disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {maxStock > 0 ? "Beli Sekarang" : "Stok Habis"}
              </button>
            </div>
          </div>
        </div>

        {relatedRecommendations.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-extrabold tracking-tight text-[#1A2233] md:text-2xl">
              Rekomendasi Serupa &amp; Pelengkap
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 md:gap-6">
              {relatedRecommendations.map(({ product: rec, reason }) => (
                <div key={rec.id} className="flex flex-col gap-1.5">
                  <span className="self-start rounded-full bg-[#F7D3B5] px-2.5 py-0.5 text-[10px] font-bold text-[#1A2233]">
                    {reason}
                  </span>
                  <ProductCard product={rec} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Size Guide Modal (Lazy Loaded) */}
      {showSizeGuide && (
        <LazySizeGuideModal onClose={() => setShowSizeGuide(false)} />
      )}

      {/* Mobile Sticky Bottom Action Bar (Shopee / Tokopedia style) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E5E0D5] bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(26,34,51,0.08)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md items-center gap-2.5">
          <button
            type="button"
            disabled={maxStock <= 0}
            onClick={handleAddToCart}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-[#24354F] bg-white py-3 text-sm font-bold text-[#24354F] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {addedToast ? (
              <>
                <Check className="h-4 w-4" />
                <span>Ditambahkan</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>+ Keranjang</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={maxStock <= 0}
            onClick={handleBuyNow}
            className="inline-flex flex-1 items-center justify-center rounded-full bg-[#24354F] py-3 text-sm font-bold text-white transition hover:bg-[#19263A] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {maxStock > 0 ? "Beli Sekarang" : "Stok Habis"}
          </button>
        </div>
      </div>
    </div>
  );
}
