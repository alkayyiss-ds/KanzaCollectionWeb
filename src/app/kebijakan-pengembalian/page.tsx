import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { STORE_BUSINESS_INFO } from "@/data/store-info.data";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";

export default function RefundPolicyPage() {
  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Kebijakan Pengembalian" />

      <div className="mx-auto max-w-4xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8">
        <article className="rounded-3xl border border-[#E5E0D5] bg-white p-6 md:p-8 shadow-2xs space-y-6">
          <header className="border-b border-[#F5F3EE] pb-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F7D3B5] px-3 py-1 text-[11px] font-bold text-[#1A2233]">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ketentuan Retur &amp; Pengembalian Dana</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1A2233] md:text-3xl">
              Kebijakan Pengembalian Produk &amp; Dana
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              {STORE_BUSINESS_INFO.name} • Seluruh pengembalian dana diproses dalam mata uang Rupiah (IDR)
            </p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-gray-700">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              1. Syarat Pengembalian Produk (Conditions of Returns)
            </h2>
            <p>
              Pembeli berhak mengajukan pengembalian produk atau penukaran apabila memenuhi seluruh syarat berikut sesuai ketentuan layanan {STORE_BUSINESS_INFO.name}:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Produk harus diajukan pengembaliannya maksimal{" "}
                <strong>7 (tujuh) hari</strong> terhitung sejak tanggal paket diterima oleh pembeli.
              </li>
              <li>
                Produk harus berada dalam <strong>kondisi asli (original condition)</strong>, belum pernah dipakai, belum dicuci, dan tidak berbau parfum/noda baru.
              </li>
              <li>
                Seluruh <strong>tag, hangtag, dan label asli masih terpasang lengkap</strong> bersama kemasan aslinya.
              </li>
              <li>
                <strong>Produk diskon/promo (<em>sale items</em>) tidak dapat dikembalikan</strong>, kecuali terdapat cacat produksi atau kesalahan pengiriman ukuran/model dari pihak toko.
              </li>
              <li>
                Melampirkan foto dan video unboxing paket sejak segel utuh beserta nomor pesanan (contoh: <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">KNZ-XXXX</code>).
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-gray-700">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              2. Ongkos Kirim &amp; Pengembalian Dana (Refund Policy)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Biaya pengiriman dan biaya penanganan awal tidak dapat dikembalikan</strong> (<em>Shipping and handling charges are not refundable</em>), kecuali bila retur disebabkan oleh kesalahan pengiriman atau cacat produk dari pihak {STORE_BUSINESS_INFO.name}.
              </li>
              <li>
                Apabila produk pengganti tidak tersedia atau pembatalan pesanan disetujui, pengembalian dana diproses penuh sesuai nilai produk dalam mata uang{" "}
                <strong>Rupiah (IDR)</strong> dalam waktu <strong>3–7 hari kerja</strong> setelah paket retur tiba dan diverifikasi tim kami.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-gray-700">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              3. Alamat Pengembalian &amp; Kontak Layanan Pelanggan
            </h2>
            <p>
              Untuk memulai proses retur atau refund, hubungi WhatsApp resmi{" "}
              <strong>{STORE_BUSINESS_INFO.whatsapp}</strong> atau email{" "}
              <a
                href={`mailto:${STORE_BUSINESS_INFO.email}`}
                className="font-bold text-[#24354F] underline"
              >
                {STORE_BUSINESS_INFO.email}
              </a>{" "}
              (jam kerja {STORE_BUSINESS_INFO.operatingHours}). Paket retur dikirimkan ke alamat toko:{" "}
              <strong>{STORE_BUSINESS_INFO.address}</strong>.
            </p>
          </section>

          <footer className="border-t border-[#F5F3EE] pt-4 flex flex-wrap gap-3 text-xs text-gray-500">
            <Link href="/kontak" className="font-bold text-[#24354F] underline">
              Lihat Kontak Bisnis
            </Link>
            <span>•</span>
            <Link
              href="/syarat-ketentuan"
              className="font-bold text-[#24354F] underline"
            >
              Syarat &amp; Ketentuan
            </Link>
            <span>•</span>
            <Link
              href="/kebijakan-privasi"
              className="font-bold text-[#24354F] underline"
            >
              Kebijakan Privasi
            </Link>
          </footer>
        </article>
      </div>

      <BottomNav />
    </div>
  );
}

