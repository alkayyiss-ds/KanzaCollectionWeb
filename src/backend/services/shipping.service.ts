import {
  RajaOngkirClient,
  STORE_ORIGIN,
} from "@/backend/integrations/rajaongkir.client";

export interface ShippingRateOption {
  readonly code: string;
  readonly courierName: string;
  readonly service: string;
  readonly description: string;
  readonly cost: number;
  readonly etd: string;
}

export interface ShippingQuoteResult {
  readonly origin: typeof STORE_ORIGIN;
  readonly source: "rajaongkir" | "zone_situbondo";
  readonly weightGrams: number;
  readonly rates: readonly ShippingRateOption[];
}

function getZoneMultiplierFromSitubondo(
  province?: string,
  city?: string
): { readonly baseRegCost: number; readonly etdReg: string } {
  const cleanCity = (city ?? "").toLowerCase();
  const cleanProv = (province ?? "").toLowerCase();

  if (cleanCity.includes("situbondo")) {
    return { baseRegCost: 8000, etdReg: "1-2 hari" };
  }
  if (cleanProv.includes("jawa timur")) {
    return { baseRegCost: 12000, etdReg: "1-3 hari" };
  }
  if (
    cleanProv.includes("jawa tengah") ||
    cleanProv.includes("yogyakarta") ||
    cleanProv.includes("jawa barat") ||
    cleanProv.includes("jakarta") ||
    cleanProv.includes("banten") ||
    cleanProv.includes("bali")
  ) {
    return { baseRegCost: 19000, etdReg: "2-4 hari" };
  }
  if (
    cleanProv.includes("kalimantan") ||
    cleanProv.includes("sulawesi") ||
    cleanProv.includes("sumatera") ||
    cleanProv.includes("lampung") ||
    cleanProv.includes("riau") ||
    cleanProv.includes("jambi") ||
    cleanProv.includes("aceh") ||
    cleanProv.includes("bengkulu") ||
    cleanProv.includes("bangka") ||
    cleanProv.includes("nusa tenggara")
  ) {
    return { baseRegCost: 30000, etdReg: "3-6 hari" };
  }
  if (cleanProv.includes("maluku") || cleanProv.includes("papua")) {
    return { baseRegCost: 48000, etdReg: "5-8 hari" };
  }

  // Default fallback when destination is not specified yet
  return { baseRegCost: 18000, etdReg: "2-4 hari" };
}

export function computeZoneFallbackRates(params: {
  readonly province?: string;
  readonly city?: string;
  readonly weightGrams: number;
}): ShippingRateOption[] {
  const kg = Math.max(1, Math.ceil(Math.max(100, params.weightGrams) / 1000));
  const { baseRegCost, etdReg } = getZoneMultiplierFromSitubondo(
    params.province,
    params.city
  );

  return [
    {
      code: "SICEPAT_REG",
      courierName: "SiCepat Ekspres",
      service: "REG",
      description: "Layanan Reguler",
      cost: Math.max(7000, (baseRegCost - 1000) * kg),
      etd: etdReg,
    },
    {
      code: "JNE_REG",
      courierName: "JNE Express",
      service: "REG",
      description: "Layanan Reguler",
      cost: baseRegCost * kg,
      etd: etdReg,
    },
    {
      code: "JNT_EZ",
      courierName: "J&T Express",
      service: "EZ",
      description: "Pengiriman Reguler",
      cost: baseRegCost * kg,
      etd: etdReg,
    },
    {
      code: "JNE_YES",
      courierName: "JNE Express",
      service: "YES",
      description: "Yakin Esok Sampai",
      cost: Math.round(baseRegCost * 1.65) * kg,
      etd: "1-2 hari",
    },
  ];
}

function normalizeCourierCode(courier: string, service: string): string {
  const c = courier.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const s = service.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return `${c}_${s}`.slice(0, 32);
}

/**
 * Authoritative server-side Shipping Service originating from
 * Kab. Situbondo (Jalan Anggrek GG 10 No 12, 68312).
 */
export class ShippingService {
  static async getRates(params: {
    readonly province?: string;
    readonly city?: string;
    readonly postalCode?: string;
    readonly weightGrams: number;
  }): Promise<ShippingQuoteResult> {
    const safeWeight = Math.max(100, Math.round(params.weightGrams));

    if (RajaOngkirClient.isConfigured()) {
      const destQuery =
        params.postalCode?.trim() || params.city?.trim() || params.province?.trim();

      if (destQuery) {
        const [originId, destinationId] = await Promise.all([
          RajaOngkirClient.resolveOriginId(),
          RajaOngkirClient.resolveDestinationId(destQuery),
        ]);

        if (originId && destinationId) {
          const liveOptions = await RajaOngkirClient.calculateDomesticCost({
            originId,
            destinationId,
            weightGrams: safeWeight,
          });

          if (liveOptions && liveOptions.length > 0) {
            const uniqueByCode = new Map<string, ShippingRateOption>();
            for (const opt of liveOptions) {
              const code = normalizeCourierCode(opt.code, opt.service);
              if (!uniqueByCode.has(code)) {
                uniqueByCode.set(code, {
                  code,
                  courierName: opt.name,
                  service: opt.service,
                  description: opt.description,
                  cost: opt.cost,
                  etd: opt.etd,
                });
              }
            }

            return {
              origin: STORE_ORIGIN,
              source: "rajaongkir",
              weightGrams: safeWeight,
              rates: Array.from(uniqueByCode.values()).sort(
                (a, b) => a.cost - b.cost
              ),
            };
          }
        }
      }
    }

    return {
      origin: STORE_ORIGIN,
      source: "zone_situbondo",
      weightGrams: safeWeight,
      rates: computeZoneFallbackRates({
        province: params.province,
        city: params.city,
        weightGrams: safeWeight,
      }),
    };
  }

  /**
   * Resolves the authoritative shipping cost on the server during checkout
   * so client-tampered prices are never trusted.
   */
  static async resolveAuthoritativeCost(params: {
    readonly courierCode: string;
    readonly province?: string;
    readonly city?: string;
    readonly postalCode?: string;
    readonly weightGrams: number;
  }): Promise<{ readonly cost: number; readonly courierCode: string }> {
    const quote = await this.getRates({
      province: params.province,
      city: params.city,
      postalCode: params.postalCode,
      weightGrams: params.weightGrams,
    });

    const normalizedRequested = params.courierCode.trim().toUpperCase();
    const matched = quote.rates.find((r) => r.code === normalizedRequested);
    if (matched) {
      return { cost: matched.cost, courierCode: matched.code };
    }

    const fallback = quote.rates[0];
    return {
      cost: fallback?.cost ?? 18000,
      courierCode: fallback?.code ?? "JNE_REG",
    };
  }
}
