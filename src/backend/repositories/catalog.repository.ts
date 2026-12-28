import { prisma } from "@/backend/db/prisma";
import {
  CATEGORIES,
  CatalogCategory,
  CatalogProduct,
  INITIAL_PRODUCTS,
} from "@/data/catalog.data";

/**
 * OOP Service for reading published products and categories from Neon PostgreSQL.
 */
export class CatalogDbService {
  private mapProduct(row: {
    id: string;
    productCode: string;
    slug: string;
    name: string;
    description: string;
    basePrice: number;
    promoPrice: number | null;
    weightGrams: number;
    brand: { name: string; slug: string };
    category: { name: string; slug: string };
    images: { cdnUrl: string }[];
    variants: {
      id: string;
      sku: string;
      size: string;
      color: string;
      stock: number;
    }[];
  }): CatalogProduct {
    return {
      id: row.id,
      productCode: row.productCode,
      slug: row.slug,
      name: row.name,
      brand: {
        name: row.brand.name,
        slug: row.brand.slug,
        isOfficial: true,
      },
      category: {
        name: row.category.name,
        slug: row.category.slug,
      },
      basePrice: row.basePrice,
      promoPrice: row.promoPrice,
      weightGrams: row.weightGrams,
      description: row.description,
      images: row.images.map((i) => i.cdnUrl),
      variants: row.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        color: v.color,
        stock: v.stock,
      })),
    };
  }

  async getPublishedProducts(): Promise<readonly CatalogProduct[]> {
    try {
      const rows = await prisma.product.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        include: {
          brand: true,
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
        },
      });
      if (rows.length === 0) return INITIAL_PRODUCTS;
      return rows.map((r) => this.mapProduct(r));
    } catch {
      return INITIAL_PRODUCTS;
    }
  }

  async getCategories(): Promise<readonly CatalogCategory[]> {
    try {
      const rows = await prisma.category.findMany({
        orderBy: { createdAt: "asc" },
      });
      if (rows.length === 0) return CATEGORIES;
      return rows.map((c) => ({
        name: c.name,
        slug: c.slug,
        thumbnailUrl: c.imageUrl ?? CATEGORIES[0].thumbnailUrl,
      }));
    } catch {
      return CATEGORIES;
    }
  }

  async findBySlug(slug: string): Promise<CatalogProduct | undefined> {
    try {
      const row = await prisma.product.findUnique({
        where: { slug },
        include: {
          brand: true,
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
        },
      });
      if (!row) return INITIAL_PRODUCTS.find((p) => p.slug === slug);
      return this.mapProduct(row);
    } catch {
      return INITIAL_PRODUCTS.find((p) => p.slug === slug);
    }
  }
}

export const catalogDb = new CatalogDbService();
