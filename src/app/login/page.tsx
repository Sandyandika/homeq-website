"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [referredByCode, setReferredByCode] = useState(
    searchParams.get("ref") || ""
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, phone, password, referredByCode };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Gagal memproses autentikasi.");
        setLoading(false);
        return;
      }

      const nextUrl = redirectTarget || data.redirectTo || "/";
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#eaf4ff] to-[#f7faff] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#d9e5f5] bg-white p-7 shadow-lg">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-extrabold tracking-[2px] text-[#0875ed] uppercase">
              HOMEQ BY TIMES PROPERTY
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-[#0b2058]">
              {mode === "login" ? "Masuk ke HomeQ" : "Daftar Member Rewards"}
            </h1>
          </div>
          <Link
            href="/"
            className="rounded-lg bg-[#e4f2ff] px-3 py-1.5 text-xs font-bold text-[#10449a] hover:brightness-95"
          >
            ← Beranda
          </Link>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[#f1f6ff] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-bold transition ${
              mode === "login"
                ? "bg-[#126bff] text-white shadow-sm"
                : "text-[#254b8e] hover:bg-white/60"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-bold transition ${
              mode === "register"
                ? "bg-[#126bff] text-white shadow-sm"
                : "text-[#254b8e] hover:bg-white/60"
            }`}
          >
            Daftar Member
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#102b68]">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-[#102b68]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#102b68]">
                Nomor WhatsApp
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-[#102b68]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm outline-none focus:border-[#0878d7]"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#102b68]">
                Kode Referral Teman (Opsional)
              </label>
              <input
                type="text"
                value={referredByCode}
                onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
                placeholder="Contoh: HQ1A2B3C"
                className="w-full rounded-lg border border-[#c8d8f1] px-3 py-2.5 text-sm uppercase outline-none focus:border-[#0878d7]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#0647d9] to-[#087edb] py-3 text-sm font-extrabold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
          >
            {loading
              ? "Memproses..."
              : mode === "login"
                ? "Masuk"
                : "Daftar & Dapatkan Kode Referral"}
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[#687b99]">
          Portal Admin, Agen, dan Member HOMEQ REWARDS menggunakan autentikasi
          sesi terenkripsi di server.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Memuat...</div>}>
      <LoginFormContent />
    </Suspense>
  );
}
