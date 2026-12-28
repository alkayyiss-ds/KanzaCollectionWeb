"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Trash2, Minus, Plus, ShieldCheck, Lock, ExternalLink } from "lucide-react";
import { useCartStore } from "@/frontend/store/cart.store";
import { formatRupiah } from "@/domain/pricing/pricing.service";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";
import { EmptyState } from "@/frontend/components/layout/EmptyState";

const COURIER_OPTIONS = [
  { code: "SICEPAT_REG", label: "SiCepat Reguler", cost: 16000 },
  { code: "JNE_REG", label: "JNE Reguler", cost: 18000 },
  { code: "JNE_YES", label: "JNE YES (1 Hari)", cost: 30000 },
  { code: "INSTANT", label: "Kurir Instan", cost: 35000 },
] as const;

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [courierCode, setCourierCode] = useState<string>("JNE_REG");
  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (sessionRes) => {
        if (!active) return;
        if (!sessionRes.ok) {
          setIsLoggedIn(false);
          return;
        }
        const sessionData = (await sessionRes.json()) as {
          user?: { id?: string };
        } | null;
        if (!sessionData?.user?.id) {
          setIsLoggedIn(false);
          return;
        }

        setIsLoggedIn(true);
        const profileRes = await fetch("/api/profile");
        if (!active || !profileRes.ok) return;

        const data = await profileRes.json();
        const u = data.user;
        if (u) {
          if (u.name) setCustomerName((prev) => prev || u.name);
          if (u.phone) setCustomerPhone((prev) => prev || u.phone);
          const addr = u.addresses?.[0];
          if (addr?.fullAddress) {
            setShippingAddress((prev) => prev || addr.fullAddress);
          }
          if (addr?.city) setCity((prev) => prev || addr.city);
          if (addr?.province) setProvince((prev) => prev || addr.province);
          if (addr?.postalCode) setPostalCode((prev) => prev || addr.postalCode);
        }
      })
      .catch(() => {
        if (active) setIsLoggedIn(false);
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const [checkoutResult, setCheckoutResult] = useState<{
    readonly orderNumber?: string;
    readonly totalAmount?: number;
    readonly paymentUrl?: string;
    readonly paymentProvider?: "MIDTRANS" | "QRIS_DEMO";
    readonly error?: string;
  } | null>(null);

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const selectedCourier =
    COURIER_OPTIONS.find((c) => c.code === courierCode) ?? COURIER_OPTIONS[1];
  const shippingCost = items.length > 0 ? selectedCourier.cost : 0;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    setCheckoutResult(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          customerName,
          customerPhone,
          shippingAddress,
          ...(city ? { city } : {}),
          ...(province ? { province } : {}),
          ...(postalCode ? { postalCode } : {}),
          courierCode,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setCheckoutResult({ error: data.error ?? "Checkout gagal." });
      } else {
        setCheckoutResult({
          orderNumber: data.orderNumber,
          totalAmount: data.totalAmount,
          paymentUrl: data.paymentUrl,
          paymentProvider: data.paymentProvider,
        });
        clearCart();
      }
    } catch {
      setCheckoutResult({ error: "Terjadi kesalahan jaringan. Coba lagi." });
    } finally {
      setSubmitting(false);
    }
  };

  const isExternalPayment = Boolean(
    checkoutResult?.paymentProvider === "MIDTRANS" &&
      checkoutResult?.paymentUrl?.startsWith("https://")
  );

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Keranjang & Checkout" />

      <div className="mx-auto max-w-7xl px-4 md:px-6 md:pt-8 lg:px-8">
        <h1 className="hidden md:block text-2xl font-extrabold tracking-tight text-[#1A2233] mb-6">
          Keranjang &amp; Checkout
        </h1>
        {checkoutResult?.orderNumber && (
          <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-[#24354F] bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div className="relative h-36 w-36 shrink-0 overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white p-1.5 mx-auto sm:mx-0">
              <Image
                src="/images/qris-payment.png"
                alt="QRIS Pembayaran"
                fill
                sizes="144px"
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#24354F]">
                Order Berhasil Dibuat ({checkoutResult.orderNumber})
              </h2>
              <p className="mt-1 text-xs text-gray-700">
                Stok dikunci selama 15 menit. Total tagihan:{" "}
                <strong className="text-[#1A2233]">
                  {formatRupiah(checkoutResult.totalAmount ?? 0)}
                </strong>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {isExternalPayment && checkoutResult.paymentUrl ? (
                  <a
                    href={checkoutResult.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#24354F] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#19263A]"
                  >
                    <span>Bayar Sekarang via Midtrans</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  checkoutResult.paymentUrl && (
                    <Link
                      href={checkoutResult.paymentUrl}
                      className="inline-block rounded-full bg-[#24354F] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#19263A]"
                    >
                      Lihat &amp; Konfirmasi Pesanan
                    </Link>
                  )
                )}
              </div>
            </div>
          </div>
        )}

        {checkoutResult?.error && (
          <div className="mb-4 rounded-2xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {checkoutResult.error}
          </div>
        )}

        {items.length === 0 ? (
          <div className="mt-8 md:mt-0">
            <EmptyState
              title="Keranjang belanjamu masih kosong"
              description="Yuk temukan koleksi busana muslim, tas, dan parfume favoritmu."
              actionLabel="Mulai Belanja"
              actionHref="/"
            />
          </div>
        ) : (
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
            <ul className="space-y-3 lg:col-span-7">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="flex gap-3 rounded-2xl border border-gray-100 bg-[#F8F9FA] p-3"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white">
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="80px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-gray-500">
                          {item.brandName} • Size {item.size}
                        </p>
                        <h3 className="text-sm font-bold text-gray-900">
                          {item.productName}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label="Hapus item"
                        className="text-gray-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-gray-900 tabular-nums">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </span>
                      <div className="flex items-center gap-2 rounded-lg bg-white px-2 py-1 border border-gray-200">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {authChecked && !isLoggedIn ? (
              <div className="mt-6 rounded-3xl border border-[#E5E0D5] bg-white p-6 text-center shadow-xs lg:col-span-5 lg:mt-0 lg:sticky lg:top-24">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7D3B5] text-[#1A2233]">
                  <Lock className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-base font-extrabold text-[#1A2233]">
                  Login Diperlukan untuk Membeli
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                  Silakan masuk dengan akun Gmail Anda terlebih dahulu agar pesanan dan alamat pengiriman tersimpan aman.
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Link
                    href="/login?next=/cart"
                    className="w-full rounded-full bg-[#24354F] py-3 text-sm font-bold text-white transition hover:bg-[#19263A]"
                  >
                    Masuk Sekarang
                  </Link>
                  <Link
                    href="/register"
                    className="w-full rounded-full border border-[#24354F] bg-white py-2.5 text-xs font-bold text-[#24354F] transition hover:bg-[#F5F3EE]"
                  >
                    Belum Punya Akun? Daftar Gmail
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleCheckout}
                className="mt-6 space-y-3 lg:col-span-5 lg:mt-0 lg:sticky lg:top-24 lg:rounded-3xl lg:border lg:border-gray-100 lg:bg-white lg:p-6 lg:shadow-sm"
              >
                <h2 className="text-sm font-bold text-gray-900">
                  Alamat &amp; Kurir Pengiriman
                </h2>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama Lengkap Penerima"
                  className="w-full rounded-xl bg-[#F2F3F5] px-4 py-3 text-sm focus:outline-none"
                />
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Nomor WhatsApp (08xxxxxxxx)"
                  className="w-full rounded-xl bg-[#F2F3F5] px-4 py-3 text-sm focus:outline-none"
                />
                <textarea
                  required
                  rows={2}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Alamat lengkap, kecamatan, dan kode pos"
                  className="w-full rounded-xl bg-[#F2F3F5] px-4 py-3 text-sm focus:outline-none"
                />
                <select
                  aria-label="Pilih kurir pengiriman"
                  value={courierCode}
                  onChange={(e) => setCourierCode(e.target.value)}
                  className="w-full rounded-xl bg-[#F2F3F5] px-4 py-3 text-sm font-semibold text-[#1A2233] focus:outline-none"
                >
                  {COURIER_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label} — {formatRupiah(c.cost)}
                    </option>
                  ))}
                </select>

                <div className="rounded-2xl bg-[#F8F9FA] p-4 space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatRupiah(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Ongkos Kirim ({selectedCourier.label})</span>
                    <span>{formatRupiah(shippingCost)}</span>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-2 font-extrabold text-gray-900">
                    <span>Total Bayar</span>
                    <span>{formatRupiah(subtotal + shippingCost)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !authChecked}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#24354F] py-3.5 text-sm font-extrabold text-white transition hover:bg-[#19263A] disabled:opacity-50"
                >
                  <ShieldCheck className="h-4 w-4 text-[#F7D3B5]" />
                  <span>
                    {submitting
                      ? "Memproses Order..."
                      : "Checkout & Bayar via Payment Gateway"}
                  </span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
