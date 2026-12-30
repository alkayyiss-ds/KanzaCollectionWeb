"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Menu,
  ShoppingBag,
  Search,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { CatalogCategory, CatalogProduct, STORE_NAME } from "@/data/catalog.data";
import { CatalogRepository, ProductSortOption } from "@/domain/catalog/catalog.models";
import { SearchEngine } from "@/domain/search/search.engine";
import { SmartRecommender, UserPreferences } from "@/domain/recommendation/recommender";
import { formatRupiah, PricingService } from "@/domain/pricing/pricing.service";
import { useCartStore } from "@/frontend/store/cart.store";
import { ProductCard } from "@/frontend/components/product/ProductCard";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { EmptyState } from "@/frontend/components/layout/EmptyState";
import { HeroBanner } from "./HeroBanner";

interface HomeClientProps {
  readonly products: readonly CatalogProduct[];
  readonly categories: readonly CatalogCategory[];
  readonly initialCategory?: string;
  readonly userPreferences?: UserPreferences;
  readonly userName?: string;
}

export function HomeClient({
  products,
  categories,
  initialCategory,
  userPreferences,
  userName,
}: HomeClientProps) {
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory ?? "all"
  );
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [selectedSize, setSelectedSize] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<string>("all");
  const [sortBy, setSortBy] = useState<ProductSortOption>("latest");
  const [onlyPromo, setOnlyPromo] = useState(false);
  const [showFilter, setShowFilter] = useState(false);

  const openDrawer = useCartStore((s) => s.openDrawer);
  const cartItems = useCartStore((s) => s.items);
  const wishlistIds = useCartStore((s) => s.wishlistIds);
  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const repo = useMemo(
    () => new CatalogRepository(products, categories),
    [products, categories]
  );

  const categoryCounts = useMemo(() => repo.getCategoryCounts(), [repo]);

  const categoryScopedProducts = useMemo(
    () =>
      selectedCategory === "all"
        ? products
        : products.filter((p) => p.category.slug === selectedCategory),
    [products, selectedCategory]
  );

  const brandsWithCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of categoryScopedProducts) {
      map.set(p.brand.name, (map.get(p.brand.name) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categoryScopedProducts]);

  const brandScopedProducts = useMemo(
    () =>
      selectedBrand === "all"
        ? categoryScopedProducts
        : categoryScopedProducts.filter((p) => p.brand.name === selectedBrand),
    [categoryScopedProducts, selectedBrand]
  );

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    for (const p of brandScopedProducts) {
      for (const v of p.variants) {
        if (v.stock > 0) set.add(v.size.toUpperCase());
      }
    }
    return Array.from(set);
  }, [brandScopedProducts]);

  const handleCategoryChange = (nextCategory: string) => {
    setSelectedCategory(nextCategory);
    const nextScoped =
      nextCategory === "all"
        ? products
        : products.filter((p) => p.category.slug === nextCategory);
    if (
      selectedBrand !== "all" &&
      !nextScoped.some((p) => p.brand.name === selectedBrand)
    ) {
      setSelectedBrand("all");
    }
    setSelectedSize("all");
  };

  const handleBrandChange = (nextBrand: string) => {
    setSelectedBrand(nextBrand);
    setSelectedSize("all");
  };

  const filteredProducts = useMemo(() => {
    let baseFiltered = repo.filterAndSort({
      query: "",
      categorySlug: selectedCategory,
      brandName: selectedBrand,
      onlyPromo,
      sortBy,
    });

    if (selectedSize !== "all") {
      baseFiltered = baseFiltered.filter((p) =>
        p.variants.some(
          (v) => v.size.toUpperCase() === selectedSize && v.stock > 0
        )
      );
    }

    if (priceRange !== "all") {
      baseFiltered = baseFiltered.filter((p) => {
        const eff = PricingService.calculateDisplay(
          p.basePrice,
          p.promoPrice
        ).effectivePrice;
        if (priceRange === "under-150") return eff < 150000;
        if (priceRange === "150-300") return eff >= 150000 && eff <= 300000;
        if (priceRange === "above-300") return eff > 300000;
        return true;
      });
    }

    if (!query.trim()) return baseFiltered;
    return SearchEngine.search(baseFiltered, query, baseFiltered.length).map(
      (hit) => hit.product
    );
  }, [
    repo,
    query,
    selectedCategory,
    selectedBrand,
    selectedSize,
    priceRange,
    onlyPromo,
    sortBy,
  ]);

  const searchHits = useMemo(() => {
    if (!query.trim()) return [];
    return SearchEngine.search(products, query, 4);
  }, [products, query]);

  const recommendations = useMemo(
    () =>
      SmartRecommender.recommend(products, {
        userPreferences,
        wishlistIds,
        cartProductIds: cartItems.map((i) => i.productId),
        excludeIds: searchHits.map((h) => h.product.id),
        limit: 4,
      }),
    [products, userPreferences, wishlistIds, cartItems, searchHits]
  );

  const hasActiveFilters =
    query.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedBrand !== "all" ||
    selectedSize !== "all" ||
    priceRange !== "all" ||
    onlyPromo ||
    sortBy !== "latest";

  const resetAllFilters = () => {
    setQuery("");
    setSelectedCategory("all");
    setSelectedBrand("all");
    setSelectedSize("all");
    setPriceRange("all");
    setOnlyPromo(false);
    setSortBy("latest");
  };

  const renderFilterControls = () => (
    <>
      <select
        aria-label="Filter Kategori"
        value={selectedCategory}
        onChange={(e) => handleCategoryChange(e.target.value)}
        className="shrink-0 rounded-full border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A2233] outline-none focus:border-[#24354F] cursor-pointer"
      >
        <option value="all">Semua Kategori ({products.length})</option>
        {categories.map((cat) => (
          <option key={cat.slug} value={cat.slug}>
            {cat.name} ({categoryCounts[cat.slug] ?? 0})
          </option>
        ))}
      </select>

      <select
        aria-label="Filter Brand"
        value={selectedBrand}
        onChange={(e) => handleBrandChange(e.target.value)}
        className="shrink-0 rounded-full border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A2233] outline-none focus:border-[#24354F] cursor-pointer"
      >
        <option value="all">Semua Brand</option>
        {brandsWithCounts.map((b) => (
          <option key={b.name} value={b.name}>
            {b.name} ({b.count})
          </option>
        ))}
      </select>

      <select
        aria-label="Filter Harga"
        value={priceRange}
        onChange={(e) => setPriceRange(e.target.value)}
        className="shrink-0 rounded-full border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A2233] outline-none focus:border-[#24354F] cursor-pointer"
      >
        <option value="all">Semua Harga</option>
        <option value="under-150">Di bawah Rp 150rb</option>
        <option value="150-300">Rp 150rb - Rp 300rb</option>
        <option value="above-300">Di atas Rp 300rb</option>
      </select>

      <select
        aria-label="Filter Ukuran"
        value={selectedSize}
        onChange={(e) => setSelectedSize(e.target.value)}
        className="shrink-0 rounded-full border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A2233] outline-none focus:border-[#24354F] cursor-pointer"
      >
        <option value="all">Semua Ukuran</option>
        {availableSizes.map((size) => (
          <option key={size} value={size}>
            Ukuran {size}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => setOnlyPromo((p) => !p)}
        className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition border cursor-pointer ${
          onlyPromo
            ? "border-[#24354F] bg-[#F7D3B5] text-[#1A2233]"
            : "border-[#E5E0D5] bg-white text-gray-700 hover:border-[#24354F]"
        }`}
      >
        Promo
      </button>
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 md:px-6 md:pb-8 lg:px-8">
      {/* Mobile Top App Bar */}
      <header className="flex items-center justify-between pt-4 pb-3 md:hidden">
        <button
          type="button"
          onClick={() => setShowFilter((prev) => !prev)}
          aria-label="Buka filter brand dan kategori"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#1A2233]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link href="/" className="flex items-center gap-2">
          <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-[#4A0E17]">
            <Image
              src="/images/kanza-logo-burgundy.png"
              alt={STORE_NAME}
              fill
              sizes="32px"
              className="object-cover scale-[1.45]"
            />
          </div>
          <span className="text-base font-extrabold tracking-tight text-[#1A2233]">
            {STORE_NAME}
          </span>
        </Link>

        <button
          type="button"
          onClick={openDrawer}
          aria-label="Buka keranjang belanja"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#1A2233]"
        >
          <ShoppingBag className="h-5 w-5" />
          {totalCartItems > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F7D3B5] px-1 text-[10px] font-bold text-[#1A2233]">
              {totalCartItems}
            </span>
          )}
        </button>
      </header>

      {/* Smart Search Bar (large) & Dropdown Filters */}
      <div className="md:mt-6 relative">
        <div className="flex items-center gap-2.5 md:gap-3">
          <div className="relative flex-1">
            <div className="flex items-center gap-2.5 rounded-full bg-white px-4 py-3 shadow-2xs border border-[#E5E0D5] focus-within:border-[#24354F]">
              <Search className="h-4 w-4 md:h-5 md:w-5 text-gray-400 shrink-0" />
              <input
                type="search"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari gamis, koko, tas, parfume, atau promo..."
                className="w-full bg-transparent text-sm md:text-base text-[#1A2233] placeholder:text-gray-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus pencarian"
                  className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {searchFocused && (query.trim() !== "" || recommendations.length > 0) && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-2xl border border-[#E5E0D5] bg-white p-3 shadow-xl">
                {query.trim() !== "" && (
                  <div className="mb-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Hasil Pencarian ({searchHits.length})
                    </p>
                    {searchHits.length === 0 ? (
                      <p className="text-xs text-gray-500 py-1">
                        Tidak ada yang cocok persis. Lihat rekomendasi di bawah:
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {searchHits.map(({ product }) => {
                          const pInfo = PricingService.calculateDisplay(
                            product.basePrice,
                            product.promoPrice
                          );
                          return (
                            <li key={product.id}>
                              <Link
                                href={`/produk/${product.slug}`}
                                className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-[#F5F3EE] transition"
                              >
                                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#EFECE6]">
                                  <Image
                                    src={product.images[0] ?? ""}
                                    alt={product.name}
                                    fill
                                    sizes="40px"
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold text-[#1A2233]">
                                    {product.name}
                                  </p>
                                  <p className="text-[11px] text-gray-500">
                                    {product.category.name} •{" "}
                                    <span className="font-semibold text-[#24354F]">
                                      {formatRupiah(pInfo.effectivePrice)}
                                    </span>
                                  </p>
                                </div>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                {recommendations.length > 0 && (
                  <div className={query.trim() !== "" ? "border-t border-[#F5F3EE] pt-2.5" : ""}>
                    <p className="mb-2 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#24354F]">
                      <Sparkles className="h-3 w-3" />
                      <span>Rekomendasi Cerdas</span>
                    </p>
                    <ul className="space-y-1.5">
                      {recommendations.slice(0, 3).map(({ product, reason }) => (
                        <li key={product.id}>
                          <Link
                            href={`/produk/${product.slug}`}
                            className="flex items-center justify-between gap-2 rounded-xl p-1.5 hover:bg-[#F5F3EE] transition"
                          >
                            <span className="truncate text-xs font-semibold text-[#1A2233]">
                              {product.name}
                            </span>
                            <span className="shrink-0 rounded-full bg-[#F7D3B5] px-2 py-0.5 text-[10px] font-bold text-[#1A2233]">
                              {reason}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilter((prev) => !prev)}
            aria-label="Filter produk"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#1A2233] shadow-2xs md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        {/* Top Filter Dropdown Bar (Desktop & Mobile): Kategori -> Brand -> Harga -> Ukuran -> Promo */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar md:flex-wrap md:overflow-visible md:pb-0">
          {renderFilterControls()}
        </div>

        {showFilter && (
          <div className="mt-3 rounded-2xl border border-[#E5E0D5] bg-white p-3.5 shadow-sm md:hidden">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Filter Pencarian
              </span>
              <button
                type="button"
                onClick={() => setShowFilter(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">{renderFilterControls()}</div>
          </div>
        )}
      </div>

      <HeroBanner
        onSelectCategory={(slug) => {
          handleCategoryChange(slug);
          document.getElementById("new-arrival")?.scrollIntoView({ behavior: "smooth" });
        }}
        onFilterPromo={() => {
          setOnlyPromo(true);
          document.getElementById("new-arrival")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* Smart Recommendations Section */}
      {recommendations.length > 0 && !hasActiveFilters && (
        <section className="mt-7 md:mt-10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#24354F]" />
              <h2 className="text-lg font-extrabold tracking-tight text-[#1A2233] md:text-2xl">
                {userName ? `Rekomendasi Untuk ${userName.split(" ")[0]}` : "Rekomendasi Cerdas Untukmu"}
              </h2>
            </div>
            <Link
              href="/profile"
              className="text-xs font-bold text-[#24354F] hover:underline"
            >
              Atur Preferensi →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 md:gap-6">
            {recommendations.map(({ product, reason }) => (
              <div key={product.id} className="flex flex-col gap-1.5">
                <span className="self-start rounded-full bg-[#F7D3B5] px-2.5 py-0.5 text-[10px] font-bold text-[#1A2233]">
                  {reason}
                </span>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Product Grid */}
      <section id="new-arrival" className="mt-7 md:mt-11">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg font-extrabold tracking-tight text-[#1A2233] md:text-2xl">
              {selectedCategory === "all"
                ? "Semua Koleksi"
                : categories.find((c) => c.slug === selectedCategory)?.name ?? "Koleksi"}
              {selectedBrand !== "all" ? ` • ${selectedBrand}` : ""}
            </h2>
            <span className="text-xs font-semibold text-gray-500 md:text-sm">
              ({filteredProducts.length})
            </span>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-[#24354F] hover:text-[#24354F]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E0D5] bg-white px-3 py-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />
              <select
                aria-label="Urutkan produk"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
                className="bg-transparent text-xs font-semibold text-[#1A2233] focus:outline-none cursor-pointer"
              >
                <option value="latest">Terbaru</option>
                <option value="price-asc">Harga Terendah</option>
                <option value="price-desc">Harga Tertinggi</option>
                <option value="promo">Diskon Terbesar</option>
              </select>
            </div>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="Produk tidak ditemukan"
              description="Coba kata kunci lain atau reset filter yang sedang aktif."
              actionLabel="Tampilkan Semua Produk"
              onAction={resetAllFilters}
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 md:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
