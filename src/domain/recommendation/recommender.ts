import { CatalogProduct } from "@/data/catalog.data";
import { PricingService } from "@/domain/pricing/pricing.service";

export interface UserPreferences {
  readonly preferredCategories?: readonly string[];
  readonly preferredSize?: string;
  readonly maxBudget?: number;
}

export interface RecommendationContext {
  readonly userPreferences?: UserPreferences;
  readonly wishlistIds?: readonly string[];
  readonly cartProductIds?: readonly string[];
  readonly currentProduct?: CatalogProduct;
  readonly excludeIds?: readonly string[];
  readonly limit?: number;
}

export interface RecommendedProduct {
  readonly product: CatalogProduct;
  readonly score: number;
  readonly reason: string;
}

/**
 * Smart multi-signal Recommendation Engine tailored to user needs,
 * preferences (category, size, budget), wishlist/cart behavior, and active promos.
 */
export class SmartRecommender {
  static recommend(
    products: readonly CatalogProduct[],
    context: RecommendationContext = {}
  ): RecommendedProduct[] {
    const {
      userPreferences,
      wishlistIds = [],
      cartProductIds = [],
      currentProduct,
      excludeIds = [],
      limit = 4,
    } = context;

    const excluded = new Set<string>(excludeIds);
    if (currentProduct) excluded.add(currentProduct.id);

    // Infer category & brand affinity from wishlist + cart
    const interestProducts = products.filter(
      (p) => wishlistIds.includes(p.id) || cartProductIds.includes(p.id)
    );
    const inferredCategories = new Set<string>(
      interestProducts.map((p) => p.category.slug)
    );
    const inferredBrands = new Set<string>(
      interestProducts.map((p) => p.brand.slug)
    );

    const preferredCategories = new Set<string>(
      userPreferences?.preferredCategories ?? []
    );
    const preferredSize = userPreferences?.preferredSize?.trim().toUpperCase();
    const maxBudget = userPreferences?.maxBudget ?? 0;

    const currentPrice = currentProduct
      ? PricingService.calculateDisplay(
          currentProduct.basePrice,
          currentProduct.promoPrice
        ).effectivePrice
      : 0;

    const scored: RecommendedProduct[] = [];

    for (const product of products) {
      if (excluded.has(product.id)) continue;

      const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
      if (totalStock <= 0) continue;

      const priceInfo = PricingService.calculateDisplay(
        product.basePrice,
        product.promoPrice
      );

      let score = 10; // Base score for in-stock items
      const reasons: string[] = [];

      // 1. User explicit category preference
      if (preferredCategories.has(product.category.slug)) {
        score += 35;
        reasons.push(`Kategori favorit (${product.category.name})`);
      }

      // 2. Behavioral category affinity (wishlist / cart)
      if (inferredCategories.has(product.category.slug)) {
        score += 22;
        if (reasons.length === 0) reasons.push("Sesuai minat belanjamu");
      }

      // 3. Similar to currently viewed product
      if (currentProduct) {
        if (product.category.slug === currentProduct.category.slug) {
          score += 28;
          reasons.push("Kategori serupa");
        }
        if (product.brand.slug === currentProduct.brand.slug) {
          score += 18;
          if (reasons.length === 0) reasons.push(`Koleksi ${product.brand.name}`);
        }
        if (
          currentPrice > 0 &&
          Math.abs(priceInfo.effectivePrice - currentPrice) <= currentPrice * 0.4
        ) {
          score += 12;
        }
      }

      // 4. Size availability match
      if (preferredSize) {
        const hasSize = product.variants.some(
          (v) => v.size.toUpperCase() === preferredSize && v.stock > 0
        );
        if (hasSize) {
          score += 24;
          reasons.push(`Tersedia ukuran ${preferredSize}`);
        }
      }

      // 5. Budget fit
      if (maxBudget > 0) {
        if (priceInfo.effectivePrice <= maxBudget) {
          score += 20;
          if (reasons.length === 0) reasons.push("Sesuai budget Anda");
        } else {
          score -= 15;
        }
      }

      // 6. Brand affinity from wishlist/cart
      if (inferredBrands.has(product.brand.slug)) {
        score += 10;
      }

      // 7. Discount attractiveness
      if (priceInfo.hasDiscount) {
        score += Math.min(20, Math.round(priceInfo.discountPercent / 2));
        if (reasons.length === 0) {
          reasons.push(`Hemat ${priceInfo.discountPercent}%`);
        }
      }

      scored.push({
        product,
        score,
        reason: reasons[0] ?? "Pilihan populer Kanza",
      });
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, limit);
  }
}
