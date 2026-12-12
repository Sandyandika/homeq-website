"use client";

import { useState } from "react";
import { getComplaintWhatsappHref } from "@/lib/format";

interface HeroSectionProps {
  onQuickSearch: (keyword: string) => void;
}

export function HeroSection({ onQuickSearch }: HeroSectionProps) {
  const [keyword, setKeyword] = useState("");
  const baseWa = getComplaintWhatsappHref().split("?")[0];
  const titipJualUrl = `${baseWa}?text=${encodeURIComponent(
    "Halo Times Property, saya ingin titip jual properti. Mohon informasi syarat dan prosesnya."
  )}`;
  const careerUrl = `${baseWa}?text=${encodeURIComponent(
    "Halo Times Property Indonesia, saya tertarik bergabung dan ingin mengetahui informasi karier atau menjadi agen."
  )}`;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onQuickSearch(keyword.trim());
  }

  return (
    <section
      className="relative overflow-hidden px-5 py-10 sm:px-10 sm:py-14"
      style={{
        backgroundColor: "#e8f6ff",
        backgroundImage:
          "linear-gradient(90deg, rgba(240,250,255,0.98) 0%, rgba(238,249,255,0.90) 42%, rgba(231,246,255,0.22) 78%), url('https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2200&q=90')",
        backgroundPosition: "center",
        backgroundSize: "cover",
      }}
    >
      <div className="relative z-10 mx-auto max-w-[1320px]">
        <div className="max-w-[780px]">
          <div className="text-[11px] font-extrabold tracking-[3px] text-[#0874e8] uppercase">
            TIMES PROPERTY INDONESIA
          </div>
          <h2 className="mt-3 text-3xl leading-[1.08] font-extrabold tracking-tight text-[#0b2058] sm:text-5xl">
            Jual Beli dan Sewa Properti Jadi{" "}
            <span className="text-[#0874e8]">Mudah</span>
          </h2>
          <p className="mt-3 max-w-[600px] text-base leading-relaxed text-[#435d80] sm:text-lg">
            Temukan rumah, villa, apartemen, ruko, dan properti pilihan atau
            gabung bersama kami untuk membangun karier di dunia properti.
          </p>
        </div>

        {/* 2-CTA Grid */}
        <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Kartu Kiri: Cari Properti Impian */}
          <article className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/90 bg-gradient-to-br from-white/95 to-[#e6f3ff]/90 p-6 shadow-lg">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#e5f5ff] text-2xl font-extrabold text-[#0869df]">
                ⌂
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-[#102b68]">
                Cari Properti Impian Anda
              </h3>
              <p className="mt-1 text-sm text-[#405b83]">
                Temukan rumah, villa, apartemen, ruko, dan properti pilihan
                dengan mudah di satu tempat.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-4 flex items-center rounded-xl border border-[#b9d3f5] bg-white p-1.5 shadow-sm focus-within:border-[#0878d7]"
              role="search"
              aria-label="Cari nama komplek atau daerah"
            >
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Cari nama komplek, proyek, atau daerah..."
                className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-[#12315d] outline-none"
              />
              <button
                type="submit"
                aria-label="Cari properti"
                className="cursor-pointer rounded-lg bg-gradient-to-r from-[#124bc0] to-[#078ce9] px-4 py-2 text-sm font-bold text-white transition hover:brightness-105"
              >
                Cari
              </button>
            </form>
          </article>

          {/* Panel Kanan: Titip Jual & Karier */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <article className="flex flex-col justify-between rounded-2xl border border-white/90 bg-gradient-to-br from-white to-[#f0ebff] p-5 shadow-md">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ece6ff] text-xl font-bold text-[#5132d2]">
                  ⌂
                </span>
                <h3 className="mt-3 text-lg font-extrabold text-[#102b68]">
                  Punya Properti untuk Dijual?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#405b83]">
                  Titipkan properti Anda bersama tim marketing profesional Times
                  Property.
                </p>
              </div>
              <a
                href={titipJualUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4b2acb] to-[#6239e8] px-4 py-2.5 text-xs font-bold text-white no-underline shadow transition hover:brightness-105"
              >
                Titip Jual Properti →
              </a>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-white/90 bg-gradient-to-br from-white to-[#e6f6ff] p-5 shadow-md">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#e1f7ff] text-xl font-bold text-[#0647d9]">
                  ♙
                </span>
                <h3 className="mt-3 text-lg font-extrabold text-[#102b68]">
                  Ingin Berkarier di Times?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#405b83]">
                  Bergabung menjadi agen properti dan kembangkan potensi Anda
                  bersama kami.
                </p>
              </div>
              <a
                href={careerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#124bc0] to-[#078ce9] px-4 py-2.5 text-xs font-bold text-white no-underline shadow transition hover:brightness-105"
              >
                Berkarier di Times →
              </a>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
