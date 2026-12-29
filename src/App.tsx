import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Eye,
  Grid3x3,
  Layers,
  LayoutGrid,
  Loader2,
  PanelLeft,
  Pause,
  Play,
  Scissors,
  SlidersHorizontal,
  Wind,
} from 'lucide-react';
import {
  BlowerViewport3D,
  type BlowerViewportHandle,
  type CameraPreset,
} from './components/BlowerViewport3D';
import { BorePerformancePanel } from './components/BorePerformancePanel';
import { CadDrawingSheet } from './components/CadDrawingSheet';
import { CadFeatureTree } from './components/CadFeatureTree';
import { CfdAnalysisPanel } from './components/CfdAnalysisPanel';
import { ElectricMotorCalculatorPanel } from './components/ElectricMotorCalculatorPanel';
import { ExplodedDiagramPanel } from './components/ExplodedDiagramPanel';
import { FeaAnalysisPanel } from './components/FeaAnalysisPanel';
import { ManualGuidePanel } from './components/ManualGuidePanel';
import { MathCalculatorPanel } from './components/MathCalculatorPanel';
import { ModuleQuickJump } from './components/ModuleQuickJump';
import { MultibodyDynamicsPanel } from './components/MultibodyDynamicsPanel';
import { NoiseAnalysisPanel } from './components/NoiseAnalysisPanel';
import { PartDetailStudioPanel } from './components/PartDetailStudioPanel';
import { PulleyBeltCalculatorPanel } from './components/PulleyBeltCalculatorPanel';
import { ReportExportPanel } from './components/ReportExportPanel';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import { SpecsFormulaPanel } from './components/SpecsFormulaPanel';
import { ThermodynamicPanel } from './components/ThermodynamicPanel';
import {
  getGroupForTab,
  INITIAL_LAST_TAB_BY_GROUP,
  NAV_GROUPS,
  type NavGroupId,
} from './data/navigationConfig';
import { BORE_CLASS_CATALOG } from './data/boreCatalog';
import { computeCfdFea } from './data/cfdFeaPhysics';
import { computeMultibodyDynamics } from './data/multibodyPhysics';
import {
  computeThermodynamics,
  getSharedCalcPreset,
  type SharedCalcInputs,
} from './data/thermodynamics';
import {
  computeBlowerMetrics,
  type ActiveTab,
  type BlowerParams,
  type EngineeringMode,
} from './data/blowerPhysics';
import type { DisplayStyle } from './three/rootsBlowerAssembly';

export default function App() {
  const viewportRef = useRef<BlowerViewportHandle | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('viewport');
  const [lastTabByGroup, setLastTabByGroup] = useState<Record<NavGroupId, ActiveTab>>(
    INITIAL_LAST_TAB_BY_GROUP
  );
  const [moduleMenuOpen, setModuleMenuOpen] = useState<boolean>(false);
  const [mode, setMode] = useState<EngineeringMode>('cfd');
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [displayStyle, setDisplayStyle] = useState<DisplayStyle>('shadedEdges');
  const [streamlinesVisible, setStreamlinesVisible] = useState<boolean>(true);
  const [cfdMeshVisible, setCfdMeshVisible] = useState<boolean>(false);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [hiddenParts, setHiddenParts] = useState<Record<string, boolean>>({});
  const [activeCamLabel, setActiveCamLabel] = useState<string>('Isometric');
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'tree' | 'inspector'>('none');
  const [selectedBoreMm, setSelectedBoreMm] = useState<number>(125);
  const [selectedPartDetailNo, setSelectedPartDetailNo] = useState<number>(12);
  const [cfdSolving, setCfdSolving] = useState<boolean>(false);
  const [cfdNotice, setCfdNotice] = useState<string | null>(null);
  const cfdTimerRef = useRef<number | null>(null);
  const cfdNoticeTimerRef = useRef<number | null>(null);

  const activeGroup = useMemo(() => getGroupForTab(activeTab), [activeTab]);

  const navigateToTab = (tab: ActiveTab) => {
    const group = getGroupForTab(tab);
    setMobileDrawer('none');
    setActiveTab(tab);
    setLastTabByGroup((prev) =>
      prev[group.id] === tab ? prev : { ...prev, [group.id]: tab }
    );
  };

  const handleSelectGroup = (groupId: NavGroupId) => {
    const target = lastTabByGroup[groupId];
    navigateToTab(target);
  };

  const [params, setParams] = useState<BlowerParams>({
    lobeType: 'bilobes',
    rpm: 1750,
    pressureKpa: 50,
    exploded: 0,
    cutaway: true,
    playing: true,
    feaDeformScale: 16,
    vibrationMode: 1,
  });

  const [calcInputs, setCalcInputs] = useState<SharedCalcInputs>(() =>
    getSharedCalcPreset(125, 'bilobes')
  );

  const updateCalcField = <K extends keyof SharedCalcInputs>(
    key: K,
    value: SharedCalcInputs[K]
  ) => {
    setCalcInputs((prev) => ({ ...prev, [key]: value }));
  };

  const resetCalcPreset = (boreMm: number, lobe: BlowerParams['lobeType']) => {
    setCalcInputs(getSharedCalcPreset(boreMm, lobe));
  };

  const thermo = useMemo(
    () =>
      computeThermodynamics({
        vdLRev: calcInputs.vdLRev,
        rpm: calcInputs.rpm,
        pressureKpa: calcInputs.pressureKpa,
        slipCoeff: calcInputs.slipCoeff,
        mechEff: calcInputs.mechEff,
        frictionKw: calcInputs.frictionKw,
        serviceFactor: calcInputs.serviceFactor,
        ambientC: calcInputs.ambientC,
        thermalEff: calcInputs.thermalEff,
        altitudeM: calcInputs.altitudeM,
        relHumidityPct: calcInputs.relHumidityPct,
        lobes: params.lobeType === '3lobes' ? 3 : 2,
      }),
    [calcInputs, params.lobeType]
  );

  const cfdFea = useMemo(
    () =>
      computeCfdFea(
        calcInputs,
        selectedBoreMm,
        params.lobeType,
        thermo,
        params.vibrationMode
      ),
    [calcInputs, selectedBoreMm, params.lobeType, thermo, params.vibrationMode]
  );

  const mbd = useMemo(
    () =>
      computeMultibodyDynamics(
        calcInputs,
        selectedBoreMm,
        params.lobeType,
        cfdFea
      ),
    [calcInputs, selectedBoreMm, params.lobeType, cfdFea]
  );

  const updateParams = (patch: Partial<BlowerParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const togglePartVisibility = (partId: string) => {
    setHiddenParts((prev) => ({ ...prev, [partId]: !prev[partId] }));
  };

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

  const handleSnapshot = () => {
    const dataUrl = viewportRef.current?.capturePng();
    if (!dataUrl) return;
    const suffix = compareMode ? '3Lobe_vs_BiLobe' : params.lobeType;
    const filename = `Roots_Blower_${suffix}_${mode.toUpperCase()}.png`;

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
        const wmWidth = Math.min(220, Math.round(canvas.width * 0.16));
        const wmHeight = Math.round((wm.height / wm.width) * wmWidth);
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.drawImage(
          wm,
          canvas.width - wmWidth - 20,
          canvas.height - wmHeight - 16,
          wmWidth,
          wmHeight
        );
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

  const handleCameraPreset = (preset: CameraPreset, label: string) => {
    setActiveCamLabel(label);
    viewportRef.current?.setCameraPreset(preset);
  };

  const handleRunCfdSolve = () => {
    if (cfdTimerRef.current !== null) {
      window.clearTimeout(cfdTimerRef.current);
      cfdTimerRef.current = null;
    }
    if (cfdNoticeTimerRef.current !== null) {
      window.clearTimeout(cfdNoticeTimerRef.current);
      cfdNoticeTimerRef.current = null;
    }

    const fromOtherTab = activeTab !== 'viewport';
    navigateToTab('viewport');
    setMode('cfd');
    setStreamlinesVisible(true);
    setCfdMeshVisible(true);
    updateParams({ playing: true, cutaway: true, exploded: 0 });
    setCfdSolving(true);
    setCfdNotice(null);

    if (fromOtherTab) {
      window.setTimeout(() => {
        handleCameraPreset('rotor', 'Section Focus');
      }, 120);
    } else {
      handleCameraPreset('rotor', 'Section Focus');
    }

    cfdTimerRef.current = window.setTimeout(() => {
      setCfdSolving(false);
      setCfdNotice(
        `CFD Converged · DN${selectedBoreMm} · Q=${cfdFea.cfd.qsM3Min.toFixed(2)} m³/min · ΔP=${calcInputs.pressureKpa} kPa · Pulsa=${cfdFea.cfd.pulsationRipplePct.toFixed(1)}% · BPF=${cfdFea.cfd.pulsationFreqHz.toFixed(1)} Hz`
      );
      cfdNoticeTimerRef.current = window.setTimeout(() => {
        setCfdNotice(null);
      }, 5000);
    }, 750);
  };

  useEffect(() => {
    return () => {
      if (cfdTimerRef.current !== null) window.clearTimeout(cfdTimerRef.current);
      if (cfdNoticeTimerRef.current !== null) window.clearTimeout(cfdNoticeTimerRef.current);
    };
  }, []);

  // Vertical CAE Colorbar Legend Specs
  const contourLegend = useMemo(() => {
    if (mode === 'cfd') {
      return {
        title: 'Pressure & Flow',
        unit: '[kPa]',
        ticks: [
          params.pressureKpa.toFixed(1),
          (params.pressureKpa * 0.75).toFixed(1),
          (params.pressureKpa * 0.5).toFixed(1),
          (params.pressureKpa * 0.25).toFixed(1),
          '0.0',
        ],
      };
    }
    if (mode === 'fea') {
      return {
        title: 'Von Mises Stress',
        unit: '[MPa]',
        ticks: [
          metrics.maxVonMisesMpa.toFixed(1),
          (metrics.maxVonMisesMpa * 0.75).toFixed(1),
          (metrics.maxVonMisesMpa * 0.5).toFixed(1),
          (metrics.maxVonMisesMpa * 0.25).toFixed(1),
          '1.2',
        ],
      };
    }
    if (mode === 'vibration') {
      const maxAmp = metrics.rmsVibrationMmS * 0.25;
      return {
        title: `Modal Mode ${params.vibrationMode}`,
        unit: '[mm]',
        ticks: [
          maxAmp.toFixed(2),
          (maxAmp * 0.75).toFixed(2),
          (maxAmp * 0.5).toFixed(2),
          (maxAmp * 0.25).toFixed(2),
          '0.00',
        ],
      };
    }
    if (mode === 'acoustic') {
      return {
        title: 'Noise Radiation',
        unit: '[dBA]',
        ticks: [
          metrics.bareNoiseDba.toFixed(1),
          ((metrics.bareNoiseDba + 62) * 0.65).toFixed(1),
          metrics.silencedNoiseDba.toFixed(1),
          '68.0',
          '60.0',
        ],
      };
    }
    return null;
  }, [mode, params.pressureKpa, params.vibrationMode, metrics]);

  return (
    <div className="flex flex-col w-full h-[100dvh] bg-[#F8FAFC] text-[#0F172A] overflow-hidden">
      {/* Zone 1-2-3 Top Navigation Header (Clean 5-Group Main Tabs) */}
      <header className="flex items-center justify-between gap-3 md:gap-8 px-3 sm:px-5 h-12 border-b border-slate-200 bg-white shrink-0 z-30">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => navigateToTab('viewport')}
          className="text-sm sm:text-[15px] font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          RootsBlower CAD &amp; CAE
        </button>

        {/* Zone 2: 5 Main Group Tabs (Desktop / Tablet Landscape) */}
        <nav
          aria-label="Navigasi Kategori Utama"
          className="hidden md:flex items-center gap-6 lg:gap-7 h-full shrink-0"
        >
          {NAV_GROUPS.map((group) => {
            const isActive = activeGroup.id === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => handleSelectGroup(group.id)}
                className={`h-full flex items-center text-[13px] transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  isActive
                    ? 'text-slate-900 border-amber-500 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900 font-medium'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick Module Map Trigger + Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setModuleMenuOpen(true)}
            title="Peta Semua Modul"
            aria-label="Buka semua modul"
            className="inline-flex items-center justify-center gap-1.5 min-w-[36px] min-h-[36px] px-2.5 text-xs font-medium bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-slate-700" />
            <span className="hidden xl:inline">Modul</span>
          </button>

          <button
            type="button"
            disabled={cfdSolving}
            onClick={handleRunCfdSolve}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 sm:px-4 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 disabled:bg-amber-600 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {cfdSolving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>
                  Solving<span className="hidden sm:inline"> CFD...</span>
                </span>
              </>
            ) : (
              <>
                Run CFD<span className="hidden sm:inline"> Solve</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Contextual Sub-Tab Bar (Only 2–5 relevant sub-tabs per active group) */}
      <nav
        aria-label={`Sub-tab ${activeGroup.label}`}
        className="bg-[#F8FAFC] border-b border-slate-200 px-2.5 sm:px-5 h-11 flex items-center justify-between gap-3 shrink-0 z-20"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 min-w-0">
          {activeGroup.tabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateToTab(tab.id)}
                className={`inline-flex items-center gap-1.5 min-h-[34px] md:min-h-[32px] px-3 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white border-slate-300 text-slate-900 font-semibold shadow-2xs'
                    : 'bg-transparent border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 font-medium'
                }`}
              >
                <TabIcon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-amber-600' : 'text-slate-500'
                  }`}
                />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Quiet unboxed active operating point metadata (Desktop XL) */}
        <div className="hidden xl:flex items-center gap-2 text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
          <span className="font-semibold text-slate-800">DN{selectedBoreMm}</span>
          <span aria-hidden="true">·</span>
          <span>{params.lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'}</span>
          <span aria-hidden="true">·</span>
          <span>{calcInputs.rpm.toFixed(0)} RPM</span>
          <span aria-hidden="true">·</span>
          <span>ΔP {calcInputs.pressureKpa.toFixed(0)} kPa</span>
        </div>
      </nav>

      {/* 3D CAD Viewport Toolbar Ribbon (only on CAD 3D sub-tab) */}
      {activeTab === 'viewport' && (
        <div className="bg-white border-b border-slate-200 px-2.5 sm:px-4 py-1.5 flex flex-nowrap md:flex-wrap items-center md:justify-between gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar shrink-0 z-10">
          <div className="flex flex-nowrap md:flex-wrap items-center gap-2 shrink-0">
            {/* Mobile/Tablet Drawer Triggers */}
            <button
              type="button"
              onClick={() => setMobileDrawer('tree')}
              className="lg:hidden inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-semibold bg-slate-900 text-white rounded-md whitespace-nowrap shrink-0"
            >
              <PanelLeft className="w-3.5 h-3.5 text-amber-400" />
              Komponen
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawer('inspector')}
              className="lg:hidden inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-semibold bg-slate-900 text-white rounded-md whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              Parameter
            </button>

            {/* Rotor Toggle: 3-Lobe | Bi-Lobe | Bandingkan */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500">Rotor:</span>
              <div className="flex items-center bg-white border border-slate-200 rounded-md p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setCompareMode(false);
                    updateParams({ lobeType: '3lobes' });
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    !compareMode && params.lobeType === '3lobes'
                      ? 'bg-slate-100 text-slate-900 font-semibold border border-slate-300'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3-Lobe
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareMode(false);
                    updateParams({ lobeType: 'bilobes' });
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    !compareMode && params.lobeType === 'bilobes'
                      ? 'bg-slate-100 text-slate-900 font-semibold border border-slate-300'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bi-Lobe
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode(!compareMode)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    compareMode
                      ? 'bg-amber-50 text-amber-800 font-semibold border border-amber-300'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3-Lobe vs Bi-Lobe
                </button>
              </div>
            </div>

            {/* Bore Diameter Quick Selector (DN40–DN300) */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-1 text-xs text-slate-700 shrink-0">
              <span className="text-slate-500">Bore:</span>
              <select
                value={selectedBoreMm}
                onChange={(e) => setSelectedBoreMm(Number(e.target.value))}
                aria-label="Pilih Diameter Bore Roots Blower"
                className="bg-transparent text-xs font-mono font-semibold text-slate-900 focus:outline-none cursor-pointer"
              >
                {BORE_CLASS_CATALOG.map((b) => (
                  <option key={b.boreMm} value={b.boreMm}>
                    Ø{b.boreMm} ({b.dnLabel})
                  </option>
                ))}
              </select>
            </div>

            {/* Display Style Dropdown */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-1 text-xs text-slate-700">
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={displayStyle}
                onChange={(e) => setDisplayStyle(e.target.value as DisplayStyle)}
                aria-label="Display Style"
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="shadedEdges">Shaded With Edges</option>
                <option value="shaded">Shaded</option>
                <option value="wireframe">Wireframe</option>
              </select>
            </div>

            {/* Section View (Potongan) */}
            <button
              type="button"
              onClick={() => updateParams({ cutaway: !params.cutaway })}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                params.cutaway
                  ? 'bg-sky-50 border-sky-400 text-sky-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              Section View
            </button>

            {/* Explode Inline Slider */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-md px-2.5 py-1 text-xs">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-slate-600">Explode</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={params.exploded}
                onChange={(e) => updateParams({ exploded: Number(e.target.value) })}
                className="w-16 cad-slider"
              />
              <span className="font-mono text-slate-800 w-7 text-right">
                {Math.round(params.exploded * 100)}%
              </span>
            </div>

            {/* Contour Mode Selector */}
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as EngineeringMode)}
              aria-label="Contour Analysis Mode"
              className="bg-white border border-slate-200 rounded-md px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="cad">Contour: 3D CAD</option>
              <option value="cfd">Contour: CFD Flow [kPa]</option>
              <option value="fea">Contour: Mechanical FEA [MPa]</option>
              <option value="vibration">Contour: Modal Vibration [mm]</option>
              <option value="acoustic">Contour: Akustik [dBA]</option>
            </select>

            {/* Streamlines Toggle */}
            <button
              type="button"
              onClick={() => {
                if (mode !== 'cfd') setMode('cfd');
                setStreamlinesVisible((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                mode === 'cfd' && streamlinesVisible
                  ? 'bg-sky-50 border-sky-400 text-sky-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              Streamlines
            </button>

            {/* CFD Mesh Toggle */}
            <button
              type="button"
              onClick={() => setCfdMeshVisible((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                cfdMeshVisible
                  ? 'bg-sky-50 border-sky-400 text-sky-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Grid3x3 className="w-3.5 h-3.5" />
              CFD Mesh
            </button>
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => updateParams({ playing: !params.playing })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md whitespace-nowrap shrink-0"
            >
              {params.playing ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause Rotor
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Play Rotor
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSnapshot}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              Snapshot
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="relative flex-1 min-h-0 flex overflow-hidden">
        {activeTab === 'viewport' && (
          <div className="flex flex-1 min-h-0 w-full overflow-hidden">
            {/* Left CAD Feature Tree (Desktop) */}
            <div className="hidden lg:flex h-full shrink-0">
              <CadFeatureTree
                lobeType={params.lobeType}
                compareMode={compareMode}
                selectedPartId={selectedPartId}
                hiddenParts={hiddenParts}
                onSelectPart={setSelectedPartId}
                onToggleVisibility={togglePartVisibility}
              />
            </div>

            {/* Center 3D Viewport */}
            <div className="relative flex-1 min-w-0 h-full overflow-hidden">
              <BlowerViewport3D
                ref={viewportRef}
                params={params}
                mode={mode}
                compareMode={compareMode}
                displayStyle={displayStyle}
                streamlinesVisible={streamlinesVisible}
                cfdMeshVisible={cfdMeshVisible}
                hiddenParts={hiddenParts}
                selectedPartId={selectedPartId}
                selectedBoreMm={selectedBoreMm}
                onSelectPart={setSelectedPartId}
              />

              {/* Top-Center Camera Preset Bar */}
              <div className="absolute top-2.5 sm:top-3.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-0.5 sm:gap-1 max-w-[calc(100%-16px)] overflow-x-auto no-scrollbar bg-white/95 border border-slate-200 rounded-lg shadow-sm px-1.5 sm:px-2 py-1">
                {(
                  [
                    { id: 'iso', label: 'Isometric' },
                    { id: 'front', label: 'Front' },
                    { id: 'side', label: 'Side' },
                    { id: 'top', label: 'Top' },
                    { id: 'rotor', label: 'Section Focus' },
                  ] as { id: CameraPreset; label: string }[]
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => handleCameraPreset(cam.id, cam.label)}
                    className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      activeCamLabel === cam.label
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              {/* CFD Solve Convergence Notice */}
              {cfdNotice && (
                <div
                  role="status"
                  className="absolute top-12 sm:top-14 left-2 sm:left-4 z-20 max-w-[min(92vw,420px)] bg-slate-900/95 text-white border border-amber-400/60 rounded-lg shadow-lg px-3 py-2 flex items-start gap-2 text-[11px]"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="font-mono leading-snug">{cfdNotice}</div>
                    <button
                      type="button"
                      onClick={() => {
                        setCfdNotice(null);
                        navigateToTab('cfd');
                      }}
                      className="mt-1 text-amber-400 hover:text-amber-300 font-semibold underline cursor-pointer"
                    >
                      Buka Analisis CFD
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCfdNotice(null)}
                    className="text-slate-400 hover:text-white text-xs leading-none px-1 cursor-pointer"
                    aria-label="Tutup notifikasi CFD"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Top-Right Vertical CAE Colorbar Legend */}
              {contourLegend && (
                <div className="absolute top-12 sm:top-14 right-2 sm:right-4 z-10 bg-white/95 border border-slate-200 rounded-lg shadow-sm p-2 sm:p-3 w-24 sm:w-28 pointer-events-none">
                  <div className="text-[10px] sm:text-[11px] font-semibold text-slate-800 leading-tight">
                    {contourLegend.title}
                  </div>
                  <div className="text-[9px] sm:text-[10px] font-mono text-slate-500 mb-1.5 sm:mb-2">
                    {contourLegend.unit}
                  </div>
                  <div className="flex items-stretch gap-1.5 sm:gap-2 h-24 sm:h-36">
                    <div
                      className="w-2.5 sm:w-3 rounded-xs shrink-0"
                      style={{
                        background:
                          'linear-gradient(180deg, #ef4444 0%, #f59e0b 25%, #22c55e 50%, #06b6d4 75%, #1d4ed8 100%)',
                      }}
                    />
                    <div className="flex flex-col justify-between text-[9px] sm:text-[10px] font-mono text-slate-700 py-0.5">
                      {contourLegend.ticks.map((t, i) => (
                        <span key={i}>{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom-Left Coordinate Triad & View Caption */}
              <div className="absolute bottom-2 sm:bottom-3 left-2 sm:left-4 z-10 pointer-events-none flex flex-col gap-0.5 sm:gap-1 max-w-[60vw]">
                <svg className="w-9 h-9 sm:w-[46px] sm:h-[46px]" viewBox="0 0 46 46">
                  {/* Y axis (Green) */}
                  <line x1="12" y1="34" x2="12" y2="8" stroke="#16a34a" strokeWidth="1.8" />
                  <text x="10" y="7" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#16a34a">
                    Y
                  </text>
                  {/* X axis (Red) */}
                  <line x1="12" y1="34" x2="38" y2="34" stroke="#dc2626" strokeWidth="1.8" />
                  <text x="39" y="37" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#dc2626">
                    X
                  </text>
                  {/* Z axis (Blue) */}
                  <line x1="12" y1="34" x2="24" y2="43" stroke="#2563eb" strokeWidth="1.8" />
                  <text x="26" y="45" fontSize="9" fontFamily="monospace" fontWeight="700" fill="#2563eb">
                    Z
                  </text>
                </svg>
                <div className="text-[10px] sm:text-[11px] font-mono text-slate-600 truncate">
                  *{activeCamLabel} · DN{selectedBoreMm} ·{' '}
                  {compareMode
                    ? '3-Lobe vs Bi-Lobe'
                    : params.lobeType === '3lobes'
                    ? '3-Lobe Tri-Rotor'
                    : 'Bi-Lobe 2-Rotor'}
                </div>
              </div>

              {/* Bottom-Right Watermark Logo (MST Pasti Nempel) */}
              <img
                src={`${import.meta.env.BASE_URL}assets/aistudio/Logo_MST_pastinempel_a9ae50c6.webp`}
                alt="MST Pasti Nempel"
                className="pointer-events-none select-none absolute bottom-2 sm:bottom-3 right-2 sm:right-4 z-10 w-24 sm:w-40 h-auto opacity-45"
              />
            </div>

            {/* Right CAD/CAE Parametric & Boundary Inspector (Desktop) */}
            <div className="hidden lg:flex h-full shrink-0">
              <RightInspectorPanel
                params={params}
                mode={mode}
                selectedPartId={selectedPartId}
                selectedBoreMm={selectedBoreMm}
                onChangeParams={updateParams}
                onChangeMode={setMode}
                onOpenCfd={() => navigateToTab('cfd')}
                onOpenFea={() => navigateToTab('fea')}
                onOpenNoisePanel={() => navigateToTab('noise')}
              />
            </div>

            {/* Mobile/Tablet Slide-Over Drawers */}
            {mobileDrawer !== 'none' && (
              <div
                className="lg:hidden fixed inset-0 z-50 flex bg-slate-900/40 backdrop-blur-[1px]"
                onClick={() => setMobileDrawer('none')}
              >
                {mobileDrawer === 'tree' && (
                  <div
                    className="w-[min(86vw,320px)] h-full bg-white shadow-2xl border-r border-slate-200 overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <CadFeatureTree
                      lobeType={params.lobeType}
                      compareMode={compareMode}
                      selectedPartId={selectedPartId}
                      hiddenParts={hiddenParts}
                      onSelectPart={(id) => {
                        setSelectedPartId(id);
                      }}
                      onToggleVisibility={togglePartVisibility}
                      mobileDrawer
                      onCloseMobile={() => setMobileDrawer('none')}
                    />
                  </div>
                )}

                {mobileDrawer === 'inspector' && (
                  <div
                    className="ml-auto w-[min(88vw,340px)] h-full bg-white shadow-2xl border-l border-slate-200 overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <RightInspectorPanel
                      params={params}
                      mode={mode}
                      selectedPartId={selectedPartId}
                      selectedBoreMm={selectedBoreMm}
                      onChangeParams={updateParams}
                      onChangeMode={setMode}
                      onOpenCfd={() => {
                        navigateToTab('cfd');
                      }}
                      onOpenFea={() => {
                        navigateToTab('fea');
                      }}
                      onOpenNoisePanel={() => {
                        navigateToTab('noise');
                      }}
                      mobileDrawer
                      onCloseMobile={() => setMobileDrawer('none')}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'catalog' && (
          <BorePerformancePanel
            lobeType={params.lobeType}
            selectedBoreMm={selectedBoreMm}
            onSelectBoreMm={setSelectedBoreMm}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            onApplyTo3D={(boreMm, rpm, pressureKpa) => {
              setSelectedBoreMm(boreMm);
              updateParams({
                rpm: Math.min(2900, Math.max(900, rpm)),
                pressureKpa: Math.min(80, Math.max(10, pressureKpa)),
              });
              setCompareMode(false);
              navigateToTab('viewport');
            }}
          />
        )}

        {activeTab === 'exploded' && (
          <ExplodedDiagramPanel
            lobeType={params.lobeType}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            onOpen3DExploded={() => {
              updateParams({ exploded: 0.85, cutaway: true });
              setMode('cad');
              navigateToTab('viewport');
            }}
            onOpenPartDetail={(partNo) => {
              setSelectedPartDetailNo(partNo);
              navigateToTab('parts');
            }}
          />
        )}

        {activeTab === 'parts' && (
          <PartDetailStudioPanel
            selectedPartNo={selectedPartDetailNo}
            onSelectPartNo={setSelectedPartDetailNo}
            lobeType={params.lobeType}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            selectedBoreMm={selectedBoreMm}
            onSelectBoreMm={setSelectedBoreMm}
          />
        )}

        {activeTab === 'cfd' && (
          <CfdAnalysisPanel
            lobeType={params.lobeType}
            selectedBoreMm={selectedBoreMm}
            inputs={calcInputs}
            thermo={thermo}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            onSelectBoreMm={setSelectedBoreMm}
            onUpdateField={updateCalcField}
            onResetPreset={resetCalcPreset}
            onOpenCalculator={() => navigateToTab('calculator')}
            onOpen3DCfd={() => {
              setMode('cfd');
              setStreamlinesVisible(true);
              setCompareMode(true);
              navigateToTab('viewport');
            }}
          />
        )}

        {activeTab === 'fea' && (
          <FeaAnalysisPanel
            lobeType={params.lobeType}
            selectedBoreMm={selectedBoreMm}
            vibrationMode={params.vibrationMode}
            inputs={calcInputs}
            thermo={thermo}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            onSelectBoreMm={setSelectedBoreMm}
            onChangeVibrationMode={(vibrationMode) => updateParams({ vibrationMode })}
            onUpdateField={updateCalcField}
            onResetPreset={resetCalcPreset}
            onOpenCalculator={() => navigateToTab('calculator')}
            onOpen3DFea={() => {
              setMode('fea');
              setCompareMode(true);
              navigateToTab('viewport');
            }}
          />
        )}

        {activeTab === 'mbd' && (
          <MultibodyDynamicsPanel
            lobeType={params.lobeType}
            selectedBoreMm={selectedBoreMm}
            inputs={calcInputs}
            thermo={thermo}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            onSelectBoreMm={setSelectedBoreMm}
            onUpdateField={updateCalcField}
            onResetPreset={resetCalcPreset}
            onOpenCalculator={() => navigateToTab('calculator')}
            onOpenFea={() => navigateToTab('fea')}
          />
        )}

        {activeTab === 'pulley' && (
          <PulleyBeltCalculatorPanel
            activeBoreLabel={`DN${selectedBoreMm}`}
            activeShaftPowerKw={cfdFea.fea.pShaftKw}
            activeBlowerRpm={calcInputs.rpm}
            onOpenCalculator={() => navigateToTab('calculator')}
          />
        )}

        {activeTab === 'motor' && (
          <ElectricMotorCalculatorPanel
            activeBoreLabel={`DN${selectedBoreMm}`}
            activeShaftPowerKw={cfdFea.fea.pShaftKw}
            onOpenCalculator={() => navigateToTab('calculator')}
          />
        )}

        {activeTab === 'noise' && (
          <NoiseAnalysisPanel
            params={params}
            onChangeParams={updateParams}
            onOpen3DAcoustic={() => {
              setMode('acoustic');
              setCompareMode(true);
              navigateToTab('viewport');
            }}
          />
        )}

        {activeTab === 'thermo' && (
          <ThermodynamicPanel
            lobeType={params.lobeType}
            selectedBoreMm={selectedBoreMm}
            inputs={calcInputs}
            thermo={thermo}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            onSelectBoreMm={setSelectedBoreMm}
            onUpdateField={updateCalcField}
            onResetPreset={resetCalcPreset}
            onOpenCalculator={() => navigateToTab('calculator')}
          />
        )}

        {activeTab === 'calculator' && (
          <MathCalculatorPanel
            lobeType={params.lobeType}
            selectedBoreMm={selectedBoreMm}
            inputs={calcInputs}
            thermo={thermo}
            cfdFea={cfdFea}
            mbd={mbd}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
            onSelectBoreMm={setSelectedBoreMm}
            onUpdateField={updateCalcField}
            onResetPreset={resetCalcPreset}
            onOpenThermo={() => navigateToTab('thermo')}
            onOpenCfd={() => navigateToTab('cfd')}
            onOpenFea={() => navigateToTab('fea')}
            onOpenMbd={() => navigateToTab('mbd')}
          />
        )}

        {activeTab === 'drawing' && (
          <CadDrawingSheet
            params={params}
            onChangeLobe={(lobeType) => updateParams({ lobeType })}
          />
        )}

        {activeTab === 'manual' && (
          <ManualGuidePanel onNavigateTab={(tab) => navigateToTab(tab)} />
        )}

        {activeTab === 'report' && (
          <ReportExportPanel
            lobeType={params.lobeType}
            selectedBoreMm={selectedBoreMm}
            calcInputs={calcInputs}
            thermo={thermo}
            cfdFea={cfdFea}
            mbd={mbd}
            onNavigateTab={(tab) => navigateToTab(tab)}
          />
        )}

        {activeTab === 'specs' && (
          <SpecsFormulaPanel
            onOpenCalculator={() => navigateToTab('calculator')}
          />
        )}
      </main>

      {/* Mobile Fixed 5-Column Bottom Navigation (No Horizontal Scrolling, Thumb-Zone Ergonomic) */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="md:hidden shrink-0 bg-white border-t border-slate-200 z-30 pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {NAV_GROUPS.map((group) => {
            const Icon = group.icon;
            const active = activeGroup.id === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => handleSelectGroup(group.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 border-t-2 transition-colors px-1 cursor-pointer ${
                  active
                    ? 'border-amber-500 text-slate-900 font-semibold bg-amber-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon
                  className={`w-[19px] h-[19px] ${
                    active ? 'text-amber-600' : 'text-slate-500'
                  }`}
                />
                <span className="text-[10.5px] leading-tight whitespace-nowrap truncate max-w-full">
                  {group.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* All-Modules Quick-Jump Dialog / Mobile Bottom Sheet */}
      <ModuleQuickJump
        open={moduleMenuOpen}
        activeTab={activeTab}
        onSelectTab={navigateToTab}
        onClose={() => setModuleMenuOpen(false)}
      />
    </div>
  );
}
