export const REVENUE_ELIGIBLE_STATUSES = new Set([
  "PAID",
  "PACKING",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
]);

export const ORDER_STATUS_META = {
  PENDING: { label: "Menunggu Pembayaran", tone: "amber" },
  PAID: { label: "Lunas (PAID)", tone: "emerald" },
  PACKING: { label: "Sedang Dikemas", tone: "orange" },
  SHIPPED: { label: "Dalam Pengiriman", tone: "sky" },
  DELIVERED: { label: "Paket Tiba", tone: "teal" },
  COMPLETED: { label: "Selesai", tone: "emerald" },
  CANCELLED: { label: "Dibatalkan", tone: "rose" },
  REFUNDED: { label: "Dana Dikembalikan", tone: "gray" },
};

export const DEFAULT_TRACKING_TITLES = {
  PENDING: "Menunggu Pembayaran",
  PAID: "Pembayaran Terverifikasi",
  PACKING: "Sedang Dikemas",
  SHIPPED: "Paket Dikirim",
  DELIVERED: "Paket Tiba di Tujuan",
  COMPLETED: "Pesanan Selesai",
  CANCELLED: "Pesanan Dibatalkan",
  REFUNDED: "Dana Dikembalikan",
};

export function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactRupiah(amount) {
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toFixed(1).replace(".", ",")}M`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace(".", ",")}Jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)}Rb`;
  }
  return `Rp ${amount}`;
}

export function computeEffectivePrice(basePrice, promoPrice) {
  if (
    typeof promoPrice === "number" &&
    promoPrice > 0 &&
    promoPrice < basePrice
  ) {
    return promoPrice;
  }
  return basePrice;
}

/**
 * @param {{
 *   status: string;
 *   trackingNumber?: string;
 *   title?: string;
 *   description?: string;
 *   location?: string;
 *   existingTrackingNumber?: string | null;
 * }} params
 */
export function buildTrackingEventPayload({
  status,
  trackingNumber = "",
  title = "",
  description = "",
  location = "",
  existingTrackingNumber = null,
}) {
  const cleanTracking =
    (typeof trackingNumber === "string" ? trackingNumber.trim() : "") ||
    existingTrackingNumber ||
    null;

  const defaultDescriptions = {
    PENDING: "Pesanan menunggu pembayaran dari pelanggan.",
    PAID: "Pembayaran telah diterima dan diverifikasi.",
    PACKING: "Pesanan sedang dikemas oleh tim Kanza Collection.",
    SHIPPED: cleanTracking
      ? `Paket diserahkan ke kurir dengan nomor resi ${cleanTracking}.`
      : "Paket telah diserahkan ke jasa ekspedisi.",
    DELIVERED: "Paket telah diterima di alamat tujuan.",
    COMPLETED: "Transaksi pesanan telah selesai.",
    CANCELLED: "Pesanan dibatalkan oleh admin.",
    REFUNDED: "Pembayaran pesanan telah direfund.",
  };

  return {
    status,
    trackingNumber: cleanTracking,
    title:
      (typeof title === "string" ? title.trim() : "") ||
      DEFAULT_TRACKING_TITLES[status] ||
      status,
    description:
      (typeof description === "string" ? description.trim() : "") ||
      defaultDescriptions[status] ||
      "Status pesanan diperbarui.",
    location:
      (typeof location === "string" ? location.trim() : "") || "Kab. Situbondo",
  };
}

export function computeAdminSnapshot({
  orders,
  users,
  products,
  nowMs = Date.now(),
}) {
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = new Date(nowMs - thirtyDaysMs);
  const sixtyDaysAgo = new Date(nowMs - 2 * thirtyDaysMs);

  let totalRevenue = 0;
  let recent30dRevenue = 0;
  let prev30dRevenue = 0;
  let paidOrdersCount = 0;
  let totalUnitsSold = 0;

  const categoryMap = new Map();
  const productSalesMap = new Map();
  const userSpendMap = new Map();
  const dailyMap = new Map();

  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(nowMs - i * 24 * 60 * 60 * 1000);
    const dateKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    });
    dailyMap.set(dateKey, { label, revenue: 0, orders: 0 });
  }

  for (const order of orders) {
    const isPaid = REVENUE_ELIGIBLE_STATUSES.has(order.status);
    const createdAt =
      order.createdAt instanceof Date
        ? order.createdAt
        : new Date(order.createdAt);

    if (order.userId) {
      const prev = userSpendMap.get(order.userId) ?? { orders: 0, spent: 0 };
      userSpendMap.set(order.userId, {
        orders: prev.orders + 1,
        spent: prev.spent + (isPaid ? order.totalAmount : 0),
      });
    }

    const dayKey = createdAt.toISOString().slice(0, 10);
    const dayBucket = dailyMap.get(dayKey);
    if (dayBucket) {
      dayBucket.orders += 1;
      if (isPaid) dayBucket.revenue += order.totalAmount;
    }

    if (!isPaid) continue;

    paidOrdersCount += 1;
    totalRevenue += order.totalAmount;
    if (createdAt >= thirtyDaysAgo) {
      recent30dRevenue += order.totalAmount;
    } else if (createdAt >= sixtyDaysAgo) {
      prev30dRevenue += order.totalAmount;
    }

    for (const item of order.items ?? []) {
      totalUnitsSold += item.quantity;
      const itemRevenue = item.priceAtPurchase * item.quantity;
      const prod = item.variant?.product;
      const catName = prod?.category?.name ?? "Lainnya";

      const catEntry = categoryMap.get(catName) ?? { revenue: 0, units: 0 };
      catEntry.revenue += itemRevenue;
      catEntry.units += item.quantity;
      categoryMap.set(catName, catEntry);

      if (prod) {
        const prodEntry = productSalesMap.get(prod.id) ?? {
          units: 0,
          revenue: 0,
          name: prod.name,
          categoryName: catName,
          imageUrl: prod.images?.[0]?.cdnUrl ?? "/sample-product/product-04.jpeg",
        };
        prodEntry.units += item.quantity;
        prodEntry.revenue += itemRevenue;
        productSalesMap.set(prod.id, prodEntry);
      }
    }
  }

  const revenueGrowthPct =
    prev30dRevenue > 0
      ? Math.round(((recent30dRevenue - prev30dRevenue) / prev30dRevenue) * 1000) /
        10
      : recent30dRevenue > 0
      ? 100
      : 0;

  const totalCategoryRevenue = Array.from(categoryMap.values()).reduce(
    (sum, c) => sum + c.revenue,
    0
  );

  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([categoryName, val]) => ({
      categoryName,
      revenue: val.revenue,
      units: val.units,
      percent:
        totalCategoryRevenue > 0
          ? Math.round((val.revenue / totalCategoryRevenue) * 100)
          : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const stockByProductId = new Map();
  for (const p of products) {
    stockByProductId.set(
      p.id,
      (p.variants ?? []).reduce((sum, v) => sum + v.stock, 0)
    );
  }

  const topProducts = Array.from(productSalesMap.entries())
    .map(([id, val]) => ({
      id,
      name: val.name,
      categoryName: val.categoryName,
      imageUrl: val.imageUrl,
      unitsSold: val.units,
      revenue: val.revenue,
      totalStock: stockByProductId.get(id) ?? 0,
    }))
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 6);

  const locationMap = new Map();
  for (const u of users) {
    const prov = u.addresses?.[0]?.province || "Belum Diisi";
    const entry = locationMap.get(prov) ?? { customers: new Set(), orders: 0 };
    entry.customers.add(u.id);
    locationMap.set(prov, entry);
  }
  for (const o of orders) {
    const snap = o.shippingSnapshot ?? {};
    const prov = snap.province || "Lainnya";
    const entry = locationMap.get(prov) ?? { customers: new Set(), orders: 0 };
    entry.orders += 1;
    locationMap.set(prov, entry);
  }

  const locationBreakdown = Array.from(locationMap.entries())
    .map(([province, val]) => ({
      province,
      customers: val.customers.size,
      orders: val.orders,
    }))
    .sort((a, b) => b.customers + b.orders - (a.customers + a.orders))
    .slice(0, 6);

  const newCustomers30d = users.filter((u) => {
    const createdAt =
      u.createdAt instanceof Date ? u.createdAt : new Date(u.createdAt);
    return createdAt >= thirtyDaysAgo;
  }).length;

  return {
    kpis: {
      totalRevenue,
      revenueGrowthPct,
      totalOrders: orders.length,
      paidOrdersCount,
      totalCustomers: users.length,
      newCustomers30d,
      totalUnitsSold,
      conversionRate:
        orders.length > 0
          ? Math.round((paidOrdersCount / orders.length) * 1000) / 10
          : 0,
    },
    revenueSeries: Array.from(dailyMap.entries()).map(([dateKey, v]) => ({
      dateKey,
      ...v,
    })),
    categoryBreakdown,
    topProducts,
    locationBreakdown,
    orders: orders.map((o) => {
      const snap = o.shippingSnapshot ?? {};
      const createdAt =
        o.createdAt instanceof Date ? o.createdAt : new Date(o.createdAt);
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.guestName,
        customerEmail: o.user?.email ?? o.guestEmail ?? "-",
        customerPhone: o.guestPhone,
        totalAmount: o.totalAmount,
        shippingCost: o.shippingCost,
        courierCode: o.courierCode,
        status: o.status,
        trackingNumber: o.trackingNumber ?? null,
        shippingAddress: snap.address ?? "-",
        city: snap.city ?? "-",
        province: snap.province ?? "-",
        createdAtIso: createdAt.toISOString(),
        items: (o.items ?? []).map((i) => ({
          id: i.id,
          productName: i.productNameSnapshot,
          variant: i.variantSnapshot,
          quantity: i.quantity,
          priceAtPurchase: i.priceAtPurchase,
        })),
        trackingEvents: (o.trackingEvents ?? []).map((ev) => {
          const evTime =
            ev.createdAt instanceof Date
              ? ev.createdAt
              : new Date(ev.createdAt);
          return {
            id: ev.id,
            status: ev.status,
            title: ev.title,
            description: ev.description,
            location: ev.location ?? null,
            createdAtIso: evTime.toISOString(),
          };
        }),
      };
    }),
    customers: users.map((u) => {
      const stats = userSpendMap.get(u.id) ?? { orders: 0, spent: 0 };
      const createdAt =
        u.createdAt instanceof Date ? u.createdAt : new Date(u.createdAt);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone ?? null,
        verified: Boolean(u.emailVerifiedAt),
        city: u.addresses?.[0]?.city ?? "-",
        province: u.addresses?.[0]?.province ?? "-",
        totalOrders: stats.orders,
        totalSpent: stats.spent,
        createdAtIso: createdAt.toISOString(),
      };
    }),
    inventory: products.map((p) => ({
      id: p.id,
      productCode: p.productCode,
      slug: p.slug,
      name: p.name,
      brandName: p.brand?.name ?? "-",
      categoryName: p.category?.name ?? "-",
      effectivePrice: computeEffectivePrice(p.basePrice, p.promoPrice),
      totalStock: (p.variants ?? []).reduce((sum, v) => sum + v.stock, 0),
      unitsSold: productSalesMap.get(p.id)?.units ?? 0,
      status: p.status,
      imageUrl: p.images?.[0]?.cdnUrl ?? "/sample-product/product-04.jpeg",
    })),
  };
}

export function isAllowedLoopbackHost(hostHeader, port) {
  if (typeof hostHeader !== "string") return false;
  const normalized = hostHeader.trim().toLowerCase();
  return (
    normalized === `127.0.0.1:${port}` || normalized === `localhost:${port}`
  );
}

export function isAllowedLocalOrigin(originHeader, port) {
  if (!originHeader) return true; // Non-CORS local tool request or same-site without Origin
  try {
    const parsed = new URL(originHeader);
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost") &&
      String(parsed.port) === String(port)
    );
  } catch {
    return false;
  }
}
