import React from 'react';
import {
  BarChart3,
  CalendarCheck2,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { NavTab } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  userEmail: string | null;
  userName: string | null;
  isGuest: boolean;
  isSuperAdmin: boolean;
  onSignOut: () => void;
  mobileOpen: boolean;
  onToggleMobile: (open: boolean) => void;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'tasks', label: 'List Your Tasks', icon: CalendarCheck2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  userEmail,
  userName,
  isGuest,
  isSuperAdmin,
  onSignOut,
  mobileOpen,
  onToggleMobile,
}) => {
  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#0F2547] dark:bg-slate-900 text-white border-r border-[#0F2547] dark:border-slate-800 w-60 shrink-0">
      <div className="p-5 space-y-7">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <span className="text-lg font-bold tracking-tight text-white">Kuadran</span>
          <button
            type="button"
            onClick={() => onToggleMobile(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Left Menu */}
        <nav className="space-y-1" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onToggleMobile(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left text-sm transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white text-[#0F2547] dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Account Footer */}
      <div className="p-5 border-t border-white/12 space-y-3">
        <div className="space-y-0.5 px-0.5">
          <div className="text-[11px] text-slate-300">
            {isGuest ? 'Guest · Tidak Tersimpan' : isSuperAdmin ? 'Super Admin' : 'Terdaftar'}
          </div>
          <div className="text-sm font-medium text-white truncate">
            {isGuest ? 'Sesi Sementara' : userName || userEmail || 'Pengguna'}
          </div>
          {!isGuest && userEmail && (
            <div className="text-[11px] text-slate-300 truncate font-mono">{userEmail}</div>
          )}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/20 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#0F2547] dark:bg-slate-900 text-white border-b border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onToggleMobile(true)}
            className="p-2 rounded-lg hover:bg-white/10"
            aria-label="Buka menu samping"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold text-base tracking-tight">Kuadran</span>
        </div>
        <span className="text-xs text-slate-300">
          {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
        </span>
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => onToggleMobile(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
