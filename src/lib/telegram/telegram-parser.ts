export interface ParsedVariantInput {
  readonly size: string;
  readonly stock: number;
}

/**
 * Parses size & stock input from Telegram staff.
 * Supports single ("L, 15" or "L 15") and multi-size ("S:5, M:10, L:8").
 */
export function parseSizeAndStockInput(raw: string): ParsedVariantInput[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Ukuran dan stok tidak boleh kosong.");
  }

  // Multi-size format: "S:5, M:10, L:8"
  if (trimmed.includes(":")) {
    const entries = trimmed.split(",").map((part) => part.trim()).filter(Boolean);
    const results: ParsedVariantInput[] = entries.map((entry) => {
      const [sizePart, stockPart] = entry.split(":").map((s) => s.trim());
      const stock = Number(stockPart);
      if (!sizePart || !Number.isInteger(stock) || stock < 0) {
        throw new Error(`Format varian tidak valid: "${entry}". Contoh: S:5, M:10`);
      }
      return { size: sizePart.toUpperCase(), stock };
    });

    if (results.length === 0) {
      throw new Error("Minimal satu ukuran dan stok harus diisi.");
    }
    return results;
  }

  // Single-size format: "L, 15" or "L 15"
  const match = trimmed.match(/^([a-zA-Z0-9\s-]+?)[,\s]+(\d+)$/);
  if (!match) {
    throw new Error(
      'Format tidak dikenali. Gunakan "L, 15" atau multi-ukuran "S:5, M:10, L:8".'
    );
  }

  const size = match[1].trim().toUpperCase();
  const stock = Number(match[2]);
  if (!size || !Number.isInteger(stock) || stock < 0) {
    throw new Error("Ukuran dan stok harus valid (stok >= 0).");
  }

  return [{ size, stock }];
}

/**
 * Parses Rupiah price string (e.g. "250000", "250.000", "Rp 250.000").
 */
export function parsePriceInput(raw: string): number {
  const normalized = raw.trim().toLowerCase();
  if (normalized === "0" || normalized === "sama" || normalized === "-") {
    return 0;
  }
  const digitsOnly = normalized.replace(/[^0-9]/g, "");
  if (!digitsOnly) {
    throw new Error("Harga harus berupa angka. Contoh: 175000");
  }
  const value = Number(digitsOnly);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Nominal harga tidak valid.");
  }
  return value;
}

/**
 * Validates original price vs discounted selling price.
 */
export function validatePromoAgainstOriginal(
  originalPrice: number,
  promoInput: number
): number | null {
  if (originalPrice <= 0) {
    throw new Error("Harga awal harus lebih dari 0.");
  }
  if (promoInput === 0 || promoInput === originalPrice) {
    return null; // No discount
  }
  if (promoInput > originalPrice) {
    throw new Error(
      `Harga setelah potongan (${promoInput}) tidak boleh lebih besar dari harga awal (${originalPrice}).`
    );
  }
  return promoInput;
}
