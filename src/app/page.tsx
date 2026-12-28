import { catalogDb } from "@/backend/repositories/catalog.repository";
import { HomeClient } from "@/frontend/components/home/HomeClient";
import { getAuthenticatedUserId } from "@/security/auth";
import { prisma } from "@/backend/db/prisma";
import { UserPreferences } from "@/domain/recommendation/recommender";

export const dynamic = "force-dynamic";

interface HomePageProps {
  readonly searchParams: Promise<{ category?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const userId = await getAuthenticatedUserId();

  const [{ category }, products, categories, userRow] = await Promise.all([
    searchParams,
    catalogDb.getPublishedProducts(),
    catalogDb.getCategories(),
    userId
      ? prisma.user
          .findUnique({
            where: { id: userId },
            select: { name: true, preferences: true },
          })
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const userPreferences =
    userRow?.preferences && typeof userRow.preferences === "object"
      ? (userRow.preferences as UserPreferences)
      : undefined;

  return (
    <HomeClient
      key={category ?? "all"}
      products={products}
      categories={categories}
      initialCategory={category}
      userPreferences={userPreferences}
      userName={userRow?.name}
    />
  );
}
