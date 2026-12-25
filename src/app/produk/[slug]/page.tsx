import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { catalogDb } from "@/lib/catalog/catalog-db";
import { SmartRecommender } from "@/lib/recommendation/recommender";
import { USER_SESSION_COOKIE, verifyUserSessionToken } from "@/lib/auth/user-session";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const isLoggedIn = Boolean(
    verifyUserSessionToken(cookieStore.get(USER_SESSION_COOKIE)?.value)
  );

  const [product, allProducts] = await Promise.all([
    catalogDb.findBySlug(slug),
    catalogDb.getPublishedProducts(),
  ]);

  if (!product) {
    notFound();
  }

  const relatedRecommendations = SmartRecommender.recommend(allProducts, {
    currentProduct: product,
    limit: 4,
  });

  return (
    <ProductDetailClient
      product={product}
      relatedRecommendations={relatedRecommendations}
      isLoggedIn={isLoggedIn}
    />
  );
}
