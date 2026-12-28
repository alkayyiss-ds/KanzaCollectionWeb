import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { CATEGORIES, INITIAL_PRODUCTS } from "../src/data/catalog.data.ts";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, imageUrl: cat.thumbnailUrl },
      create: { name: cat.name, slug: cat.slug, imageUrl: cat.thumbnailUrl },
    });
  }

  for (const prod of INITIAL_PRODUCTS) {
    const brand = await prisma.brand.upsert({
      where: { slug: prod.brand.slug },
      update: { name: prod.brand.name },
      create: { name: prod.brand.name, slug: prod.brand.slug },
    });

    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: prod.category.slug },
    });

    const savedProduct = await prisma.product.upsert({
      where: { productCode: prod.productCode },
      update: {
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        basePrice: prod.basePrice,
        promoPrice: prod.promoPrice,
        weightGrams: prod.weightGrams,
        status: "PUBLISHED",
        brandId: brand.id,
        categoryId: category.id,
      },
      create: {
        productCode: prod.productCode,
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        basePrice: prod.basePrice,
        promoPrice: prod.promoPrice,
        weightGrams: prod.weightGrams,
        status: "PUBLISHED",
        brandId: brand.id,
        categoryId: category.id,
      },
    });

    await prisma.productImage.deleteMany({
      where: { productId: savedProduct.id },
    });

    for (let i = 0; i < prod.images.length; i++) {
      await prisma.productImage.create({
        data: {
          productId: savedProduct.id,
          cdnUrl: prod.images[i],
          sortOrder: i,
        },
      });
    }

    for (const v of prod.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          size: v.size,
          color: v.color,
          stock: v.stock,
          productId: savedProduct.id,
        },
        create: {
          sku: v.sku,
          size: v.size,
          color: v.color,
          stock: v.stock,
          productId: savedProduct.id,
        },
      });
    }
  }

  const count = await prisma.product.count();
  const variantCount = await prisma.productVariant.count();
  console.log(`Seeded ${count} products and ${variantCount} variants to Neon!`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
