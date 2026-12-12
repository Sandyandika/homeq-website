"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface RewardsDashboardClientProps {
  member: {
    name: string;
    email: string;
    referralCode: string;
    validReferralsCount: number;
    validTransactionsCount: number;
    lotteryTickets: number;
  };
}

export function RewardsDashboardClient({ member }: RewardsDashboardClientProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(member.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Abaikan jika clipboard ditolak
    }
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}/login?ref=${member.referralCode}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "HOMEQ REWARDS",
          text: `Daftar HomeQ pakai kode referral saya: ${member.referralCode}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback salin tautan
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f3f8ff] px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex items-center justify-between">
          <Link
            href="/"
            className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#10449a] no-underline shadow-sm"
          >
            ← Kembali ke Beranda
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-xl bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            Keluar
          </button>
        </div>

        <section className="rounded-3xl border border-[#d9e5f5] bg-white p-6 shadow-md sm:p-8">
          <span className="inline-block rounded-full bg-[#e4f0ff] px-3 py-1 text-[11px] font-black tracking-widest text-[#0647d9] uppercase">
            HOMEQ REWARDS
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#0b2058] sm:text-3xl">
            Halo, {member.name}
          </h1>
          <p className="mt-1 text-sm text-[#526b8e]">{member.email}</p>

          <div className="mt-6 rounded-2xl bg-gradient-to-r from-[#063b9b] to-[#087edb] p-6 text-white shadow-md">
            <span className="text-xs font-bold tracking-wider text-[#9deeff] uppercase">
              Kode Referral Pribadi Anda
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <strong className="font-mono text-3xl font-black tracking-widest">
                {member.referralCode}
              </strong>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="cursor-pointer rounded-xl bg-[#32dff4] px-4 py-2 text-xs font-extrabold text-[#06205b]"
                >
                  {copied ? "Tersalin ✓" : "Salin Kode"}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="cursor-pointer rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
                >
                  Bagikan
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#dce7f7] bg-[#f7fbff] p-4 text-center">
              <strong className="block text-3xl font-black text-[#0647d9]">
                {member.validReferralsCount}
              </strong>
              <span className="mt-1 block text-xs font-bold text-[#526b8e]">
                Referral Masuk
              </span>
            </div>
            <div className="rounded-2xl border border-[#dce7f7] bg-[#f7fbff] p-4 text-center">
              <strong className="block text-3xl font-black text-[#0647d9]">
                {member.validTransactionsCount}
              </strong>
              <span className="mt-1 block text-xs font-bold text-[#526b8e]">
                Transaksi Valid
              </span>
            </div>
            <div className="rounded-2xl border border-[#dce7f7] bg-[#f7fbff] p-4 text-center">
              <strong className="block text-3xl font-black text-[#0647d9]">
                {member.lotteryTickets}
              </strong>
              <span className="mt-1 block text-xs font-bold text-[#526b8e]">
                Total Tiket Undian
              </span>
            </div>
          </div>

          <p className="mt-5 text-xs text-[#687b99]">
            * Statistik di atas diverifikasi langsung oleh server pusat HomeQ
            by Times Property.
          </p>
        </section>
      </div>
    </div>
  );
}
