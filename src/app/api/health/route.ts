import { NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";
import { redisCache } from "@/backend/cache/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const [dbOk, redisOk] = await Promise.all([
    prisma.$queryRaw`SELECT 1`
      .then(() => true)
      .catch(() => false),
    redisCache.ping().catch(() => false),
  ]);

  return NextResponse.json(
    {
      status: dbOk && redisOk ? "ok" : "degraded",
      service: "kanza-collection-web",
      database: dbOk ? "connected" : "disconnected",
      redis: redisOk ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    },
    { status: dbOk ? 200 : 503 }
  );
}
