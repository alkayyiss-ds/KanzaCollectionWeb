import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import fs from "node:fs";
import path from "node:path";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

// Load catalog data from TypeScript source via simple regex/JSON or import
async function main() {
  const catalogPath = path.resolve(
    process.cwd(),
    "src/lib/catalog/catalog-data.ts"
  );
  const content = fs.readFileSync(catalogPath, "utf8");

  // Extract CATEGORIES and INITIAL_PRODUCTS by evaluating the exported arrays cleanly
  const ts = await import("typescript");
  const transpiled = ts.transpileModule(content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;

  const mod = { exports: {} };
  const fn = new Function("exports", "require", "module", transpiled);
  fn(mod.exports, () => ({ CatalogRepository: class {} }), mod);

  const { CATEGORIES, INITIAL_PRODUCTS } = mod.exports;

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
