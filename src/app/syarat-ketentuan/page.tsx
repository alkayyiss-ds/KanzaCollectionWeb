import Link from "next/link";
import { FileText } from "lucide-react";
import { STORE_BUSINESS_INFO } from "@/data/store-info.data";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Syarat & Ketentuan" />

      <div className="mx-auto max-w-4xl px-4 mt-4 md:px-6 md:pt-8 md:mt-0 lg:px-8">
        <article className="rounded-3xl border border-[#E5E0D5] bg-white p-6 md:p-8 shadow-2xs space-y-6 text-sm leading-relaxed text-gray-700">
          <header className="border-b border-[#F5F3EE] pb-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F7D3B5] px-3 py-1 text-[11px] font-bold text-[#1A2233]">
              <FileText className="h-3.5 w-3.5" />
              <span>Ketentuan Penggunaan Ritel Resmi</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1A2233] md:text-3xl">
              Syarat &amp; Ketentuan — {STORE_BUSINESS_INFO.name}
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Terakhir diperbarui: 30 Desember 2026 • Berlaku untuk seluruh transaksi dalam mata uang Rupiah (IDR)
            </p>
          </header>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              1. Ketentuan Penggunaan (Conditions of Use)
            </h2>
            <p>
              Layanan situs <strong>{STORE_BUSINESS_INFO.name}</strong> disediakan untuk Anda selaku pengguna dengan syarat Anda menerima seluruh syarat, ketentuan, kebijakan, dan pemberitahuan yang tercantum di halaman ini maupun bagian lain pada situs.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              2. Gambaran Umum &amp; Persetujuan (Overview)
            </h2>
            <p>
              Penggunaan Anda atas situs ini merupakan bentuk persetujuan Anda terhadap seluruh syarat, ketentuan, dan aturan yang berlaku tanpa pengecualian. Jika Anda tidak menyetujui seluruh bagian dari Syarat dan Ketentuan ini, mohon untuk segera menghentikan akses maupun penggunaan informasi atau produk dari situs {STORE_BUSINESS_INFO.name}.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              3. Perubahan Situs, Harga &amp; Ketentuan (Modification of Site &amp; Terms)
            </h2>
            <p>
              {STORE_BUSINESS_INFO.name} berhak mengubah, memodifikasi, memperbarui, atau menghentikan ketentuan, konten, harga (dalam mata uang{" "}
              <strong>Rupiah / IDR</strong>), maupun layanan melalui situs ini sewaktu-waktu. Apabila terjadi kesalahan pencantuman harga atau informasi produk, {STORE_BUSINESS_INFO.name} berhak melakukan penyesuaian harga atau membatalkan/menolak pesanan terkait dengan mengembalikan dana penuh bila pembayaran telah terjadi. Dengan terus menggunakan situs setelah pembaruan, Anda dianggap menyetujui perubahan tersebut.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              4. Hak Cipta &amp; Kekayaan Intelektual (Copyrights)
            </h2>
            <p>
              Situs ini dimiliki dan dioperasikan oleh <strong>{STORE_BUSINESS_INFO.name}</strong>. Seluruh materi, foto katalog, merek dagang, logo, teks, dan desain pada situs ini merupakan hak milik {STORE_BUSINESS_INFO.name} serta dilindungi oleh Undang-Undang Hak Cipta Republik Indonesia maupun hukum internasional yang berlaku. Dilarang menyalin, memproduksi ulang, mempublikasikan, mengunggah, atau mendistribusikan materi situs ini tanpa izin tertulis dari {STORE_BUSINESS_INFO.name}.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              5. Pendaftaran Akun &amp; Pembelian (Sign Up)
            </h2>
            <p>
              Untuk melakukan pembelian dan pelacakan pesanan, Anda perlu mendaftar atau masuk menggunakan akun Gmail yang valid. Anda wajib memberikan data yang akurat dan terkini (nama lengkap, nomor telepon/WhatsApp, dan alamat pengiriman). Anda bertanggung jawab penuh menjaga kerahasiaan akun serta kata sandi Anda, dan dilarang menyalahgunakan akun, memalsukan identitas, atau menyamar sebagai pihak lain. Seluruh pembayaran diproses aman langsung di halaman situs dalam mata uang <strong>Rupiah (IDR)</strong>.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              6. Komunikasi Elektronik (Electronic Communications)
            </h2>
            <p>
              Anda menyetujui bahwa {STORE_BUSINESS_INFO.name} dapat mengirimkan komunikasi elektronik melalui email (Gmail) atau WhatsApp terdaftar untuk keperluan aktivasi akun, status pesanan, nomor resi, pembaruan layanan, maupun penawaran khusus. Anda dapat menghubungi kami melalui halaman{" "}
              <Link href="/kontak" className="font-bold text-[#24354F] underline">
                Kontak Bisnis
              </Link>{" "}
              apabila ingin berhenti menerima informasi promosi.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              7. Deskripsi &amp; Tampilan Produk (Product Descriptions)
            </h2>
            <p>
              Kami senantiasa berupaya menampilkan deskripsi produk, detail ukuran, dan warna busana serta produk lainnya seakurat mungkin di setiap halaman produk. Namun demikian, {STORE_BUSINESS_INFO.name} tidak dapat menjamin akurasi mutlak warna pada layar perangkat Anda karena hasil tampilan warna dipengaruhi oleh kualitas dan kalibrasi layar/monitor masing-masing pengguna.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              8. Risiko Kehilangan Saat Pengiriman (Risk of Loss)
            </h2>
            <p>
              Seluruh pembelian di {STORE_BUSINESS_INFO.name} dikirim dari{" "}
              <strong>{STORE_BUSINESS_INFO.address}</strong> berdasarkan perjanjian pengiriman kurir ekspedisi mitra resmi. Dengan demikian, risiko kehilangan maupun hak kepemilikan barang beralih kepada pembeli pada saat paket telah diserahkan oleh toko kepada pihak jasa pengiriman dengan nomor resi yang sah.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              9. Syarat Pengembalian Produk &amp; Dana (Conditions of Returns)
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Pengajuan pengembalian produk harus dilakukan maksimal dalam{" "}
                <strong>7 (tujuh) hari</strong> sejak tanggal paket diterima oleh pembeli.
              </li>
              <li>
                Produk harus berada dalam <strong>kondisi asli/baru</strong>, belum dicuci, dan belum dipakai.
              </li>
              <li>
                Seluruh <strong>label dan tag produk asli masih terpasang utuh</strong>.
              </li>
              <li>
                Produk promo/diskon (<em>sale items</em>) tidak memenuhi syarat pengembalian, kecuali terbukti cacat produksi atau salah kirim dari pihak toko.
              </li>
              <li>
                Biaya pengiriman dan biaya penanganan awal tidak dapat dikembalikan (<em>non-refundable</em>). Detail lengkap tersedia di halaman{" "}
                <Link
                  href="/kebijakan-pengembalian"
                  className="font-bold text-[#24354F] underline"
                >
                  Kebijakan Pengembalian &amp; Dana
                </Link>
                .
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              10. Kebijakan Privasi (Privacy Policy)
            </h2>
            <p>
              Data pribadi Anda terjaga kerahasiaannya bersama kami. {STORE_BUSINESS_INFO.name} menjamin informasi yang Anda berikan tidak akan disalahgunakan, disewakan, atau diperjualbelikan kepada pihak lain, dan hanya digunakan untuk memproses pesanan, pengiriman, dan layanan pelanggan. Baca selengkapnya pada halaman{" "}
              <Link
                href="/kebijakan-privasi"
                className="font-bold text-[#24354F] underline"
              >
                Kebijakan Privasi
              </Link>
              .
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              11. Pembebasan Tanggung Jawab (Indemnity)
            </h2>
            <p>
              Anda setuju untuk mengganti rugi, membela, dan membebaskan{" "}
              {STORE_BUSINESS_INFO.name} dari setiap klaim pihak ketiga, kewajiban hukum, kerugian, maupun biaya wajar yang timbul akibat penyalahgunaan situs atau pelanggaran Anda terhadap Syarat dan Ketentuan ini.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              12. Penafian (Disclaimer)
            </h2>
            <p>
              {STORE_BUSINESS_INFO.name} berupaya menjaga pembaruan informasi katalog secara berkala, namun tidak bertanggung jawab atas ketersediaan konten atau penawaran produk yang telah kedaluwarsa maupun dihapus dari situs.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              13. Hukum yang Berlaku (Applicable Laws)
            </h2>
            <p>
              Syarat dan Ketentuan ini diatur dan ditafsirkan berdasarkan hukum yang berlaku di Negara Kesatuan Republik Indonesia.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#1A2233]">
              14. Pertanyaan &amp; Masukan (Questions and Feedback)
            </h2>
            <p>
              Kami terbuka terhadap pertanyaan, masukan, maupun keluhan terkait layanan, privasi, atau pesanan Anda. Silakan hubungi kami melalui email{" "}
              <a
                href={`mailto:${STORE_BUSINESS_INFO.email}`}
                className="font-bold text-[#24354F] underline"
              >
                {STORE_BUSINESS_INFO.email}
              </a>
              , WhatsApp{" "}
              <strong>{STORE_BUSINESS_INFO.whatsapp}</strong>, atau melalui halaman{" "}
              <Link href="/kontak" className="font-bold text-[#24354F] underline">
                Kontak Bisnis
              </Link>
              .
            </p>
          </section>

          <footer className="border-t border-[#F5F3EE] pt-4 text-xs text-gray-500">
            <p className="font-bold text-[#1A2233]">Pemberitahuan Hukum (Legal Notice)</p>
            <p className="mt-1">
              {STORE_BUSINESS_INFO.name} • {STORE_BUSINESS_INFO.address}. Copyright © 2026 {STORE_BUSINESS_INFO.name}. All Rights Reserved.
            </p>
          </footer>
        </article>
      </div>

      <BottomNav />
    </div>
  );
}
