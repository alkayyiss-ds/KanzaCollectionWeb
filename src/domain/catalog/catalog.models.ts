import { PricingService, PriceDisplay } from "@/domain/pricing/pricing.service";
import type { CatalogCategory, CatalogProduct, CatalogVariant } from "@/data/catalog.data";

export type ProductSortOption = "latest" | "price-asc" | "price-desc" | "promo";

export interface ProductFilterCriteria {
  readonly query?: string;
  readonly categorySlug?: string;
  readonly brandName?: string;
  readonly onlyPromo?: boolean;
  readonly sortBy?: ProductSortOption;
}

/**
 * OOP Domain Model wrapping a CatalogProduct with computed storefront helpers.
 */
export class ProductModel {
  constructor(public readonly data: CatalogProduct) {}

  get price(): PriceDisplay {
    return PricingService.calculateDisplay(this.data.basePrice, this.data.promoPrice);
  }

  get coverImage(): string {
    return this.data.images[0] ?? "";
  }

  get totalStock(): number {
    return this.data.variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
  }

  get firstAvailableVariant(): CatalogVariant {
    return this.data.variants.find((v) => v.stock > 0) ?? this.data.variants[0];
  }

  get isOutfit(): boolean {
    return (
      this.data.category.slug === "men-outfit" ||
      this.data.category.slug === "women-outfit"
    );
  }

  isLowStock(threshold = 5): boolean {
    return this.totalStock > 0 && this.totalStock <= threshold;
  }

  matchesFilter(criteria: ProductFilterCriteria): boolean {
    const q = criteria.query?.trim().toLowerCase() ?? "";
    const matchesCategory =
      !criteria.categorySlug ||
      criteria.categorySlug === "all" ||
      this.data.category.slug === criteria.categorySlug;
    const matchesBrand =
      !criteria.brandName ||
      criteria.brandName === "all" ||
      this.data.brand.name === criteria.brandName;
    const matchesPromo = !criteria.onlyPromo || this.price.hasDiscount;
    const matchesQuery =
      !q ||
      this.data.name.toLowerCase().includes(q) ||
      this.data.brand.name.toLowerCase().includes(q) ||
      this.data.category.name.toLowerCase().includes(q);

    return matchesCategory && matchesBrand && matchesPromo && matchesQuery;
  }
}

/**
 * OOP Repository for querying, filtering, and sorting catalog products & categories.
 */
export class CatalogRepository {
  private readonly models: readonly ProductModel[];

  constructor(
    products: readonly CatalogProduct[],
    public readonly categories: readonly CatalogCategory[]
  ) {
    this.models = products.map((p) => new ProductModel(p));
  }

  getAll(): readonly ProductModel[] {
    return this.models;
  }

  findBySlug(slug: string): ProductModel | undefined {
    return this.models.find((m) => m.data.slug === slug);
  }

  findVariant(variantId: string): { product: ProductModel; variant: CatalogVariant } | undefined {
    for (const product of this.models) {
      const variant = product.data.variants.find((v) => v.id === variantId);
      if (variant) return { product, variant };
    }
    return undefined;
  }

  getBrands(): readonly string[] {
    return Array.from(new Set(this.models.map((m) => m.data.brand.name)));
  }

  getCategoryCounts(): Readonly<Record<string, number>> {
    return this.models.reduce<Record<string, number>>((acc, m) => {
      const slug = m.data.category.slug;
      return { ...acc, [slug]: (acc[slug] ?? 0) + 1 };
    }, {});
  }

  filterAndSort(criteria: ProductFilterCriteria): readonly CatalogProduct[] {
    const filtered = this.models.filter((m) => m.matchesFilter(criteria));
    const sortBy = criteria.sortBy ?? "latest";

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === "price-asc") return a.price.effectivePrice - b.price.effectivePrice;
      if (sortBy === "price-desc") return b.price.effectivePrice - a.price.effectivePrice;
      if (sortBy === "promo") return b.price.discountPercent - a.price.discountPercent;
      return 0;
    });

    return sorted.map((m) => m.data);
  }
}
