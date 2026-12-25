import { cookies } from "next/headers";
import { prisma } from "@/lib/db/prisma";
import { BottomNav } from "@/components/layout/BottomNav";
import { MobilePageHeader } from "@/components/layout/MobilePageHeader";
import { OrdersClient, OrderView } from "@/components/orders/OrdersClient";
import {
  ORDER_SESSION_COOKIE,
  verifyOrderSessionToken,
} from "@/lib/security/order-session";
import {
  USER_SESSION_COOKIE,
  verifyUserSessionToken,
} from "@/lib/auth/user-session";
import { maskPhone } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

interface OrdersPageProps {
  readonly searchParams: Promise<{ created?: string }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const { created } = await searchParams;
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ORDER_SESSION_COOKIE)?.value;
  const authorizedOrderNumbers = verifyOrderSessionToken(sessionToken);
  const userSession = verifyUserSessionToken(
    cookieStore.get(USER_SESSION_COOKIE)?.value
  );

  let orderViews: OrderView[] = [];
  if (authorizedOrderNumbers.length > 0 || userSession) {
    try {
      const orConditions = [
        ...(authorizedOrderNumbers.length > 0
          ? [{ orderNumber: { in: authorizedOrderNumbers } }]
          : []),
        ...(userSession ? [{ userId: userSession.userId }] : []),
      ];
      const rows = await prisma.order.findMany({
        where: {
          OR: orConditions,
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { items: true },
      });
      orderViews = rows.map((r) => ({
        id: r.id,
        orderNumber: r.orderNumber,
        guestName: r.guestName,
        guestPhone: maskPhone(r.guestPhone),
        totalAmount: r.totalAmount,
        shippingCost: r.shippingCost,
        status: r.status,
        createdAtIso: r.createdAt.toISOString(),
        items: r.items.map((i) => ({
          id: i.id,
          productNameSnapshot: i.productNameSnapshot,
          variantSnapshot: i.variantSnapshot,
          priceAtPurchase: i.priceAtPurchase,
          quantity: i.quantity,
        })),
      }));
    } catch {
      orderViews = [];
    }
  }

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Lacak Pesanan" />

      <div className="mx-auto max-w-4xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8">
        <h1 className="hidden md:block text-2xl font-extrabold tracking-tight text-[#1A2233] mb-6">
          Lacak Pesanan
        </h1>
        <OrdersClient orders={orderViews} highlightedOrderNumber={created} />
      </div>

      <BottomNav />
    </div>
  );
}
