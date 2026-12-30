"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useCartStore } from "@/frontend/store/cart.store";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  LogOut,
  MapPin,
  Package,
  Palette,
  Phone,
  Save,
  Sparkles,
  Truck,
  User,
} from "lucide-react";
import { formatRupiah } from "@/domain/pricing/pricing.service";
import type { OrderView } from "@/frontend/components/orders/OrdersClient";
import {
  getOrderStatusPresentation,
  OrderTrackingTimeline,
} from "@/frontend/components/orders/OrderTrackingTimeline";
import {
  INDONESIA_PROVINCES,
  getCitiesByProvince,
} from "@/data/indonesia-regions.data";

const AVATAR_COLORS = [
  { label: "Navy", hex: "#24354F" },
  { label: "Terracotta", hex: "#9A3412" },
  { label: "Emerald", hex: "#065F46" },
  { label: "Plum", hex: "#581C87" },
  { label: "Rose", hex: "#9D174D" },
];

const CATEGORY_OPTIONS = [
  { slug: "women-outfit", label: "Women Outfit" },
  { slug: "tas-aksesoris", label: "Tas & Aksesoris" },
  { slug: "parfume", label: "Parfume" },
];

const SIZE_OPTIONS = ["", "S", "M", "L", "XL", "All Size"];

export interface ProfileData {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly bio: string;
  readonly avatarColor: string;
  readonly fullAddress: string;
  readonly city: string;
  readonly province: string;
  readonly postalCode: string;
  readonly preferredCategories: readonly string[];
  readonly preferredSize: string;
  readonly maxBudget: number;
  readonly needsOnboarding: boolean;
}

interface ProfileClientProps {
  readonly initialProfile: ProfileData;
  readonly justVerified?: boolean;
  readonly userOrders?: readonly OrderView[];
}

export function ProfileClient({
  initialProfile,
  justVerified,
  userOrders = [],
}: ProfileClientProps) {
  const router = useRouter();
  const [name, setName] = useState(initialProfile.name);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [bio, setBio] = useState(initialProfile.bio);
  const [avatarColor, setAvatarColor] = useState(initialProfile.avatarColor);
  const [fullAddress, setFullAddress] = useState(initialProfile.fullAddress);
  const [city, setCity] = useState(initialProfile.city);
  const [province, setProvince] = useState(initialProfile.province);
  const [postalCode, setPostalCode] = useState(initialProfile.postalCode);
  const [preferredCategories, setPreferredCategories] = useState<string[]>([
    ...initialProfile.preferredCategories,
  ]);
  const [preferredSize, setPreferredSize] = useState(initialProfile.preferredSize);
  const [maxBudget, setMaxBudget] = useState(
    initialProfile.maxBudget > 0 ? String(initialProfile.maxBudget) : ""
  );

  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(
    userOrders[0]?.orderNumber ?? null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(
    justVerified
      ? "Akun Gmail Anda berhasil diaktivasi! Silakan lengkapi Nama, No HP, dan Alamat Anda."
      : null
  );

  const availableCities = getCitiesByProvince(province);

  const handleProvinceChange = (nextProvince: string) => {
    setProvince(nextProvince);
    const cities = getCitiesByProvince(nextProvince);
    setCity(cities[0] ?? "");
  };

  const toggleCategory = (slug: string) => {
    setPreferredCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          fullAddress,
          city,
          province,
          postalCode,
          bio,
          avatarColor,
          preferences: {
            preferredCategories,
            preferredSize,
            maxBudget: maxBudget ? Math.max(0, Number(maxBudget)) : 0,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal menyimpan profil.");
        return;
      }
      setSuccessMsg("Profil dan preferensi rekomendasi Anda berhasil disimpan!");
      router.refresh();
    } catch {
      setErrorMsg("Kesalahan jaringan saat menyimpan profil.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    useCartStore.getState().hydrateForUser(null);
    await signOut({ redirect: false }).catch(() => {});
    router.push("/login");
    router.refresh();
  };

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div className="space-y-6">
      {/* Personal Customizable Profile Banner */}
      <section className="overflow-hidden rounded-3xl border border-[#E5E0D5] bg-white shadow-xs">
        <div
          className="h-24 w-full transition-colors"
          style={{ backgroundColor: avatarColor }}
        />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div
                className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white text-xl font-extrabold text-white shadow-sm"
                style={{ backgroundColor: avatarColor }}
              >
                {initials || "KZ"}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xl font-extrabold text-[#1A2233]">{name}</h1>
                  <BadgeCheck className="h-4 w-4 fill-[#24354F] text-white" />
                </div>
                <p className="text-xs text-gray-500">{initialProfile.email}</p>
              </div>
            </div>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E0D5] bg-white px-4 py-2 text-xs font-bold text-gray-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
            </button>
          </div>

          {bio && (
            <p className="mt-3 text-xs italic text-gray-600">&ldquo;{bio}&rdquo;</p>
          )}
        </div>
      </section>

      {initialProfile.needsOnboarding && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
          Lengkapi data awal Anda (Nama, No HP, dan Alamat Pengiriman) agar proses checkout dan pengiriman lebih cepat.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-rose-50 p-4 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start space-y-6 lg:space-y-0">
        {/* Card 1: Data Diri & Alamat */}
        <section className="lg:col-span-7 rounded-3xl border border-[#E5E0D5] bg-white p-5 md:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#F5F3EE] pb-3">
            <User className="h-4 w-4 text-[#24354F]" />
            <h2 className="text-base font-extrabold text-[#1A2233]">
              Identitas &amp; Alamat Pengiriman
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/40 px-4 py-2.5 text-sm outline-none focus:border-[#24354F]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                No HP / WhatsApp *
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/40 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#24354F]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Alamat Lengkap *
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
              <textarea
                required
                rows={3}
                minLength={10}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Nama jalan, nomor rumah, RT/RW, kecamatan..."
                className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/40 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#24354F]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                Provinsi *
              </label>
              <select
                required
                value={province}
                onChange={(e) => handleProvinceChange(e.target.value)}
                className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/40 px-4 py-2.5 text-sm outline-none focus:border-[#24354F]"
              >
                <option value="">-- Pilih Provinsi --</option>
                {INDONESIA_PROVINCES.map((prov) => (
                  <option key={prov.name} value={prov.name}>
                    {prov.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                Kota / Kabupaten *
              </label>
              <select
                required
                disabled={!province || availableCities.length === 0}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/40 px-4 py-2.5 text-sm outline-none focus:border-[#24354F] disabled:opacity-50"
              >
                {!province ? (
                  <option value="">Pilih provinsi dulu</option>
                ) : (
                  <>
                    <option value="">-- Pilih Kota / Kabupaten --</option>
                    {availableCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                Kode Pos
              </label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/40 px-4 py-2.5 text-sm outline-none focus:border-[#24354F]"
              />
            </div>
          </div>
        </section>

        {/* Card 2: Kustomisasi Laman & Preferensi Rekomendasi Cerdas */}
        <div className="lg:col-span-5 space-y-6">
        <section className="rounded-3xl border border-[#E5E0D5] bg-white p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#F5F3EE] pb-3">
            <Palette className="h-4 w-4 text-[#24354F]" />
            <h2 className="text-base font-extrabold text-[#1A2233]">
              Kustomisasi Laman &amp; Preferensi Rekomendasi
            </h2>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-gray-700">
              Warna Tema Profil
            </label>
            <div className="flex flex-wrap gap-2.5">
              {AVATAR_COLORS.map((c) => (
                <button
                  type="button"
                  key={c.hex}
                  onClick={() => setAvatarColor(c.hex)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    avatarColor === c.hex
                      ? "border-[#24354F] bg-[#F5F3EE]"
                      : "border-[#E5E0D5] bg-white"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Bio / Catatan Gaya Pribadi
            </label>
            <input
              type="text"
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Contoh: Suka gamis pastel & parfum floral lembut"
              className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/40 px-4 py-2.5 text-sm outline-none focus:border-[#24354F]"
            />
          </div>

          <div className="rounded-2xl bg-[#F5F3EE] p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#24354F]">
              <Sparkles className="h-4 w-4" />
              <span>Pengaturan Sistem Rekomendasi Cerdas</span>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-gray-700">
                Kategori Favorit
              </span>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((cat) => {
                  const active = preferredCategories.includes(cat.slug);
                  return (
                    <button
                      type="button"
                      key={cat.slug}
                      onClick={() => toggleCategory(cat.slug)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? "bg-[#24354F] text-white"
                          : "bg-white text-[#1A2233] border border-[#E5E0D5]"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Ukuran Pakaian Favorit
                </label>
                <select
                  value={preferredSize}
                  onChange={(e) => setPreferredSize(e.target.value)}
                  className="w-full rounded-2xl border border-[#E5E0D5] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#24354F]"
                >
                  {SIZE_OPTIONS.map((s) => (
                    <option key={s || "any"} value={s}>
                      {s || "Semua Ukuran"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Target Budget Maksimal (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  placeholder="Contoh: 300000"
                  className="w-full rounded-2xl border border-[#E5E0D5] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#24354F]"
                />
              </div>
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#24354F] py-3.5 text-sm font-bold text-white transition hover:bg-[#19263A] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Menyimpan..." : "Simpan Profil & Preferensi"}</span>
        </button>
        </div>
      </form>

      {/* Tracking Pesanan Terhubung Langsung di Akun User */}
      <section className="rounded-3xl border border-[#E5E0D5] bg-white p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5F3EE] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A0E17]/10 text-[#4A0E17]">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1A2233]">
                Pesanan &amp; Tracking Pengiriman Saya
              </h2>
              <p className="text-[11px] text-gray-500">
                Pantau progres pengemasan, nomor resi, dan perjalanan paket Anda secara real-time.
              </p>
            </div>
          </div>

          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E0D5] bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-bold text-[#24354F] transition hover:bg-[#F5F3EE]"
          >
            <span>Semua Pesanan ({userOrders.length})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {userOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E0D5] bg-[#FAF8F4] py-8 px-4 text-center">
            <Package className="h-8 w-8 text-gray-400" />
            <p className="mt-2 text-sm font-bold text-[#1A2233]">
              Belum ada pesanan aktif
            </p>
            <p className="mt-1 max-w-sm text-xs text-gray-500">
              Setelah Anda melakukan checkout, status pengiriman dan nomor resi akan otomatis tampil di halaman akun ini.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#24354F] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#19263A]"
            >
              <span>Jelajahi Koleksi</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {userOrders.map((order) => {
              const statusUi = getOrderStatusPresentation(order.status);
              const isOpen = expandedOrder === order.orderNumber;
              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white transition"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedOrder((prev) =>
                        prev === order.orderNumber ? null : order.orderNumber
                      )
                    }
                    className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-[#FAF8F4]/70"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-[#24354F]">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusUi.badgeClass}`}
                        >
                          {statusUi.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        {order.items.length} item •{" "}
                        <strong className="text-[#1A2233] tabular-nums">
                          {formatRupiah(order.totalAmount)}
                        </strong>{" "}
                        •{" "}
                        {new Date(order.createdAtIso).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-bold text-[#24354F]">
                      <span>{isOpen ? "Sembunyikan Tracking" : "Lacak Paket"}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#F5F3EE] p-4 pt-3 space-y-3 bg-[#FAF8F4]/40">
                      <ul className="space-y-1 text-xs text-gray-700">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between"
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
                      <OrderTrackingTimeline
                        compact
                        status={order.status}
                        courierCode={order.courierCode}
                        trackingNumber={order.trackingNumber}
                        trackingEvents={order.trackingEvents}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
