export interface CatalogVariant {
  readonly id: string;
  readonly sku: string;
  readonly size: string;
  readonly color: string;
  readonly stock: number;
}

export interface CatalogProduct {
  readonly id: string;
  readonly productCode: string;
  readonly slug: string;
  readonly name: string;
  readonly brand: {
    readonly name: string;
    readonly slug: string;
    readonly isOfficial: boolean;
  };
  readonly category: {
    readonly name: string;
    readonly slug: string;
  };
  readonly basePrice: number;
  readonly promoPrice: number | null;
  readonly weightGrams: number;
  readonly description: string;
  readonly images: readonly string[];
  readonly variants: readonly CatalogVariant[];
}

export interface CatalogCategory {
  readonly name: string;
  readonly slug: string;
  readonly thumbnailUrl: string;
}

export const STORE_NAME = "Kanza Collection";
export const STORE_TAGLINE = "Busana Muslim & Modest Wear";

export const CATEGORIES: readonly CatalogCategory[] = [
  {
    name: "Men Outfit",
    slug: "men-outfit",
    thumbnailUrl: "/sample-product/product-23.jpeg",
  },
  {
    name: "Women Outfit",
    slug: "women-outfit",
    thumbnailUrl: "/sample-product/product-04.jpeg",
  },
  {
    name: "Bag",
    slug: "bag",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=200&q=80",
  },
  {
    name: "Parfume",
    slug: "parfume",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=200&q=80",
  },
];

export const INITIAL_PRODUCTS: readonly CatalogProduct[] = [
  {
    id: "prod-1",
    productCode: "GTL-01",
    slug: "gamis-twill-ori-lukis",
    name: "Gamis Twill Ori Lukis",
    brand: { name: "Kanza Collection", slug: "kanza-collection", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 245000,
    promoPrice: 189000,
    weightGrams: 420,
    description:
      "Gamis twill ori motif lukis eksklusif, busui friendly dengan 3 kancing aktif, full kancing, dan tali pinggang. Panjang baju 138 cm (LD 100–120).",
    images: [
      "/sample-product/product-01.jpeg",
      "/sample-product/product-02.jpeg",
      "/sample-product/product-03.jpeg",
    ],
    variants: [
      { id: "var-1-m", sku: "GTL-01-M", size: "M", color: "Hitam / Cokelat / Emerald", stock: 8 },
      { id: "var-1-l", sku: "GTL-01-L", size: "L", color: "Hitam / Cokelat / Emerald", stock: 10 },
      { id: "var-1-xl", sku: "GTL-01-XL", size: "XL", color: "Hitam / Cokelat / Emerald", stock: 6 },
      { id: "var-1-xxl", sku: "GTL-01-XXL", size: "XXL", color: "Hitam / Cokelat / Emerald", stock: 4 },
    ],
  },
  {
    id: "prod-2",
    productCode: "NBR-K02",
    slug: "koko-dewasa-candia-warm-beige",
    name: "Koko Dewasa Candia Warm Beige",
    brand: { name: "Nibras", slug: "nibras", isOfficial: true },
    category: { name: "Men Outfit", slug: "men-outfit" },
    basePrice: 228000,
    promoPrice: 198000,
    weightGrams: 320,
    description:
      "Baju koko dewasa Nibras berbahan Dobby Candia dengan kerah kemeja rapi, saku depan, dan hidden button. Nyaman dipakai ibadah maupun acara formal.",
    images: ["/sample-product/product-23.jpeg"],
    variants: [
      { id: "var-2-m", sku: "NBR-K02-M", size: "M", color: "Warm Beige", stock: 7 },
      { id: "var-2-l", sku: "NBR-K02-L", size: "L", color: "Warm Beige", stock: 9 },
      { id: "var-2-xl", sku: "NBR-K02-XL", size: "XL", color: "Warm Beige", stock: 5 },
      { id: "var-2-xxl", sku: "NBR-K02-XXL", size: "XXL", color: "Warm Beige", stock: 3 },
    ],
  },
  {
    id: "prod-3",
    productCode: "NDH-03",
    slug: "kinanthi-dress-babydoll-premium",
    name: "Kinanthi Dress Babydoll Premium",
    brand: { name: "Nadheera Luxury", slug: "nadheera-luxury", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 369000,
    promoPrice: 319000,
    weightGrams: 460,
    description:
      "Dress muslimah seri Kinanthi berbahan Babydoll Premium dengan motif floral lembut yang anggun dan jatuh mewah.",
    images: [
      "/sample-product/product-04.jpeg",
      "/sample-product/product-05.jpeg",
    ],
    variants: [
      { id: "var-3-s", sku: "NDH-03-S", size: "S", color: "Cotton / Butter", stock: 4 },
      { id: "var-3-m", sku: "NDH-03-M", size: "M", color: "Cotton / Butter", stock: 6 },
      { id: "var-3-l", sku: "NDH-03-L", size: "L", color: "Cotton / Butter", stock: 5 },
      { id: "var-3-xl", sku: "NDH-03-XL", size: "XL", color: "Cotton / Butter", stock: 2 },
    ],
  },
  {
    id: "prod-4",
    productCode: "ETH-04",
    slug: "kagumi-400-malaya-forest",
    name: "Kagumi 400 Malaya Forest",
    brand: { name: "Ethica", slug: "ethica", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 389000,
    promoPrice: 339000,
    weightGrams: 480,
    description:
      "Koleksi Royal Sarimbit Ethica Kagumi 400 warna Malaya Forest dengan bahan Alca Printing & Bellasky Printing yang adem dan elegan.",
    images: ["/sample-product/product-08.jpeg"],
    variants: [
      { id: "var-4-s", sku: "ETH-04-S", size: "S", color: "Malaya Forest", stock: 3 },
      { id: "var-4-m", sku: "ETH-04-M", size: "M", color: "Malaya Forest", stock: 6 },
      { id: "var-4-l", sku: "ETH-04-L", size: "L", color: "Malaya Forest", stock: 5 },
      { id: "var-4-xl", sku: "ETH-04-XL", size: "XL", color: "Malaya Forest", stock: 2 },
    ],
  },
  {
    id: "prod-5",
    productCode: "ETH-05",
    slug: "ladiva-57-eternal-black",
    name: "Ladiva 57 Eternal Black",
    brand: { name: "Ethica", slug: "ethica", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 359000,
    promoPrice: null,
    weightGrams: 440,
    description:
      "Gamis Ethica Ladiva 57 warna Eternal Black dengan detail bordir minimalis di bagian bawah dan lengan manset yang rapi.",
    images: ["/sample-product/product-09.jpeg"],
    variants: [
      { id: "var-5-s", sku: "ETH-05-S", size: "S", color: "Eternal Black", stock: 5 },
      { id: "var-5-m", sku: "ETH-05-M", size: "M", color: "Eternal Black", stock: 8 },
      { id: "var-5-l", sku: "ETH-05-L", size: "L", color: "Eternal Black", stock: 4 },
    ],
  },
  {
    id: "prod-6",
    productCode: "GHN-06",
    slug: "zahira-series-dress",
    name: "Zahira Series Dress",
    brand: { name: "Ghania", slug: "ghania", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 315000,
    promoPrice: 269000,
    weightGrams: 430,
    description:
      "Gamis Zahira Series dari Ghania dengan pilihan warna Purple, Copper, Dove, dan Umber. Tersedia dalam Style 1 (outer look) & Style 2.",
    images: [
      "/sample-product/product-17.jpeg",
      "/sample-product/product-18.jpeg",
      "/sample-product/product-19.jpeg",
      "/sample-product/product-20.jpeg",
      "/sample-product/product-22.jpeg",
    ],
    variants: [
      { id: "var-6-m", sku: "GHN-06-M", size: "M", color: "Purple / Dove / Umber", stock: 9 },
      { id: "var-6-l", sku: "GHN-06-L", size: "L", color: "Purple / Dove / Umber", stock: 7 },
      { id: "var-6-xl", sku: "GHN-06-XL", size: "XL", color: "Purple / Dove / Umber", stock: 4 },
    ],
  },
  {
    id: "prod-7",
    productCode: "NBR-K07",
    slug: "koko-dewasa-anadia-lavender-dusk",
    name: "Koko Dewasa Anadia Lavender Dusk",
    brand: { name: "Nibras", slug: "nibras", isOfficial: true },
    category: { name: "Men Outfit", slug: "men-outfit" },
    basePrice: 218000,
    promoPrice: null,
    weightGrams: 300,
    description:
      "Koko dewasa Nibras bahan Dobby Anadia warna Lavender Dusk. Dilengkapi kerah shanghai, saku depan, dan hidden button.",
    images: ["/sample-product/product-16.jpeg"],
    variants: [
      { id: "var-7-m", sku: "NBR-K07-M", size: "M", color: "Lavender Dusk", stock: 6 },
      { id: "var-7-l", sku: "NBR-K07-L", size: "L", color: "Lavender Dusk", stock: 8 },
      { id: "var-7-xl", sku: "NBR-K07-XL", size: "XL", color: "Lavender Dusk", stock: 5 },
    ],
  },
  {
    id: "prod-8",
    productCode: "NBR-K08",
    slug: "koko-dewasa-gizadia-rose-brown",
    name: "Koko Dewasa Gizadia Rose Brown",
    brand: { name: "Nibras", slug: "nibras", isOfficial: true },
    category: { name: "Men Outfit", slug: "men-outfit" },
    basePrice: 218000,
    promoPrice: 189000,
    weightGrams: 300,
    description:
      "Koko dewasa Nibras seri Gizadia berbahan Dobby Gizadia warna Rose Brown dengan kerah shanghai dan saku depan beraksen list.",
    images: ["/sample-product/product-25.jpeg"],
    variants: [
      { id: "var-8-m", sku: "NBR-K08-M", size: "M", color: "Rose Brown", stock: 7 },
      { id: "var-8-l", sku: "NBR-K08-L", size: "L", color: "Rose Brown", stock: 5 },
      { id: "var-8-xl", sku: "NBR-K08-XL", size: "XL", color: "Rose Brown", stock: 3 },
    ],
  },
  {
    id: "prod-9",
    productCode: "NBR-K09",
    slug: "koko-anak-gizadia-rose-brown",
    name: "Koko Anak Gizadia & Candia Set",
    brand: { name: "Nibras", slug: "nibras", isOfficial: true },
    category: { name: "Men Outfit", slug: "men-outfit" },
    basePrice: 228000,
    promoPrice: null,
    weightGrams: 340,
    description:
      "Setelan koko anak laki-laki Nibras (atasan Dobby + celana Cotton Twill pinggang karet). Nyaman untuk anak aktif.",
    images: [
      "/sample-product/product-24.jpeg",
      "/sample-product/product-26.jpeg",
    ],
    variants: [
      { id: "var-9-l2", sku: "NBR-K09-L2", size: "L0-L2", color: "Rose Brown / Beige", stock: 6 },
      { id: "var-9-l6", sku: "NBR-K09-L6", size: "L4-L6", color: "Rose Brown / Beige", stock: 8 },
      { id: "var-9-l10", sku: "NBR-K09-L10", size: "L8-L12", color: "Rose Brown / Beige", stock: 4 },
    ],
  },
  {
    id: "prod-10",
    productCode: "RNP-10",
    slug: "parade-gamis-16-deep-taupe",
    name: "Parade Gamis Special 16 Deep Taupe",
    brand: { name: "Raunapride", slug: "raunapride", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 229900,
    promoPrice: 199000,
    weightGrams: 410,
    description:
      "Gamis Raunapride warna Deep Taupe berbahan Poly Rayon Linen yang adem dengan detail kancing dekoratif vertikal.",
    images: ["/sample-product/product-12.jpeg"],
    variants: [
      { id: "var-10-s", sku: "RNP-10-S", size: "S", color: "Deep Taupe", stock: 5 },
      { id: "var-10-m", sku: "RNP-10-M", size: "M", color: "Deep Taupe", stock: 7 },
      { id: "var-10-l", sku: "RNP-10-L", size: "L", color: "Deep Taupe", stock: 6 },
      { id: "var-10-xl", sku: "RNP-10-XL", size: "XL", color: "Deep Taupe", stock: 3 },
    ],
  },
  {
    id: "prod-11",
    productCode: "NDH-11",
    slug: "citraloka-midi-nayraa-dress",
    name: "Citraloka & Nayraa Dress Series",
    brand: { name: "Nadheera Luxury", slug: "nadheera-luxury", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 345000,
    promoPrice: 299000,
    weightGrams: 420,
    description:
      "Dress modest Nadheera Luxury berbahan Babydoll & Rayon Silk Premium dengan pilihan motif Royal Space, Cotton Rush, dan Powder.",
    images: [
      "/sample-product/product-07.jpeg",
      "/sample-product/product-10.jpeg",
      "/sample-product/product-06.jpeg",
    ],
    variants: [
      { id: "var-11-m", sku: "NDH-11-M", size: "M", color: "Royal Space / Powder", stock: 6 },
      { id: "var-11-l", sku: "NDH-11-L", size: "L", color: "Royal Space / Powder", stock: 5 },
    ],
  },
  {
    id: "prod-12",
    productCode: "NBR-G12",
    slug: "anadia-gizadia-gamis-nibras",
    name: "Gamis Anadia & Gizadia Dewasa",
    brand: { name: "Nibras", slug: "nibras", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 328000,
    promoPrice: 289000,
    weightGrams: 450,
    description:
      "Gamis dewasa Nibras berbahan Dobby mix Cerutty dengan variasi layer, lengan manset kancing, dan saku sisi.",
    images: [
      "/sample-product/product-14.jpeg",
      "/sample-product/product-21.jpeg",
    ],
    variants: [
      { id: "var-12-s", sku: "NBR-G12-S", size: "S", color: "Lavender Dusk / Rose Brown", stock: 4 },
      { id: "var-12-m", sku: "NBR-G12-M", size: "M", color: "Lavender Dusk / Rose Brown", stock: 7 },
      { id: "var-12-l", sku: "NBR-G12-L", size: "L", color: "Lavender Dusk / Rose Brown", stock: 5 },
    ],
  },
  {
    id: "prod-13",
    productCode: "MTF-13",
    slug: "little-adilla-gamis-anak",
    name: "Little Adilla Gamis Anak",
    brand: { name: "MuTif", slug: "mutif", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 245000,
    promoPrice: null,
    weightGrams: 310,
    description:
      "Gamis anak perempuan MuTif Little Adilla warna Green Brown berbahan Cotton Dobby & Twill Stripe yang lembut untuk si kecil.",
    images: [
      "/sample-product/product-13.jpeg",
      "/sample-product/product-11.jpeg",
    ],
    variants: [
      { id: "var-13-4", sku: "MTF-13-4", size: "Size 4", color: "Green Brown", stock: 5 },
      { id: "var-13-6", sku: "MTF-13-6", size: "Size 6", color: "Green Brown", stock: 6 },
      { id: "var-13-8", sku: "MTF-13-8", size: "Size 8", color: "Green Brown", stock: 4 },
    ],
  },
  {
    id: "prod-14",
    productCode: "ETH-14",
    slug: "royal-vanilla-viola-sarimbit",
    name: "Royal Vanilla Viola Sarimbit Keluarga",
    brand: { name: "Ethica", slug: "ethica", isOfficial: true },
    category: { name: "Women Outfit", slug: "women-outfit" },
    basePrice: 399000,
    promoPrice: 349000,
    weightGrams: 500,
    description:
      "Koleksi busana muslim sarimbit keluarga Ethica Royal Vanilla Viola bernuansa silver-grey yang harmonis untuk momen Lebaran dan acara keluarga.",
    images: ["/sample-product/product-15.jpeg"],
    variants: [
      { id: "var-14-m", sku: "ETH-14-M", size: "M", color: "Vanilla Viola", stock: 5 },
      { id: "var-14-l", sku: "ETH-14-L", size: "L", color: "Vanilla Viola", stock: 4 },
      { id: "var-14-xl", sku: "ETH-14-XL", size: "XL", color: "Vanilla Viola", stock: 3 },
    ],
  },
  {
    id: "prod-15",
    productCode: "BAG-15",
    slug: "tote-bag-kanvas-muslimah",
    name: "Tote Bag Kanvas Minimalis",
    brand: { name: "Kanza Collection", slug: "kanza-collection", isOfficial: true },
    category: { name: "Bag", slug: "bag" },
    basePrice: 220000,
    promoPrice: 169000,
    weightGrams: 380,
    description:
      "Tote bag kanvas tebal dengan kompartemen luas untuk mukena travel, Al-Qur'an saku, dan perlengkapan harian.",
    images: [
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80",
    ],
    variants: [
      { id: "var-15-all", sku: "BAG-15-ALL", size: "All Size", color: "Sand", stock: 12 },
    ],
  },
  {
    id: "prod-16",
    productCode: "BAG-16",
    slug: "sling-bag-elegan-mocca",
    name: "Sling Bag Elegan Mocca",
    brand: { name: "Kanza Collection", slug: "kanza-collection", isOfficial: true },
    category: { name: "Bag", slug: "bag" },
    basePrice: 275000,
    promoPrice: null,
    weightGrams: 320,
    description:
      "Tas selempang kulit sintetis premium bernuansa netral yang serasi dipadukan dengan gamis maupun tunik.",
    images: [
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80",
    ],
    variants: [
      { id: "var-16-all", sku: "BAG-16-ALL", size: "All Size", color: "Mocca", stock: 7 },
    ],
  },
  {
    id: "prod-17",
    productCode: "PRF-17",
    slug: "kanza-oud-musk-edp",
    name: "Kanza Oud & Musk EDP 50ml",
    brand: { name: "Kanza Parfume", slug: "kanza-parfume", isOfficial: true },
    category: { name: "Parfume", slug: "parfume" },
    basePrice: 185000,
    promoPrice: 145000,
    weightGrams: 220,
    description:
      "Eau de Parfum bebas alkohol dengan perpaduan aroma gaharu (oud), white musk, dan mawar Damaskus. Tahan lama hingga 12 jam dan nyaman untuk ibadah.",
    images: [
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80",
    ],
    variants: [
      { id: "var-17-30", sku: "PRF-17-30", size: "30ml", color: "Amber", stock: 15 },
      { id: "var-17-50", sku: "PRF-17-50", size: "50ml", color: "Amber", stock: 9 },
    ],
  },
  {
    id: "prod-18",
    productCode: "PRF-18",
    slug: "kasturi-saffron-mist",
    name: "Kasturi Saffron Extrait 35ml",
    brand: { name: "Kanza Parfume", slug: "kanza-parfume", isOfficial: true },
    category: { name: "Parfume", slug: "parfume" },
    basePrice: 165000,
    promoPrice: 129000,
    weightGrams: 180,
    description:
      "Wewangian khas Timur Tengah dengan sentuhan kasturi lembut, saffron, dan kayu cendana yang menenangkan.",
    images: [
      "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80",
    ],
    variants: [
      { id: "var-18-35", sku: "PRF-18-35", size: "35ml", color: "Gold", stock: 11 },
    ],
  },
];

export function findProductBySlug(slug: string): CatalogProduct | undefined {
  return INITIAL_PRODUCTS.find((p) => p.slug === slug);
}

import { CatalogRepository } from "./catalog-models";

export const catalogRepo = new CatalogRepository(INITIAL_PRODUCTS, CATEGORIES);
