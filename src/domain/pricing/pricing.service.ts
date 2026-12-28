export interface PriceDisplay {
  readonly hasDiscount: boolean;
  readonly effectivePrice: number;
  readonly originalPrice: number;
  readonly discountPercent: number;
}

export interface OrderTotalBreakdown {
  readonly subtotal: number;
  readonly shippingCost: number;
  readonly discountAmount: number;
  readonly totalAmount: number;
}

/**
 * OOP Service for all authoritative currency formatting and price calculations.
 */
export class PricingService {
  static formatRupiah(amount: number): string {
    const safeAmount = Math.max(0, Math.round(amount));
    return `Rp ${safeAmount.toLocaleString("id-ID")}`;
  }

  static calculateDisplay(
    basePrice: number,
    promoPrice: number | null | undefined
  ): PriceDisplay {
    const safeBase = Math.max(0, Math.round(basePrice));
    const hasValidPromo =
      typeof promoPrice === "number" && promoPrice > 0 && promoPrice < safeBase;

    if (!hasValidPromo) {
      return {
        hasDiscount: false,
        effectivePrice: safeBase,
        originalPrice: safeBase,
        discountPercent: 0,
      };
    }

    const safePromo = Math.round(promoPrice);
    const discountPercent = Math.round(((safeBase - safePromo) / safeBase) * 100);

    return {
      hasDiscount: true,
      effectivePrice: safePromo,
      originalPrice: safeBase,
      discountPercent,
    };
  }

  static calculateOrderTotal(
    items: readonly { readonly unitPrice: number; readonly quantity: number }[],
    shippingCost: number,
    discountAmount = 0
  ): OrderTotalBreakdown {
    const subtotal = items.reduce(
      (sum, item) => sum + Math.max(0, item.unitPrice) * Math.max(0, item.quantity),
      0
    );
    const safeShipping = Math.max(0, Math.round(shippingCost));
    const safeDiscount = Math.max(0, Math.min(subtotal, Math.round(discountAmount)));

    return {
      subtotal,
      shippingCost: safeShipping,
      discountAmount: safeDiscount,
      totalAmount: Math.max(0, subtotal + safeShipping - safeDiscount),
    };
  }
}

// Backward-compatible functional exports
export const formatRupiah = PricingService.formatRupiah;
export const calculatePriceDisplay = PricingService.calculateDisplay;
export const calculateOrderTotal = PricingService.calculateOrderTotal;
