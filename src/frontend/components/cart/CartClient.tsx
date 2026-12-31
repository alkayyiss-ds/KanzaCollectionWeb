"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trash2,
  Minus,
  Plus,
  ShieldCheck,
  Lock,
  Truck,
  CreditCard,
} from "lucide-react";
import { useCartStore } from "@/frontend/store/cart.store";
import { formatRupiah } from "@/domain/pricing/pricing.service";
import {
  PAYMENT_METHODS,
  PaymentMethodCode,
  calculatePaymentAdminFee,
  getPaymentMethodOption,
} from "@/domain/pricing/payment-methods";
import {
  INDONESIA_PROVINCES,
  getCitiesByProvince,
} from "@/data/indonesia-regions.data";
import { EmptyState } from "@/frontend/components/layout/EmptyState";
import {
  MidtransSnapScript,
  openMidtransSnapPopup,
} from "@/frontend/components/payment/MidtransSnapScript";

interface ShippingOption {
  readonly code: string;
  readonly courierName: string;
  readonly service: string;
  readonly description: string;
  readonly cost: number;
  readonly etd: string;
}

const DEFAULT_SHIPPING_OPTIONS: readonly ShippingOption[] = [
  {
    code: "JNE_REG",
    courierName: "JNE Express",
    service: "REG",
    description: "Layanan Reguler",
    cost: 18000,
    etd: "2-4 hari",
  },
];

interface CartClientProps {
  readonly midtransClientKey: string;
  readonly isMidtransProduction: boolean;
}

export function CartClient({
  midtransClientKey,
  isMidtransProduction,
}: CartClientProps) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [province, setProvince] = useState("Jawa Timur");
  const [city, setCity] = useState("Kab. Situbondo");
  const [postalCode, setPostalCode] = useState("");
  const [courierCode, setCourierCode] = useState<string>("JNE_REG");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>("QRIS");
  const [shippingOptions, setShippingOptions] = useState<
    readonly ShippingOption[]
  >(DEFAULT_SHIPPING_OPTIONS);
  const [shippingSource, setShippingSource] = useState<
    "rajaongkir" | "zone_situbondo"
  >("zone_situbondo");
  const [weightGrams, setWeightGrams] = useState<number>(350);
  const [loadingRates, setLoadingRates] = useState(false);

  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [checkoutResult, setCheckoutResult] = useState<{
    readonly orderNumber?: string;
    readonly totalAmount?: number;
    readonly snapToken?: string;
    readonly paymentProvider?: "MIDTRANS" | "QRIS_DEMO";
    readonly error?: string;
  } | null>(null);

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
          if (addr?.province) setProvince(addr.province);
          if (addr?.city) setCity(addr.city);
          if (addr?.postalCode) setPostalCode(addr.postalCode);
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

  useEffect(() => {
    if (items.length === 0) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingRates(true);
      try {
        const res = await fetch("/api/shipping/rates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            province,
            city,
            postalCode,
            items: items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
          }),
        });
        if (!active || !res.ok) return;
        const data = (await res.json()) as {
          source?: "rajaongkir" | "zone_situbondo";
          weightGrams?: number;
          rates?: ShippingOption[];
        };
        if (Array.isArray(data.rates) && data.rates.length > 0) {
          setShippingOptions(data.rates);
          setShippingSource(data.source ?? "zone_situbondo");
          if (typeof data.weightGrams === "number") {
            setWeightGrams(data.weightGrams);
          }
          setCourierCode((prev) =>
            data.rates!.some((r) => r.code === prev) ? prev : data.rates![0].code
          );
        }
      } catch {
        // Keep existing fallback options
      } finally {
        if (active) setLoadingRates(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [province, city, postalCode, items]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const selectedCourier =
    shippingOptions.find((c) => c.code === courierCode) ?? shippingOptions[0];
  const shippingCost = items.length > 0 ? selectedCourier?.cost ?? 18000 : 0;
  const selectedPaymentOption = getPaymentMethodOption(paymentMethod);
  const adminFee =
    items.length > 0
      ? calculatePaymentAdminFee(paymentMethod, subtotal + shippingCost)
      : 0;
  const totalPay = subtotal + shippingCost + adminFee;
  const availableCities = getCitiesByProvince(province);

  const handleProvinceChange = (nextProv: string) => {
    setProvince(nextProv);
    const cities = getCitiesByProvince(nextProv);
    setCity(cities[0] ?? "");
  };

  const launchSnapInPage = (
    snapToken: string,
    orderNumber: string,
    notifyIfNotReady = false
  ) => {
    const opened = openMidtransSnapPopup(snapToken, {
      onSuccess: () => router.push(`/orders?created=${encodeURIComponent(orderNumber)}`),
      onPending: () => router.push(`/orders?created=${encodeURIComponent(orderNumber)}`),
      onError: () =>
        setCheckoutResult((prev) => ({
          ...prev,
          error:
            "Proses pembayaran mengalami kendala. Silakan coba buka ulang popup pembayaran.",
        })),
      onClose: () => router.push(`/orders?created=${encodeURIComponent(orderNumber)}`),
    });
    if (!opened && notifyIfNotReady) {
      setCheckoutResult((prev) => ({
        ...prev,
        error: "Modul pembayaran sedang dimuat. Silakan klik tombol Bayar Sekarang kembali.",
      }));
    }
    return opened;
  };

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
          city,
          province,
          postalCode,
          courierCode: selectedCourier?.code ?? courierCode,
          paymentMethod,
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
          snapToken: data.snapToken,
          paymentProvider: data.paymentProvider,
        });
        clearCart();

        // Open Midtrans Snap embedded popup directly on our domain (no external redirect)
        if (data.paymentProvider === "MIDTRANS" && data.snapToken) {
          launchSnapInPage(data.snapToken, data.orderNumber);
        }
      }
    } catch {
      setCheckoutResult({ error: "Terjadi kesalahan jaringan. Coba lagi." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <MidtransSnapScript
        clientKey={midtransClientKey}
        isProduction={isMidtransProduction}
      />

      {checkoutResult?.orderNumber && (
        <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-[#24354F] bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white p-1.5 mx-auto sm:mx-0">
            <Image
              src="/images/qris-payment.png"
              alt="Pembayaran Kanza Collection"
              fill
              sizes="128px"
              className="object-contain"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-base font-extrabold text-[#24354F]">
              Order Berhasil Dibuat ({checkoutResult.orderNumber})
            </h2>
            <p className="mt-1 text-xs text-gray-700">
              Stok dikunci selama 15 menit. Total tagihan (IDR):{" "}
              <strong className="text-[#1A2233]">
                {formatRupiah(checkoutResult.totalAmount ?? 0)}
              </strong>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {checkoutResult.paymentProvider === "MIDTRANS" &&
                checkoutResult.snapToken && (
                  <button
                    type="button"
                    onClick={() =>
                      launchSnapInPage(
                        checkoutResult.snapToken!,
                        checkoutResult.orderNumber!,
                        true
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#24354F] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#19263A]"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Bayar Sekarang (Di Halaman Ini)</span>
                  </button>
                )}
              <Link
                href={`/orders?created=${encodeURIComponent(
                  checkoutResult.orderNumber
                )}`}
                className="inline-block rounded-full border border-[#24354F] bg-white px-5 py-2.5 text-xs font-bold text-[#24354F] transition hover:bg-[#F5F3EE]"
              >
                Lihat Status &amp; Lacak Pesanan
              </Link>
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
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-gray-900">
                  Alamat &amp; Kurir Pengiriman
                </h2>
                <span className="rounded-full bg-[#F5F3EE] px-2.5 py-0.5 text-[10px] font-bold text-[#24354F]">
                  {shippingSource === "rajaongkir"
                    ? "Live RajaOngkir"
                    : "Zona Situbondo"}
                </span>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-[#F5F3EE] px-3 py-2 text-[11px] text-gray-600">
                <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#24354F]" />
                <span>
                  Dikirim dari{" "}
                  <strong className="text-[#1A2233]">
                    Kab. Situbondo (Jl. Anggrek GG 10 No 12, 68312)
                  </strong>{" "}
                  • Estimasi berat {weightGrams}g
                </span>
              </div>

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
              <div className="grid grid-cols-2 gap-2">
                <select
                  required
                  aria-label="Provinsi tujuan"
                  value={province}
                  onChange={(e) => handleProvinceChange(e.target.value)}
                  className="w-full rounded-xl bg-[#F2F3F5] px-3 py-2.5 text-xs font-semibold text-[#1A2233] focus:outline-none"
                >
                  <option value="">-- Provinsi --</option>
                  {INDONESIA_PROVINCES.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  required
                  aria-label="Kota tujuan"
                  disabled={!province || availableCities.length === 0}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl bg-[#F2F3F5] px-3 py-2.5 text-xs font-semibold text-[#1A2233] focus:outline-none disabled:opacity-50"
                >
                  <option value="">-- Kota / Kab --</option>
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <textarea
                  required
                  rows={2}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Alamat jalan, nomor rumah, RT/RW"
                  className="col-span-2 w-full rounded-xl bg-[#F2F3F5] px-4 py-2.5 text-sm focus:outline-none"
                />
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="Kode Pos"
                  className="w-full rounded-xl bg-[#F2F3F5] px-3 py-2.5 text-sm focus:outline-none"
                />
              </div>
              <select
                aria-label="Pilih kurir pengiriman"
                disabled={loadingRates}
                value={selectedCourier?.code ?? courierCode}
                onChange={(e) => setCourierCode(e.target.value)}
                className="w-full rounded-xl bg-[#F2F3F5] px-4 py-3 text-sm font-semibold text-[#1A2233] focus:outline-none"
              >
                {shippingOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.courierName} {c.service} ({c.etd}) — {formatRupiah(c.cost)}
                  </option>
                ))}
              </select>

              <div>
                <label
                  htmlFor="checkout-payment-method"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-gray-700"
                >
                  <CreditCard className="h-3.5 w-3.5 text-[#24354F]" />
                  <span>Metode Pembayaran</span>
                </label>
                <select
                  id="checkout-payment-method"
                  aria-label="Pilih metode pembayaran"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethodCode)
                  }
                  className="w-full rounded-xl bg-[#F2F3F5] px-4 py-3 text-sm font-semibold text-[#1A2233] focus:outline-none"
                >
                  {PAYMENT_METHODS.map((pm) => {
                    const estFee = calculatePaymentAdminFee(
                      pm.code,
                      subtotal + shippingCost
                    );
                    return (
                      <option key={pm.code} value={pm.code}>
                        {pm.label} —{" "}
                        {estFee === 0
                          ? "Gratis Biaya Admin"
                          : `Admin ${formatRupiah(estFee)} (${pm.feeLabel})`}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="rounded-2xl bg-[#F8F9FA] p-4 space-y-1.5 text-sm tabular-nums">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>
                    Ongkos Kirim ({selectedCourier?.courierName ?? "Kurir"}{" "}
                    {selectedCourier?.service ?? ""})
                  </span>
                  <span>
                    {loadingRates ? "Menghitung..." : formatRupiah(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>
                    Biaya Admin ({selectedPaymentOption.code} •{" "}
                    {selectedPaymentOption.feeLabel})
                  </span>
                  <span className={adminFee === 0 ? "font-semibold text-emerald-700" : ""}>
                    {adminFee === 0 ? "Gratis" : formatRupiah(adminFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 font-extrabold text-gray-900">
                  <span>Total Bayar (IDR)</span>
                  <span>{formatRupiah(totalPay)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !authChecked || loadingRates}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#24354F] py-3.5 text-sm font-extrabold text-white transition hover:bg-[#19263A] disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4 text-[#F7D3B5]" />
                <span>
                  {submitting
                    ? "Memproses Order..."
                    : "Checkout & Bayar di Halaman Ini"}
                </span>
              </button>

              <p className="text-center text-[10px] leading-relaxed text-gray-500">
                Pembayaran diproses aman dalam mata uang Rupiah (IDR) di halaman ini. Dengan checkout, Anda menyetujui{" "}
                <Link href="/syarat-ketentuan" className="underline">
                  Syarat &amp; Ketentuan
                </Link>{" "}
                dan{" "}
                <Link href="/kebijakan-pengembalian" className="underline">
                  Kebijakan Pengembalian
                </Link>
                .
              </p>
            </form>
          )}
        </div>
      )}
    </>
  );
}
