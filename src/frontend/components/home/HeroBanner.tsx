import Image from "next/image";
import { ArrowRight, Leaf, Layers, ShieldCheck, Sparkles } from "lucide-react";

interface HeroBannerProps {
  readonly onSelectCategory?: (slug: string) => void;
  readonly onFilterPromo?: () => void;
}

const TRUST_CARDS = [
  { icon: Leaf, label: "Bahan Premium" },
  { icon: Layers, label: "Potongan Modern" },
  { icon: ShieldCheck, label: "Pembayaran Aman" },
] as const;

export function HeroBanner({ onSelectCategory, onFilterPromo }: HeroBannerProps) {
  return (
    <section className="mt-5 md:mt-7">
      {/* Main Burgundy-to-Navy Hero Frame with Right-Aligned Gradient-Blended Portrait */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4E1324] via-[#6B1A30] to-[#24354F] px-5 pt-6 pb-14 text-white shadow-xl shadow-[#4E1324]/20 md:min-h-[310px] md:flex md:items-center md:px-10 md:py-12">
        {/* Right-anchored tall portrait panel matching photo natural ratio (~1:2) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 right-0 w-[48%] sm:w-[42%] md:w-[300px] lg:w-[320px] overflow-hidden"
        >
          <Image
            src="/sample-product/product-04.jpeg"
            alt="Koleksi busana muslim Kanza Collection"
            fill
            priority
            sizes="(max-width: 640px) 48vw, (max-width: 768px) 42vw, 320px"
            className="object-cover object-top"
          />
          {/* Smooth left-edge blend into burgundy background — leaves face crystal clear */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#5D1629] via-[#5D1629]/35 via-30% to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#24354F]/75 to-transparent" />
        </div>

        <div className="relative z-10 max-w-[58%] sm:max-w-[60%] md:max-w-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F7D3B5]/40 bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-[#F7D3B5] sm:text-[11px] md:px-3 md:text-xs">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>Kanza Signature • Terbaru</span>
          </span>

          <h1 className="mt-3 text-xl font-extrabold leading-[1.12] tracking-tight text-white drop-shadow-xs sm:text-3xl md:text-4xl lg:text-[42px]">
            New Muslim Collection
          </h1>
          <p className="mt-2 text-[11px] leading-relaxed text-white/90 sm:text-xs md:mt-3 md:text-sm">
            Perpaduan warna burgundy, earth tone, dan potongan modest elegan untuk ibadah maupun aktivitas harian.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 md:mt-6">
            <a
              href="#new-arrival"
              className="inline-flex items-center gap-2 rounded-full bg-[#F7D3B5] px-4 py-2 text-xs font-bold text-[#1A2233] shadow-sm transition hover:bg-[#f3c6a0] md:px-5 md:py-2.5 md:text-sm"
            >
              <span>Shop Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            {onFilterPromo && (
              <button
                type="button"
                onClick={onFilterPromo}
                className="hidden md:inline-flex items-center rounded-full border border-white/35 bg-white/15 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/25"
              >
                Lihat Promo
              </button>
            )}
          </div>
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

      {/* 2-Card Split Showcase with Right-Aligned Clear Portraits & Gradient Fade */}
      <div className="mt-5 grid grid-cols-2 gap-3 md:mt-6 md:gap-4">
        <button
          type="button"
          onClick={() => onSelectCategory?.("women-outfit")}
          className="group relative flex min-h-[168px] md:min-h-[210px] flex-col justify-between overflow-hidden rounded-3xl bg-[#E7E2D8] p-3.5 sm:p-4 md:p-6 text-left transition hover:shadow-md"
        >
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[56%] sm:w-[50%] md:w-[40%] overflow-hidden">
            <Image
              src="/sample-product/product-08.jpeg"
              alt="Women Outfit"
              fill
              sizes="(max-width: 640px) 28vw, (max-width: 768px) 25vw, 240px"
              className="object-cover object-top transition-transform duration-300 group-hover:scale-105 will-change-transform"
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 -left-0.5 right-0 bg-gradient-to-r from-[#E7E2D8] via-[#E7E2D8]/50 via-35% to-transparent"
            />
          </div>

          <div className="relative z-10 max-w-[52%] md:max-w-[58%]">
            <p className="text-sm font-extrabold leading-tight text-[#1A2233] md:text-xl">
              Gamis &amp; Abaya
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-gray-700 md:text-xs">
              New Collection
            </p>
          </div>
          <span className="relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6B1A30] text-white shadow-sm transition group-hover:translate-x-0.5 md:h-9 md:w-9">
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory?.("men-outfit")}
          className="group relative flex min-h-[168px] md:min-h-[210px] flex-col justify-between overflow-hidden rounded-3xl bg-[#24354F] p-3.5 sm:p-4 md:p-6 text-left text-white transition hover:shadow-md"
        >
          <div className="pointer-events-none absolute inset-y-0 right-0 w-[56%] sm:w-[50%] md:w-[40%] overflow-hidden">
            <Image
              src="/sample-product/product-23.jpeg"
              alt="Men Outfit"
              fill
              sizes="(max-width: 640px) 28vw, (max-width: 768px) 25vw, 240px"
              className="object-cover object-top transition-transform duration-300 group-hover:scale-105 will-change-transform"
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 -left-0.5 right-0 bg-gradient-to-r from-[#24354F] via-[#24354F]/50 via-35% to-transparent"
            />
          </div>

          <div className="relative z-10 max-w-[52%] md:max-w-[58%]">
            <p className="text-sm font-extrabold leading-tight text-white md:text-xl">
              Koko &amp; Kurta
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-white/85 md:text-xs">
              Essentials
            </p>
          </div>
          <span className="relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7D3B5] text-[#1A2233] shadow-sm transition group-hover:translate-x-0.5 md:h-9 md:w-9">
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>
      </div>
    </section>
  );
}
