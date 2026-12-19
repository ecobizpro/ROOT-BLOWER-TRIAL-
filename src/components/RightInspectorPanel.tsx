import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import {
  CAD_COMPONENT_CATALOG,
  computeAcousticAnalysis,
  computeBlowerMetrics,
  type BlowerParams,
  type EngineeringMode,
} from '../data/blowerPhysics';
import {
  BORE_CLASS_CATALOG,
  computeBorePoint,
  computePackageDimensions,
} from '../data/boreCatalog';

type InspectorTab = 'geometry' | 'cfd' | 'fea' | 'noise';

interface RightInspectorPanelProps {
  params: BlowerParams;
  mode: EngineeringMode;
  selectedPartId: string | null;
  selectedBoreMm?: number;
  onChangeParams: (patch: Partial<BlowerParams>) => void;
  onChangeMode: (mode: EngineeringMode) => void;
  onOpenCfd: () => void;
  onOpenFea: () => void;
  onOpenNoisePanel: () => void;
  mobileDrawer?: boolean;
  onCloseMobile?: () => void;
}

export function RightInspectorPanel({
  params,
  mode,
  selectedPartId,
  selectedBoreMm = 125,
  onChangeParams,
  onChangeMode,
  onOpenCfd,
  onOpenFea,
  onOpenNoisePanel,
  mobileDrawer = false,
  onCloseMobile,
}: RightInspectorPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<InspectorTab>('geometry');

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

  const acoustic = useMemo(
    () =>
      computeAcousticAnalysis(
        params.rpm,
        params.pressureKpa,
        1,
        true,
        true,
        false
      ),
    [params.rpm, params.pressureKpa]
  );

  const boreData = useMemo(() => {
    const spec =
      BORE_CLASS_CATALOG.find((s) => s.boreMm === selectedBoreMm) ??
      BORE_CLASS_CATALOG[5];
    const effRpm = Math.min(spec.rpmMax, Math.max(spec.rpmMin, params.rpm));
    const effP = Math.min(spec.maxPressureKpa, params.pressureKpa);
    const point = computeBorePoint(spec, params.lobeType, effRpm, effP);
    const pkg = computePackageDimensions(spec, point.motorKw);
    return { spec, point, pkg };
  }, [selectedBoreMm, params.lobeType, params.rpm, params.pressureKpa]);

  const selectedPart = selectedPartId
    ? CAD_COMPONENT_CATALOG[selectedPartId] ?? null
    : null;

  if (collapsed && !mobileDrawer) {
    return (
      <div className="w-10 bg-white border-l border-slate-200 flex flex-col items-center py-3 shrink-0">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
          title="Buka Inspector Parameter"
          aria-label="Buka Inspector Parameter"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const tabs: { id: InspectorTab; label: string }[] = [
    { id: 'geometry', label: 'Geometry' },
    { id: 'cfd', label: 'Fluent CFD' },
    { id: 'fea', label: 'FEA & Vib' },
    { id: 'noise', label: 'Kebisingan' },
  ];

  return (
    <aside
      className={`${
        mobileDrawer ? 'w-full h-full' : 'w-80 border-l border-slate-200'
      } bg-white flex flex-col shrink-0 overflow-hidden`}
    >
      {/* Segmented Inspector Tabs */}
      <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                if (t.id === 'cfd') onChangeMode('cfd');
                else if (t.id === 'fea') onChangeMode('fea');
                else if (t.id === 'noise') onChangeMode('acoustic');
                else onChangeMode('cad');
              }}
              className={`px-2.5 ${
                mobileDrawer ? 'py-2' : 'py-1'
              } text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {mobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 shrink-0"
            title="Tutup Panel Parameter"
            aria-label="Tutup Panel Parameter"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="p-1 text-slate-400 hover:text-slate-800 rounded hover:bg-slate-100 shrink-0"
            title="Tutup Panel Kanan"
            aria-label="Tutup Panel Kanan"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Inspector Cards */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-[#F8FAFC]">
        {/* Selected Sub-Assembly Inspector Card */}
        {selectedPart && (
          <div className="bg-white border border-amber-300 rounded-lg p-3.5 space-y-1.5">
            <div className="text-[11px] font-mono text-amber-700">
              {selectedPart.category} · {selectedPart.massKg}
            </div>
            <div className="text-xs font-bold text-slate-900">
              {selectedPart.name}
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              {selectedPart.material}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pt-1">
              {mode === 'cfd'
                ? selectedPart.cfdNote
                : mode === 'fea' || mode === 'vibration'
                ? selectedPart.feaNote
                : selectedPart.cadNote}
            </p>
          </div>
        )}

        {/* Card 1: Parametric CAD / Operating Conditions */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900">
              {tab === 'geometry'
                ? 'Roots Parametric CAD'
                : tab === 'cfd'
                ? 'Boundary Conditions (CFD)'
                : tab === 'fea'
                ? 'ANSYS Mechanical FEA & Modal'
                : 'Parameter Akustik (1 m)'}
            </h3>
            <button
              type="button"
              onClick={() =>
                onChangeParams({
                  rpm: 1750,
                  pressureKpa: 50,
                  exploded: 0,
                  feaDeformScale: 16,
                  vibrationMode: 1,
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          {/* Shaft Rotational Speed */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-600">Putaran Rotor</span>
              <span className="font-mono font-semibold text-slate-900">
                {params.rpm} RPM
              </span>
            </div>
            <input
              type="range"
              min={900}
              max={2900}
              step={50}
              value={params.rpm}
              onChange={(e) => onChangeParams({ rpm: Number(e.target.value) })}
              className="w-full cad-slider"
            />
          </div>

          {/* Differential Pressure */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-600">Tekanan Kerja (ΔP)</span>
              <span className="font-mono font-semibold text-slate-900">
                {params.pressureKpa} kPa
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={80}
              step={5}
              value={params.pressureKpa}
              onChange={(e) =>
                onChangeParams({ pressureKpa: Number(e.target.value) })
              }
              className="w-full cad-slider"
            />
          </div>

          {/* Exploded View */}
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-600">Exploded Assembly</span>
              <span className="font-mono font-semibold text-slate-900">
                {Math.round(params.exploded * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={params.exploded}
              onChange={(e) =>
                onChangeParams({ exploded: Number(e.target.value) })
              }
              className="w-full cad-slider"
            />
          </div>

          {/* FEA Deform Scale */}
          {tab === 'fea' && (
            <>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Skala Defleksi FEA</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {params.feaDeformScale}x
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={40}
                  step={1}
                  value={params.feaDeformScale}
                  onChange={(e) =>
                    onChangeParams({ feaDeformScale: Number(e.target.value) })
                  }
                  className="w-full cad-slider"
                />
              </div>

              <div>
                <div className="text-xs text-slate-600 mb-1.5">
                  Mode Shape Vibrasi
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {([1, 2, 3] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onChangeParams({ vibrationMode: m });
                        onChangeMode('vibration');
                      }}
                      className={`py-1.5 text-xs font-mono rounded border transition-colors ${
                        params.vibrationMode === m
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Mode {m}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Card 2: Live Calculated Engineering Telemetry */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-900">
            {tab === 'cfd'
              ? 'Hasil ANSYS Fluent CFD'
              : tab === 'fea'
              ? 'Hasil Structural & Modal FEA'
              : tab === 'noise'
              ? 'Ringkasan Akustik & K3'
              : 'Spesifikasi Terhitung'}
          </h3>

          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-1.5 flex justify-between gap-2">
              <span className="text-slate-500">Bore / Model</span>
              <span className="font-mono font-semibold text-amber-700">
                Ø{boreData.spec.boreMm} ({boreData.spec.modelCode})
              </span>
            </div>
            <div className="py-1.5 flex justify-between gap-2">
              <span className="text-slate-500">Profil Aktif</span>
              <span className="font-mono font-semibold text-slate-900">
                {params.lobeType === '3lobes' ? '3-Lobe Tri-Rotor' : 'Bi-Lobe 2-Rotor'}
              </span>
            </div>
            <div className="py-1.5 flex justify-between gap-2">
              <span className="text-slate-500">Kapasitas Qs</span>
              <span className="font-mono font-semibold text-slate-900">
                {boreData.point.qsM3Min.toFixed(2)} m³/min
              </span>
            </div>
            <div className="py-1.5 flex justify-between gap-2">
              <span className="text-slate-500">Shaft / Motor</span>
              <span className="font-mono font-semibold text-slate-900">
                {boreData.point.shaftPowerKw.toFixed(1)} / {boreData.point.motorKw} kW
              </span>
            </div>
            <div className="py-1.5 flex justify-between gap-2">
              <span className="text-slate-500">Frame Motor</span>
              <span className="font-mono text-slate-800">
                {boreData.pkg.motor.frameSize} ({boreData.pkg.motor.lengthMm}×{boreData.pkg.motor.widthMm} mm)
              </span>
            </div>
            <div className="py-1.5 flex justify-between gap-2">
              <span className="text-slate-500">Impeller Ø×P</span>
              <span className="font-mono text-slate-800">
                Ø{boreData.pkg.impellerOdMm}×{boreData.pkg.impellerLengthMm} mm
              </span>
            </div>
            <div className="py-1.5 flex justify-between gap-2">
              <span className="text-slate-500">Skid Frame</span>
              <span className="font-mono text-slate-800">
                {boreData.pkg.skidProfile} ({boreData.pkg.skidLengthMm}×{boreData.pkg.skidWidthMm})
              </span>
            </div>
            <div className="py-1.5 flex justify-between">
              <span className="text-slate-500">Pulsasi Tekanan</span>
              <span className="font-mono font-semibold text-slate-900">
                ±{metrics.pulsationRipplePct.toFixed(1)}% ({metrics.pulsationFreqHz.toFixed(0)} Hz)
              </span>
            </div>
            <div className="py-1.5 flex justify-between">
              <span className="text-slate-500">Von Mises Peak</span>
              <span className="font-mono font-semibold text-slate-900">
                {metrics.maxVonMisesMpa.toFixed(1)} MPa (SF {metrics.safetyFactor.toFixed(1)}x)
              </span>
            </div>
            <div className="py-1.5 flex justify-between">
              <span className="text-slate-500">Vibrasi RMS</span>
              <span className="font-mono font-semibold text-slate-900">
                {metrics.rmsVibrationMmS.toFixed(2)} mm/s
              </span>
            </div>
            <div className="py-1.5 flex justify-between">
              <span className="text-slate-500">Kebisingan (Silenced)</span>
              <span className="font-mono font-semibold text-slate-900">
                {metrics.silencedNoiseDba.toFixed(1)} dBA
              </span>
            </div>
            <div className="py-1.5 flex justify-between">
              <span className="text-slate-500">Batas K3 (3-L / 2-L)</span>
              <span className="font-mono font-semibold text-slate-900">
                {acoustic.oshaLimitHours3Lobe.toFixed(1)}j / {acoustic.oshaLimitHoursBiLobe.toFixed(1)}j
              </span>
            </div>
          </div>

          <div className="pt-1 flex flex-col gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onOpenCfd}
                className="flex-1 py-1.5 px-2 text-xs font-medium bg-white border border-sky-300 hover:bg-sky-50 text-sky-800 rounded-md transition-colors"
              >
                Kurva CFD
              </button>
              <button
                type="button"
                onClick={onOpenFea}
                className="flex-1 py-1.5 px-2 text-xs font-medium bg-white border border-indigo-300 hover:bg-indigo-50 text-indigo-800 rounded-md transition-colors"
              >
                Kurva FEA
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenNoisePanel}
              className="w-full py-1.5 px-2 text-xs font-medium bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors"
            >
              Oktaf Kebisingan
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
