"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, ExternalLink, PackageCheck, XCircle } from "lucide-react";
import { formatRupiah } from "@/domain/pricing/pricing.service";
import { EmptyState } from "@/frontend/components/layout/EmptyState";

export interface OrderViewItem {
  readonly id: string;
  readonly productNameSnapshot: string;
  readonly variantSnapshot: string;
  readonly priceAtPurchase: number;
  readonly quantity: number;
}

export interface OrderView {
  readonly id: string;
  readonly orderNumber: string;
  readonly guestName: string;
  readonly guestPhone: string;
  readonly totalAmount: number;
  readonly shippingCost: number;
  readonly courierCode: string;
  readonly status: string;
  readonly createdAtIso: string;
  readonly expiresAtIso: string;
  readonly paymentUrl: string | null;
  readonly paymentProvider: string;
  readonly items: readonly OrderViewItem[];
}

interface OrdersClientProps {
  readonly orders: readonly OrderView[];
  readonly highlightedOrderNumber?: string;
  readonly allowDemoPayment?: boolean;
}

export function OrdersClient({
  orders,
  highlightedOrderNumber,
  allowDemoPayment = false,
}: OrdersClientProps) {
  const router = useRouter();
  const [payingOrder, setPayingOrder] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirmDemoPay = async (orderNumber: string) => {
    setPayingOrder(orderNumber);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/pay`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal konfirmasi pembayaran.");
      } else {
        router.refresh();
      }
    } catch {
      setErrorMsg("Kesalahan jaringan saat konfirmasi pembayaran.");
    } finally {
      setPayingOrder(null);
    }
  };

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<PackageCheck className="h-6 w-6" />}
        title="Belum Ada Pesanan"
        description="Pesanan yang Anda buat melalui halaman keranjang akan tampil di sini beserta status pembayaran dan kode QRIS."
        actionLabel="Mulai Belanja"
        actionHref="/"
      />
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {orders.map((order) => {
        const isPaid = order.status === "PAID";
        const isCancelled = order.status === "CANCELLED" || order.status === "REFUNDED";
        const isPending = order.status === "PENDING";
        const isHighlighted = order.orderNumber === highlightedOrderNumber;
        const hasExternalMidtransUrl = Boolean(
          order.paymentProvider === "MIDTRANS" &&
            order.paymentUrl &&
            order.paymentUrl.startsWith("https://")
        );

        return (
          <article
            key={order.id}
            className={`rounded-3xl border bg-white p-5 transition ${
              isHighlighted
                ? "border-[#24354F] shadow-md shadow-[#24354F]/10"
                : "border-[#E5E0D5]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F5F3EE] pb-3">
              <div>
                <span className="text-xs font-medium text-gray-500">
                  No. Pesanan
                </span>
                <h2 className="text-base font-extrabold text-[#1A2233]">
                  {order.orderNumber}
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  isPaid
                    ? "bg-emerald-50 text-emerald-700"
                    : isCancelled
                    ? "bg-rose-50 text-rose-700"
                    : "bg-[#F7D3B5] text-[#1A2233]"
                }`}
              >
                {isPaid ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Lunas (PAID)</span>
                  </>
                ) : isCancelled ? (
                  <>
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Kedaluwarsa / Dibatalkan</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" />
                    <span>Menunggu Pembayaran</span>
                  </>
                )}
              </span>
            </div>

            <div className="mt-3 text-xs text-gray-600">
              <span className="font-semibold text-[#1A2233]">
                {order.guestName}
              </span>{" "}
              • {order.guestPhone} • Kurir {order.courierCode.replace("_", " ")}
            </div>

            <ul className="mt-3 space-y-1.5 text-xs">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between text-gray-700"
                >
                  <span>
                    {item.productNameSnapshot} ({item.variantSnapshot}) ×{" "}
                    {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(item.priceAtPurchase * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex items-center justify-between border-t border-[#F5F3EE] pt-3 text-sm tabular-nums">
              <span className="font-medium text-gray-500">
                Total Bayar (termasuk ongkir {formatRupiah(order.shippingCost)})
              </span>
              <span className="text-base font-extrabold text-[#24354F]">
                {formatRupiah(order.totalAmount)}
              </span>
            </div>

            {isPending && (
              <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-[#F5F3EE] p-4 sm:flex-row sm:items-center sm:justify-between">
                {hasExternalMidtransUrl ? (
                  <>
                    <div>
                      <p className="text-xs font-bold text-[#1A2233]">
                        Pembayaran Resmi Midtrans (QRIS / Virtual Account / E-Wallet)
                      </p>
                      <p className="mt-0.5 text-[11px] text-gray-600">
                        Total:{" "}
                        <strong className="text-[#24354F]">
                          {formatRupiah(order.totalAmount)}
                        </strong>{" "}
                        • Berlaku 15 menit.
                      </p>
                    </div>
                    <a
                      href={order.paymentUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#24354F] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#19263A] shrink-0"
                    >
                      <span>Bayar via Midtrans</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-4">
                      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white p-1.5 shadow-2xs">
                        <Image
                          src="/images/qris-payment.png"
                          alt={`QRIS Pembayaran ${order.orderNumber}`}
                          fill
                          sizes="112px"
                          className="object-contain"
                        />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#1A2233]">
                          Scan QRIS Pembayaran
                        </p>
                        <p className="mt-0.5 text-[11px] text-gray-600">
                          KAYYIS SHOP • Total:{" "}
                          <strong className="text-[#24354F]">
                            {formatRupiah(order.totalAmount)}
                          </strong>
                        </p>
                        <p className="mt-1 text-[11px] text-gray-500">
                          {allowDemoPayment
                            ? "Setelah transfer, klik tombol konfirmasi di samping."
                            : "Menunggu konfirmasi otomatis dari payment gateway."}
                        </p>
                      </div>
                    </div>

                    {allowDemoPayment && (
                      <button
                        type="button"
                        disabled={payingOrder === order.orderNumber}
                        onClick={() => handleConfirmDemoPay(order.orderNumber)}
                        className="rounded-full bg-[#24354F] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#19263A] disabled:opacity-50 shrink-0"
                      >
                        {payingOrder === order.orderNumber
                          ? "Memverifikasi..."
                          : "Konfirmasi Bayar"}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
