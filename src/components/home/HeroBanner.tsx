import Image from "next/image";
import { ArrowRight, Leaf, Layers, Truck, Sparkles } from "lucide-react";

interface HeroBannerProps {
  readonly onSelectCategory?: (slug: string) => void;
  readonly onFilterPromo?: () => void;
}

const TRUST_CARDS = [
  { icon: Leaf, label: "Bahan Premium" },
  { icon: Layers, label: "Potongan Modern" },
  { icon: Truck, label: "Gratis Ongkir" },
] as const;

export function HeroBanner({ onSelectCategory, onFilterPromo }: HeroBannerProps) {
  return (
    <section className="mt-5 md:mt-7">
      {/* Main Burgundy-to-Navy Hero Frame */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4E1324] via-[#7A1E36] to-[#24354F] px-5 pt-6 pb-12 text-white shadow-xl shadow-[#4E1324]/20 md:flex md:min-h-[290px] md:items-center md:justify-between md:px-10 md:py-10">
        {/* Decorative Ambient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#B43A57]/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-24 -bottom-20 h-64 w-64 rounded-full bg-[#F7D3B5]/15 blur-3xl"
        />

        <div className="relative z-10 max-w-[62%] md:max-w-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F7D3B5]/35 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#F7D3B5] backdrop-blur md:text-xs">
            <Sparkles className="h-3 w-3" />
            <span>Kanza Signature • Edisi Terbaru</span>
          </span>

          <h1 className="mt-3 text-2xl font-extrabold leading-[1.12] tracking-tight text-white md:text-4xl lg:text-[42px]">
            New Muslim Collection
          </h1>
          <p className="mt-2 text-xs text-white/85 md:mt-3 md:text-sm md:leading-relaxed">
            Perpaduan warna burgundy, earth tone, dan potongan modest elegan untuk ibadah maupun aktivitas harian.
          </p>

          <div className="mt-4 md:mt-6 flex flex-wrap items-center gap-2.5">
            <a
              href="#new-arrival"
              className="inline-flex items-center gap-2 rounded-full bg-[#F7D3B5] px-5 py-2.5 text-xs font-bold text-[#1A2233] shadow-sm transition hover:bg-[#f3c6a0] md:text-sm"
            >
              <span>Shop Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            {onFilterPromo && (
              <button
                type="button"
                onClick={onFilterPromo}
                className="hidden md:inline-flex items-center rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Lihat Promo
              </button>
            )}
          </div>
        </div>

        {/* Properly scoped relative image container on both mobile & desktop */}
        <div className="absolute right-2 bottom-0 h-44 w-32 overflow-hidden rounded-t-2xl md:relative md:right-auto md:bottom-auto md:h-64 md:w-52 lg:w-56 md:shrink-0 md:rounded-2xl md:border md:border-white/20 md:shadow-xl">
          <Image
            src="/sample-product/product-04.jpeg"
            alt="Koleksi busana muslim Kanza Collection"
            fill
            sizes="(max-width: 768px) 128px, 224px"
            className="object-cover object-top"
          />
        </div>
      </div>

      {/* Overlapping 3-Card Feature Strip */}
      <div className="relative z-20 -mt-7 mx-3 grid grid-cols-3 gap-2.5 md:mx-8 md:-mt-8 md:gap-4">
        {TRUST_CARDS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-white px-2 py-3 text-center shadow-md shadow-[#1A2233]/5 md:flex-row md:gap-3 md:px-5 md:py-4"
            >
              <Icon className="h-5 w-5 text-[#7A1E36] stroke-[1.8]" />
              <span className="text-[11px] font-bold leading-tight text-[#1A2233] md:text-xs">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* 2-Card Split Showcase */}
      <div className="mt-5 grid grid-cols-2 gap-3 md:mt-6 md:gap-4">
        <button
          type="button"
          onClick={() => onSelectCategory?.("women-outfit")}
          className="group relative flex min-h-[150px] md:min-h-[180px] flex-col justify-between overflow-hidden rounded-3xl bg-[#E7E2D8] p-4 text-left transition hover:shadow-md"
        >
          <div className="relative z-10 max-w-[65%]">
            <p className="text-sm font-extrabold leading-tight text-[#1A2233] md:text-lg">
              Gamis &amp; Abaya
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-gray-600 md:text-xs">
              New Collection
            </p>
          </div>
          <span className="relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6B1A30] text-white transition group-hover:translate-x-0.5">
            <ArrowRight className="h-4 w-4" />
          </span>
          <div className="absolute right-0 bottom-0 h-32 w-24 md:h-40 md:w-32 opacity-90">
            <Image
              src="/sample-product/product-08.jpeg"
              alt="Women Outfit"
              fill
              sizes="128px"
              className="object-cover object-top"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory?.("men-outfit")}
          className="group relative flex min-h-[150px] md:min-h-[180px] flex-col justify-between overflow-hidden rounded-3xl bg-[#24354F] p-4 text-left text-white transition hover:shadow-md"
        >
          <div className="relative z-10 max-w-[65%]">
            <p className="text-sm font-extrabold leading-tight text-white md:text-lg">
              Koko &amp; Kurta
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-white/75 md:text-xs">
              Essentials
            </p>
          </div>
          <span className="relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7D3B5] text-[#1A2233] transition group-hover:translate-x-0.5">
            <ArrowRight className="h-4 w-4" />
          </span>
          <div className="absolute right-0 bottom-0 h-32 w-24 md:h-40 md:w-32 opacity-90">
            <Image
              src="/sample-product/product-23.jpeg"
              alt="Men Outfit"
              fill
              sizes="128px"
              className="object-cover object-top"
            />
          </div>
        </button>
      </div>
    </section>
  );
}
