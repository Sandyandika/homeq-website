"use client";

import { useState } from "react";
import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { buildWhatsappUrl, formatRupiah } from "@/lib/format";
import { PublicHeader } from "./PublicHeader";
import { ComplaintAndFooter } from "./ComplaintAndFooter";
import { KprUnitCalculator } from "./KprUnitCalculator";
import { UnitPhotoGallery } from "./UnitPhotoGallery";

export interface ProjectUnitDetail {
  id: number;
  listingCode: string;
  clusterName: string | null;
  titleType: string;
  typeCode: string | null;
  propertyCategory: string;
  transactionType: "SALE" | "RENT";
  rentPeriod: "MONTHLY" | "YEARLY" | null;
  landDimension: string | null;
  landArea: number | null;
  buildingArea: number | null;
  floors: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  facilities: string[];
  basePrice: number;
  minDp: number | null;
  paymentMethods: string[];
  installmentTenor: number | null;
  installmentDp: number | null;
  isPromo: boolean;
  promoDetails: string | null;
  notes: string | null;
  photos: string[];
  agent: {
    id: number;
    agentCode: string;
    fullName: string;
    teamName: string;
    whatsappNumber: string;
    photoUrl: string | null;
  };
}

interface ProjectDetailClientProps {
  user: SessionUser | null;
  project: {
    id: number;
    name: string;
    developerName: string | null;
    location: string;
    description: string | null;
  };
  clusters: string[];
  listings: ProjectUnitDetail[];
}

export function ProjectDetailClient({
  user,
  project,
  clusters,
  listings,
}: ProjectDetailClientProps) {
  const [selectedCluster, setSelectedCluster] = useState<string>(
    clusters[0] || "__ALL__"
  );
  const [selectedUnit, setSelectedUnit] = useState<ProjectUnitDetail | null>(
    listings.length === 1 ? listings[0] : null
  );

  const visibleUnits =
    clusters.length === 0 || selectedCluster === "__ALL__"
      ? listings
      : listings.filter((u) => u.clusterName === selectedCluster);

  function handleSelectUnit(unit: ProjectUnitDetail) {
    setSelectedUnit(unit);
    fetch("/api/public/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "LISTING_VIEW", listingId: unit.id }),
    }).catch(() => {});
  }

  function handleWhatsappClick(unit: ProjectUnitDetail) {
    fetch("/api/public/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "WHATSAPP_CLICK",
        listingId: unit.id,
      }),
    }).catch(() => {});
  }

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader user={user} />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/#search"
            className="rounded-xl bg-[#e4f2ff] px-4 py-2 text-xs font-bold text-[#10449a] no-underline hover:brightness-95"
          >
            ← Kembali ke daftar properti
          </Link>
          <span className="text-xs text-[#687b99]">
            Detail Proyek • HomeQ by Times Property
          </span>
        </div>

        {/* Header Proyek */}
        <section
          className="rounded-2xl border border-[#17618c] border-l-[7px] border-l-[#27b7ed] p-6 text-white shadow-md"
          style={{
            background:
              "linear-gradient(105deg, #07345b 0%, #084b78 55%, #06365d 100%)",
          }}
        >
          <span className="text-[11px] font-bold tracking-widest text-[#78f4ff] uppercase">
            📍 {project.location}
            {project.developerName ? ` • ${project.developerName}` : ""}
          </span>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
            {project.name}
          </h1>
          {project.description && (
            <p className="mt-2 max-w-3xl text-sm text-[#dceeff]">
              {project.description}
            </p>
          )}
        </section>

        {/* Navigasi Cluster Dinamis */}
        {clusters.length > 0 && (
          <nav
            className="mt-5 rounded-2xl border border-[#d9e5f5] bg-white p-4 shadow-sm"
            aria-label="Pilihan cluster"
          >
            <p className="mb-2.5 text-xs font-bold text-[#526b8e]">
              Pilih Cluster pada {project.name}:
            </p>
            <div className="flex flex-wrap gap-2">
              {clusters.map((clusterName) => (
                <button
                  key={clusterName}
                  type="button"
                  onClick={() => {
                    setSelectedCluster(clusterName);
                    setSelectedUnit(null);
                  }}
                  className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    selectedCluster === clusterName
                      ? "border-[#0647d9] bg-[#e8f4ff] text-[#0647d9]"
                      : "border-[#c8d8f1] bg-white text-[#14284e] hover:bg-[#f4f9ff]"
                  }`}
                >
                  {clusterName}
                </button>
              ))}
            </div>
          </nav>
        )}

        {/* Daftar Tipe Unit dalam Cluster Terpilih */}
        {!selectedUnit && (
          <section className="mt-6">
            <h2 className="mb-4 text-xl font-extrabold text-[#0b2058]">
              Pilihan Tipe Unit ({visibleUnits.length})
            </h2>
            {visibleUnits.length === 0 ? (
              <div className="rounded-xl border border-[#e1eafa] bg-white p-8 text-center text-sm text-[#687b99]">
                Belum ada tipe unit tersedia pada cluster ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleUnits.map((unit) => (
                  <article
                    key={unit.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#dce7f7] bg-white shadow-sm"
                  >
                    <div className="relative h-48 bg-[#eaf2ff]">
                      {unit.photos[0] ? (
                        <img
                          src={unit.photos[0]}
                          alt={unit.titleType}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs font-bold text-[#617795]">
                          Foto Tipe Unit
                        </div>
                      )}
                      {unit.isPromo && (
                        <span className="absolute top-3 left-3 rounded-full bg-[#c91520] px-2.5 py-0.5 text-[10px] font-black text-white">
                          🔥 PROMO
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <span className="rounded-full bg-[#e4f0ff] px-2.5 py-0.5 text-[11px] font-bold text-[#12459a]">
                          {unit.propertyCategory} •{" "}
                          {unit.transactionType === "SALE" ? "Dijual" : "Disewa"}
                        </span>
                        <h3 className="mt-2 text-lg font-extrabold text-[#0b2058]">
                          {unit.titleType}
                        </h3>
                        <p className="mt-1 text-xs text-[#687b99]">
                          LT {unit.landArea ?? "-"} m² • LB{" "}
                          {unit.buildingArea ?? "-"} m² • KT{" "}
                          {unit.bedrooms ?? "-"} • KM {unit.bathrooms ?? "-"}
                        </p>
                        <p className="mt-2 text-xl font-extrabold text-[#0647d9]">
                          {formatRupiah(unit.basePrice)}
                          {unit.transactionType === "RENT" && unit.rentPeriod
                            ? ` / ${unit.rentPeriod === "MONTHLY" ? "bulan" : "tahun"}`
                            : ""}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectUnit(unit)}
                        className="mt-4 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#0647d9] to-[#087edb] py-2.5 text-xs font-extrabold text-white"
                      >
                        Lihat Detail Tipe &amp; Galeri →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Halaman Detail Tipe Terpilih */}
        {selectedUnit && (
          <section className="mt-6 rounded-2xl border border-[#d9e5f5] bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedUnit(null)}
                className="cursor-pointer rounded-xl bg-[#e4f2ff] px-4 py-2 text-xs font-bold text-[#10449a]"
              >
                ← Lihat Semua Tipe Unit
              </button>
              <span className="text-xs font-semibold text-[#687b99]">
                Kode Listing: {selectedUnit.listingCode}
              </span>
            </div>

            <UnitPhotoGallery
              photos={selectedUnit.photos}
              title={selectedUnit.titleType}
            />

            {selectedUnit.isPromo && selectedUnit.promoDetails && (
              <div className="promo-highlight mb-5 rounded-xl border border-[#f1c45b] border-l-4 border-l-[#d71920] bg-[#fff8e5] p-4 text-sm font-bold text-[#54251e]">
                <span className="mr-2 rounded-full bg-[#c91520] px-2.5 py-0.5 text-[10px] font-black text-white uppercase">
                  PROMO
                </span>
                {selectedUnit.promoDetails}
              </div>
            )}

            <h2 className="text-2xl font-extrabold text-[#0b2058] sm:text-3xl">
              {selectedUnit.titleType}
              {selectedUnit.clusterName
                ? ` — Cluster ${selectedUnit.clusterName}`
                : ""}
            </h2>
            <p className="mt-2 text-3xl font-extrabold text-[#0647d9]">
              {formatRupiah(selectedUnit.basePrice)}
              {selectedUnit.transactionType === "RENT" && selectedUnit.rentPeriod
                ? ` / ${selectedUnit.rentPeriod === "MONTHLY" ? "bulan" : "tahun"}`
                : ""}
            </p>

            {/* Spesifikasi Lengkap */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl bg-[#f0f6ff] p-3">
                <span className="block text-[11px] text-[#687b99]">Dimensi</span>
                <strong className="text-sm text-[#0b2058]">
                  {selectedUnit.landDimension || "-"}
                </strong>
              </div>
              <div className="rounded-xl bg-[#f0f6ff] p-3">
                <span className="block text-[11px] text-[#687b99]">
                  Luas Tanah
                </span>
                <strong className="text-sm text-[#0b2058]">
                  {selectedUnit.landArea ?? "-"} m²
                </strong>
              </div>
              <div className="rounded-xl bg-[#f0f6ff] p-3">
                <span className="block text-[11px] text-[#687b99]">
                  Luas Bangunan
                </span>
                <strong className="text-sm text-[#0b2058]">
                  {selectedUnit.buildingArea ?? "-"} m²
                </strong>
              </div>
              <div className="rounded-xl bg-[#f0f6ff] p-3">
                <span className="block text-[11px] text-[#687b99]">
                  Jumlah Lantai
                </span>
                <strong className="text-sm text-[#0b2058]">
                  {selectedUnit.floors ?? "-"}
                </strong>
              </div>
              <div className="rounded-xl bg-[#f0f6ff] p-3">
                <span className="block text-[11px] text-[#687b99]">
                  Kamar Tidur
                </span>
                <strong className="text-sm text-[#0b2058]">
                  {selectedUnit.bedrooms ?? "-"}
                </strong>
              </div>
              <div className="rounded-xl bg-[#f0f6ff] p-3">
                <span className="block text-[11px] text-[#687b99]">
                  Kamar Mandi
                </span>
                <strong className="text-sm text-[#0b2058]">
                  {selectedUnit.bathrooms ?? "-"}
                </strong>
              </div>
            </div>

            {/* Skema Pembayaran & Fasilitas */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#e1eafa] p-4">
                <h3 className="text-sm font-extrabold text-[#0b2058]">
                  Skema Pembayaran Didukung
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedUnit.paymentMethods.map((m) => (
                    <span
                      key={m}
                      className="rounded-full bg-[#e4f0ff] px-3 py-1 text-xs font-bold text-[#12459a]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
                {selectedUnit.minDp && (
                  <p className="mt-2 text-xs text-[#526b8e]">
                    DP Minimum: {formatRupiah(selectedUnit.minDp)}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#e1eafa] p-4">
                <h3 className="text-sm font-extrabold text-[#0b2058]">
                  Fasilitas
                </h3>
                {selectedUnit.facilities.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedUnit.facilities.map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-[#f0f6ff] px-3 py-1 text-xs font-semibold text-[#102b68]"
                      >
                        ✓ {f}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#687b99]">
                    Informasi fasilitas dapat ditanyakan langsung ke agen.
                  </p>
                )}
              </div>
            </div>

            {selectedUnit.transactionType === "SALE" && (
              <KprUnitCalculator
                projectName={project.name}
                listingId={selectedUnit.id}
                listingCode={selectedUnit.listingCode}
                titleType={selectedUnit.titleType}
                basePrice={selectedUnit.basePrice}
                minDp={selectedUnit.minDp}
                agentName={selectedUnit.agent.fullName}
                agentWhatsapp={selectedUnit.agent.whatsappNumber}
                onWhatsappClick={() => handleWhatsappClick(selectedUnit)}
              />
            )}

            {/* Agen Penanggung Jawab & Tombol WhatsApp */}
            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#cce5ff] bg-[#f2f8ff] p-5 sm:flex-row sm:items-center">
              <div>
                <span className="text-[11px] font-bold text-[#0875ed] uppercase">
                  Agen Penanggung Jawab
                </span>
                <h3 className="text-lg font-extrabold text-[#0b2058]">
                  {selectedUnit.agent.fullName}
                </h3>
                <p className="text-xs text-[#526b8e]">
                  Tim {selectedUnit.agent.teamName} • Kode:{" "}
                  {selectedUnit.agent.agentCode}
                </p>
              </div>
              <a
                href={buildWhatsappUrl(
                  selectedUnit.agent.whatsappNumber,
                  `Halo ${selectedUnit.agent.fullName}, saya tertarik dengan properti ${project.name} - ${selectedUnit.titleType} (${selectedUnit.listingCode}) di HomeQ.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleWhatsappClick(selectedUnit)}
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#0647d9] to-[#087edb] px-6 py-3 text-sm font-extrabold text-white no-underline shadow-md transition hover:brightness-105"
              >
                Hubungi Agen via WhatsApp →
              </a>
            </div>
          </section>
        )}
      </main>

      <ComplaintAndFooter />
    </div>
  );
}
