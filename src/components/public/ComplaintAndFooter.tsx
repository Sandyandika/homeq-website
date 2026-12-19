import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Headphones, MessageCircle } from "lucide-react";
import { getComplaintWhatsappHref } from "@/lib/format";

interface ComplaintAndFooterProps {
  onSelectKpr?: () => void;
  onSelectFeatured?: () => void;
}

export function ComplaintAndFooter({
  onSelectKpr,
  onSelectFeatured,
}: ComplaintAndFooterProps) {
  const currentYear = new Date().getFullYear();
  const complaintHref = getComplaintWhatsappHref();

  return (
    <>
      {/* Kartu Layanan Pengaduan Konsumen */}
      <section
        className="mx-auto mt-10 mb-12 w-[calc(100%-2rem)] max-w-[1200px] sm:w-[calc(100%-3rem)]"
        aria-labelledby="homeq-complaint-title"
      >
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          <div className="flex max-w-xl items-start gap-4">
            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#082c78] sm:flex">
              <Headphones className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <span className="inline-block text-[11px] font-bold tracking-[0.2em] text-[#0875ed] uppercase">
                HomeQ Customer Care
              </span>
              <h2
                id="homeq-complaint-title"
                className="mt-1 text-xl font-extrabold text-[#0b2058] sm:text-2xl"
              >
                Layanan Pengaduan Konsumen
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Kami siap menerima pertanyaan, masukan, dan pengaduan terkait
                layanan HomeQ.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="text-sm text-[#0b2058]">
              <strong className="font-extrabold">HomeQ</strong>{" "}
              <span className="text-slate-500">by Times Property</span>
            </div>
            {/* ATURAN KETAT: Nomor telepon tidak boleh dirender sebagai teks */}
            <a
              href={complaintHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#082c78] px-5 py-3 text-sm font-bold text-white no-underline shadow-sm transition hover:bg-[#0d3b9c]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Hubungi Layanan Pengaduan
            </a>
            <small className="text-xs text-slate-500">
              Layanan pengaduan sementara melalui WhatsApp.
            </small>
          </div>
        </div>
      </section>

      {/* Footer Utama */}
      <footer className="mx-auto w-[calc(100%-2rem)] max-w-[1200px] rounded-t-3xl border-x border-t border-slate-200/80 bg-white/95 px-4 pt-8 pb-5 text-slate-700 shadow-[0_-8px_24px_rgba(15,23,42,0.04)] backdrop-blur-sm sm:w-[calc(100%-3rem)] sm:px-6 sm:pt-10 sm:pb-6">
        <div className="mx-auto max-w-[1040px]">
          <div className="grid grid-cols-1 gap-8 border-b border-slate-200 pb-7 sm:gap-9 sm:pb-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <Image
                src="/homeq-logo-dark.svg"
                alt="HomeQ - Home Quality"
                width={520}
                height={140}
                className="h-auto w-[145px] sm:w-[160px]"
              />
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-600">
                HomeQ membantu Anda menemukan properti untuk dijual maupun
                disewa dengan informasi yang lebih mudah dijelajahi.
              </p>
              <p className="mt-2 text-xs text-slate-500">
                HomeQ <strong className="text-[#0b2058]">by Times Property</strong>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3 sm:gap-8 md:col-span-8">
              <div>
                <h3 className="mb-2.5 text-[10px] font-bold tracking-[0.16em] text-[#0875ed] uppercase sm:text-[11px]">
                  Jelajahi
                </h3>
                <ul className="space-y-2 text-[13px] leading-5 text-slate-600">
                  <li>
                    <a
                      href="#search"
                      className="no-underline transition hover:text-[#082c78]"
                    >
                      Cari Properti
                    </a>
                  </li>
                  <li>
                    {onSelectFeatured ? (
                      <button
                        type="button"
                        onClick={onSelectFeatured}
                        className="cursor-pointer bg-transparent p-0 text-left text-[13px] text-slate-600 transition hover:text-[#082c78]"
                      >
                        Properti Unggulan
                      </button>
                    ) : (
                      <Link
                        href="/#search"
                        className="no-underline transition hover:text-[#082c78]"
                      >
                        Properti Unggulan
                      </Link>
                    )}
                  </li>
                  <li>
                    <Link
                      href="/rewards"
                      className="no-underline transition hover:text-[#082c78]"
                    >
                      HomeQ Rewards
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-2.5 text-[10px] font-bold tracking-[0.16em] text-[#0875ed] uppercase sm:text-[11px]">
                  Layanan
                </h3>
                <ul className="space-y-2 text-[13px] leading-5 text-slate-600">
                  <li>
                    {onSelectKpr ? (
                      <button
                        type="button"
                        onClick={onSelectKpr}
                        className="cursor-pointer bg-transparent p-0 text-left text-[13px] text-slate-600 transition hover:text-[#082c78]"
                      >
                        Simulasi KPR
                      </button>
                    ) : (
                      <Link
                        href="/?tool=kpr#tool-panel"
                        className="no-underline transition hover:text-[#082c78]"
                      >
                        Simulasi KPR
                      </Link>
                    )}
                  </li>
                  <li>
                    <a
                      href="#homeq-complaint-title"
                      className="no-underline transition hover:text-[#082c78]"
                    >
                      Pengaduan Konsumen
                    </a>
                  </li>
                  <li>
                    <Link
                      href="/login"
                      className="no-underline transition hover:text-[#082c78]"
                    >
                      Login / Daftar
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-2.5 text-[10px] font-bold tracking-[0.16em] text-[#0875ed] uppercase sm:text-[11px]">
                  Hubungi Kami
                </h3>
                <ul className="space-y-2 text-[13px] leading-5 text-slate-600">
                  <li>
                    <a
                      href={complaintHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 no-underline transition hover:text-[#082c78]"
                    >
                      Layanan Pengaduan Konsumen
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                    </a>
                  </li>
                  <li className="text-xs leading-relaxed text-slate-500">
                    Untuk pertanyaan dan pengaduan layanan HomeQ.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-2 pt-4 text-[11px] text-slate-500 sm:flex-row sm:pt-5">
            <span>
              © {currentYear} HomeQ by Times Property. All rights reserved.
            </span>
            <span>Portal Properti Resmi Times Property Indonesia</span>
          </div>
        </div>
      </footer>
    </>
  );
}
