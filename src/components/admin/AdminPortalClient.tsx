'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Building2,
  CheckSquare,
  ExternalLink,
  LogOut,
  Menu,
  Percent,
  ShieldAlert,
  Star,
  TicketCheck,
  Trophy,
  X,
} from 'lucide-react';
import ListingManager from './ListingManager';
import BankManager from './BankManager';
import HighlightManager from './HighlightManager';
import RankingManager from './RankingManager';
import InsightManager from './InsightManager';
import ReportManager from './ReportManager';
import RewardTransactionManager from './RewardTransactionManager';
import AuditLogViewer from './AuditLogViewer';

type AdminTab =
  | 'listing'
  | 'bank'
  | 'highlight'
  | 'insight'
  | 'ranking'
  | 'rewards'
  | 'report'
  | 'audit';

interface AdminPortalClientProps {
  adminName: string;
  adminEmail: string;
}

const SUBNAV_ITEMS: {
  key: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'listing', label: 'Listing', icon: Building2 },
  { key: 'bank', label: 'Suku Bunga Bank', icon: Percent },
  { key: 'highlight', label: 'Highlight', icon: Star },
  { key: 'insight', label: 'Insight', icon: BarChart3 },
  { key: 'ranking', label: 'Peringkat Agent', icon: Trophy },
  { key: 'rewards', label: 'HOMEQ REWARDS', icon: TicketCheck },
  { key: 'report', label: 'Report Kerja', icon: CheckSquare },
  { key: 'audit', label: 'Audit Log', icon: ShieldAlert },
];

export default function AdminPortalClient({
  adminName,
  adminEmail,
}: AdminPortalClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('listing');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const handleSelectTab = (key: AdminTab) => {
    setActiveTab(key);
    setSidebarOpen(false);
  };

  const activeItem = SUBNAV_ITEMS.find((i) => i.key === activeTab);

  return (
    <div className="flex min-h-screen bg-[#f4f7fd]">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Left Vertical Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col bg-[#082c78] text-white shadow-xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#28d8f4] text-sm font-black text-[#082c78]">
              HQ
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">
                HomeQ Admin
              </div>
              <div className="text-[11px] text-[#9ec5ff]">by Times Property</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Vertical Menu */}
        <nav
          aria-label="Menu Admin HomeQ"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          <div className="px-3 pb-2 text-[10px] font-bold tracking-wider text-[#9ec5ff]/80 uppercase">
            Menu Utama
          </div>
          {SUBNAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectTab(key)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  active
                    ? 'bg-[#126bff] text-white shadow-md ring-1 ring-[#28d8f4]/60'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#28d8f4]' : 'text-slate-300'
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer Sidebar: Admin Info & Actions */}
        <div className="border-t border-white/10 bg-[#071f55]/70 p-4 space-y-3">
          <div className="rounded-xl bg-white/5 px-3 py-2">
            <div className="truncate text-xs font-bold text-white">{adminName}</div>
            <div className="truncate text-[11px] text-[#9ec5ff]">{adminEmail}</div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/15"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Portal Publik
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu sidebar"
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <div className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                Panel Administrasi
              </div>
              <h1 className="text-base font-extrabold text-[#082c78]">
                {activeItem?.label}
              </h1>
            </div>
          </div>

          <div className="hidden text-xs font-semibold text-slate-500 sm:block">
            Login sebagai <span className="font-bold text-[#082c78]">{adminName}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeTab === 'listing' && <ListingManager />}
          {activeTab === 'bank' && <BankManager />}
          {activeTab === 'highlight' && <HighlightManager />}
          {activeTab === 'ranking' && <RankingManager />}
          {activeTab === 'insight' && <InsightManager />}
          {activeTab === 'rewards' && <RewardTransactionManager />}
          {activeTab === 'report' && <ReportManager />}
          {activeTab === 'audit' && <AuditLogViewer />}
        </main>
      </div>
    </div>
  );
}
