import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  buildTrackingEventPayload,
  computeAdminSnapshot,
} from "./admin-analytics.mjs";

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error(
    "[local-admin] DATABASE_URL tidak ditemukan di .env. Pastikan DATABASE_URL terisi sebelum menjalankan dashboard admin lokal."
  );
  process.exit(1);
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

export async function getDashboardSnapshot() {
  const [orders, users, products] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, email: true, name: true } },
        trackingEvents: { orderBy: { createdAt: "asc" } },
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    category: true,
                    images: { orderBy: { sortOrder: "asc" }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emailVerifiedAt: true,
        createdAt: true,
        addresses: {
          orderBy: { isDefault: "desc" },
          take: 1,
        },
      },
    }),
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        brand: true,
        category: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: true,
      },
    }),
  ]);

  return computeAdminSnapshot({ orders, users, products });
}

export async function updateOrderTracking({
  orderNumber,
  status,
  trackingNumber,
  title,
  description,
  location,
}) {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
  });
  if (!order) {
    return null;
  }

  const eventMeta = buildTrackingEventPayload({
    status,
    trackingNumber,
    title,
    description,
    location,
    existingTrackingNumber: order.trackingNumber,
  });

  return prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: eventMeta.status,
        ...(eventMeta.trackingNumber
          ? { trackingNumber: eventMeta.trackingNumber }
          : {}),
      },
    });

    const event = await tx.orderTrackingEvent.create({
      data: {
        orderId: order.id,
        status: eventMeta.status,
        title: eventMeta.title,
        description: eventMeta.description,
        location: eventMeta.location,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: null,
        action: "LOCAL_ADMIN_UPDATE_TRACKING",
        entity: "Order",
        entityId: order.id,
        metadata: {
          orderNumber: order.orderNumber,
          previousStatus: order.status,
          nextStatus: eventMeta.status,
          trackingNumber: eventMeta.trackingNumber,
        },
      },
    });

    return { updated, event };
  });
}

export async function closeAdminDb() {
  await prisma.$disconnect();
  await pool.end();
}
