'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Building2,
  CheckSquare,
  ExternalLink,
  Gift,
  Home,
  LogOut,
  Menu,
  Percent,
  ShieldAlert,
  Star,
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
  { key: 'rewards', label: 'HOMEQ REWARDS', icon: Gift },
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
    <div className="flex min-h-screen bg-[#f4f6fa] text-slate-900">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Left Clean Light Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] shrink-0 flex-col border-r border-slate-200/80 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-white shadow-sm shadow-teal-500/20">
              <Home className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[15px] leading-tight font-extrabold tracking-tight text-[#0f172a]">
                HomeQ Admin
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                by Times Property
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Vertical Menu */}
        <nav
          aria-label="Menu Admin HomeQ"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-3"
        >
          <div className="px-3 pb-2 text-[10px] font-bold tracking-[0.08em] text-slate-400 uppercase">
            Menu Utama
          </div>
          {SUBNAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectTab(key)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] transition ${
                  active
                    ? 'bg-[#eff6ff] font-bold text-[#2563eb]'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0f172a]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-[#2563eb]' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer Sidebar: Admin Profile Card */}
        <div className="p-3">
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="min-w-0">
              <div className="truncate text-[13px] font-bold text-[#0f172a]">
                {adminName}
              </div>
              <div className="truncate text-[11px] font-medium text-slate-400">
                {adminEmail}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                Portal Publik
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimal Breadcrumb Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between bg-[#f4f6fa]/90 px-4 pt-4 pb-2 backdrop-blur-md sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu sidebar"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-xs hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.06em] text-slate-400 uppercase">
              <span>Panel Administrasi</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-600">{activeItem?.label}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 pt-1 pb-8 sm:px-7">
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
