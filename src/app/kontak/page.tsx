import Link from "next/link";
import { Building2, Clock, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { STORE_BUSINESS_INFO } from "@/data/store-info.data";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";

export default function ContactPage() {
  const digits = STORE_BUSINESS_INFO.whatsapp.replace(/[^0-9]/g, "");
  const waNumber = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Kontak Bisnis" />

      <div className="mx-auto max-w-4xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8 space-y-6">
        <header className="rounded-3xl border border-[#E5E0D5] bg-white p-6 md:p-8 shadow-2xs">
          <span className="inline-block rounded-full bg-[#F7D3B5] px-3 py-1 text-[11px] font-bold text-[#1A2233]">
            Layanan Pelanggan Resmi
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1A2233] md:text-3xl">
            Hubungi {STORE_BUSINESS_INFO.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Kami siap membantu pertanyaan seputar ketersediaan produk, detail ukuran busana muslim, status pengiriman, hingga pengajuan pengembalian produk atau dana.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-[#E5E0D5] bg-white p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#24354F]/10 text-[#24354F]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Nama Usaha
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#1A2233]">
                  {STORE_BUSINESS_INFO.name}
                </p>
                <p className="text-xs text-gray-500">
                  {STORE_BUSINESS_INFO.tagline}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4A0E17]/10 text-[#4A0E17]">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Alamat Bisnis &amp; Pengiriman
                </p>
                <p className="mt-0.5 text-sm font-semibold leading-relaxed text-[#1A2233]">
                  {STORE_BUSINESS_INFO.address}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E5E0D5] bg-white p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Telepon / WhatsApp Resmi
                </p>
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 block text-sm font-extrabold text-[#24354F] hover:underline"
                >
                  {STORE_BUSINESS_INFO.whatsapp}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Email Layanan Pelanggan
                </p>
                <a
                  href={`mailto:${STORE_BUSINESS_INFO.email}`}
                  className="mt-0.5 block text-sm font-extrabold text-[#24354F] hover:underline"
                >
                  {STORE_BUSINESS_INFO.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Jam Operasional
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#1A2233]">
                  {STORE_BUSINESS_INFO.operatingHours}
                </p>
              </div>
            </div>
          </div>
        </div>

        <section className="rounded-3xl border border-[#E5E0D5] bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#24354F] shrink-0" />
            <p className="text-xs text-gray-600">
              Seluruh harga produk dan transaksi diproses dalam{" "}
              <strong className="text-[#1A2233]">
                {STORE_BUSINESS_INFO.currencyLabel}
              </strong>{" "}
              langsung di situs resmi {STORE_BUSINESS_INFO.name}.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/syarat-ketentuan"
              className="rounded-full border border-[#E5E0D5] px-4 py-2 text-xs font-bold text-[#24354F] hover:bg-[#F5F3EE]"
            >
              Syarat &amp; Ketentuan
            </Link>
            <Link
              href="/kebijakan-pengembalian"
              className="rounded-full border border-[#E5E0D5] px-4 py-2 text-xs font-bold text-[#24354F] hover:bg-[#F5F3EE]"
            >
              Kebijakan Pengembalian
            </Link>
          </div>
        </section>
      </div>

      <BottomNav />
    </div>
  );
}
