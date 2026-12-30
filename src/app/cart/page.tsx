import { MidtransClient } from "@/backend/integrations/midtrans.client";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";
import { CartClient } from "@/frontend/components/cart/CartClient";

export const dynamic = "force-dynamic";

export default function CartPage() {
  const midtrans = MidtransClient.getPublicClientConfig();

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Keranjang & Checkout" />

      <div className="mx-auto max-w-7xl px-4 md:px-6 md:pt-8 lg:px-8">
        <h1 className="hidden md:block text-2xl font-extrabold tracking-tight text-[#1A2233] mb-6">
          Keranjang &amp; Checkout
        </h1>
        <CartClient
          midtransClientKey={midtrans.clientKey}
          isMidtransProduction={midtrans.isProduction}
        />
      </div>

      <BottomNav />
    </div>
  );
}
