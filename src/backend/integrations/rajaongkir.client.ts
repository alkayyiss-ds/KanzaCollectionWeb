import { redisCache } from "@/backend/cache/redis";

export const STORE_ORIGIN = {
  address: "Jalan Anggrek GG 10 No 12",
  city: "Kab. Situbondo",
  province: "Jawa Timur",
  postalCode: "68312",
} as const;

export interface RajaOngkirCostOption {
  readonly code: string;
  readonly name: string;
  readonly service: string;
  readonly description: string;
  readonly cost: number;
  readonly etd: string;
}

const RAJAONGKIR_BASE = "https://rajaongkir.komerce.id/api/v1";
const MAX_DEST_CACHE_ENTRIES = 1000;
const memoryDestinationCache = new Map<string, number>();

/**
 * Client for RajaOngkir (Komerce) V2 Domestic Shipping API.
 */
export class RajaOngkirClient {
  static isConfigured(): boolean {
    const key = process.env.RAJAONGKIR_API_KEY?.trim() ?? "";
    return key.length >= 12 && !key.includes("xxxx");
  }

  private static getHeaders(): Record<string, string> {
    return {
      key: process.env.RAJAONGKIR_API_KEY!.trim(),
      Accept: "application/json",
    };
  }

  /**
   * Resolves a domestic destination/subdistrict ID by postal code or city name.
   */
  static async resolveDestinationId(searchQuery: string): Promise<number | null> {
    if (!this.isConfigured()) return null;
    const normalized = searchQuery
      .replace(/^(Kab\.|Kota)\s+/i, "")
      .trim()
      .toLowerCase();
    if (!normalized) return null;

    const memCached = memoryDestinationCache.get(normalized);
    if (memCached) return memCached;

    const cacheKey = `rajaongkir:dest:${normalized}`;
    const redisCached = await redisCache.getJson<number>(cacheKey).catch(() => null);
    if (typeof redisCached === "number" && redisCached > 0) {
      memoryDestinationCache.set(normalized, redisCached);
      return redisCached;
    }

    try {
      const url = `${RAJAONGKIR_BASE}/destination/domestic-destination?search=${encodeURIComponent(
        normalized
      )}&limit=5&offset=0`;
      const res = await fetch(url, {
        headers: this.getHeaders(),
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) return null;

      const json = (await res.json()) as {
        data?: { id?: number; zip_code?: string; city?: string }[];
      };
      const firstId = json.data?.[0]?.id;
      if (typeof firstId !== "number" || firstId <= 0) return null;

      if (memoryDestinationCache.size >= MAX_DEST_CACHE_ENTRIES) {
        const oldestKey = memoryDestinationCache.keys().next().value;
        if (oldestKey) memoryDestinationCache.delete(oldestKey);
      }
      memoryDestinationCache.set(normalized, firstId);
      await redisCache.setJson(cacheKey, firstId, 60 * 60 * 24 * 7).catch(() => {});
      return firstId;
    } catch {
      return null;
    }
  }

  static async resolveOriginId(): Promise<number | null> {
    const envOrigin = Number(process.env.RAJAONGKIR_ORIGIN_ID?.trim() ?? "");
    if (Number.isInteger(envOrigin) && envOrigin > 0) {
      return envOrigin;
    }
    return (
      (await this.resolveDestinationId(STORE_ORIGIN.postalCode)) ??
      (await this.resolveDestinationId("Situbondo"))
    );
  }

  /**
   * Calculates live domestic shipping costs via RajaOngkir Komerce V2.
   */
  static async calculateDomesticCost(params: {
    readonly originId: number;
    readonly destinationId: number;
    readonly weightGrams: number;
    readonly couriers?: string;
  }): Promise<RajaOngkirCostOption[] | null> {
    if (!this.isConfigured()) return null;

    const safeWeight = Math.max(100, Math.round(params.weightGrams));
    const couriers = params.couriers ?? "jne:sicepat:jnt:pos";
    const cacheKey = `rajaongkir:cost:${params.originId}:${params.destinationId}:${Math.ceil(
      safeWeight / 1000
    )}:${couriers}`;

    const cached = await redisCache
      .getJson<RajaOngkirCostOption[]>(cacheKey)
      .catch(() => null);
    if (cached && cached.length > 0) return cached;

    try {
      const form = new URLSearchParams();
      form.set("origin", String(params.originId));
      form.set("destination", String(params.destinationId));
      form.set("weight", String(safeWeight));
      form.set("courier", couriers);

      const res = await fetch(`${RAJAONGKIR_BASE}/calculate/domestic-cost`, {
        method: "POST",
        headers: {
          ...this.getHeaders(),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) return null;

      const json = (await res.json()) as {
        data?: {
          code?: string;
          name?: string;
          service?: string;
          description?: string;
          cost?: number;
          etd?: string;
        }[];
      };

      if (!Array.isArray(json.data) || json.data.length === 0) return null;

      const parsed: RajaOngkirCostOption[] = json.data
        .filter(
          (item) =>
            typeof item.code === "string" &&
            typeof item.service === "string" &&
            typeof item.cost === "number" &&
            item.cost > 0
        )
        .map((item) => ({
          code: item.code!.toUpperCase(),
          name: item.name ?? item.code!.toUpperCase(),
          service: item.service!.toUpperCase(),
          description: item.description ?? item.service!,
          cost: Math.round(item.cost!),
          etd: item.etd ? `${item.etd} hari` : "2-4 hari",
        }));

      if (parsed.length === 0) return null;

      await redisCache.setJson(cacheKey, parsed, 900).catch(() => {});
      return parsed;
    } catch {
      return null;
    }
  }
}
