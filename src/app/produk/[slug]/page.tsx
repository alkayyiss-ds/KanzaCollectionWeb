import { notFound } from "next/navigation";
import { catalogDb } from "@/backend/repositories/catalog.repository";
import { SmartRecommender } from "@/domain/recommendation/recommender";
import { getAuthenticatedUserId } from "@/security/auth";
import { ProductDetailClient } from "@/frontend/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const isLoggedIn = Boolean(await getAuthenticatedUserId());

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
