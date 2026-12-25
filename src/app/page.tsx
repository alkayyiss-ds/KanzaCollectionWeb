import { cookies } from "next/headers";
import { catalogDb } from "@/lib/catalog/catalog-db";
import { HomeClient } from "@/components/home/HomeClient";
import { USER_SESSION_COOKIE, verifyUserSessionToken } from "@/lib/auth/user-session";
import { prisma } from "@/lib/db/prisma";
import { UserPreferences } from "@/lib/recommendation/recommender";

export const dynamic = "force-dynamic";

interface HomePageProps {
  readonly searchParams: Promise<{ category?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_SESSION_COOKIE)?.value;
  const session = verifyUserSessionToken(token);

  const [{ category }, products, categories, userRow] = await Promise.all([
    searchParams,
    catalogDb.getPublishedProducts(),
    catalogDb.getCategories(),
    session
      ? prisma.user
          .findUnique({
            where: { id: session.userId },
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
