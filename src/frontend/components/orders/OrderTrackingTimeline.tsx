"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Package,
  PackageCheck,
  Receipt,
  Truck,
  XCircle,
} from "lucide-react";

export interface TrackingEventView {
  readonly id: string;
  readonly status: string;
  readonly title: string;
  readonly description: string;
  readonly location: string | null;
  readonly createdAtIso: string;
}

interface OrderTrackingTimelineProps {
  readonly status: string;
  readonly courierCode: string;
  readonly trackingNumber: string | null;
  readonly trackingEvents: readonly TrackingEventView[];
  readonly compact?: boolean;
}

const PROGRESS_STEPS = [
  { key: "PENDING", label: "Dibuat", icon: Receipt },
  { key: "PAID", label: "Dibayar", icon: CheckCircle2 },
  { key: "PACKING", label: "Dikemas", icon: Package },
  { key: "SHIPPED", label: "Dikirim", icon: Truck },
  { key: "DELIVERED", label: "Tiba / Selesai", icon: PackageCheck },
] as const;

const STATUS_STEP_INDEX: Record<string, number> = {
  PENDING: 0,
  PAID: 1,
  PACKING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
  COMPLETED: 4,
};

export interface OrderStatusPresentation {
  readonly label: string;
  readonly badgeClass: string;
  readonly isTerminalNegative: boolean;
}

export function getOrderStatusPresentation(
  status: string
): OrderStatusPresentation {
  switch (status) {
    case "PAID":
      return {
        label: "Lunas (PAID)",
        badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200",
        isTerminalNegative: false,
      };
    case "PACKING":
      return {
        label: "Sedang Dikemas",
        badgeClass: "bg-amber-50 text-amber-800 border border-amber-200",
        isTerminalNegative: false,
      };
    case "SHIPPED":
      return {
        label: "Dalam Pengiriman",
        badgeClass: "bg-sky-50 text-sky-700 border border-sky-200",
        isTerminalNegative: false,
      };
    case "DELIVERED":
      return {
        label: "Paket Tiba",
        badgeClass: "bg-teal-50 text-teal-700 border border-teal-200",
        isTerminalNegative: false,
      };
    case "COMPLETED":
      return {
        label: "Selesai",
        badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-300",
        isTerminalNegative: false,
      };
    case "CANCELLED":
      return {
        label: "Dibatalkan",
        badgeClass: "bg-rose-50 text-rose-700 border border-rose-200",
        isTerminalNegative: true,
      };
    case "REFUNDED":
      return {
        label: "Dana Dikembalikan",
        badgeClass: "bg-gray-100 text-gray-700 border border-gray-200",
        isTerminalNegative: true,
      };
    default:
      return {
        label: "Menunggu Pembayaran",
        badgeClass: "bg-[#F7D3B5] text-[#1A2233] border border-[#EBC09D]",
        isTerminalNegative: false,
      };
  }
}

function formatCheckpointTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OrderTrackingTimeline({
  status,
  courierCode,
  trackingNumber,
  trackingEvents,
  compact = false,
}: OrderTrackingTimelineProps) {
  const [copied, setCopied] = useState(false);

  const isNegative = status === "CANCELLED" || status === "REFUNDED";
  const activeStepIndex = STATUS_STEP_INDEX[status] ?? 0;

  const eventsToRender: readonly TrackingEventView[] =
    trackingEvents.length > 0
      ? [...trackingEvents].reverse()
      : [
          {
            id: "fallback",
            status,
            title: getOrderStatusPresentation(status).label,
            description:
              status === "PENDING"
                ? "Pesanan menunggu pembayaran dari pelanggan."
                : "Status pesanan terbaru tercatat di sistem toko.",
            location: "Kab. Situbondo",
            createdAtIso: "",
          },
        ];

  const handleCopyResi = async () => {
    if (!trackingNumber) return;
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[#E5E0D5] bg-[#FAF8F4] ${
        compact ? "p-3.5" : "p-4 md:p-5"
      } space-y-4`}
    >
      {/* Courier & Tracking Number Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5]/80 pb-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1A2233]">
          <Truck className="h-4 w-4 text-[#4A0E17]" />
          <span>Ekspedisi: {courierCode.toUpperCase()}</span>
        </div>

        {trackingNumber ? (
          <div className="flex items-center gap-2 rounded-full border border-[#E5E0D5] bg-white px-3 py-1">
            <span className="text-[11px] text-gray-500">No. Resi:</span>
            <span className="font-mono text-xs font-extrabold text-[#1A2233]">
              {trackingNumber}
            </span>
            <button
              type="button"
              onClick={handleCopyResi}
              aria-label="Salin nomor resi"
              className="inline-flex items-center gap-1 rounded-full bg-[#F5F3EE] px-2 py-0.5 text-[10px] font-bold text-[#24354F] transition hover:bg-[#E5E0D5]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span className="text-emerald-700">Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-gray-500 border border-[#E5E0D5]">
            <Clock className="h-3 w-3" />
            Resi belum diterbitkan
          </span>
        )}
      </div>

      {/* 5-Stage Progress Bar or Cancelled Banner */}
      {isNegative ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>
            {status === "REFUNDED"
              ? "Dana pesanan telah dikembalikan."
              : "Pesanan ini dibatalkan / kedaluwarsa."}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {PROGRESS_STEPS.map((step, index) => {
            const StepIcon = step.icon;
            const reached = index <= activeStepIndex;
            const isCurrent = index === activeStepIndex;
            return (
              <div key={step.key} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                    isCurrent
                      ? "border-[#4A0E17] bg-[#4A0E17] text-white shadow-xs"
                      : reached
                      ? "border-[#24354F] bg-[#24354F] text-white"
                      : "border-[#E5E0D5] bg-white text-gray-400"
                  }`}
                >
                  <StepIcon className="h-3.5 w-3.5" />
                </div>
                <span
                  className={`mt-1.5 text-[10px] leading-tight sm:text-[11px] ${
                    reached ? "font-bold text-[#1A2233]" : "font-medium text-gray-400"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Chronological Tracking Log */}
      <div className="space-y-2.5 pt-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
          Riwayat Perjalanan Paket
        </p>
        <ol className="relative ml-2 border-l border-[#E5E0D5] space-y-3 pl-4">
          {eventsToRender.map((ev, index) => {
            const isLatest = index === 0;
            return (
              <li key={ev.id} className="relative">
                <span
                  className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white ${
                    isLatest ? "bg-[#4A0E17] ring-2 ring-[#F7D3B5]" : "bg-gray-300"
                  }`}
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p
                    className={`text-xs ${
                      isLatest
                        ? "font-extrabold text-[#1A2233]"
                        : "font-semibold text-gray-700"
                    }`}
                  >
                    {ev.title}
                  </p>
                  <span className="text-[10px] font-medium text-gray-400">
                    {formatCheckpointTime(ev.createdAtIso)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-gray-600">
                  {ev.description}
                </p>
                {ev.location && (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#24354F]">
                    <MapPin className="h-3 w-3" />
                    <span>{ev.location}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
