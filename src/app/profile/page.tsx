import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import {
  USER_SESSION_COOKIE,
  verifyUserSessionToken,
} from "@/lib/auth/user-session";
import { BottomNav } from "@/components/layout/BottomNav";
import { MobilePageHeader } from "@/components/layout/MobilePageHeader";
import { ProfileClient, ProfileData } from "@/components/profile/ProfileClient";
import { UserPreferences } from "@/lib/recommendation/recommender";

export const dynamic = "force-dynamic";

interface ProfilePageProps {
  readonly searchParams: Promise<{ verified?: string }>;
}

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  const { verified } = await searchParams;
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_SESSION_COOKIE)?.value;
  const session = verifyUserSessionToken(token);

  if (!session) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      bio: true,
      avatarColor: true,
      preferences: true,
      addresses: {
        orderBy: { isDefault: "desc" },
        take: 1,
      },
    },
  });

  if (!user) {
    redirect("/login");
  }

  const defaultAddr = user.addresses[0];
  const prefs = (user.preferences ?? {}) as UserPreferences;

  const initialProfile: ProfileData = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? "",
    bio: user.bio ?? "",
    avatarColor: user.avatarColor ?? "#24354F",
    fullAddress: defaultAddr?.fullAddress ?? "",
    city: defaultAddr?.city ?? "Jakarta",
    province: defaultAddr?.province ?? "DKI Jakarta",
    postalCode: defaultAddr?.postalCode ?? "10110",
    preferredCategories: prefs.preferredCategories ?? [],
    preferredSize: prefs.preferredSize ?? "",
    maxBudget: prefs.maxBudget ?? 0,
    needsOnboarding: !user.phone || !defaultAddr,
  };

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Profil Saya" />

      <div className="mx-auto max-w-3xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8">
        <ProfileClient
          initialProfile={initialProfile}
          justVerified={verified === "1"}
        />
      </div>

      <BottomNav />
    </div>
  );
}
