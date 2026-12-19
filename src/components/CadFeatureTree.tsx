import { useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Search,
  X,
} from 'lucide-react';
import type { LobeType } from '../data/blowerPhysics';

interface TreeItem {
  partId: string;
  code: string;
  name: string;
  mass: string;
}

interface TreeGroup {
  id: string;
  label: string;
  items: TreeItem[];
}

const FEATURE_GROUPS: TreeGroup[] = [
  {
    id: 'frame',
    label: 'Housing & Skid Frame',
    items: [
      {
        partId: 'baseFrame',
        code: 'RB-101-FRM',
        name: 'Skid Base Frame UNP 120',
        mass: '118 kg',
      },
      {
        partId: 'bareShaftBlower',
        code: 'RB-102-HSG',
        name: 'Casing Bare-Shaft Roots',
        mass: '164 kg',
      },
    ],
  },
  {
    id: 'rotating',
    label: 'Rotating Assembly',
    items: [
      {
        partId: 'rotors',
        code: 'RB-201-ROT',
        name: 'Synchronized Intermeshing Lobes',
        mass: '42 kg',
      },
    ],
  },
  {
    id: 'drive',
    label: 'Drive & Electromotor',
    items: [
      {
        partId: 'electricMotor',
        code: 'RB-301-MTR',
        name: 'Electromotor TEFC 3-Phase',
        mass: '132 kg',
      },
      {
        partId: 'beltDrive',
        code: 'RB-302-BLT',
        name: 'V-Belt Pulley Drive & Guard',
        mass: '26 kg',
      },
    ],
  },
  {
    id: 'acoustics',
    label: 'Intake & Discharge Silencers',
    items: [
      {
        partId: 'intakeSilencer',
        code: 'RB-401-INT',
        name: 'Intake Filter-Silencer (Hisap)',
        mass: '28 kg',
      },
      {
        partId: 'dischargeSilencer',
        code: 'RB-402-DIS',
        name: 'Discharge Silencer & PRV',
        mass: '46 kg',
      },
    ],
  },
];

interface CadFeatureTreeProps {
  lobeType: LobeType;
  compareMode: boolean;
  selectedPartId: string | null;
  hiddenParts: Record<string, boolean>;
  onSelectPart: (partId: string | null) => void;
  onToggleVisibility: (partId: string) => void;
  mobileDrawer?: boolean;
  onCloseMobile?: () => void;
}

export function CadFeatureTree({
  lobeType,
  compareMode,
  selectedPartId,
  hiddenParts,
  onSelectPart,
  onToggleVisibility,
  mobileDrawer = false,
  onCloseMobile,
}: CadFeatureTreeProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    frame: true,
    rotating: true,
    drive: true,
    acoustics: true,
  });

  if (collapsed && !mobileDrawer) {
    return (
      <div className="w-10 bg-white border-r border-slate-200 flex flex-col items-center py-3 shrink-0">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
          title="Buka Feature Tree"
          aria-label="Buka Feature Tree"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const q = query.trim().toLowerCase();

  return (
    <aside
      className={`${
        mobileDrawer ? 'w-full h-full' : 'w-72 border-r border-slate-200'
      } bg-white flex flex-col shrink-0 select-none overflow-hidden`}
    >
      {/* Assembly Title Header */}
      <div className="px-3.5 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 truncate">
            {compareMode
              ? 'Roots_3Lobe_vs_BiLobe.SLDASM'
              : lobeType === '3lobes'
              ? 'RootsBlower_3Lobe.SLDASM'
              : 'RootsBlower_BiLobe.SLDASM'}
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            7 sub-assemblies · 556 kg
          </div>
        </div>
        {mobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 shrink-0"
            title="Tutup Panel Komponen"
            aria-label="Tutup Panel Komponen"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="p-1 text-slate-400 hover:text-slate-800 rounded hover:bg-slate-100 shrink-0"
            title="Tutup Panel Kiri"
            aria-label="Tutup Panel Kiri"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter Input */}
      <div className="p-2.5 border-b border-slate-200">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter components or materials..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Scrollable SolidWorks Feature Tree */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-2">
        {FEATURE_GROUPS.map((group) => {
          const filtered = group.items.filter(
            (it) =>
              !q ||
              it.name.toLowerCase().includes(q) ||
              it.code.toLowerCase().includes(q)
          );
          if (filtered.length === 0) return null;
          const isOpen = openGroups[group.id] ?? true;

          return (
            <div key={group.id}>
              <button
                type="button"
                onClick={() =>
                  setOpenGroups((prev) => ({
                    ...prev,
                    [group.id]: !isOpen,
                  }))
                }
                className="w-full flex items-center justify-between px-1.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
              >
                <span className="flex items-center gap-1">
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      isOpen ? '' : '-rotate-90'
                    }`}
                  />
                  {group.label}
                </span>
                <span className="font-mono text-slate-400">{filtered.length}</span>
              </button>

              {isOpen && (
                <div className="mt-0.5 space-y-0.5">
                  {filtered.map((item) => {
                    const isSelected = selectedPartId === item.partId;
                    const isHidden = !!hiddenParts[item.partId];

                    return (
                      <div
                        key={item.partId}
                        className={`group flex items-center justify-between gap-2 px-2 ${
                          mobileDrawer ? 'py-2.5' : 'py-1.5'
                        } rounded-md border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-amber-50 border-amber-300 text-slate-900'
                            : 'border-transparent hover:bg-slate-50 text-slate-700'
                        }`}
                        onClick={() =>
                          onSelectPart(isSelected ? null : item.partId)
                        }
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <Box className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-medium truncate ${
                                isHidden ? 'line-through text-slate-400' : 'text-slate-800'
                              }`}
                            >
                              {item.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {item.code} · {item.mass}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleVisibility(item.partId);
                          }}
                          className={`${
                            mobileDrawer ? 'p-2' : 'p-1'
                          } text-slate-400 hover:text-slate-800 rounded shrink-0`}
                          title={isHidden ? 'Tampilkan Komponen' : 'Sembunyikan Komponen'}
                          aria-label={isHidden ? 'Tampilkan Komponen' : 'Sembunyikan Komponen'}
                        >
                          {isHidden ? (
                            <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
