import { catalogDb } from "@/backend/repositories/catalog.repository";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";
import { WishlistClient } from "@/frontend/components/wishlist/WishlistClient";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const products = await catalogDb.getPublishedProducts();

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Favorites" />

      <div className="mx-auto max-w-7xl px-4 md:px-6 md:pt-8 lg:px-8">
        <h1 className="hidden md:block text-2xl font-extrabold tracking-tight text-[#1A2233] mb-6">
          Favorites Saya
        </h1>
        <WishlistClient products={products} />
      </div>

      <BottomNav />
    </div>
  );
}
