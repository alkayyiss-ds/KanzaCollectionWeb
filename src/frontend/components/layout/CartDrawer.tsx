"use client";

import Image from "next/image";
import Link from "next/link";
import { X, Trash2, Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import { useCartStore } from "@/frontend/store/cart.store";
import { formatRupiah } from "@/domain/pricing/pricing.service";
import { EmptyState } from "./EmptyState";

export function CartDrawer() {
  const isOpen = useCartStore((s) => s.isDrawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Belanja"
    >
      <button
        type="button"
        aria-label="Tutup keranjang"
        onClick={closeDrawer}
        className="fixed inset-0 bg-[#1A2233]/40 backdrop-blur-[2px] transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#F5F3EE] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E0D5] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAE5DC] text-[#24354F]">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#1A2233]">
                Keranjang Anda
              </h2>
              <p className="text-xs text-gray-500">{totalQty} item dipilih</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Tutup panel keranjang"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-gray-600 transition hover:bg-gray-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                icon={<ShoppingBag className="h-6 w-6" />}
                title="Keranjang Masih Kosong"
                description="Jelajahi koleksi busana muslim, tas, dan parfume kami."
                actionLabel="Lanjut Belanja"
                onAction={closeDrawer}
              />
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="flex gap-3.5 rounded-2xl border border-[#E5E0D5] bg-white p-3"
                >
                  <Link
                    href={`/produk/${item.productSlug}`}
                    onClick={closeDrawer}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#EFECE6]"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="80px"
                      className="object-cover object-top"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-gray-500">
                          {item.brandName} • {item.size}
                        </p>
                        <Link
                          href={`/produk/${item.productSlug}`}
                          onClick={closeDrawer}
                          className="line-clamp-1 text-sm font-bold text-[#1A2233] hover:text-[#24354F]"
                        >
                          {item.productName}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label="Hapus item"
                        className="text-gray-400 transition hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-extrabold text-[#1A2233] tabular-nums">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </span>
                      <div className="flex items-center gap-2 rounded-full border border-[#E5E0D5] bg-[#F5F3EE] px-2 py-0.5">
                        <button
                          type="button"
                          aria-label="Kurangi"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                          className="p-1 text-gray-600 hover:text-[#1A2233]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Tambah"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                          className="p-1 text-gray-600 hover:text-[#1A2233]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E5E0D5] bg-white p-5">
            <div className="flex items-center justify-between text-sm tabular-nums mb-4">
              <span className="text-gray-600">Subtotal ({totalQty} item)</span>
              <span className="text-lg font-extrabold text-[#1A2233]">
                {formatRupiah(subtotal)}
              </span>
            </div>
            <Link
              href="/cart"
              onClick={closeDrawer}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#24354F] py-3.5 text-sm font-bold text-white transition hover:bg-[#19263A]"
            >
              <span>Lanjut ke Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
