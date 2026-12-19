import { useMemo } from 'react';
import { Calculator, RotateCcw, Wind } from 'lucide-react';
import type { LobeType } from '../data/blowerPhysics';
import { BORE_CLASS_CATALOG } from '../data/boreCatalog';
import {
  buildCfdFeaSweep,
  computeCfdFea,
  type CfdMetrics,
} from '../data/cfdFeaPhysics';
import type { SharedCalcInputs, ThermoAnalysisResult } from '../data/thermodynamics';
import { MathFormula } from './MathFormula';

interface CfdFluentPanelProps {
  lobeType: LobeType;
  selectedBoreMm: number;
  inputs: SharedCalcInputs;
  thermo: ThermoAnalysisResult;
  onChangeLobe: (lobe: LobeType) => void;
  onSelectBoreMm: (boreMm: number) => void;
  onUpdateField: <K extends keyof SharedCalcInputs>(
    key: K,
    value: SharedCalcInputs[K]
  ) => void;
  onResetPreset: (boreMm: number, lobe: LobeType) => void;
  onOpenCalculator: () => void;
  onOpen3DCfd: () => void;
}

export function CfdFluentPanel({
  lobeType,
  selectedBoreMm,
  inputs,
  thermo,
  onChangeLobe,
  onSelectBoreMm,
  onUpdateField,
  onResetPreset,
  onOpenCalculator,
  onOpen3DCfd,
}: CfdFluentPanelProps) {
  const activeSpec = useMemo(
    () =>
      BORE_CLASS_CATALOG.find((b) => b.boreMm === selectedBoreMm) ??
      BORE_CLASS_CATALOG[5],
    [selectedBoreMm]
  );

  const triInputs = useMemo<SharedCalcInputs>(
    () => ({
      ...inputs,
      vdLRev: activeSpec.displacementTriLRev,
      slipCoeff: activeSpec.slipCoeffTri,
    }),
    [inputs, activeSpec]
  );

  const biInputs = useMemo<SharedCalcInputs>(
    () => ({
      ...inputs,
      vdLRev: activeSpec.displacementBiLRev,
      slipCoeff: activeSpec.slipCoeffBi,
    }),
    [inputs, activeSpec]
  );

  const tri: CfdMetrics = useMemo(
    () =>
      computeCfdFea(
        lobeType === '3lobes' ? inputs : triInputs,
        selectedBoreMm,
        '3lobes',
        thermo
      ).cfd,
    [lobeType, inputs, triInputs, selectedBoreMm, thermo]
  );

  const bi: CfdMetrics = useMemo(
    () =>
      computeCfdFea(
        lobeType === 'bilobes' ? inputs : biInputs,
        selectedBoreMm,
        'bilobes',
        thermo
      ).cfd,
    [lobeType, inputs, biInputs, selectedBoreMm, thermo]
  );

  const active = lobeType === '3lobes' ? tri : bi;

  const sweep = useMemo(
    () =>
      buildCfdFeaSweep(
        inputs,
        selectedBoreMm,
        lobeType,
        thermo,
        activeSpec.maxPressureKpa
      ),
    [inputs, selectedBoreMm, lobeType, thermo, activeSpec.maxPressureKpa]
  );

  // Waveform path for 360° shaft rotation
  const waveformPaths = useMemo(() => {
    const w = 600;
    const h = 190;
    const midY = 96;

    const buildWave = (pulses: number, ripplePct: number) => {
      const amp = (Math.max(4, ripplePct) / 45) * 66;
      const pts: string[] = [];
      for (let i = 0; i <= 140; i++) {
        const theta = (i / 140) * Math.PI * 2;
        const primary = Math.sin(theta * pulses);
        const harmonic2 = 0.28 * Math.sin(theta * pulses * 2 - 0.5);
        const y = midY - (primary + harmonic2) * amp * 0.78;
        const x = (i / 140) * w;
        pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    return {
      triPath: buildWave(6, tri.pulsationRipplePct),
      biPath: buildWave(4, bi.pulsationRipplePct),
      w,
      h,
      midY,
    };
  }, [tri.pulsationRipplePct, bi.pulsationRipplePct]);

  // ΔP sweep SVG paths (Qs & Slip Leakage vs ΔP)
  const sweepChart = useMemo(() => {
    const w = 600;
    const h = 190;
    const padL = 44;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const maxP = Math.max(40, activeSpec.maxPressureKpa);
    const maxQ = Math.max(
      1,
      Math.max(...sweep.map((p) => p.qsM3Min + p.qSlipM3Min)) * 1.1
    );

    const xOf = (p: number) => padL + (p / maxP) * pw;
    const yOfQ = (q: number) => padT + ph - (q / maxQ) * ph;

    const qsPath = sweep
      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xOf(pt.pressureKpa).toFixed(1)},${yOfQ(pt.qsM3Min).toFixed(1)}`)
      .join(' ');
    const slipPath = sweep
      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xOf(pt.pressureKpa).toFixed(1)},${yOfQ(pt.qSlipM3Min).toFixed(1)}`)
      .join(' ');

    return { w, h, padL, padR, padT, padB, pw, ph, maxP, maxQ, qsPath, slipPath, xOf, yOfQ };
  }, [sweep, activeSpec.maxPressureKpa]);

  const rows: {
    metric: string;
    triVal: string;
    biVal: string;
    winner: '3lobes' | 'bilobes' | 'tie';
  }[] = [
    {
      metric: 'Debit Udara Efektif (Qₛ)',
      triVal: `${tri.qsM3Min.toFixed(2)} m³/min (${tri.qsCfm.toFixed(0)} CFM)`,
      biVal: `${bi.qsM3Min.toFixed(2)} m³/min (${bi.qsCfm.toFixed(0)} CFM)`,
      winner: tri.qsM3Min >= bi.qsM3Min ? '3lobes' : 'bilobes',
    },
    {
      metric: 'Efisiensi Volumetrik (ηᵥ)',
      triVal: `${tri.etaVPct.toFixed(1)}% (Slip ${tri.qSlipM3Min.toFixed(2)} m³/min)`,
      biVal: `${bi.etaVPct.toFixed(1)}% (Slip ${bi.qSlipM3Min.toFixed(2)} m³/min)`,
      winner: tri.etaVPct >= bi.etaVPct ? '3lobes' : 'bilobes',
    },
    {
      metric: 'Kecepatan Aliran Pipa (Inlet / Discharge)',
      triVal: `${tri.pipeVelocityInMs.toFixed(1)} / ${tri.pipeVelocityOutMs.toFixed(1)} m/s`,
      biVal: `${bi.pipeVelocityInMs.toFixed(1)} / ${bi.pipeVelocityOutMs.toFixed(1)} m/s`,
      winner: 'tie',
    },
    {
      metric: 'Bilangan Reynolds (Re) & Rezim Aliran',
      triVal: `${Math.round(tri.reynoldsNo).toLocaleString()} (${tri.flowRegime})`,
      biVal: `${Math.round(bi.reynoldsNo).toLocaleString()} (${bi.flowRegime})`,
      winner: 'tie',
    },
    {
      metric: 'Tekanan Dinamis Pipa (Inlet / Discharge)',
      triVal: `${tri.dynamicPressureInKpa.toFixed(2)} / ${tri.dynamicPressureOutKpa.toFixed(2)} kPa`,
      biVal: `${bi.dynamicPressureInKpa.toFixed(2)} / ${bi.dynamicPressureOutKpa.toFixed(2)} kPa`,
      winner: 'tie',
    },
    {
      metric: 'Amplitudo Pulsasi Tekanan (ΔP Ripple)',
      triVal: `±${tri.pulsationRipplePct.toFixed(1)}% (±${tri.deltaPRippleKpa.toFixed(1)} kPa)`,
      biVal: `±${bi.pulsationRipplePct.toFixed(1)}% (±${bi.deltaPRippleKpa.toFixed(1)} kPa)`,
      winner: '3lobes',
    },
    {
      metric: 'Frekuensi Pulsa (BPF) & Bilangan Strouhal',
      triVal: `${tri.pulsationFreqHz.toFixed(1)} Hz · St ${tri.strouhalNo.toFixed(2)}`,
      biVal: `${bi.pulsationFreqHz.toFixed(1)} Hz · St ${bi.strouhalNo.toFixed(2)}`,
      winner: '3lobes',
    },
    {
      metric: 'Rugi Tekan Intake Filter & Silencer',
      triVal: `${tri.silencerDeltaPKpa.toFixed(2)} kPa (Total ${tri.totalHeadKpa.toFixed(1)} kPa)`,
      biVal: `${bi.silencerDeltaPKpa.toFixed(2)} kPa (Total ${bi.totalHeadKpa.toFixed(1)} kPa)`,
      winner: tri.silencerDeltaPKpa <= bi.silencerDeltaPKpa ? '3lobes' : 'bilobes',
    },
    {
      metric: 'Jet Kebocoran Celah (0.12 mm) & Mach',
      triVal: `${tri.clearanceLeakJetMs.toFixed(1)} m/s · Ma ${tri.machNo.toFixed(3)}`,
      biVal: `${bi.clearanceLeakJetMs.toFixed(1)} m/s · Ma ${bi.machNo.toFixed(3)}`,
      winner: 'tie',
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-sky-700 tracking-wide mb-1">
              ANSYS Fluent CFD · Aerodinamika, Aliran Pipa & Pulsasi Tekanan
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Wind className="w-6 h-6 text-sky-600 shrink-0" />
              Analisis CFD Fluent Roots Blower
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap"
            >
              <Calculator className="w-3.5 h-3.5 text-amber-600" />
              Buka Kalkulator
            </button>
            <button
              type="button"
              onClick={onOpen3DCfd}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap"
            >
              <Wind className="w-3.5 h-3.5" />
              Lihat Streamlines 3D
            </button>
          </div>
        </div>

        {/* Synced Controls Bar */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Bore:</span>
              <select
                value={selectedBoreMm}
                onChange={(e) => {
                  const bore = Number(e.target.value);
                  onSelectBoreMm(bore);
                  onResetPreset(bore, lobeType);
                }}
                className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-sky-500 cursor-pointer"
              >
                {BORE_CLASS_CATALOG.map((b) => (
                  <option key={b.boreMm} value={b.boreMm}>
                    Ø{b.boreMm} mm ({b.dnLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-md p-0.5">
              <button
                type="button"
                onClick={() => {
                  onChangeLobe('3lobes');
                  onResetPreset(selectedBoreMm, '3lobes');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lobeType === '3lobes'
                    ? 'bg-white text-slate-900 font-semibold border border-slate-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                3-Lobe
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeLobe('bilobes');
                  onResetPreset(selectedBoreMm, 'bilobes');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lobeType === 'bilobes'
                    ? 'bg-white text-slate-900 font-semibold border border-slate-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bi-Lobe
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">RPM</span>
              <input
                type="range"
                min={activeSpec.rpmMin}
                max={activeSpec.rpmMax}
                step={25}
                value={Math.min(activeSpec.rpmMax, Math.max(activeSpec.rpmMin, inputs.rpm))}
                onChange={(e) => onUpdateField('rpm', Number(e.target.value))}
                className="w-24 cad-slider"
              />
              <span className="font-mono font-semibold text-slate-900 w-16">
                {inputs.rpm.toFixed(0)}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">ΔP</span>
              <input
                type="range"
                min={0}
                max={activeSpec.maxPressureKpa}
                step={1}
                value={Math.min(activeSpec.maxPressureKpa, Math.max(0, inputs.pressureKpa))}
                onChange={(e) => onUpdateField('pressureKpa', Number(e.target.value))}
                className="w-24 cad-slider"
              />
              <span className="font-mono font-semibold text-slate-900 w-16">
                {inputs.pressureKpa.toFixed(0)} kPa
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onResetPreset(selectedBoreMm, lobeType)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Preset
          </button>
        </div>

        {/* 5 Active CFD KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Debit Efektif (Qₛ)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.qsM3Min.toFixed(2)}{' '}
              <span className="text-xs font-medium text-slate-500">m³/min</span>
            </div>
            <div className="text-[11px] font-mono text-sky-700 mt-0.5">
              ηᵥ {active.etaVPct.toFixed(1)}% · {active.qsCfm.toFixed(0)} CFM
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Kecepatan Pipa (In/Out)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.pipeVelocityInMs.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">m/s</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Out {active.pipeVelocityOutMs.toFixed(1)} m/s · vₜᵢₚ {active.tipSpeedMs.toFixed(1)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Reynolds & Mach</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {(active.reynoldsNo / 1000).toFixed(1)}k
            </div>
            <div className="text-[11px] font-mono text-emerald-700 mt-0.5">
              {active.flowRegime} · Ma {active.machNo.toFixed(3)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Pulsasi Tekanan (BPF)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              ±{active.pulsationRipplePct.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">%</span>
            </div>
            <div className="text-[11px] font-mono text-amber-700 mt-0.5">
              ±{active.deltaPRippleKpa.toFixed(1)} kPa · {active.pulsationFreqHz.toFixed(1)} Hz
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 col-span-2 md:col-span-1">
            <div className="text-[11px] text-slate-500 font-medium">Rugi Tekan Silencer</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.silencerDeltaPKpa.toFixed(2)}{' '}
              <span className="text-xs font-medium text-slate-500">kPa</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Head Total {active.totalHeadKpa.toFixed(1)} kPa
            </div>
          </div>
        </div>

        {/* Dual SVG CFD Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Pressure Pulsation Waveform */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Gelombang Pulsasi Tekanan Keluaran (1 Putaran 360°)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  3-Lobe (6 pulsa/rev) vs Bi-Lobe (4 pulsa/rev) pada ΔP {inputs.pressureKpa.toFixed(0)} kPa
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono shrink-0">
                <span className="flex items-center gap-1.5 text-blue-600 font-semibold">
                  <span className="w-3 h-0.5 bg-blue-600 inline-block" />
                  3-Lobe
                </span>
                <span className="flex items-center gap-1.5 text-amber-600 font-semibold">
                  <span className="w-3 h-0.5 bg-amber-500 inline-block" />
                  Bi-Lobe
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${waveformPaths.w} ${waveformPaths.h}`}
              className="w-full h-48 bg-[#F8FAFC] rounded border border-slate-200"
            >
              <line
                x1="0"
                y1={waveformPaths.midY}
                x2={waveformPaths.w}
                y2={waveformPaths.midY}
                stroke="#cbd5e1"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <path d={waveformPaths.biPath} fill="none" stroke="#f59e0b" strokeWidth="2.2" />
              <path d={waveformPaths.triPath} fill="none" stroke="#2563eb" strokeWidth="2.4" />
              <text x="10" y="18" fill="#64748b" fontFamily="monospace" fontSize="10">
                +ΔP Peak (Backflow Surge) · Bi ±{bi.deltaPRippleKpa.toFixed(1)} kPa vs Tri ±{tri.deltaPRippleKpa.toFixed(1)} kPa
              </text>
              <text x="10" y="178" fill="#64748b" fontFamily="monospace" fontSize="10">
                0° — 180° — 360° Sudut Poros ({inputs.rpm.toFixed(0)} RPM)
              </text>
            </svg>
          </div>

          {/* Qs & Slip Sweep vs ΔP */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Kurva Debit Efektif & Kebocoran Slip vs Tekanan (ΔP)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sensitivitas internal slip ({lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'} · {activeSpec.dnLabel})
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono shrink-0">
                <span className="flex items-center gap-1.5 text-sky-700 font-semibold">
                  <span className="w-3 h-0.5 bg-sky-600 inline-block" />
                  Qₛ
                </span>
                <span className="flex items-center gap-1.5 text-rose-600 font-semibold">
                  <span className="w-3 h-0.5 bg-rose-500 inline-block" />
                  Q_slip
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${sweepChart.w} ${sweepChart.h}`}
              className="w-full h-48 bg-[#F8FAFC] rounded border border-slate-200"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = sweepChart.padT + sweepChart.ph * t;
                const val = sweepChart.maxQ * (1 - t);
                return (
                  <g key={t}>
                    <line
                      x1={sweepChart.padL}
                      y1={y}
                      x2={sweepChart.w - sweepChart.padR}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <text
                      x={sweepChart.padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fill="#64748b"
                      fontFamily="monospace"
                      fontSize="9"
                    >
                      {val.toFixed(1)}
                    </text>
                  </g>
                );
              })}
              {/* Current ΔP Marker */}
              <line
                x1={sweepChart.xOf(Math.min(sweepChart.maxP, inputs.pressureKpa))}
                y1={sweepChart.padT}
                x2={sweepChart.xOf(Math.min(sweepChart.maxP, inputs.pressureKpa))}
                y2={sweepChart.padT + sweepChart.ph}
                stroke="#0f172a"
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />
              <path d={sweepChart.qsPath} fill="none" stroke="#0284c7" strokeWidth="2.4" />
              <path d={sweepChart.slipPath} fill="none" stroke="#e11d48" strokeWidth="2.0" />
              <circle
                cx={sweepChart.xOf(Math.min(sweepChart.maxP, inputs.pressureKpa))}
                cy={sweepChart.yOfQ(active.qsM3Min)}
                r="4"
                fill="#0284c7"
              />
              <text
                x={sweepChart.padL}
                y={sweepChart.h - 8}
                fill="#64748b"
                fontFamily="monospace"
                fontSize="10"
              >
                0 kPa — {(sweepChart.maxP / 2).toFixed(0)} kPa — {sweepChart.maxP.toFixed(0)} kPa (Titik aktif: {inputs.pressureKpa.toFixed(0)} kPa)
              </text>
            </svg>
          </div>
        </div>

        {/* MathJax CFD Governing Equations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-sky-700">Kecepatan & Bilangan Reynolds</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`v_1 = \\frac{Q_s}{60 A} = ${active.pipeVelocityInMs.toFixed(2)}\\;\\text{m/s}, \\quad Re = \\frac{\\rho_1 v_1 D}{\\mu} = ${Math.round(active.reynoldsNo).toLocaleString()}`}
              />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-sky-700">Tekanan Dinamis & Mach</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`q_1 = \\tfrac{1}{2}\\rho_1 v_1^2 = ${active.dynamicPressureInKpa.toFixed(2)}\\;\\text{kPa}, \\quad Ma = \\frac{v_{\\max}}{c} = ${active.machNo.toFixed(3)}`}
              />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-sky-700">Frekuensi Pulsa & Strouhal</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`\\text{BPF} = \\frac{2 Z N}{60} = ${active.pulsationFreqHz.toFixed(1)}\\;\\text{Hz}, \\quad St = \\frac{\\text{BPF} \\cdot D}{v_2} = ${active.strouhalNo.toFixed(2)}`}
              />
            </div>
          </div>
        </div>

        {/* CFD Comparison Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-bold text-slate-900">
              Matriks Evaluasi ANSYS Fluent CFD (3-Lobe vs Bi-Lobe)
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              Bore {activeSpec.dnLabel} (Ø{activeSpec.boreMm} mm) · ρ₁ {thermo.rho1.toFixed(3)} kg/m³ · P₁ {thermo.p1Kpa.toFixed(1)} kPa
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600 bg-[#F8FAFC]">
                  <th className="py-2.5 px-4 font-semibold">Parameter CFD Fluent</th>
                  <th className="py-2.5 px-4 font-semibold text-blue-700">3-Lobe (Tri-Rotor)</th>
                  <th className="py-2.5 px-4 font-semibold text-amber-700">Bi-Lobe (2-Rotor)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-[13px]">
                {rows.map((r) => (
                  <tr key={r.metric} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{r.metric}</td>
                    <td
                      className={`py-2.5 px-4 font-mono text-xs ${
                        r.winner === '3lobes' ? 'text-slate-900 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {r.triVal}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-mono text-xs ${
                        r.winner === 'bilobes' ? 'text-slate-900 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {r.biVal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
