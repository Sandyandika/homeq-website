"use client";

import { formatRupiah } from "@/lib/format";

export interface HotDealTickerItem {
  id: number;
  projectId: number;
  projectName: string;
  titleType: string;
  basePrice: number;
  promoDetails: string | null;
}

interface HotDealsTickerProps {
  items: HotDealTickerItem[];
  onOpenHotDeals: () => void;
}

export function HotDealsTicker({ items, onOpenHotDeals }: HotDealsTickerProps) {
  return (
    <section
      className="mx-auto mt-6 flex max-w-[1320px] flex-col gap-3 px-4 sm:flex-row sm:items-center"
      aria-label="Hot Deals"
    >
      <button
        type="button"
        onClick={onOpenHotDeals}
        className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#f5c76a] bg-gradient-to-r from-[#c91520] to-[#e03c22] px-5 py-3 text-left text-white shadow-md transition hover:brightness-105 sm:min-w-[260px]"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">
            🔥
          </span>
          <div>
            <span className="block text-[10px] font-extrabold tracking-widest text-[#ffe8b3] uppercase">
              PROMO PILIHAN
            </span>
            <strong className="block text-base font-black tracking-wide">
              HOT DEALS
            </strong>
            <small className="block text-[11px] text-[#ffeae6]">
              Lihat semua listing promo aktif
            </small>
          </div>
        </div>
        <span className="text-lg font-bold" aria-hidden="true">
          →
        </span>
      </button>

      <div className="flex-1 overflow-hidden rounded-2xl border border-[#dce7f7] bg-white px-4 py-3 shadow-sm">
        {items.length === 0 ? (
          <span className="text-xs font-medium text-[#687b99]">
            Belum ada promo aktif saat ini. Klik HOT DEALS untuk melihat daftar
            promo terbaru.
          </span>
        ) : (
          <div className="hot-deals-marquee items-center gap-3">
            {[...items, ...items].map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={onOpenHotDeals}
                className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-[#f5d89a] bg-[#fff8eb] px-3 py-1.5 text-xs font-bold text-[#7f1d1d] transition hover:bg-[#fff0d4]"
              >
                <span className="rounded bg-[#c91520] px-1.5 py-0.5 text-[10px] font-black text-white">
                  PROMO
                </span>
                <span>
                  {item.projectName} • {item.titleType} (
                  {formatRupiah(item.basePrice)})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
