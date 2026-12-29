import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import {
  ALL_DETAIL_PARTS,
  type ExplodedPartItem,
} from '../data/explodedPartsCatalog';
import { BORE_CLASS_CATALOG } from '../data/boreCatalog';
import type { LobeType } from '../data/blowerPhysics';
import {
  PartDetailViewer3D,
  type PartDetailViewerHandle,
  type PartDisplayStyle,
} from './PartDetailViewer3D';
import { PartDetailDrawing2D } from './PartDetailDrawing2D';

interface PartDetailStudioPanelProps {
  selectedPartNo: number;
  onSelectPartNo: (no: number) => void;
  lobeType: LobeType;
  onChangeLobe: (lobe: LobeType) => void;
  selectedBoreMm: number;
  onSelectBoreMm: (boreMm: number) => void;
}

type StudioLayout = 'split' | '3d' | '2d';
type GroupFilter =
  | 'all'
  | 'Drive End (DE)'
  | 'Core & Rotors'
  | 'Gear End (NDE)'
  | 'Drive & Motor'
  | 'Aksesoris & Skid';

export function PartDetailStudioPanel({
  selectedPartNo,
  onSelectPartNo,
  lobeType,
  onChangeLobe,
  selectedBoreMm,
  onSelectBoreMm,
}: PartDetailStudioPanelProps) {
  const viewerRef = useRef<PartDetailViewerHandle | null>(null);
  const [layout, setLayout] = useState<StudioLayout>('split');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [displayStyle, setDisplayStyle] = useState<PartDisplayStyle>('shadedEdges');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);

  const filteredParts = useMemo(
    () =>
      ALL_DETAIL_PARTS.filter(
        (p) => groupFilter === 'all' || p.group === groupFilter
      ),
    [groupFilter]
  );

  const activePart: ExplodedPartItem = useMemo(
    () =>
      ALL_DETAIL_PARTS.find((p) => p.no === selectedPartNo) ??
      ALL_DETAIL_PARTS[22], // default #23 Pulley Motor if missing
    [selectedPartNo]
  );

  const totalParts = ALL_DETAIL_PARTS.length;

  const handleStepPart = (delta: number) => {
    const nextNo = ((selectedPartNo - 1 + delta + totalParts) % totalParts) + 1;
    onSelectPartNo(nextNo);
  };

  const handleSnapshot3D = () => {
    const dataUrl = viewerRef.current?.capturePng();
    if (!dataUrl) return;
    const filename = `Detail_3D_Part${activePart.no}_${activePart.code}_DN${selectedBoreMm}.png`;
    const baseImg = new Image();
    baseImg.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = baseImg.width;
      canvas.height = baseImg.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(baseImg, 0, 0);

      const wm = new Image();
      wm.onload = () => {
        const wmW = Math.min(180, Math.round(canvas.width * 0.18));
        const wmH = Math.round((wm.height / wm.width) * wmW);
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.drawImage(wm, canvas.width - wmW - 16, canvas.height - wmH - 14, wmW, wmH);
        ctx.restore();
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = filename;
        a.click();
      };
      wm.onerror = () => {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        a.click();
      };
      wm.src = `${import.meta.env.BASE_URL}assets/aistudio/Logo_MST_pastinempel_a9ae50c6.webp`;
    };
    baseImg.src = dataUrl;
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#F8FAFC] text-slate-900 overflow-hidden">
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2 flex flex-nowrap md:flex-wrap items-center md:justify-between gap-2.5 overflow-x-auto no-scrollbar shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-[#F8FAFC] border border-slate-200 rounded-md p-0.5">
            <button
              type="button"
              onClick={() => handleStepPart(-1)}
              className="p-1 text-slate-600 hover:text-slate-900 rounded hover:bg-white"
              title="Part Sebelumnya"
              aria-label="Part Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono font-bold text-slate-900 whitespace-nowrap">
              Part #{activePart.no} / {totalParts}
            </span>
            <button
              type="button"
              onClick={() => handleStepPart(1)}
              className="p-1 text-slate-600 hover:text-slate-900 rounded hover:bg-white"
              title="Part Berikutnya"
              aria-label="Part Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden sm:block text-xs font-semibold text-slate-800 truncate max-w-[240px] lg:max-w-[340px]">
            {activePart.nameId}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Bore Diameter Selector */}
          <select
            value={selectedBoreMm}
            onChange={(e) => onSelectBoreMm(Number(e.target.value))}
            aria-label="Pilih Diameter Bore untuk Dimensi Part"
            className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs font-mono font-semibold text-slate-800 focus:outline-none cursor-pointer"
          >
            {BORE_CLASS_CATALOG.map((b) => (
              <option key={b.boreMm} value={b.boreMm}>
                {b.dnLabel} (Ø{b.boreMm})
              </option>
            ))}
          </select>

          {/* Rotor Toggle */}
          <div className="flex items-center p-0.5 bg-[#F8FAFC] border border-slate-200 rounded-md">
            <button
              type="button"
              onClick={() => onChangeLobe('3lobes')}
              className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap ${
                lobeType === '3lobes'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3-Lobe
            </button>
            <button
              type="button"
              onClick={() => onChangeLobe('bilobes')}
              className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap ${
                lobeType === 'bilobes'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bi-Lobe
            </button>
          </div>

          {/* Layout Mode Switch */}
          <div className="flex items-center p-0.5 bg-[#F8FAFC] border border-slate-200 rounded-md">
            {(
              [
                { id: 'split', label: '3D + 2D' },
                { id: '3d', label: '3D' },
                { id: '2d', label: '2D' },
              ] as { id: StudioLayout; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setLayout(m.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded whitespace-nowrap ${
                  layout === m.id
                    ? 'bg-amber-500 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area: Left Parts List (Desktop) / Top Strip (Mobile) + Right 3D/2D Studio */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Mobile Horizontal Part Picker Strip */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-2.5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {ALL_DETAIL_PARTS.map((p) => {
            const active = p.no === activePart.no;
            return (
              <button
                key={p.no}
                type="button"
                onClick={() => onSelectPartNo(p.no)}
                className={`px-2.5 py-1.5 rounded-md border text-[11px] font-mono whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F172A] text-white border-[#0F172A] font-bold'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                }`}
              >
                #{p.no} {p.nameId.split(' ')[0]}
              </button>
            );
          })}
        </div>

        {/* Desktop Sidebar Parts 1–31 Catalog */}
        <aside className="hidden lg:flex w-76 bg-white border-r border-slate-200 flex-col shrink-0 overflow-hidden">
          <div className="p-2.5 border-b border-slate-200 space-y-2 shrink-0">
            <div className="text-xs font-bold text-slate-900">
              Daftar Parts 1–{totalParts} (Detail 3D & 2D)
            </div>
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-[#F8FAFC] border border-slate-200 rounded-md">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'Drive & Motor', label: 'Drive/Motor' },
                  { id: 'Aksesoris & Skid', label: 'Akses./Skid' },
                  { id: 'Drive End (DE)', label: 'DE' },
                  { id: 'Core & Rotors', label: 'Core' },
                  { id: 'Gear End (NDE)', label: 'NDE' },
                ] as { id: GroupFilter; label: string }[]
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  className={`px-2 py-1 text-[10px] font-semibold rounded whitespace-nowrap transition-colors ${
                    groupFilter === g.id
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredParts.map((p) => {
              const active = p.no === activePart.no;
              return (
                <button
                  key={p.no}
                  type="button"
                  onClick={() => onSelectPartNo(p.no)}
                  className={`w-full text-left px-3 py-2.5 flex items-start gap-2.5 transition-colors ${
                    active ? 'bg-amber-50 border-l-2 border-amber-500' : 'hover:bg-slate-50 border-l-2 border-transparent'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded text-[11px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                      active ? 'bg-[#0F172A] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {p.no}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {p.nameId}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">
                      {p.code} · {p.material} · ×{p.qty}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Split Studio: 3D Model | 2D Engineering Sheet */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div
            className={`flex-1 min-h-0 grid ${
              layout === 'split'
                ? 'grid-cols-1 xl:grid-cols-2 overflow-y-auto xl:overflow-hidden'
                : 'grid-cols-1 overflow-hidden'
            }`}
          >
            {/* 3D Detail Viewport */}
            {(layout === 'split' || layout === '3d') && (
              <div className="relative flex flex-col min-h-[290px] sm:min-h-[360px] xl:min-h-0 bg-[#EDF2F7] border-b xl:border-b-0 xl:border-r border-slate-200">
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border-b border-slate-200 shrink-0">
                  <div className="text-[11px] font-mono font-semibold text-slate-700 truncate">
                    Model 3D · Part #{activePart.no}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={displayStyle}
                      onChange={(e) =>
                        setDisplayStyle(e.target.value as PartDisplayStyle)
                      }
                      aria-label="Gaya Tampilan 3D Part"
                      className="bg-[#F8FAFC] border border-slate-200 rounded px-1.5 py-1 text-[11px] text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="shadedEdges">Shaded + Edges</option>
                      <option value="shaded">Shaded</option>
                      <option value="wireframe">Wireframe</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setAutoRotate((v) => !v)}
                      className={`p-1 rounded border text-xs ${
                        autoRotate
                          ? 'bg-sky-50 border-sky-400 text-sky-700'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                      title="Putar Otomatis"
                      aria-label="Putar Otomatis"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => viewerRef.current?.resetCamera()}
                      className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:text-slate-900"
                      title="Reset Kamera"
                      aria-label="Reset Kamera"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleSnapshot3D}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0F172A] text-white text-[11px] font-medium hover:bg-slate-800"
                      title="Simpan Snapshot PNG"
                    >
                      <Camera className="w-3 h-3" />
                      PNG
                    </button>
                  </div>
                </div>

                <div className="relative flex-1 min-h-0">
                  <PartDetailViewer3D
                    ref={viewerRef}
                    partNo={activePart.no}
                    lobeType={lobeType}
                    displayStyle={displayStyle}
                    autoRotate={autoRotate}
                  />
                  {/* Bottom-Left Part Badge */}
                  <div className="pointer-events-none absolute bottom-2 left-3 z-10 text-[10px] font-mono text-slate-600">
                    *{activePart.code} · {activePart.material}
                  </div>
                  {/* Bottom-Right MST Watermark */}
                  <img
                    src={`${import.meta.env.BASE_URL}assets/aistudio/Logo_MST_pastinempel_a9ae50c6.webp`}
                    alt="MST Pasti Nempel"
                    className="pointer-events-none select-none absolute bottom-2 right-2.5 z-10 w-24 sm:w-32 h-auto opacity-45"
                  />
                </div>
              </div>
            )}

            {/* 2D Orthographic Technical Drawing Sheet */}
            {(layout === 'split' || layout === '2d') && (
              <div className="flex flex-col min-h-[340px] xl:min-h-0 overflow-hidden">
                <PartDetailDrawing2D
                  part={activePart}
                  lobeType={lobeType}
                  selectedBoreMm={selectedBoreMm}
                />
              </div>
            )}
          </div>

          {/* Bottom Spec Summary Bar */}
          <div className="bg-white border-t border-slate-200 px-3.5 sm:px-5 py-2.5 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">
                #{activePart.no} · {activePart.nameId}{' '}
                <span className="font-normal text-slate-500">({activePart.nameEn})</span>
              </div>
              <p className="text-[11px] text-slate-600 truncate">
                {activePart.specNote}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-700 shrink-0">
              <span>Material: <strong>{activePart.material}</strong></span>
              <span>Qty: <strong>{activePart.qty}</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
