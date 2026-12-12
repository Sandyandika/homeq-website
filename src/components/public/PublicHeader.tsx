"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Calculator, Headphones, Star } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import Image from "next/image";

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

export function PublicHeader({
  user,
  activeTool = "none",
  onSelectTool,
  onScrollToSearch,
}: PublicHeaderProps) {
  const router = useRouter();
  const dashboardHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "AGENT"
        ? "/agent"
        : "/rewards";

  return (
    <header className="w-full">
      <div
        className="border-b border-[#49aaf8]/50 px-4 py-3 text-white shadow-sm sm:px-6 lg:px-8"
        style={{
          background:
            "linear-gradient(112deg, #063b9b 0%, #075dcc 58%, #078fe8 100%)",
        }}
      >
        <div className="mx-auto flex max-w-[1460px] items-center gap-4">
          <Link
            href="/"
            aria-label="Beranda HomeQ"
            className="flex shrink-0 items-center text-white no-underline"
          >
            <Image
              src="/homeq-logo.png"
              alt="HomeQ - Home Quality"
              width={492}
              height={212}
              priority
              className="h-[48px] w-auto sm:h-[58px]"
            />
          </Link>

          <nav
            aria-label="Navigasi utama HomeQ"
            className="flex min-w-0 items-center gap-2 overflow-x-auto border-l border-white/30 pl-4 lg:gap-3 lg:pl-5"
          >
            <button
              type="button"
              onClick={() => {
                if (onSelectTool || onScrollToSearch) {
                  onSelectTool?.("none");
                  onScrollToSearch?.();
                } else {
                  router.push("/#search");
                }
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-3.5 py-2.5 text-xs font-bold text-[#0758b7] shadow-sm transition hover:bg-[#edf7ff] lg:px-4 lg:text-sm"
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Cari Properti
            </button>

            {(
              [
                { key: "featured", label: "Listing Pilihan", icon: Star },
                { key: "kpr", label: "Simulasi KPR", icon: Building2 },
                { key: "dp", label: "Kalkulator DP", icon: Calculator },
                { key: "marketing", label: "Hubungi Marketing", icon: Headphones },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeTool === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (onSelectTool) {
                      onSelectTool(item.key);
                    } else {
                      router.push(`/?tool=${item.key}#tool-panel`);
                    }
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-bold shadow-sm transition lg:px-4 lg:text-sm ${
                    isActive
                      ? "bg-[#32dff4] text-[#06205b]"
                      : "bg-white text-[#0758b7] hover:bg-[#edf7ff]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="ml-auto">
            {user ? (
              <Link
                href={dashboardHref}
                className="shrink-0 rounded-lg bg-white/15 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-white/25 lg:text-sm"
              >
                {user.role === "ADMIN"
                  ? "Portal Admin"
                  : user.role === "AGENT"
                    ? "Dashboard Agen"
                    : "HOMEQ REWARDS"}
              </Link>
            ) : (
              <Link
                href="/login"
                className="shrink-0 rounded-lg bg-[#32dff4] px-3.5 py-2.5 text-xs font-extrabold text-[#06205b] transition hover:brightness-105 lg:text-sm"
              >
                Login / Daftar
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
