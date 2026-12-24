"use client";

import { useMemo, useState } from "react";
import { Menu, ShoppingBag, Search, SlidersHorizontal, X, ArrowUpDown, RotateCcw } from "lucide-react";
import { CatalogCategory, CatalogProduct, STORE_NAME } from "@/lib/catalog/catalog-data";
import { CatalogRepository, ProductSortOption } from "@/lib/catalog/catalog-models";
import { useCartStore } from "@/store/cart-store";
import { ProductCard } from "@/components/product/ProductCard";
import { BottomNav } from "@/components/layout/BottomNav";
import { EmptyState } from "@/components/layout/EmptyState";
import { HeroBanner } from "./HeroBanner";
import { CategoryBar } from "./CategoryBar";

interface HomeClientProps {
  readonly products: readonly CatalogProduct[];
  readonly categories: readonly CatalogCategory[];
  readonly initialCategory?: string;
}

export function HomeClient({
  products,
  categories,
  initialCategory,
}: HomeClientProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory ?? "all"
  );
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [sortBy, setSortBy] = useState<ProductSortOption>("latest");
  const [onlyPromo, setOnlyPromo] = useState(false);
  const [showFilter, setShowFilter] = useState(false);

  const openDrawer = useCartStore((s) => s.openDrawer);
  const totalCartItems = useCartStore((s) =>
    s.items.reduce((sum, item) => sum + item.quantity, 0)
  );

  const repo = useMemo(
    () => new CatalogRepository(products, categories),
    [products, categories]
  );

  const brands = useMemo(() => repo.getBrands(), [repo]);
  const categoryCounts = useMemo(() => repo.getCategoryCounts(), [repo]);

  const filteredProducts = useMemo(
    () =>
      repo.filterAndSort({
        query,
        categorySlug: selectedCategory,
        brandName: selectedBrand,
        onlyPromo,
        sortBy,
      }),
    [repo, query, selectedCategory, selectedBrand, onlyPromo, sortBy]
  );

  const hasActiveFilters =
    query.trim() !== "" ||
    selectedCategory !== "all" ||
    selectedBrand !== "all" ||
    onlyPromo ||
    sortBy !== "latest";

  const resetAllFilters = () => {
    setQuery("");
    setSelectedCategory("all");
    setSelectedBrand("all");
    setOnlyPromo(false);
    setSortBy("latest");
  };

  const renderFilterPills = () => (
    <>
      <button
        type="button"
        onClick={() => setOnlyPromo((p) => !p)}
        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
          onlyPromo
            ? "border-[#24354F] bg-[#F7D3B5] text-[#1A2233]"
            : "border-[#E5E0D5] bg-white text-gray-700 hover:border-[#24354F]"
        }`}
      >
        Promo
      </button>
      <button
        type="button"
        onClick={() => setSelectedBrand("all")}
        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
          selectedBrand === "all"
            ? "border-[#24354F] bg-[#24354F] text-white"
            : "border-[#E5E0D5] bg-white text-gray-700 hover:border-[#24354F]"
        }`}
      >
        Semua Brand
      </button>
      {brands.map((brand) => (
        <button
          type="button"
          key={brand}
          onClick={() => setSelectedBrand(brand)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
            selectedBrand === brand
              ? "border-[#24354F] bg-[#24354F] text-white"
              : "border-[#E5E0D5] bg-white text-gray-700 hover:border-[#24354F]"
          }`}
        >
          {brand}
        </button>
      ))}
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 md:px-6 md:pb-8 lg:px-8">
      {/* Mobile Top App Bar (matching reference top-left) */}
      <header className="flex items-center justify-between pt-4 pb-3 md:hidden">
        <button
          type="button"
          onClick={() => setShowFilter((prev) => !prev)}
          aria-label="Buka filter brand dan kategori"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#1A2233]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-1.5">
          <span className="text-base font-black tracking-tighter text-[#24354F]">
            {"//"}
          </span>
          <span className="text-base font-extrabold tracking-tight text-[#1A2233]">
            {STORE_NAME}
          </span>
        </div>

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

      {/* Search Bar & Separate Filter Button (matching reference) */}
      <div className="md:mt-6">
        <div className="flex items-center gap-2.5 md:justify-between">
          <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-4 py-2.5 shadow-2xs border border-[#E5E0D5] focus-within:border-[#24354F] md:max-w-md">
            <Search className="h-4 w-4 text-gray-400 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari gamis, koko, tas, parfume..."
              className="w-full bg-transparent text-sm text-[#1A2233] placeholder:text-gray-400 focus:outline-none"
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

          <button
            type="button"
            onClick={() => setShowFilter((prev) => !prev)}
            aria-label="Filter produk"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#1A2233] shadow-2xs md:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          <div className="hidden md:flex md:flex-wrap md:items-center md:gap-2">
            {renderFilterPills()}
          </div>
        </div>

        {showFilter && (
          <div className="mt-3 rounded-2xl border border-[#E5E0D5] bg-white p-3.5 shadow-sm md:hidden">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Filter Brand &amp; Promo
              </span>
              <button
                type="button"
                onClick={() => setShowFilter(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">{renderFilterPills()}</div>
          </div>
        )}
      </div>

      <CategoryBar
        categories={categories}
        selectedCategory={selectedCategory}
        categoryCounts={categoryCounts}
        onSelectCategory={setSelectedCategory}
      />

      <HeroBanner
        onSelectCategory={(slug) => {
          setSelectedCategory(slug);
          document.getElementById("new-arrival")?.scrollIntoView({ behavior: "smooth" });
        }}
        onFilterPromo={() => {
          setOnlyPromo(true);
          document.getElementById("new-arrival")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* You May Also Like / Product Grid */}
      <section id="new-arrival" className="mt-7 md:mt-11">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg font-extrabold tracking-tight text-[#1A2233] md:text-2xl">
              {selectedCategory === "all"
                ? "You May Also Like"
                : categories.find((c) => c.slug === selectedCategory)?.name ?? "Koleksi"}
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
