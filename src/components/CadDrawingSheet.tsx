import { useMemo, useRef, useState } from 'react';
import { Download, FileCode2, Printer } from 'lucide-react';
import {
  createFigure8BorePoints,
  generateRootsLobePoints,
} from '../three/rootsProfiles';
import {
  computeBlowerMetrics,
  type BlowerParams,
  type LobeType,
} from '../data/blowerPhysics';
import {
  GA_PART_CATALOG,
  GeneralArrangementSvg,
  type GaPartId,
} from './GeneralArrangementSvg';
import {
  DimensionalSheetSvg,
  type DimLabelMode,
} from './DimensionalSheetSvg';
import {
  DIM_DESCRIPTIONS,
  DIM_LETTERS,
  MODEL_DIMENSION_CATALOG,
  type BlowerModelCode,
  type DimLetter,
} from '../data/dimensionalCatalog';

interface CadDrawingSheetProps {
  params: BlowerParams;
  onChangeLobe: (lobe: LobeType) => void;
}

function pointsToSvgPath(pts: { x: number; y: number }[], cx: number, cy: number, scale: number, rotRad = 0): string {
  if (pts.length === 0) return '';
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  return (
    pts
      .map((p, i) => {
        const xr = p.x * cos - p.y * sin;
        const yr = p.x * sin + p.y * cos;
        const sx = (cx + xr * scale).toFixed(2);
        const sy = (cy - yr * scale).toFixed(2);
        return `${i === 0 ? 'M' : 'L'}${sx},${sy}`;
      })
      .join(' ') + ' Z'
  );
}

export function CadDrawingSheet({ params, onChangeLobe }: CadDrawingSheetProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [sheetType, setSheetType] = useState<'dim' | 'ga' | 'kop'>('dim');
  const [modelCode, setModelCode] = useState<BlowerModelCode>('RB-125');
  const [dimLabelMode, setDimLabelMode] = useState<DimLabelMode>('letters');
  const [selectedDim, setSelectedDim] = useState<DimLetter | null>(null);
  const [selectedGaPart, setSelectedGaPart] = useState<GaPartId | null>(null);
  const [projectName, setProjectName] = useState('UNIT SKID ROOTS BLOWER DN125');
  const [engineerName, setEngineerName] = useState('Tim Engineering Mekanikal');
  const [showDimensions, setShowDimensions] = useState(true);
  const [showAnalysisOverlay, setShowAnalysisOverlay] = useState(true);

  const metrics = useMemo(
    () =>
      computeBlowerMetrics(
        params.lobeType,
        params.rpm,
        params.pressureKpa,
        params.vibrationMode
      ),
    [params.lobeType, params.rpm, params.pressureKpa, params.vibrationMode]
  );

  // Exact conjugate rotor profiles for Potongan A-A (both active and comparison insert)
  const rotorPaths = useMemo(() => {
    const buildPair = (lobe: LobeType, cx: number, cy: number, scale: number) => {
      const pitch = 1.0;
      const lobePts = generateRootsLobePoints(lobe, pitch, 20, 0.975);
      const borePts = createFigure8BorePoints(lobe, pitch, 36);
      const rightOffset = lobe === 'bilobes' ? Math.PI / 2 : 0;
      return {
        leftPath: pointsToSvgPath(lobePts, cx - pitch * scale, cy, scale, 0.25),
        rightPath: pointsToSvgPath(
          lobePts,
          cx + pitch * scale,
          cy,
          scale,
          -0.25 + rightOffset
        ),
        borePath: pointsToSvgPath(borePts, cx, cy, scale, 0),
      };
    };

    return {
      tri: buildPair('3lobes', 235, 675, 42),
      bi: buildPair('bilobes', 475, 675, 42),
    };
  }, []);

  const exportSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const tag =
      sheetType === 'dim'
        ? `Catalog_Dim_${modelCode}`
        : sheetType === 'ga'
        ? 'GA_3View'
        : 'Kop_Sheet';
    a.download = `Roots_Blower_${params.lobeType}_${tag}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPng = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const img = new Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 2800;
      canvas.height = sheetType === 'dim' ? 1420 : sheetType === 'ga' ? 1720 : 1960;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      const tag =
        sheetType === 'dim'
          ? `Catalog_Dim_${modelCode}`
          : sheetType === 'ga'
          ? 'GA_3View'
          : 'Drawing_2D';
      a.download = `Roots_Blower_${params.lobeType}_${tag}.png`;
      a.click();
    };
    img.src = url;
  };

  const activeIsTri = params.lobeType === '3lobes';

  return (
    <div className="w-full h-full overflow-y-auto bg-[#EEF2F6] p-2.5 sm:p-4 lg:p-6">
      {/* Toolbar Controls above Blueprint Sheet */}
      <div className="max-w-[1440px] mx-auto mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4 bg-white border border-slate-200 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full xl:w-auto">
          <div className="flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar p-1 bg-[#F8FAFC] rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setSheetType('dim')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                sheetType === 'dim'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Katalog Dimensi (A–X)
            </button>
            <button
              type="button"
              onClick={() => setSheetType('ga')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                sheetType === 'ga'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              General Arrangement (GA)
            </button>
            <button
              type="button"
              onClick={() => setSheetType('kop')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                sheetType === 'kop'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kop Gambar (01–04/04)
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => onChangeLobe('3lobes')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                activeIsTri
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3-Lobe
            </button>
            <button
              type="button"
              onClick={() => onChangeLobe('bilobes')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                !activeIsTri
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bi-Lobe
            </button>
          </div>

          {sheetType === 'dim' && (
            <>
              <select
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value as BlowerModelCode)}
                aria-label="Pilih Model Roots Blower"
                className="bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="RB-80">Model RB-80 (DN80)</option>
                <option value="RB-100">Model RB-100 (DN100)</option>
                <option value="RB-125">Model RB-125 (DN125)</option>
                <option value="RB-150">Model RB-150 (DN150)</option>
              </select>

              <div className="flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar p-1 bg-[#F8FAFC] rounded-md border border-slate-200">
                {(
                  [
                    { id: 'letters', label: 'Huruf A–X' },
                    { id: 'both', label: 'Huruf + mm' },
                    { id: 'values', label: 'Angka mm' },
                  ] as { id: DimLabelMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDimLabelMode(m.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      dimLabelMode === m.id
                        ? 'bg-white text-slate-900 font-semibold border border-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {sheetType !== 'dim' && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showDimensions}
                onChange={(e) => setShowDimensions(e.target.checked)}
                className="accent-amber-600"
              />
              Dimensi (mm)
            </label>
          )}

          {sheetType === 'kop' && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showAnalysisOverlay}
                onChange={(e) => setShowAnalysisOverlay(e.target.checked)}
                className="accent-amber-600"
              />
              Anotasi CFD & FEA
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full xl:w-auto">
          {sheetType === 'kop' && (
            <>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                aria-label="Nama Proyek di Kop Gambar"
                className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800 w-full sm:w-52 focus:outline-none focus:border-amber-500"
                placeholder="Nama Proyek"
              />
              <input
                type="text"
                value={engineerName}
                onChange={(e) => setEngineerName(e.target.value)}
                aria-label="Nama Engineer di Kop Gambar"
                className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800 w-full sm:w-44 focus:outline-none focus:border-amber-500"
                placeholder="Tenaga Ahli"
              />
            </>
          )}
          <button
            type="button"
            onClick={exportSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Unduh SVG
          </button>
          <button
            type="button"
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F172A] hover:bg-slate-800 text-white rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh PNG (2800px)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak
          </button>
        </div>
      </div>

      {/* Selected Callout Quick Spec Strip for GA Mode */}
      {sheetType === 'ga' && (
        <div className="max-w-[1440px] mx-auto mb-3 bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {selectedGaPart ? (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-mono font-bold text-amber-700 uppercase">
                {GA_PART_CATALOG[selectedGaPart].label}
              </span>
              <span className="font-mono text-slate-700">
                {GA_PART_CATALOG[selectedGaPart].spec}
              </span>
              <span className="text-slate-500">
                — {GA_PART_CATALOG[selectedGaPart].note}
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-600">
              Klik label atau komponen pada gambar (isometrik, tampak depan, maupun tampak samping) untuk memeriksa spesifikasi sub-rakitan paket DN80 / 3&quot; JIS-10K.
            </div>
          )}
          <div className="text-[11px] font-mono text-slate-500">
            Dimensi Paket: 2039 × 690 × 1233 mm
          </div>
        </div>
      )}

      <div className="md:hidden max-w-[1440px] mx-auto mb-2 text-[11px] font-mono text-slate-500 px-1">
        Geser gambar ke samping untuk membaca detail dimensi teknis.
      </div>

      {/* Formal Engineering Drawing Canvas */}
      <div className="max-w-[1440px] mx-auto bg-white rounded shadow-xl overflow-x-auto border border-slate-300">
        {sheetType === 'dim' ? (
          <DimensionalSheetSvg
            svgRef={svgRef}
            modelCode={modelCode}
            lobeType={params.lobeType}
            labelMode={dimLabelMode}
            selectedDim={selectedDim}
            onSelectDim={setSelectedDim}
          />
        ) : sheetType === 'ga' ? (
          <GeneralArrangementSvg
            svgRef={svgRef}
            params={params}
            showDimensions={showDimensions}
            selectedPart={selectedGaPart}
            onSelectPart={setSelectedGaPart}
          />
        ) : (
        <svg
          ref={svgRef}
          viewBox="0 0 1400 980"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block select-none"
        >
          <defs>
            <pattern
              id="hatch45"
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="#475569" strokeWidth="0.9" />
            </pattern>
            <pattern
              id="hatchSilencer"
              width="6"
              height="6"
              patternTransform="rotate(-45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="6" stroke="#94a3b8" strokeWidth="0.8" />
            </pattern>
            <marker
              id="dimArrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f172a" />
            </marker>
            <marker
              id="flowArrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#2563eb" />
            </marker>
          </defs>

          {/* Outer Paper Border */}
          <rect x="0" y="0" width="1400" height="980" fill="#ffffff" />
          <rect
            x="16"
            y="16"
            width="1368"
            height="948"
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.2"
          />

          {/* Main 2x2 Quadrant Drawing Panels + Right Kop Gambar Column (x=1185..1384) */}
          <line x1="1185" y1="16" x2="1185" y2="964" stroke="#0f172a" strokeWidth="2" />
          <line x1="600" y1="16" x2="600" y2="964" stroke="#0f172a" strokeWidth="1.5" />
          <line x1="16" y1="490" x2="1185" y2="490" stroke="#0f172a" strokeWidth="1.5" />

          {/* ============================================================== */}
          {/* PANEL 01/04: TAMPAK DEPAN (Front Elevation)                    */}
          {/* ============================================================== */}
          <g id="panel-front">
            <text
              x="28"
              y="38"
              fontFamily="monospace"
              fontSize="12"
              fontWeight="700"
              fill="#0f172a"
            >
              01/04 TAMPAK DEPAN — RAKITAN SKID ROOTS BLOWER LENGKAP
            </text>
            <line x1="28" y1="44" x2="430" y2="44" stroke="#0f172a" strokeWidth="0.8" />

            {/* Datum Grid Bubbles (A, B, C, D) */}
            {[
              { lbl: 'A', x: 110 },
              { lbl: 'B', x: 225 },
              { lbl: 'C', x: 375 },
              { lbl: 'D', x: 520 },
            ].map((g) => (
              <g key={g.lbl}>
                <circle cx={g.x} cy="72" r="10" fill="none" stroke="#334155" strokeWidth="0.9" />
                <text
                  x={g.x}
                  y="76"
                  textAnchor="middle"
                  fontFamily="monospace"
                  fontSize="10"
                  fill="#0f172a"
                >
                  {g.lbl}
                </text>
                <line
                  x1={g.x}
                  y1="82"
                  x2={g.x}
                  y2="415"
                  stroke="#94a3b8"
                  strokeWidth="0.6"
                  strokeDasharray="6 4 1.5 4"
                />
              </g>
            ))}

            {/* Ground Line & Vibration Isolator Pads */}
            <line x1="70" y1="400" x2="555" y2="400" stroke="#0f172a" strokeWidth="1.8" />
            <rect x="102" y="388" width="24" height="12" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="502" y="388" width="24" height="12" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />

            {/* Skid Base Frame C-Channel UNP 120 */}
            <rect x="92" y="362" width="445" height="26" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
            <line x1="92" y1="367" x2="537" y2="367" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="92" y1="383" x2="537" y2="383" stroke="#0f172a" strokeWidth="0.8" />

            {/* Motor Slide Rails & Electric Motor (Left) */}
            <rect x="145" y="352" width="125" height="10" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="155" y="255" width="105" height="90" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
            {/* Motor Cooling Fins */}
            {[268, 280, 292, 304, 316, 328].map((fy) => (
              <line key={fy} x1="160" y1={fy} x2="255" y2={fy} stroke="#475569" strokeWidth="1.0" />
            ))}
            {/* Motor Terminal Box + Eyebolt */}
            <rect x="135" y="264" width="20" height="28" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
            <circle cx="207" cy="246" r="7" fill="none" stroke="#0f172a" strokeWidth="1.4" />
            {/* Motor Feet */}
            <rect x="160" y="345" width="95" height="7" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.1" />
            <text x="207" y="228" textAnchor="middle" fontFamily="monospace" fontSize="9" fill="#0f172a">
              ELECTROMOTOR {metrics.motorRecommendedKw} kW
            </text>

            {/* Blower Pedestals & Bare-Shaft Roots Blower (Center-Right) */}
            <rect x="330" y="308" width="90" height="54" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.4" />
            {/* Blower Housing */}
            <rect x="320" y="226" width="110" height="82" rx="18" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.7" />
            <circle cx="352" cy="267" r="24" fill="none" stroke="#475569" strokeWidth="1.0" strokeDasharray="3 3" />
            <circle cx="398" cy="267" r="24" fill="none" stroke="#475569" strokeWidth="1.0" strokeDasharray="3 3" />
            {/* V-Belt Guard linking Motor (x=225,y=300) to Blower (x=352,y=267) */}
            <polygon
              points="210,280 356,238 368,292 222,324"
              fill="rgba(217,119,6,0.16)"
              stroke="#b45309"
              strokeWidth="1.5"
            />
            <circle cx="222" cy="302" r="18" fill="none" stroke="#0f172a" strokeWidth="1.2" />
            <circle cx="352" cy="267" r="22" fill="none" stroke="#0f172a" strokeWidth="1.2" />

            {/* Intake Silencer (Top Vertical Stack) */}
            <rect x="360" y="206" width="30" height="20" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.3" />
            <line x1="352" y1="206" x2="398" y2="206" stroke="#0f172a" strokeWidth="2.2" />
            <rect x="342" y="118" width="66" height="88" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
            {/* Rain Hood */}
            <polygon points="330,118 375,92 420,118" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <text x="430" y="146" fontFamily="monospace" fontSize="9" fill="#0f172a">
              INTAKE SILENCER
            </text>
            <line x1="408" y1="143" x2="426" y2="143" stroke="#0f172a" strokeWidth="0.9" />

            {/* Discharge Elbow + Flex Joint + Horizontal Discharge Silencer */}
            <path
              d="M362,308 L362,334 Q362,346 376,346 L432,346"
              fill="none"
              stroke="#0f172a"
              strokeWidth="16"
            />
            <path
              d="M362,308 L362,334 Q362,346 376,346 L432,346"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="13"
            />
            {/* Silencer Drum */}
            <rect x="432" y="320" width="90" height="40" rx="4" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.6" />
            {/* Discharge Cradle */}
            <rect x="466" y="360" width="22" height="12" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.1" />
            {/* Outlet Flange & PRV Valve */}
            <rect x="522" y="330" width="16" height="20" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.3" />
            <line x1="538" y1="322" x2="538" y2="358" stroke="#0f172a" strokeWidth="2.4" />
            <rect x="454" y="294" width="12" height="26" fill="#fde68a" stroke="#0f172a" strokeWidth="1.1" />
            <circle cx="496" cy="304" r="9" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            <text x="488" y="276" fontFamily="monospace" fontSize="9" fill="#0f172a">
              DISCHARGE SILENCER + PRV
            </text>

            {/* Dimensions in mm */}
            {showDimensions && (
              <g fontFamily="monospace" fontSize="9.5" fill="#0f172a">
                {/* Total Width 1450 mm */}
                <line x1="92" y1="400" x2="92" y2="452" stroke="#475569" strokeWidth="0.7" />
                <line x1="537" y1="400" x2="537" y2="452" stroke="#475569" strokeWidth="0.7" />
                <line
                  x1="96"
                  y1="444"
                  x2="533"
                  y2="444"
                  stroke="#0f172a"
                  strokeWidth="1.0"
                  markerStart="url(#dimArrow)"
                  markerEnd="url(#dimArrow)"
                />
                <rect x="275" y="436" width="76" height="14" fill="#ffffff" />
                <text x="313" y="447" textAnchor="middle" fontWeight="600">
                  1450 mm
                </text>

                {/* Overall Height 1180 mm */}
                <line x1="420" y1="92" x2="572" y2="92" stroke="#475569" strokeWidth="0.7" />
                <line x1="537" y1="400" x2="572" y2="400" stroke="#475569" strokeWidth="0.7" />
                <line
                  x1="564"
                  y1="96"
                  x2="564"
                  y2="396"
                  stroke="#0f172a"
                  strokeWidth="1.0"
                  markerStart="url(#dimArrow)"
                  markerEnd="url(#dimArrow)"
                />
                <rect x="538" y="238" width="52" height="16" fill="#ffffff" />
                <text x="564" y="250" textAnchor="middle" fontWeight="600">
                  1180 mm
                </text>
              </g>
            )}

            {/* CFD Flow Arrows */}
            {showAnalysisOverlay && (
              <g>
                <path
                  d="M348,80 L348,112 M402,80 L402,112"
                  stroke="#2563eb"
                  strokeWidth="1.6"
                  markerEnd="url(#flowArrow)"
                />
                <path
                  d="M542,340 L578,340"
                  stroke="#dc2626"
                  strokeWidth="2.0"
                  markerEnd="url(#flowArrow)"
                />
                <text x="546" y="330" fontFamily="monospace" fontSize="8.5" fill="#dc2626">
                  ΔP {params.pressureKpa} kPa
                </text>
              </g>
            )}
          </g>

          {/* ============================================================== */}
          {/* PANEL 02/04: TAMPAK SAMPING KANAN (Right Side Elevation)       */}
          {/* ============================================================== */}
          <g id="panel-side">
            <text
              x="616"
              y="38"
              fontFamily="monospace"
              fontSize="12"
              fontWeight="700"
              fill="#0f172a"
            >
              02/04 TAMPAK SAMPING KANAN — ALUR BARESHAFT & SILENCER
            </text>
            <line x1="616" y1="44" x2="1040" y2="44" stroke="#0f172a" strokeWidth="0.8" />

            {/* Ground & Frame Width */}
            <line x1="670" y1="400" x2="1125" y2="400" stroke="#0f172a" strokeWidth="1.8" />
            <rect x="720" y="388" width="26" height="12" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="1038" y="388" width="26" height="12" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
            <rect x="710" y="362" width="364" height="26" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />

            {/* Blower Pedestal */}
            <rect x="770" y="308" width="244" height="54" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.3" />

            {/* Bare-Shaft Blower Side Profile (Timing gear cover left, Casing center, Pulley right) */}
            <rect x="752" y="236" width="44" height="68" rx="8" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="796" y="226" width="184" height="82" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.7" />
            {/* Casing Ribs */}
            {[820, 850, 880, 910, 940].map((rx) => (
              <line key={rx} x1={rx} y1="220" x2={rx} y2="226" stroke="#0f172a" strokeWidth="2.5" />
            ))}
            {/* Bearing Housing + Bare Shaft + Pulley Guard */}
            <rect x="980" y="246" width="36" height="44" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="1016" y="234" width="34" height="90" rx="4" fill="rgba(217,119,6,0.18)" stroke="#b45309" strokeWidth="1.5" />
            <text x="1058" y="274" fontFamily="monospace" fontSize="9" fill="#0f172a">
              BELT GUARD
            </text>

            {/* Top Intake Silencer */}
            <rect x="854" y="118" width="68" height="88" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
            <polygon points="842,118 888,92 934,118" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <rect x="872" y="206" width="32" height="20" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.3" />

            {/* Discharge Silencer End-On Circle */}
            <circle cx="888" cy="340" r="24" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="888" cy="340" r="13" fill="none" stroke="#475569" strokeWidth="1.0" strokeDasharray="3 2" />
            <rect x="882" y="294" width="12" height="22" fill="#fde68a" stroke="#0f172a" strokeWidth="1.1" />

            {showDimensions && (
              <g fontFamily="monospace" fontSize="9.5" fill="#0f172a">
                <line x1="710" y1="400" x2="710" y2="452" stroke="#475569" strokeWidth="0.7" />
                <line x1="1074" y1="400" x2="1074" y2="452" stroke="#475569" strokeWidth="0.7" />
                <line
                  x1="714"
                  y1="444"
                  x2="1070"
                  y2="444"
                  stroke="#0f172a"
                  strokeWidth="1.0"
                  markerStart="url(#dimArrow)"
                  markerEnd="url(#dimArrow)"
                />
                <rect x="855" y="436" width="74" height="14" fill="#ffffff" />
                <text x="892" y="447" textAnchor="middle" fontWeight="600">
                  820 mm
                </text>
              </g>
            )}
          </g>

          {/* ============================================================== */}
          {/* PANEL 03/04: POTONGAN A-A (3-Lobe vs Bi-Lobe Rotor Cross-Section) */}
          {/* ============================================================== */}
          <g id="panel-section">
            <text
              x="28"
              y="514"
              fontFamily="monospace"
              fontSize="12"
              fontWeight="700"
              fill="#0f172a"
            >
              03/04 POTONGAN A-A — PERBANDINGAN PROFIL ROTOR 3-LOBE VS BI-LOBE
            </text>
            <line x1="28" y1="520" x2="500" y2="520" stroke="#0f172a" strokeWidth="0.8" />

            {/* Left Cutaway: 3-LOBE */}
            <rect
              x="120"
              y="572"
              width="230"
              height="206"
              rx="18"
              fill="url(#hatch45)"
              stroke={activeIsTri ? '#2563eb' : '#0f172a'}
              strokeWidth={activeIsTri ? '2.2' : '1.4'}
            />
            <path d={rotorPaths.tri.borePath} fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
            <path d={rotorPaths.tri.leftPath} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <path d={rotorPaths.tri.rightPath} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="193" cy="675" r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="277" cy="675" r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
            <text x="235" y="558" textAnchor="middle" fontFamily="monospace" fontSize="10.5" fontWeight="700" fill={activeIsTri ? '#2563eb' : '#0f172a'}>
              A. KONFIGURASI 3-LOBE (TRI-ROTOR)
            </text>
            <text x="235" y="800" textAnchor="middle" fontFamily="monospace" fontSize="9" fill="#334155">
              6 Pulsa/Putaran · Ripple ~14% · Kekakuan Tinggi
            </text>

            {/* Right Cutaway: BI-LOBE */}
            <rect
              x="360"
              y="572"
              width="230"
              height="206"
              rx="18"
              fill="url(#hatch45)"
              stroke={!activeIsTri ? '#2563eb' : '#0f172a'}
              strokeWidth={!activeIsTri ? '2.2' : '1.4'}
            />
            <path d={rotorPaths.bi.borePath} fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
            <path d={rotorPaths.bi.leftPath} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <path d={rotorPaths.bi.rightPath} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="433" cy="675" r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="517" cy="675" r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
            <text x="475" y="558" textAnchor="middle" fontFamily="monospace" fontSize="10.5" fontWeight="700" fill={!activeIsTri ? '#2563eb' : '#0f172a'}>
              B. KONFIGURASI BI-LOBE (2-ROTOR)
            </text>
            <text x="475" y="800" textAnchor="middle" fontFamily="monospace" fontSize="9" fill="#334155">
              4 Pulsa/Putaran · Ripple ~36% · Backflow Tinggi
            </text>

            {/* Silencer Acoustic Baffle Detail Callout */}
            <g transform="translate(36, 828)">
              <rect x="0" y="0" width="540" height="110" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
              <text x="12" y="20" fontFamily="monospace" fontSize="9.5" fontWeight="700" fill="#0f172a">
                DETAIL AKUSTIK SILENCER & DATA SIMULASI ({activeIsTri ? '3-LOBE AKTIF' : 'BI-LOBE AKTIF'} @ {params.rpm} RPM)
              </text>
              <text x="12" y="42" fontFamily="monospace" fontSize="9" fill="#334155">
                • CFD Airflow: {metrics.effectiveFlowM3Min.toFixed(2)} m³/min ({metrics.effectiveFlowCfm.toFixed(0)} CFM) | Pulsation BPF: {metrics.pulsationFreqHz.toFixed(1)} Hz ({metrics.pulsationRipplePct.toFixed(1)}%)
              </text>
              <text x="12" y="62" fontFamily="monospace" fontSize="9" fill="#334155">
                • Mechanical FEA Von Mises Peak: {metrics.maxVonMisesMpa.toFixed(1)} MPa | Safety Factor: {metrics.safetyFactor.toFixed(2)}x | Shaft Defl: {metrics.shaftDeflectionMm.toFixed(3)} mm
              </text>
              <text x="12" y="82" fontFamily="monospace" fontSize="9" fill="#334155">
                • Modal Natural Freq (M1/M2/M3): {metrics.naturalFreqsHz.join(' / ')} Hz | RMS Vibration: {metrics.rmsVibrationMmS.toFixed(2)} mm/s
              </text>
              <text x="12" y="100" fontFamily="monospace" fontSize="9" fill="#0f172a">
                • Redaman Silencer (Intake + Discharge): {metrics.bareNoiseDba.toFixed(1)} dBA → {metrics.silencedNoiseDba.toFixed(1)} dBA (-{metrics.silencerAttenuationDba.toFixed(1)} dBA)
              </text>
            </g>
          </g>

          {/* ============================================================== */}
          {/* PANEL 04/04: TAMPAK ATAS / DENAH SKID FRAME (Plan View)        */}
          {/* ============================================================== */}
          <g id="panel-plan">
            <text
              x="616"
              y="514"
              fontFamily="monospace"
              fontSize="12"
              fontWeight="700"
              fill="#0f172a"
            >
              04/04 TAMPAK ATAS (DENAH) — SKID BASE FRAME & TATA LETAK
            </text>
            <line x1="616" y1="520" x2="1040" y2="520" stroke="#0f172a" strokeWidth="0.8" />

            {/* Outer Skid Perimeter Frame UNP 120 */}
            <rect x="665" y="595" width="450" height="230" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.0" />
            <rect x="680" y="610" width="420" height="200" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />

            {/* Cross Beams */}
            {[745, 830, 915, 1020].map((bx) => (
              <rect key={bx} x={bx} y="610" width="12" height="200" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.0" />
            ))}

            {/* 4 Anchor Bolt Base Plates */}
            {[
              [672, 600],
              [1086, 600],
              [672, 798],
              [1086, 798],
            ].map(([ax, ay], idx) => (
              <g key={idx}>
                <rect x={ax} y={ay} width="22" height="22" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.1" />
                <circle cx={ax + 11} cy={ay + 11} r="4" fill="#ffffff" stroke="#0f172a" strokeWidth="1.0" />
              </g>
            ))}

            {/* Motor Footprint on Left Slide Rails */}
            <rect x="720" y="655" width="110" height="110" rx="8" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
            <text x="775" y="714" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fontWeight="600" fill="#0f172a">
              ELECTROMOTOR
            </text>

            {/* Bare-Shaft Blower Footprint & Top Intake Silencer Circle */}
            <rect x="885" y="650" width="110" height="120" rx="10" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="940" cy="710" r="36" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="940" cy="710" r="18" fill="url(#hatchSilencer)" stroke="#475569" strokeWidth="1.0" />
            <text x="940" y="638" textAnchor="middle" fontFamily="monospace" fontSize="9" fill="#0f172a">
              BLOWER + INTAKE SILENCER
            </text>

            {/* Belt Drive Guard Plan Footprint */}
            <rect x="765" y="782" width="185" height="22" rx="4" fill="rgba(217,119,6,0.22)" stroke="#b45309" strokeWidth="1.4" />
            <text x="857" y="797" textAnchor="middle" fontFamily="monospace" fontSize="8.5" fontWeight="600" fill="#92400e">
              V-BELT DRIVE & GUARD
            </text>

            {/* Discharge Silencer Horizontal Extension */}
            <rect x="995" y="685" width="128" height="50" rx="4" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.6" />
            <line x1="1123" y1="678" x2="1123" y2="742" stroke="#0f172a" strokeWidth="2.4" />
            <text x="1060" y="758" textAnchor="middle" fontFamily="monospace" fontSize="8.5" fill="#0f172a">
              DISCHARGE SILENCER
            </text>

            {/* Centerlines */}
            <line x1="650" y1="710" x2="1145" y2="710" stroke="#64748b" strokeWidth="0.8" strokeDasharray="8 4 2 4" />
          </g>

          {/* ============================================================== */}
          {/* RIGHT TITLE BLOCK (KOP GAMBAR TEKNIK — Matching Attached Sheet) */}
          {/* ============================================================== */}
          <g id="kop-gambar" fontFamily="sans-serif">
            {/* Kop Horizontal Dividers */}
            {[95, 195, 295, 395, 535, 650, 750, 825, 900].map((ky) => (
              <line key={ky} x1="1185" y1={ky} x2="1384" y2={ky} stroke="#0f172a" strokeWidth="1.3" />
            ))}

            <text x="1284" y="42" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              NAMA PROYEK
            </text>
            <text x="1284" y="68" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
              {projectName.slice(0, 26)}
            </text>

            <text x="1284" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              PERANGKAT LUNAK CAD / CAE
            </text>
            <text x="1284" y="148" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#0f172a">
              3D CAD Assembly
            </text>
            <text x="1284" y="168" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#2563eb">
              CFD Flow + Structural FEA
            </text>

            <text x="1284" y="222" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              KONFIGURASI UNIT
            </text>
            <text x="1284" y="250" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
              {activeIsTri ? '3-LOBE (TRI-ROTOR)' : 'BI-LOBE (2-ROTOR)'}
            </text>
            <text x="1284" y="272" textAnchor="middle" fontSize="10" fill="#334155">
              Bare-Shaft + Motor {metrics.motorRecommendedKw} kW
            </text>

            <text x="1284" y="322" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              PARAMETER OPERASI
            </text>
            <text x="1284" y="348" textAnchor="middle" fontSize="10.5" fontFamily="monospace" fill="#0f172a">
              {params.rpm} RPM · ΔP {params.pressureKpa} kPa
            </text>
            <text x="1284" y="370" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#334155">
              Q = {metrics.effectiveFlowM3Min.toFixed(2)} m³/min
            </text>

            <text x="1284" y="422" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              TENAGA AHLI MEKANIKAL
            </text>
            <text x="1284" y="468" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
              {engineerName.slice(0, 26)}
            </text>
            <text x="1284" y="505" textAnchor="middle" fontSize="9.5" fill="#64748b">
              Paraf / Verifikasi CAE
            </text>

            <text x="1284" y="565" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              KELENGKAPAN SKID
            </text>
            <text x="1284" y="588" textAnchor="middle" fontSize="9.5" fill="#0f172a">
              • Base Frame UNP 120
            </text>
            <text x="1284" y="606" textAnchor="middle" fontSize="9.5" fill="#0f172a">
              • Intake Filter-Silencer
            </text>
            <text x="1284" y="624" textAnchor="middle" fontSize="9.5" fill="#0f172a">
              • Discharge Silencer + PRV
            </text>

            <text x="1284" y="678" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              TANGGAL
            </text>
            <text x="1284" y="712" textAnchor="middle" fontSize="11" fontWeight="600" fontFamily="monospace" fill="#0f172a">
              DESEMBER 2026
            </text>

            <text x="1284" y="776" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
              JUDUL GAMBAR
            </text>
            <text x="1284" y="803" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
              Tampak, Potongan & Denah
            </text>

            {/* Bottom Split Cell: SKALA | NO / JUMLAH */}
            <line x1="1284" y1="825" x2="1284" y2="964" stroke="#0f172a" strokeWidth="1.3" />
            <text x="1234" y="852" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#475569">
              SKALA
            </text>
            <text x="1234" y="882" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="monospace" fill="#0f172a">
              1 : 10
            </text>
            <text x="1334" y="852" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#475569">
              SATUAN
            </text>
            <text x="1334" y="882" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="monospace" fill="#0f172a">
              MM
            </text>

            <text x="1234" y="924" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">
              REVISI
            </text>
            <text x="1234" y="948" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="monospace" fill="#0f172a">
              REV-02
            </text>
            <text x="1334" y="924" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">
              NO / JUMLAH
            </text>
            <text x="1334" y="948" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="monospace" fill="#0f172a">
              01 - 04 / 04
            </text>
          </g>
        </svg>
        )}
      </div>

      {/* Synchronized Parametric Dimension Table for Katalog Dimensi (A-X) */}
      {sheetType === 'dim' && (
        <div className="max-w-[1440px] mx-auto mt-4 bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC]">
            <div className="text-xs font-bold text-slate-900">
              Tabel Dimensi Standar Bare-Shaft &amp; Flensa (mm) — Klik huruf A–X pada gambar atau baris tabel untuk menyorot
            </div>
            {selectedDim && (
              <div className="text-xs font-mono text-amber-800 font-semibold">
                Dipilih: {selectedDim} ({MODEL_DIMENSION_CATALOG[modelCode].values[selectedDim]} mm) — {DIM_DESCRIPTIONS[selectedDim].name}
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2 px-3 w-16">Kode</th>
                  <th className="py-2 px-3">Keterangan Dimensi</th>
                  <th className="py-2 px-3 w-36">Grup</th>
                  {(['RB-80', 'RB-100', 'RB-125', 'RB-150'] as BlowerModelCode[]).map((m) => (
                    <th
                      key={m}
                      className={`py-2 px-3 text-right font-mono cursor-pointer ${
                        m === modelCode ? 'text-amber-700 bg-amber-50/70' : ''
                      }`}
                      onClick={() => setModelCode(m)}
                    >
                      {m} ({MODEL_DIMENSION_CATALOG[m].boreLabel})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DIM_LETTERS.map((letter) => {
                  const active = selectedDim === letter;
                  return (
                    <tr
                      key={letter}
                      onClick={() => setSelectedDim(active ? null : letter)}
                      className={`border-b border-slate-100 cursor-pointer transition-colors ${
                        active ? 'bg-amber-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-1.5 px-3 font-mono font-bold text-slate-900">
                        {letter}
                      </td>
                      <td className="py-1.5 px-3 text-slate-700">
                        {DIM_DESCRIPTIONS[letter].name}
                      </td>
                      <td className="py-1.5 px-3 text-slate-500">
                        {DIM_DESCRIPTIONS[letter].category}
                      </td>
                      {(['RB-80', 'RB-100', 'RB-125', 'RB-150'] as BlowerModelCode[]).map((m) => (
                        <td
                          key={m}
                          className={`py-1.5 px-3 text-right font-mono ${
                            m === modelCode
                              ? 'font-bold text-slate-900 bg-amber-50/40'
                              : 'text-slate-600'
                          }`}
                        >
                          {MODEL_DIMENSION_CATALOG[m].values[letter]}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
