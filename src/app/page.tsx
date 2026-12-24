import { catalogDb } from "@/lib/catalog/catalog-db";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

interface HomePageProps {
  readonly searchParams: Promise<{ category?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [{ category }, products, categories] = await Promise.all([
    searchParams,
    catalogDb.getPublishedProducts(),
    catalogDb.getCategories(),
  ]);

  return (
    <HomeClient
      key={category ?? "all"}
      products={products}
      categories={categories}
      initialCategory={category}
    />
  );
}
