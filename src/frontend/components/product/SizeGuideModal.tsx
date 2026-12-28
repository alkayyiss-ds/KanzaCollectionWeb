"use client";

import { X } from "lucide-react";

interface SizeGuideModalProps {
  readonly onClose: () => void;
}

const SIZE_ROWS = [
  { size: "S", chest: "96 cm", length: "132 cm / 70 cm" },
  { size: "M", chest: "102 cm", length: "136 cm / 72 cm" },
  { size: "L", chest: "108 cm", length: "138 cm / 74 cm" },
  { size: "XL", chest: "114 cm", length: "140 cm / 76 cm" },
] as const;

export function SizeGuideModal({ onClose }: SizeGuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Ukuran"
    >
      <button
        type="button"
        aria-label="Tutup panduan ukuran"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-extrabold tracking-tight text-[#1A2233]">
            Panduan Ukuran Busana Muslim
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E9DFCF] text-gray-500">
              <th className="py-2 font-semibold">Ukuran</th>
              <th className="py-2 font-semibold">Lingkar Dada</th>
              <th className="py-2 font-semibold">Panjang Baju</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-[#18181B] tabular-nums">
            {SIZE_ROWS.map((row) => (
              <tr key={row.size}>
                <td className="py-2.5 font-bold">{row.size}</td>
                <td className="py-2.5">{row.chest}</td>
                <td className="py-2.5">{row.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[11px] text-gray-500">
          *Toleransi ukuran 1–2 cm. Panjang baju menyesuaikan model (Gamis/Abaya vs Koko/Kurta).
        </p>
      </div>
    </div>
  );
}
