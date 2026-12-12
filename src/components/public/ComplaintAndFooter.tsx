import { getComplaintWhatsappHref } from "@/lib/format";
import Image from "next/image";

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
        className="mx-auto mt-10 mb-8 max-w-[1320px] px-4"
        aria-labelledby="homeq-complaint-title"
      >
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#d9e5f5] bg-white p-6 shadow-md sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl">
            <span className="inline-block text-[11px] font-extrabold tracking-[2px] text-[#0875ed] uppercase">
              HOMEQ CUSTOMER CARE
            </span>
            <h2
              id="homeq-complaint-title"
              className="mt-1.5 text-2xl font-extrabold text-[#0b2058]"
            >
              Layanan Pengaduan Konsumen
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#526b8e]">
              Kami siap menerima pertanyaan, masukan, dan pengaduan terkait
              layanan HomeQ.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="text-sm text-[#102b68]">
              <strong className="font-extrabold">HomeQ</strong>{" "}
              <span className="text-[#526b8e]">by Times Property</span>
            </div>
            {/* ATURAN KETAT: Nomor telepon tidak boleh dirender sebagai teks */}
            <a
              href={complaintHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#0647d9] to-[#087edb] px-5 py-3 text-sm font-bold text-white no-underline shadow-md transition hover:brightness-105"
            >
              Hubungi Layanan Pengaduan
            </a>
            <small className="text-xs text-[#687b99]">
              Layanan pengaduan sementara melalui WhatsApp.
            </small>
          </div>
        </div>
      </section>

      {/* Footer Utama Navy */}
      <footer className="bg-[#071f55] px-4 py-10 text-white sm:px-8">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid grid-cols-1 gap-8 border-b border-white/15 pb-8 md:grid-cols-2">
            <div>
              <div className="flex items-center gap-2.5">
                <Image
                  src="/homeq-logo.png"
                  alt="HomeQ - Home Quality"
                  width={492}
                  height={212}
                  className="h-auto w-[200px] sm:w-[230px]"
                />
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#cbdce5]">
                HomeQ membantu Anda menemukan properti untuk dijual maupun
                disewa dengan informasi yang lebih mudah dijelajahi.
              </p>
              <p className="mt-2 text-sm text-[#e5f5ff]">
                HomeQ <strong>by Times Property</strong>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <div>
                <h3 className="mb-3 text-sm font-extrabold text-[#32dff4]">
                  HomeQ
                </h3>
                <ul className="space-y-2 text-sm text-[#dceeff]">
                  <li>
                    <a href="#search" className="hover:text-white">
                      Cari Properti
                    </a>
                  </li>
                  <li>
                    {onSelectFeatured ? (
                      <button
                        type="button"
                        onClick={onSelectFeatured}
                        className="cursor-pointer bg-transparent p-0 text-left text-sm text-[#dceeff] hover:text-white"
                      >
                        Properti Unggulan
                      </button>
                    ) : (
                      <a href="/#search" className="hover:text-white">
                        Properti Unggulan
                      </a>
                    )}
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-extrabold text-[#32dff4]">
                  Layanan
                </h3>
                <ul className="space-y-2 text-sm text-[#dceeff]">
                  <li>
                    {onSelectKpr ? (
                      <button
                        type="button"
                        onClick={onSelectKpr}
                        className="cursor-pointer bg-transparent p-0 text-left text-sm text-[#dceeff] hover:text-white"
                      >
                        Simulasi KPR
                      </button>
                    ) : (
                      <a href="/#kpr" className="hover:text-white">
                        Simulasi KPR
                      </a>
                    )}
                  </li>
                  <li>
                    <a
                      href="#homeq-complaint-title"
                      className="hover:text-white"
                    >
                      Pengaduan Konsumen
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-extrabold text-[#32dff4]">
                  Hubungi Kami
                </h3>
                <ul className="space-y-2 text-sm text-[#dceeff]">
                  <li>
                    <a
                      href={complaintHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white"
                    >
                      Layanan Pengaduan Konsumen
                    </a>
                  </li>
                  <li className="text-xs text-[#9fb6d4]">
                    Untuk pertanyaan dan pengaduan layanan
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-2 pt-6 text-xs text-[#cbdce5] sm:flex-row">
            <span>
              © {currentYear} HomeQ by Times Property. All rights reserved.
            </span>
            <span>HomeQ by Times Property</span>
          </div>
        </div>
      </footer>
    </>
  );
}
