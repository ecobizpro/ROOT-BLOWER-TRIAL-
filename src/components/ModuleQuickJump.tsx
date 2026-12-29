import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { ActiveTab } from '../data/blowerPhysics';
import { NAV_GROUPS } from '../data/navigationConfig';

interface ModuleQuickJumpProps {
  open: boolean;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onClose: () => void;
}

export function ModuleQuickJump({
  open,
  activeTab,
  onSelectTab,
  onClose,
}: ModuleQuickJumpProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((group) => ({
      ...group,
      tabs: group.tabs.filter(
        (tab) =>
          tab.label.toLowerCase().includes(q) ||
          tab.shortLabel.toLowerCase().includes(q) ||
          tab.description.toLowerCase().includes(q) ||
          group.label.toLowerCase().includes(q)
      ),
    })).filter((g) => g.tabs.length > 0);
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Semua Modul RootsBlower CAD & CAE"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-3xl max-h-[88dvh] bg-white rounded-t-2xl md:rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Peta Modul Aplikasi
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Pilih modul untuk langsung berpindah · 5 kategori, 16 fitur terintegrasi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar modul"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari modul: CAD, CFD, V-Belt, Motor, PDF, Manual..."
              className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 text-slate-900 placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Grouped Module List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 pb-safe">
          {filteredGroups.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                Modul tidak ditemukan untuk &ldquo;{query.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Tampilkan Semua Modul
              </button>
            </div>
          ) : (
            filteredGroups.map((group) => {
              const GroupIcon = group.icon;
              return (
                <section key={group.id} className="space-y-2.5">
                  <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
                    <GroupIcon className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <h3 className="text-xs font-bold text-slate-900">
                      {group.label}
                    </h3>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      · {group.description}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.tabs.map((tab) => {
                      const TabIcon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            onSelectTab(tab.id);
                            onClose();
                          }}
                          className={`group w-full min-h-[54px] text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                            isActive
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50/70 text-slate-800 border-slate-200 hover:bg-white hover:border-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                                isActive
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-white border border-slate-200 text-slate-700 group-hover:text-amber-700'
                              }`}
                            >
                              <TabIcon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">
                                {tab.label}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  isActive ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                {tab.description}
                              </div>
                            </div>
                          </div>
                          <ArrowUpRight
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive
                                ? 'text-amber-400'
                                : 'text-slate-400 group-hover:text-slate-800'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
