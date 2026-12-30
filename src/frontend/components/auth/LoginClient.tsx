"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Mail, Lock, RefreshCw, ArrowRight } from "lucide-react";

interface LoginClientProps {
  readonly hasGoogleOAuth: boolean;
}

export function LoginClient({ hasGoogleOAuth }: LoginClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const isJustVerified = searchParams.get("verified") === "1";
  const rawNext = searchParams.get("next") ?? "";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/profile";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError === "expired_token"
      ? "Tautan aktivasi sudah kedaluwarsa. Silakan kirim ulang aktivasi."
      : urlError === "invalid_token"
      ? "Tautan aktivasi tidak valid."
      : null
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(
    isJustVerified
      ? "Akun Gmail Anda berhasil diaktivasi! Silakan masuk untuk melengkapi profil."
      : null
  );
  const [needsActivationEmail, setNeedsActivationEmail] = useState<string | null>(
    null
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        if (res.code === "email_not_verified") {
          setErrorMsg(
            "Akun belum diaktivasi. Silakan cek Gmail Anda atau kirim ulang link aktivasi."
          );
          setNeedsActivationEmail(email.trim().toLowerCase());
        } else {
          setErrorMsg("Email atau password salah.");
        }
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setErrorMsg(null);
    await signIn("google", { callbackUrl: safeNext });
  };

  const handleResendActivation = async () => {
    const targetEmail = (needsActivationEmail ?? email).trim();
    if (!targetEmail) {
      setErrorMsg("Masukkan alamat Gmail Anda terlebih dahulu.");
      return;
    }

    setResending(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch("/api/auth/resend-activation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal mengirim ulang aktivasi.");
      } else {
        setInfoMsg(data.message);
      }
    } catch {
      setErrorMsg("Kesalahan jaringan saat mengirim ulang aktivasi.");
    } finally {
      setResending(false);
    }
  };

  return (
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
          Auth.js • Akun Pelanggan Gmail
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1A2233]">
          Masuk ke Kanza Collection
        </h1>
        <p className="mt-1 text-xs text-gray-500">
          Kelola profil, alamat pengiriman, dan rekomendasi khusus untukmu.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-2xl bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div className="mb-4 rounded-2xl bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
          {infoMsg}
        </div>
      )}

      {hasGoogleOAuth && (
        <>
          <button
            type="button"
            disabled={googleLoading}
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[#E5E0D5] bg-white py-2.5 text-sm font-bold text-[#1A2233] shadow-2xs transition hover:border-[#24354F] hover:bg-[#F5F3EE] disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{googleLoading ? "Menghubungkan..." : "Masuk dengan Google"}</span>
          </button>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E0D5]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              atau pakai email
            </span>
            <div className="h-px flex-1 bg-[#E5E0D5]" />
          </div>
        </>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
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
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#24354F] py-3 text-sm font-bold text-white transition hover:bg-[#19263A] disabled:opacity-50"
        >
          <span>{loading ? "Memverifikasi..." : "Masuk"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {(needsActivationEmail || urlError) && (
        <div className="mt-4 rounded-2xl border border-[#E5E0D5] bg-[#F5F3EE] p-3.5 text-center">
          <p className="text-xs text-gray-600 mb-2">
            Belum menerima email aktivasi di Gmail?
          </p>
          <button
            type="button"
            disabled={resending}
            onClick={handleResendActivation}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#24354F] px-4 py-1.5 text-xs font-bold text-[#24354F] transition hover:bg-[#24354F] hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
            <span>{resending ? "Mengirim..." : "Kirim Ulang Aktivasi"}</span>
          </button>
        </div>
      )}

      <p className="mt-6 text-center text-xs text-gray-600">
        Belum punya akun?{" "}
        <Link href="/register" className="font-bold text-[#24354F] hover:underline">
          Daftar dengan Gmail
        </Link>
      </p>
    </div>
  );
}
