import { NextRequest, NextResponse } from "next/server";
import { catalogDb } from "@/lib/catalog/catalog-db";
import { SearchEngine } from "@/lib/search/search-engine";
import { SmartRecommender, UserPreferences } from "@/lib/recommendation/recommender";
import { USER_SESSION_COOKIE, verifyUserSessionToken } from "@/lib/auth/user-session";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim().slice(0, 120) ?? "";
  const category = request.nextUrl.searchParams.get("category")?.trim() ?? "";

  const allProducts = await catalogDb.getPublishedProducts();
  const filteredPool = category
    ? allProducts.filter((p) => p.category.slug === category)
    : allProducts;

  const hits = SearchEngine.search(filteredPool, q, 12);

  let userPreferences: UserPreferences | undefined;
  const token = request.cookies.get(USER_SESSION_COOKIE)?.value;
  const session = verifyUserSessionToken(token);
  if (session) {
    const user = await prisma.user
      .findUnique({
        where: { id: session.userId },
        select: { preferences: true },
      })
      .catch(() => null);
    if (user?.preferences && typeof user.preferences === "object") {
      userPreferences = user.preferences as UserPreferences;
    }
  }

  const recommendations = SmartRecommender.recommend(allProducts, {
    userPreferences,
    excludeIds: hits.slice(0, 4).map((h) => h.product.id),
    limit: 4,
  });

  return NextResponse.json({
    query: q,
    results: hits.map((h) => ({
      id: h.product.id,
      slug: h.product.slug,
      name: h.product.name,
      brandName: h.product.brand.name,
      categoryName: h.product.category.name,
      basePrice: h.product.basePrice,
      promoPrice: h.product.promoPrice,
      imageUrl: h.product.images[0] ?? "",
      matchedFields: h.matchedFields,
    })),
    recommendations: recommendations.map((r) => ({
      id: r.product.id,
      slug: r.product.slug,
      name: r.product.name,
      brandName: r.product.brand.name,
      categoryName: r.product.category.name,
      basePrice: r.product.basePrice,
      promoPrice: r.product.promoPrice,
      imageUrl: r.product.images[0] ?? "",
      reason: r.reason,
    })),
  });
}
