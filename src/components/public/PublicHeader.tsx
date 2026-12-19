"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calculator,
  Headphones,
  Landmark,
  LogIn,
  Menu,
  Search,
  Star,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";

export type PublicToolTab =
  | "none"
  | "hotDeals"
  | "featured"
  | "kpr"
  | "dp"
  | "marketing";

interface PublicHeaderProps {
  user: SessionUser | null;
  activeTool?: PublicToolTab;
  onSelectTool?: (tab: PublicToolTab) => void;
  onScrollToSearch?: () => void;
}

const TOOL_ITEMS = [
  { key: "featured", label: "Listing Pilihan", icon: Star },
  { key: "kpr", label: "Simulasi KPR", icon: Landmark },
  { key: "dp", label: "Kalkulator DP", icon: Calculator },
  { key: "marketing", label: "Hubungi Marketing", icon: Headphones },
] as const;

export function PublicHeader({
  user,
  activeTool = "none",
  onSelectTool,
  onScrollToSearch,
}: PublicHeaderProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "AGENT"
        ? "/agent"
        : "/rewards";

  const dashboardLabel =
    user?.role === "ADMIN"
      ? "Portal Admin"
      : user?.role === "AGENT"
        ? "Dashboard Agen"
        : "HOMEQ REWARDS";

  function handleSearchNav() {
    setMobileOpen(false);
    if (onSelectTool || onScrollToSearch) {
      onSelectTool?.("none");
      onScrollToSearch?.();
    } else {
      router.push("/#search");
    }
  }

  function handleToolNav(key: PublicToolTab) {
    setMobileOpen(false);
    if (onSelectTool) {
      onSelectTool(key);
    } else {
      router.push(`/?tool=${key}#tool-panel`);
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-[#f8f9f6]/90 px-4 pt-3 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/95 px-4 text-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:h-16 sm:px-5">
        {/* Brand Logo */}
        <Link
          href="/"
          aria-label="Beranda HomeQ"
          className="flex shrink-0 items-center no-underline"
        >
          <Image
            src="/homeq-logo-dark.svg"
            alt="HomeQ - Home Quality"
            width={520}
            height={140}
            priority
            className="h-8 w-[120px] sm:h-9 sm:w-[135px]"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navigasi utama HomeQ"
          className="hidden items-center gap-1 lg:flex"
        >
          <button
            type="button"
            onClick={handleSearchNav}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              activeTool === "none"
                ? "bg-slate-100 text-[#082c78]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-[#082c78]"
            }`}
          >
            <Search className="h-4 w-4 opacity-80" aria-hidden="true" />
            Cari Properti
          </button>

          {TOOL_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTool === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleToolNav(item.key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-slate-100 font-semibold text-[#082c78]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#082c78]"
                }`}
              >
                <Icon className="h-4 w-4 opacity-85" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {user ? (
            <Link
              href={dashboardHref}
              className="hidden items-center rounded-xl bg-[#101828] px-4 py-2 text-sm font-bold text-white no-underline shadow-sm transition hover:bg-[#26364d] sm:inline-flex"
            >
              {dashboardLabel}
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-xl bg-[#101828] px-4 py-2 text-sm font-bold text-white no-underline shadow-sm transition hover:bg-[#26364d] sm:inline-flex"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Login / Daftar
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-[1320px] rounded-2xl border border-slate-200/80 bg-white px-4 py-4 text-slate-900 shadow-[0_12px_30px_rgba(15,23,42,0.12)] lg:hidden">
          <nav
            aria-label="Navigasi mobile HomeQ"
            className="mx-auto flex max-w-[1320px] flex-col gap-1"
          >
            <button
              type="button"
              onClick={handleSearchNav}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#082c78]"
            >
              <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Cari Properti
            </button>
            {TOOL_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTool === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleToolNav(item.key)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? "bg-slate-100 font-semibold text-[#082c78]"
                      : "text-slate-700 hover:bg-slate-50 hover:text-[#082c78]"
                  }`}
                >
                  <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}

            <div className="mt-3 border-t border-slate-100 pt-3 sm:hidden">
              {user ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl bg-[#101828] px-4 py-2.5 text-sm font-bold text-white no-underline"
                >
                  {dashboardLabel}
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#101828] px-4 py-2.5 text-sm font-bold text-white no-underline"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Login / Daftar
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
