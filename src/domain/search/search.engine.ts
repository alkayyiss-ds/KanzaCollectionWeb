import { CatalogProduct } from "@/data/catalog.data";
import { PricingService } from "@/domain/pricing/pricing.service";

export interface SearchHit {
  readonly product: CatalogProduct;
  readonly score: number;
  readonly matchedFields: readonly string[];
}

const SYNONYMS: Record<string, readonly string[]> = {
  gamis: ["dress", "syari", "abaya", "muslim", "tunik"],
  dress: ["gamis", "syari", "outfit"],
  parfum: ["parfume", "wangi", "edp", "fragrance", "extrait"],
  parfume: ["parfum", "wangi", "edp", "fragrance"],
  tas: ["bag", "tote", "sling", "handbag", "clutch"],
  bag: ["tas", "tote", "sling"],
  hijab: ["kerudung", "scarf", "pashmina", "khimar"],
  kerudung: ["hijab", "scarf", "pashmina"],
  kemeja: ["shirt", "blouse", "atasan"],
  promo: ["diskon", "hemat", "sale", "murah"],
  diskon: ["promo", "hemat", "sale"],
};

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (__, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function expandTokens(tokens: readonly string[]): string[] {
  const expanded = new Set<string>(tokens);
  for (const t of tokens) {
    const syns = SYNONYMS[t];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

/**
 * In-memory fuzzy & synonym-aware Search Engine for Kanza Collection catalog.
 */
export class SearchEngine {
  static search(
    products: readonly CatalogProduct[],
    rawQuery: string,
    limit = 24
  ): SearchHit[] {
    const normalizedQuery = normalizeText(rawQuery);
    if (!normalizedQuery) {
      return products.slice(0, limit).map((product) => ({
        product,
        score: 1,
        matchedFields: [],
      }));
    }

    const baseTokens = normalizedQuery.split(" ").filter((t) => t.length >= 2);
    const expandedTokens = expandTokens(baseTokens);

    const hits: SearchHit[] = [];

    for (const product of products) {
      const nameNorm = normalizeText(product.name);
      const brandNorm = normalizeText(product.brand.name);
      const catNorm = normalizeText(product.category.name);
      const descNorm = normalizeText(product.description);
      const sizesNorm = product.variants.map((v) => v.size.toLowerCase());
      const skusNorm = product.variants.map((v) => v.sku.toLowerCase());

      let score = 0;
      const matchedFields = new Set<string>();

      // Full phrase bonus
      if (nameNorm.includes(normalizedQuery)) {
        score += 60;
        matchedFields.add("name");
      }

      const nameWords = nameNorm.split(" ");

      for (const token of expandedTokens) {
        const isOriginal = baseTokens.includes(token);
        const weight = isOriginal ? 1 : 0.55;

        if (nameNorm.includes(token)) {
          score += 30 * weight;
          matchedFields.add("name");
        } else if (
          token.length >= 4 &&
          nameWords.some((w) => w.length >= 4 && levenshtein(w, token) <= 1)
        ) {
          // Typo tolerance on product name
          score += 18 * weight;
          matchedFields.add("name");
        }

        if (brandNorm.includes(token)) {
          score += 20 * weight;
          matchedFields.add("brand");
        }

        if (catNorm.includes(token)) {
          score += 18 * weight;
          matchedFields.add("category");
        }

        if (descNorm.includes(token)) {
          score += 8 * weight;
          matchedFields.add("description");
        }

        if (sizesNorm.some((s) => s === token) || skusNorm.some((s) => s.includes(token))) {
          score += 15 * weight;
          matchedFields.add("variant");
        }
      }

      // Promo keyword boost
      const priceInfo = PricingService.calculateDisplay(
        product.basePrice,
        product.promoPrice
      );
      if (
        priceInfo.hasDiscount &&
        baseTokens.some((t) => ["promo", "diskon", "hemat", "sale"].includes(t))
      ) {
        score += 25;
        matchedFields.add("promo");
      }

      if (score > 0) {
        const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
        if (totalStock > 0) score += 5;
        if (priceInfo.hasDiscount) score += 3;

        hits.push({
          product,
          score,
          matchedFields: Array.from(matchedFields),
        });
      }
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, limit);
  }
}
