import { MidtransClient } from "@/backend/integrations/midtrans.client";
import { OrderService } from "@/backend/services/order.service";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";
import { OrdersClient, OrderView } from "@/frontend/components/orders/OrdersClient";
import { getAuthenticatedUserId } from "@/security/auth";

export const dynamic = "force-dynamic";

interface OrdersPageProps {
  readonly searchParams: Promise<{ created?: string }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const { created } = await searchParams;
  const userId = await getAuthenticatedUserId();
  const allowDemoPayment =
    process.env.ALLOW_DEMO_PAYMENT === "true" ||
    process.env.NODE_ENV !== "production";

  const midtrans = MidtransClient.getPublicClientConfig();

  let orderViews: OrderView[] = [];
  try {
    orderViews = await OrderService.listUserOrders(userId);
  } catch {
    orderViews = [];
  }

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Lacak Pesanan" />

      <div className="mx-auto max-w-4xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8">
        <h1 className="hidden md:block text-2xl font-extrabold tracking-tight text-[#1A2233] mb-6">
          Lacak Pesanan
        </h1>
        <OrdersClient
          orders={orderViews}
          highlightedOrderNumber={created}
          allowDemoPayment={allowDemoPayment}
          midtransClientKey={midtrans.clientKey}
          isMidtransProduction={midtrans.isProduction}
        />
      </div>

      <BottomNav />
    </div>
  );
}
