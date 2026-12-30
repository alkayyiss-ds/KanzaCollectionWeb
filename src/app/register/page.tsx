"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, Lock, User, RefreshCw, CheckCircle2 } from "lucide-react";
import { BottomNav } from "@/frontend/components/layout/BottomNav";
import { MobilePageHeader } from "@/frontend/components/layout/MobilePageHeader";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "Pendaftaran gagal.");
        return;
      }

      setRegisteredEmail(data.email ?? email);
      setStatusMsg(data.message);
    } catch {
      setErrorMsg("Kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail) return;
    setResending(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/resend-activation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registeredEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal mengirim ulang aktivasi.");
      } else {
        setStatusMsg(data.message);
      }
    } catch {
      setErrorMsg("Kesalahan jaringan saat mengirim ulang email.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F3EE] pb-28 md:pb-12">
      <MobilePageHeader title="Daftar Akun" />
      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-12 lg:px-8">
        <div className="mx-auto max-w-md rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
          <div className="mb-6 text-center">
            <div className="relative mx-auto mb-3 h-16 w-16 overflow-hidden rounded-2xl bg-[#4A0E17] shadow-sm">
              <Image
                src="/images/kanza-logo-burgundy.png"
                alt="Kanza Collection"
                fill
                sizes="64px"
                className="object-cover scale-[1.35]"
              />
            </div>
            <span className="inline-block rounded-full bg-[#F7D3B5] px-3 py-1 text-[11px] font-bold text-[#1A2233]">
              Aktivasi via Email Gmail
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1A2233]">
              Buat Akun Baru
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Daftar menggunakan alamat Gmail untuk pengalaman belanja personal.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-2xl bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {registeredEmail ? (
            <div className="space-y-4 rounded-2xl bg-[#F5F3EE] p-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h2 className="text-base font-extrabold text-[#1A2233]">
                Cek Gmail Anda!
              </h2>
              <p className="text-xs leading-relaxed text-gray-600">
                {statusMsg}
              </p>
              <p className="text-xs font-bold text-[#24354F]">{registeredEmail}</p>

              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#24354F] bg-white px-5 py-2 text-xs font-bold text-[#24354F] transition hover:bg-[#24354F] hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
                <span>{resending ? "Mengirim Ulang..." : "Kirim Ulang Aktivasi"}</span>
              </button>

              <div className="pt-2">
                <Link
                  href="/login"
                  className="text-xs font-bold text-[#24354F] hover:underline"
                >
                  Sudah aktivasi? Masuk di sini →
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Nama Panggilan / Lengkap
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Siti Aminah"
                    className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/50 py-2.5 pl-10 pr-4 text-sm text-[#1A2233] outline-none focus:border-[#24354F]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Alamat Gmail
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@gmail.com"
                    className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/50 py-2.5 pl-10 pr-4 text-sm text-[#1A2233] outline-none focus:border-[#24354F]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="w-full rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE]/50 py-2.5 pl-10 pr-4 text-sm text-[#1A2233] outline-none focus:border-[#24354F]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#24354F] py-3 text-sm font-bold text-white transition hover:bg-[#19263A] disabled:opacity-50"
              >
                {loading ? "Mendaftarkan..." : "Daftar & Kirim Aktivasi"}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-gray-600">
            Sudah punya akun aktif?{" "}
            <Link href="/login" className="font-bold text-[#24354F] hover:underline">
              Masuk sekarang
            </Link>
          </p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
