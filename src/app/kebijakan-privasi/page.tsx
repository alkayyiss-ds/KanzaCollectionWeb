import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { STORE_BUSINESS_INFO } from "@/data/store-info.data";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Kebijakan Privasi" />

      <div className="mx-auto max-w-4xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8">
        <article className="rounded-3xl border border-[#E5E0D5] bg-white p-6 md:p-8 shadow-2xs space-y-6 text-sm leading-relaxed text-gray-700">
          <header className="border-b border-[#F5F3EE] pb-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F7D3B5] px-3 py-1 text-[11px] font-bold text-[#1A2233]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Perlindungan Data Pelanggan</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1A2233] md:text-3xl">
              Kebijakan Privasi — {STORE_BUSINESS_INFO.name}
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Terakhir diperbarui: 30 Desember 2026
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              1. Komitmen Keamanan Data (Privacy Policy)
            </h2>
            <p>
              Informasi pribadi Anda aman bersama kami.{" "}
              <strong>{STORE_BUSINESS_INFO.name}</strong> memahami bahwa privasi sangat penting bagi seluruh pelanggan. Kami menjamin data yang Anda kirimkan (nama lengkap, alamat Gmail, nomor HP/WhatsApp, dan alamat pengiriman) tidak akan disalahgunakan, disewakan, atau dijual kepada pihak ketiga mana pun.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              2. Tujuan Penggunaan Informasi
            </h2>
            <p>
              Data Anda hanya digunakan secara terbatas untuk memproses penyelesaian pesanan, menghitung ongkos kirim, menerbitkan pembayaran aman (dalam mata uang{" "}
              <strong>Rupiah / IDR</strong>), mengirimkan email aktivasi akun dan status nomor resi pengiriman, serta menyusun rekomendasi produk yang relevan di akun pribadi Anda.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              3. Keamanan Transaksi &amp; Pembayaran
            </h2>
            <p>
              Seluruh komunikasi situs dilindungi enkripsi HTTPS/TLS serta gerbang pembayaran tersertifikasi Midtrans yang berjalan langsung di situs kami. {STORE_BUSINESS_INFO.name} tidak pernah menyimpan PIN, CVV, maupun kredensial rahasia perbankan Anda di database toko.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              4. Pertanyaan &amp; Permintaan Terkait Privasi
            </h2>
            <p>
              Bila Anda memiliki pertanyaan atau permintaan terkait data privasi Anda, silakan hubungi tim kami melalui email{" "}
              <a
                href={`mailto:${STORE_BUSINESS_INFO.email}`}
                className="font-bold text-[#24354F] underline"
              >
                {STORE_BUSINESS_INFO.email}
              </a>{" "}
              atau halaman{" "}
              <Link href="/kontak" className="font-bold text-[#24354F] underline">
                Kontak Bisnis
              </Link>
              .
            </p>
          </section>
        </article>
      </div>

      <BottomNav />
    </div>
  );
}
