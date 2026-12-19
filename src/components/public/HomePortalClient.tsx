"use client";

import { useEffect, useState, useCallback } from "react";
import type { SessionUser } from "@/lib/auth";
import { PublicHeader, type PublicToolTab } from "./PublicHeader";
import { HeroSection, PartnerCtaSection } from "./HeroSection";
import {
  BankPartnersSection,
  TrustStatsSection,
} from "./HomeShowcaseSections";
import { HotDealsTicker } from "./HotDealsTicker";
import {
  SearchAndResultsSection,
  type ProjectGroupCard,
  type SearchFiltersState,
} from "./SearchAndResultsSection";
import {
  ToolPanelsSection,
  type BankProgramItem,
  type MarketingAgentItem,
  type PublicListingFlat,
} from "./ToolPanelsSection";
import { ComplaintAndFooter } from "./ComplaintAndFooter";
import { ReferralPopup } from "./ReferralPopup";

interface HomePortalClientProps {
  user: SessionUser | null;
  initialProjects: ProjectGroupCard[];
  initialListings: PublicListingFlat[];
  bankPrograms: BankProgramItem[];
  agents: MarketingAgentItem[];
}

export function HomePortalClient({
  user,
  initialProjects,
  initialListings,
  bankPrograms,
  agents,
}: HomePortalClientProps) {
  const [activeTool, setActiveTool] = useState<PublicToolTab>("none");
  const [projects, setProjects] = useState<ProjectGroupCard[]>(initialProjects);
  const [allListings] = useState<PublicListingFlat[]>(initialListings);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [filters, setFilters] = useState<SearchFiltersState>({
    q: "",
    transactionType: "SALE",
    location: "",
    propertyCategory: "",
    minBudget: "",
    maxBudget: "",
    paymentMethod: "",
    dpPercent: "20",
    targetInstallment: "",
    tenorYears: "15",
    rentPeriod: "",
  });

  // Catat PAGE_VIEW sekali saat halaman dimuat
  useEffect(() => {
    fetch("/api/public/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "PAGE_VIEW" }),
    }).catch(() => {});
  }, []);

  const runSearch = useCallback(async (overrideFilters?: SearchFiltersState) => {
    const active = overrideFilters || filters;
    setLoading(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams();
      if (active.q) params.set("q", active.q);
      params.set("transactionType", active.transactionType);
      if (active.location) params.set("location", active.location);
      if (active.propertyCategory) {
        params.set("propertyCategory", active.propertyCategory);
      }
      if (active.minBudget) params.set("minBudget", active.minBudget);
      if (active.maxBudget) params.set("maxBudget", active.maxBudget);
      if (active.paymentMethod) {
        params.set("paymentMethod", active.paymentMethod);
      }
      if (active.rentPeriod) params.set("rentPeriod", active.rentPeriod);
      if (active.transactionType === "SALE" && active.paymentMethod === "KPR") {
        params.set("dpPercent", active.dpPercent);
      }
      if (
        active.transactionType === "SALE" &&
        active.paymentMethod === "KPR" &&
        active.targetInstallment
      ) {
        params.set("targetInstallment", active.targetInstallment);
        params.set("tenorYears", active.tenorYears);
      }

      const res = await fetch(`/api/public/properties?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat daftar properti.");
      }
      setProjects(data.projects || []);

      fetch("/api/public/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "SEARCH_FILTER",
          metadata: { transactionType: active.transactionType, q: active.q },
        }),
      }).catch(() => {});
    } catch (error) {
      setSearchError(
        error instanceof Error
          ? error.message
          : "Gagal memuat daftar properti."
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const selectToolAndScroll = useCallback((tab: PublicToolTab) => {
    setActiveTool(tab);
    if (tab === "none") {
      setTimeout(() => {
        document.getElementById("search")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
      return;
    }
    setTimeout(() => {
      document.getElementById("tool-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }, []);

  // Buka panel dari query ?tool=... jika navigasi dari halaman detail/rewards
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const toolParam = params.get("tool") as PublicToolTab | null;
    if (
      toolParam &&
      ["hotDeals", "featured", "kpr", "dp", "marketing"].includes(toolParam)
    ) {
      selectToolAndScroll(toolParam);
    }
  }, [selectToolAndScroll]);

  function scrollToSearch() {
    setTimeout(() => {
      document.getElementById("search")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }

  const hotDeals = allListings.filter((l) => l.isPromo);
  const featuredListings = allListings.filter((l) => l.isFeatured);
  const lowestFixedRate =
    bankPrograms.length > 0
      ? Math.min(...bankPrograms.map((b) => b.fixedRatePercent))
      : 5.5;

  return (
    <div
      className="flex min-h-screen flex-col bg-[#f8f9f6]"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(148, 163, 184, 0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.13) 1px, transparent 1px)",
        backgroundSize: "54px 54px",
      }}
    >
      <PublicHeader
        user={user}
        activeTool={activeTool}
        onSelectTool={selectToolAndScroll}
        onScrollToSearch={scrollToSearch}
      />

      <main className="flex-1">
        <HeroSection
          filters={filters}
          onChangeFilters={setFilters}
          onSearch={runSearch}
          listingCount={allListings.length}
          featuredCount={featuredListings.length}
        />

        <TrustStatsSection
          projectCount={initialProjects.length}
          listingCount={allListings.length}
          bankCount={bankPrograms.length}
          agentCount={agents.length}
        />

        <HotDealsTicker
          items={hotDeals.slice(0, 12)}
          lowestFixedRate={lowestFixedRate}
          onOpenHotDeals={() => selectToolAndScroll("hotDeals")}
        />

        <ToolPanelsSection
          activeTab={activeTool}
          onClose={() => setActiveTool("none")}
          hotDeals={hotDeals}
          featuredListings={featuredListings}
          bankPrograms={bankPrograms}
          agents={agents}
          lowestFixedRate={lowestFixedRate}
        />

        <SearchAndResultsSection
          filters={filters}
          onChangeFilters={setFilters}
          onSearch={runSearch}
          projects={projects}
          loading={loading}
          error={searchError}
          lowestFixedRate={lowestFixedRate}
        />

        <BankPartnersSection
          bankPrograms={bankPrograms}
          onOpenKprCalculator={() => selectToolAndScroll("kpr")}
        />

        <PartnerCtaSection />
      </main>

      <ComplaintAndFooter
        onSelectKpr={() => selectToolAndScroll("kpr")}
        onSelectFeatured={() => selectToolAndScroll("featured")}
      />

      <ReferralPopup />
    </div>
  );
}
