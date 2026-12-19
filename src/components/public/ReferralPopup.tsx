"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";

const POPUP_STORAGE_KEY = "homeq_referral_popup_seen_v1";

export function ReferralPopup() {
  const [open, setOpen] = useState(false);

  // Mode preview: tampil setiap refresh agar mudah dicek.
  // Aktifkan kembali pengecekan localStorage saat siap produksi.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 500);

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

  if (!open) return null;

  return (
    <div
      className="animate-modal-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Promo Gebyar HomeQ"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex w-full max-w-[410px] flex-col items-center gap-3.5">
        <Link
          href="/login"
          onClick={handleClose}
          aria-label="Login ke HomeQ dan cek promo"
          className="block max-w-full overflow-hidden rounded-2xl shadow-[0_32px_80px_-12px_rgba(4,16,45,0.8)] outline-none transition hover:scale-[1.01] focus-visible:ring-4 focus-visible:ring-white/80"
        >
          <Image
            src="/homeq-promo-dahsyat.jpeg"
            alt="Gebyar promo HomeQ untuk rumah impian. Klik untuk login dan cek promo."
            width={768}
            height={1024}
            loading="eager"
            className="block h-auto max-h-[calc(100dvh-7rem)] w-auto max-w-full object-contain"
          />
        </Link>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup pop-up promo"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-slate-900/60 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-slate-900/85"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
