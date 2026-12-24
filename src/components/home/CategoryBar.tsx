"use client";

import { Shirt, Sparkles, ShoppingBag, Droplets } from "lucide-react";
import { CatalogCategory } from "@/lib/catalog/catalog-data";

interface CategoryBarProps {
  readonly categories: readonly CatalogCategory[];
  readonly selectedCategory: string;
  readonly categoryCounts: Readonly<Record<string, number>>;
  readonly onSelectCategory: (slug: string) => void;
}

const CATEGORY_ICONS: Readonly<Record<string, React.ComponentType<{ className?: string }>>> = {
  "men-outfit": Shirt,
  "women-outfit": Sparkles,
  bag: ShoppingBag,
  parfume: Droplets,
};

export function CategoryBar({
  categories,
  selectedCategory,
  categoryCounts,
  onSelectCategory,
}: CategoryBarProps) {
  return (
    <section className="mt-5 md:mt-8">
      <div className="grid grid-cols-4 gap-2.5 md:gap-4">
        {categories.map((cat) => {
          const active = selectedCategory === cat.slug;
          const Icon = CATEGORY_ICONS[cat.slug] ?? Shirt;
          const count = categoryCounts[cat.slug] ?? 0;

          return (
            <button
              type="button"
              key={cat.slug}
              onClick={() => onSelectCategory(active ? "all" : cat.slug)}
              className="group flex flex-col items-center gap-2 md:flex-row md:gap-3.5 md:rounded-2xl md:border md:border-[#E5E0D5] md:bg-white md:p-3 md:text-left md:transition md:hover:border-[#24354F]"
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl transition shadow-2xs md:h-12 md:w-12 md:shrink-0 ${
                  active
                    ? "bg-[#24354F] text-white"
                    : "bg-white text-[#24354F] group-hover:bg-[#EAE5DC] md:bg-[#EAE5DC]"
                }`}
              >
                <Icon className="h-6 w-6 stroke-[1.8]" />
              </div>
              <div className="text-center md:text-left">
                <span
                  className={`block text-[11px] font-semibold md:text-sm md:font-bold ${
                    active ? "text-[#24354F]" : "text-[#1A2233]"
                  }`}
                >
                  {cat.name}
                </span>
                <span className="hidden md:block text-xs text-gray-500">
                  {count} produk
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
