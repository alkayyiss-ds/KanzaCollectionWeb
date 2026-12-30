import { describe, expect, it } from "vitest";
import {
  buildTrackingEventPayload,
  computeAdminSnapshot,
  formatCompactRupiah,
  isAllowedLocalOrigin,
  isAllowedLoopbackHost,
} from "../local-admin/admin-analytics.mjs";
import { getOrderStatusPresentation } from "../src/frontend/components/orders/OrderTrackingTimeline";

describe("Local Admin Security Guards", () => {
  it("allows only localhost or 127.0.0.1 hosts on the configured port", () => {
    expect(isAllowedLoopbackHost("127.0.0.1:4100", 4100)).toBe(true);
    expect(isAllowedLoopbackHost("localhost:4100", 4100)).toBe(true);
    expect(isAllowedLoopbackHost("evil.com:4100", 4100)).toBe(false);
    expect(isAllowedLoopbackHost("192.168.1.10:4100", 4100)).toBe(false);
    expect(isAllowedLoopbackHost(undefined, 4100)).toBe(false);
  });

  it("blocks cross-origin mutation requests", () => {
    expect(isAllowedLocalOrigin("http://127.0.0.1:4100", 4100)).toBe(true);
    expect(isAllowedLocalOrigin("http://localhost:4100", 4100)).toBe(true);
    expect(isAllowedLocalOrigin("https://kanzacollection.vercel.app", 4100)).toBe(
      false
    );
    expect(isAllowedLocalOrigin("http://127.0.0.1:3000", 4100)).toBe(false);
  });
});

describe("Local Admin Analytics & Tracking", () => {
  it("aggregates revenue, orders, customers, products sold, and locations accurately", () => {
    const now = new Date("2026-12-30T10:00:00Z").getTime();
    const snapshot = computeAdminSnapshot({
      nowMs: now,
      users: [
        {
          id: "u1",
          name: "Aisyah",
          email: "aisyah@gmail.com",
          phone: "08123456789",
          emailVerifiedAt: new Date("2026-12-20T00:00:00Z"),
          createdAt: new Date("2026-12-20T00:00:00Z"),
          addresses: [{ city: "Kab. Situbondo", province: "Jawa Timur" }],
        },
        {
          id: "u2",
          name: "Budi",
          email: "budi@gmail.com",
          phone: null,
          emailVerifiedAt: null,
          createdAt: new Date("2026-10-01T00:00:00Z"),
          addresses: [],
        },
      ],
      products: [
        {
          id: "p1",
          productCode: "KZ-001",
          slug: "gamis-noura",
          name: "Gamis Noura",
          basePrice: 280000,
          promoPrice: 249000,
          status: "PUBLISHED",
          brand: { name: "Kanza" },
          category: { name: "Women Outfit" },
          images: [{ cdnUrl: "/sample-product/product-04.jpeg" }],
          variants: [{ stock: 5 }, { stock: 4 }],
        },
      ],
      orders: [
        {
          id: "o1",
          orderNumber: "ORD-001",
          userId: "u1",
          guestName: "Aisyah",
          guestEmail: "aisyah@gmail.com",
          guestPhone: "08123456789",
          totalAmount: 267000,
          shippingCost: 18000,
          courierCode: "jne_reg",
          status: "SHIPPED",
          trackingNumber: "JNE-SBD-101",
          shippingSnapshot: {
            address: "Jl Anggrek",
            city: "Kab. Situbondo",
            province: "Jawa Timur",
          },
          createdAt: new Date("2026-12-29T08:00:00Z"),
          user: { id: "u1", email: "aisyah@gmail.com", name: "Aisyah" },
          trackingEvents: [],
          items: [
            {
              id: "i1",
              productNameSnapshot: "Gamis Noura",
              variantSnapshot: "Size M",
              priceAtPurchase: 249000,
              quantity: 1,
              variant: {
                product: {
                  id: "p1",
                  name: "Gamis Noura",
                  category: { name: "Women Outfit" },
                  images: [{ cdnUrl: "/sample-product/product-04.jpeg" }],
                },
              },
            },
          ],
        },
      ],
    });

    expect(snapshot.kpis.totalRevenue).toBe(267000);
    expect(snapshot.kpis.totalOrders).toBe(1);
    expect(snapshot.kpis.paidOrdersCount).toBe(1);
    expect(snapshot.kpis.totalCustomers).toBe(2);
    expect(snapshot.kpis.newCustomers30d).toBe(1);
    expect(snapshot.kpis.totalUnitsSold).toBe(1);
    expect(snapshot.topProducts[0]?.totalStock).toBe(9);
    expect(snapshot.categoryBreakdown[0]?.categoryName).toBe("Women Outfit");
    expect(snapshot.locationBreakdown[0]?.province).toBe("Jawa Timur");
  });

  it("builds tracking checkpoint defaults and preserves existing tracking numbers", () => {
    const meta = buildTrackingEventPayload({
      status: "SHIPPED",
      trackingNumber: "JNE-SBD-999",
      existingTrackingNumber: null,
    });
    expect(meta.title).toBe("Paket Dikirim");
    expect(meta.description).toContain("JNE-SBD-999");
    expect(meta.location).toBe("Kab. Situbondo");

    const nextStage = buildTrackingEventPayload({
      status: "DELIVERED",
      trackingNumber: "",
      existingTrackingNumber: "JNE-SBD-999",
    });
    expect(nextStage.trackingNumber).toBe("JNE-SBD-999");
  });

  it("formats compact Rupiah and maps buyer tracking status badges accurately", () => {
    expect(formatCompactRupiah(0)).toBe("Rp 0");
    expect(formatCompactRupiah(250_000)).toBe("Rp 250Rb");
    expect(formatCompactRupiah(12_500_000)).toBe("Rp 12,5Jt");
    expect(getOrderStatusPresentation("SHIPPED").label).toBe(
      "Dalam Pengiriman"
    );
    expect(getOrderStatusPresentation("CANCELLED").isTerminalNegative).toBe(
      true
    );
  });
});
