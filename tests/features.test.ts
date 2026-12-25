import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";
import {
  createUserSessionToken,
  verifyUserSessionToken,
} from "../src/lib/auth/user-session";
import { SearchEngine } from "../src/lib/search/search-engine";
import { SmartRecommender } from "../src/lib/recommendation/recommender";
import { INITIAL_PRODUCTS } from "../src/lib/catalog/catalog-data";

describe("Auth & User Session", () => {
  it("hashes and verifies passwords safely with scrypt", () => {
    const hash = hashPassword("SecretPass123!");
    expect(verifyPassword("SecretPass123!", hash)).toBe(true);
    expect(verifyPassword("WrongPass!", hash)).toBe(false);
    expect(verifyPassword("SecretPass123!", "malformed")).toBe(false);
  });

  it("creates and verifies signed user session tokens", () => {
    const token = createUserSessionToken("user-uuid-123");
    expect(verifyUserSessionToken(token)).toEqual({ userId: "user-uuid-123" });
    expect(verifyUserSessionToken(`${token}tampered`)).toBeNull();
    expect(verifyUserSessionToken(null)).toBeNull();
  });
});

describe("Search Engine", () => {
  it("finds products using synonyms and typo tolerance", () => {
    const synonymHits = SearchEngine.search(INITIAL_PRODUCTS, "parfum");
    expect(synonymHits.length).toBeGreaterThan(0);
    expect(
      synonymHits.some((h) => h.product.category.slug === "parfume")
    ).toBe(true);

    const promoHits = SearchEngine.search(INITIAL_PRODUCTS, "diskon");
    expect(promoHits.length).toBeGreaterThan(0);
  });
});

describe("Smart Recommendation Engine", () => {
  it("prioritizes user preferred category, size, and budget", () => {
    const recs = SmartRecommender.recommend(INITIAL_PRODUCTS, {
      userPreferences: {
        preferredCategories: ["parfume"],
        maxBudget: 300000,
      },
      limit: 2,
    });

    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].product.category.slug).toBe("parfume");
    expect(recs[0].reason).toContain("Kategori favorit");
  });

  it("excludes current product when recommending similar items", () => {
    const current = INITIAL_PRODUCTS[0];
    const recs = SmartRecommender.recommend(INITIAL_PRODUCTS, {
      currentProduct: current,
      limit: 4,
    });

    expect(recs.some((r) => r.product.id === current.id)).toBe(false);
  });
});
