import { redirect } from "next/navigation";
import { prisma } from "@/backend/db/prisma";
import { OrderService } from "@/backend/services/order.service";
import { getAuthenticatedUserId } from "@/security/auth";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";
import { ProfileClient, ProfileData } from "@/frontend/components/profile/ProfileClient";
import { UserPreferences } from "@/domain/recommendation/recommender";

export const dynamic = "force-dynamic";

interface ProfilePageProps {
  readonly searchParams: Promise<{ verified?: string }>;
}

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  const { verified } = await searchParams;
  const userId = await getAuthenticatedUserId();

  if (!userId) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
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

  const userOrders = await OrderService.listUserOrders(userId).catch(() => []);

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
    city: defaultAddr?.city ?? "Kota Jakarta Pusat",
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

      <div className="mx-auto max-w-7xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8">
        <ProfileClient
          initialProfile={initialProfile}
          justVerified={verified === "1"}
          userOrders={userOrders}
        />
      </div>

      <BottomNav />
    </div>
  );
}
