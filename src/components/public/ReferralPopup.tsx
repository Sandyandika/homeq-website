"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const POPUP_STORAGE_KEY = "homeq_referral_popup_seen_v1";

export function ReferralPopup() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(POPUP_STORAGE_KEY) === "1") {
        return;
      }
    } catch {
      // Abaikan jika storage diblokir
    }

    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        handleClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  function handleClose() {
    setOpen(false);
    try {
      localStorage.setItem(POPUP_STORAGE_KEY, "1");
    } catch {
      // Abaikan
    }
  }

  function handleCta() {
    handleClose();
    router.push("/login");
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tpReferralTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      {/* Kartu rasio 4:5 sesuai spesifikasi PRD 4.5 */}
      <section className="relative flex aspect-[4/5] w-full max-w-[380px] flex-col justify-between overflow-hidden rounded-3xl border border-[#7beaff]/40 bg-gradient-to-b from-[#07266b] via-[#0647d9] to-[#087edb] p-6 text-center text-white shadow-2xl">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup pop-up"
          className="absolute top-3.5 right-3.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/15 text-base font-bold text-white transition hover:bg-white/25"
        >
          ✕
        </button>

        <div className="pt-2">
          <span className="inline-block rounded-full bg-[#32dff4]/20 px-3 py-1 text-[11px] font-black tracking-[2px] text-[#78f4ff] uppercase">
            HOMEQ REWARDS
          </span>
          <div className="mt-3 text-4xl" aria-hidden="true">
            🎁
          </div>
          <h2 id="tpReferralTitle" className="mt-2 text-2xl font-extrabold">
            Login &amp; Dapatkan Hadiah!
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#dceeff]">
            Login atau daftar untuk memperoleh kode referral pribadi dan
            kesempatan memenangkan berbagai hadiah menarik!
          </p>
        </div>

        {/* Visual Hadiah (Air Fryer, AC, TV, iPhone) */}
        <div className="my-2 grid grid-cols-2 gap-2 text-xs font-bold">
          <div className="rounded-xl bg-white/12 p-2.5 backdrop-blur-xs">
            🍟 Air Fryer
          </div>
          <div className="rounded-xl bg-white/12 p-2.5 backdrop-blur-xs">
            ❄️ AC Inverter
          </div>
          <div className="rounded-xl bg-white/12 p-2.5 backdrop-blur-xs">
            📺 Smart TV
          </div>
          <div className="rounded-xl bg-white/12 p-2.5 backdrop-blur-xs">
            📱 iPhone
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={handleCta}
            className="w-full cursor-pointer rounded-2xl bg-[#32dff4] py-3 text-sm font-extrabold text-[#06205b] shadow-lg transition hover:brightness-105"
          >
            Login &amp; Dapatkan Kode
          </button>
          <p className="mt-2.5 text-[10px] text-[#b8deff]">
            * Syarat dan ketentuan hadiah berlaku.
          </p>
        </div>
      </section>
    </div>
  );
}
