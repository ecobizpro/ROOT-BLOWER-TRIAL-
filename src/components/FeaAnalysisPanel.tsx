import { useMemo } from 'react';
import { Activity, Calculator, RotateCcw } from 'lucide-react';
import type { LobeType } from '../data/blowerPhysics';
import { BORE_CLASS_CATALOG } from '../data/boreCatalog';
import {
  buildCfdFeaSweep,
  computeCfdFea,
  type FeaMetrics,
} from '../data/cfdFeaPhysics';
import type { SharedCalcInputs, ThermoAnalysisResult } from '../data/thermodynamics';
import { MathFormula } from './MathFormula';

interface FeaAnalysisPanelProps {
  lobeType: LobeType;
  selectedBoreMm: number;
  vibrationMode: 1 | 2 | 3;
  inputs: SharedCalcInputs;
  thermo: ThermoAnalysisResult;
  onChangeLobe: (lobe: LobeType) => void;
  onSelectBoreMm: (boreMm: number) => void;
  onChangeVibrationMode: (mode: 1 | 2 | 3) => void;
  onUpdateField: <K extends keyof SharedCalcInputs>(
    key: K,
    value: SharedCalcInputs[K]
  ) => void;
  onResetPreset: (boreMm: number, lobe: LobeType) => void;
  onOpenCalculator: () => void;
  onOpen3DFea: () => void;
}

export function FeaAnalysisPanel({
  lobeType,
  selectedBoreMm,
  vibrationMode,
  inputs,
  thermo,
  onChangeLobe,
  onSelectBoreMm,
  onChangeVibrationMode,
  onUpdateField,
  onResetPreset,
  onOpenCalculator,
  onOpen3DFea,
}: FeaAnalysisPanelProps) {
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

  const triRes = useMemo(
    () =>
      computeCfdFea(
        lobeType === '3lobes' ? inputs : triInputs,
        selectedBoreMm,
        '3lobes',
        thermo,
        vibrationMode
      ),
    [lobeType, inputs, triInputs, selectedBoreMm, thermo, vibrationMode]
  );

  const biRes = useMemo(
    () =>
      computeCfdFea(
        lobeType === 'bilobes' ? inputs : biInputs,
        selectedBoreMm,
        'bilobes',
        thermo,
        vibrationMode
      ),
    [lobeType, inputs, biInputs, selectedBoreMm, thermo, vibrationMode]
  );

  const tri: FeaMetrics = triRes.fea;
  const bi: FeaMetrics = biRes.fea;
  const active = lobeType === '3lobes' ? tri : bi;
  const activeBpf = lobeType === '3lobes' ? triRes.cfd.pulsationFreqHz : biRes.cfd.pulsationFreqHz;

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

  // Harmonic vibration spectrum vs natural modes
  const spectrumData = useMemo(() => {
    const w = 600;
    const h = 190;
    const maxHz = 260;

    const buildCurve = (bpfHz: number, baseAmp: number) => {
      const pts: string[] = [];
      for (let i = 0; i <= 130; i++) {
        const f = (i / 130) * maxHz;
        const f1x = inputs.rpm / 60;
        const p1x = 18 * Math.exp(-Math.pow((f - f1x) / 4.5, 2));
        const pBpf = baseAmp * Math.exp(-Math.pow((f - bpfHz) / 5.5, 2));
        const y = h - 26 - Math.min(142, p1x + pBpf);
        const x = (f / maxHz) * w;
        pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    return {
      triPath: buildCurve(triRes.cfd.pulsationFreqHz, tri.rmsVibrationMmS * 14),
      biPath: buildCurve(biRes.cfd.pulsationFreqHz, bi.rmsVibrationMmS * 14),
      w,
      h,
      maxHz,
    };
  }, [inputs.rpm, triRes.cfd.pulsationFreqHz, biRes.cfd.pulsationFreqHz, tri.rmsVibrationMmS, bi.rmsVibrationMmS]);

  // Stress vs ΔP sweep against Yield Limit (310 MPa) & Design Limit (SF=2.5 -> 124 MPa)
  const stressChart = useMemo(() => {
    const w = 600;
    const h = 190;
    const padL = 44;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const maxP = Math.max(40, activeSpec.maxPressureKpa);
    const maxStress = Math.max(180, Math.max(...sweep.map((p) => p.maxVonMisesMpa)) * 1.18);

    const xOf = (p: number) => padL + (p / maxP) * pw;
    const yOfS = (s: number) => padT + ph - (s / maxStress) * ph;

    const stressPath = sweep
      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xOf(pt.pressureKpa).toFixed(1)},${yOfS(pt.maxVonMisesMpa).toFixed(1)}`)
      .join(' ');

    return { w, h, padL, padR, padT, padB, pw, ph, maxP, maxStress, stressPath, xOf, yOfS };
  }, [sweep, activeSpec.maxPressureKpa]);

  const rows: {
    metric: string;
    triVal: string;
    biVal: string;
    winner: '3lobes' | 'bilobes' | 'tie';
  }[] = [
    {
      metric: 'Torsi Poros Penggerak (T)',
      triVal: `${tri.torqueNm.toFixed(1)} N·m (${tri.pShaftKw.toFixed(2)} kW)`,
      biVal: `${bi.torqueNm.toFixed(1)} N·m (${bi.pShaftKw.toFixed(2)} kW)`,
      winner: tri.torqueNm <= bi.torqueNm ? '3lobes' : 'bilobes',
    },
    {
      metric: 'Gaya Radial Gas (ΔP) & Tarikan V-Belt',
      triVal: `${tri.radialGasForceN.toFixed(0)} N / Belt ${tri.beltPullForceN.toFixed(0)} N`,
      biVal: `${bi.radialGasForceN.toFixed(0)} N / Belt ${bi.beltPullForceN.toFixed(0)} N`,
      winner: '3lobes',
    },
    {
      metric: 'Tegangan Lentur (σ_b) & Geser Torsi (τ)',
      triVal: `σ_b ${tri.bendingStressMpa.toFixed(1)} / τ ${tri.torsionalStressMpa.toFixed(1)} MPa`,
      biVal: `σ_b ${bi.bendingStressMpa.toFixed(1)} / τ ${bi.torsionalStressMpa.toFixed(1)} MPa`,
      winner: '3lobes',
    },
    {
      metric: 'Tegangan Puncak Von Mises (Fillet / Keyway)',
      triVal: `${tri.maxVonMisesMpa.toFixed(1)} MPa (Kt ${tri.stressConcentrationKt.toFixed(2)})`,
      biVal: `${bi.maxVonMisesMpa.toFixed(1)} MPa (Kt ${bi.stressConcentrationKt.toFixed(2)})`,
      winner: '3lobes',
    },
    {
      metric: 'Safety Factor (Sy = 310 MPa)',
      triVal: `${tri.safetyFactor.toFixed(2)}×`,
      biVal: `${bi.safetyFactor.toFixed(2)}×`,
      winner: '3lobes',
    },
    {
      metric: 'Defleksi Maksimum Poros (δ)',
      triVal: `${tri.shaftDeflectionMm.toFixed(4)} mm`,
      biVal: `${bi.shaftDeflectionMm.toFixed(4)} mm`,
      winner: '3lobes',
    },
    {
      metric: 'Tegangan Puncak Rangka Skid (UNP)',
      triVal: `${tri.framePeakStressMpa.toFixed(1)} MPa`,
      biVal: `${bi.framePeakStressMpa.toFixed(1)} MPa`,
      winner: '3lobes',
    },
    {
      metric: 'Frekuensi Natural Skid (Mode 1 / 2 / 3)',
      triVal: tri.naturalFreqsHz.map((f) => `${f.toFixed(0)}`).join(' / ') + ' Hz',
      biVal: bi.naturalFreqsHz.map((f) => `${f.toFixed(0)}`).join(' / ') + ' Hz',
      winner: 'tie',
    },
    {
      metric: 'Vibrasi RMS (ISO 10816-3)',
      triVal: `${tri.rmsVibrationMmS.toFixed(2)} mm/s · ${tri.vibrationGrade}`,
      biVal: `${bi.rmsVibrationMmS.toFixed(2)} mm/s · ${bi.vibrationGrade}`,
      winner: '3lobes',
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-indigo-700 tracking-wide mb-1">
              ANSYS Mechanical FEA · Tegangan Von Mises, Defleksi Poros & Analisis Modal
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Activity className="w-6 h-6 text-indigo-600 shrink-0" />
              Analisis Struktur FEA & Vibrasi Modal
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
              onClick={onOpen3DFea}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap"
            >
              <Activity className="w-3.5 h-3.5" />
              Lihat Kontur FEA 3D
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
                className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 cursor-pointer"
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

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Mode:</span>
              <div className="flex bg-slate-50 border border-slate-200 rounded-md p-0.5">
                {([1, 2, 3] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChangeVibrationMode(m)}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded ${
                      vibrationMode === m
                        ? 'bg-indigo-600 text-white font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    M{m}
                  </button>
                ))}
              </div>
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
              <span className="font-mono font-semibold text-slate-900 w-12">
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
              <span className="font-mono font-semibold text-slate-900 w-14">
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

        {/* 5 Active FEA KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Torsi Poros (T)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.torqueNm.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">N·m</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Ø Poros {active.shaftDiamMm} mm
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Von Mises Puncak</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.maxVonMisesMpa.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">MPa</span>
            </div>
            <div className="text-[11px] font-mono text-indigo-700 mt-0.5">
              Kt {active.stressConcentrationKt.toFixed(2)} · Sy 310 MPa
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Safety Factor (SF)</div>
            <div
              className={`mt-1 text-xl font-bold font-mono ${
                active.safetyStatus === 'critical'
                  ? 'text-rose-700'
                  : active.safetyStatus === 'caution'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {active.safetyFactor.toFixed(2)}×
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              {active.safetyStatus === 'critical'
                ? 'Kritis (<1.8×)'
                : active.safetyStatus === 'caution'
                ? 'Waspada (1.8–2.5×)'
                : 'Aman (≥2.5×)'}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Defleksi Poros (δ)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.shaftDeflectionMm.toFixed(3)}{' '}
              <span className="text-xs font-medium text-slate-500">mm</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Batas celah ≤0.12 mm
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 col-span-2 md:col-span-1">
            <div className="text-[11px] text-slate-500 font-medium">Vibrasi RMS (Mode {vibrationMode})</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.rmsVibrationMmS.toFixed(2)}{' '}
              <span className="text-xs font-medium text-slate-500">mm/s</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              {active.vibrationGrade}
            </div>
          </div>
        </div>

        {/* Dual SVG FEA Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Modal & Harmonic Vibration Spectrum */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Spektrum Vibrasi Harmonik & Frekuensi Natural Skid
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Eksitasi 1X ({(inputs.rpm / 60).toFixed(1)} Hz) & BPF ({activeBpf.toFixed(1)} Hz) vs Mode 1–3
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
              viewBox={`0 0 ${spectrumData.w} ${spectrumData.h}`}
              className="w-full h-48 bg-[#F8FAFC] rounded border border-slate-200"
            >
              {active.naturalFreqsHz.map((fn, idx) => {
                const xPos = Math.min(spectrumData.w - 30, (fn / spectrumData.maxHz) * spectrumData.w);
                return (
                  <g key={fn}>
                    <line
                      x1={xPos}
                      y1="14"
                      x2={xPos}
                      y2={spectrumData.h - 26}
                      stroke={idx + 1 === vibrationMode ? '#4f46e5' : '#cbd5e1'}
                      strokeDasharray="3 3"
                      strokeWidth={idx + 1 === vibrationMode ? '1.8' : '1.2'}
                    />
                    <text
                      x={xPos + 4}
                      y="24"
                      fill={idx + 1 === vibrationMode ? '#3730a3' : '#475569'}
                      fontFamily="monospace"
                      fontSize="9.5"
                      fontWeight={idx + 1 === vibrationMode ? '700' : '400'}
                    >
                      M{idx + 1} ({fn.toFixed(0)}Hz)
                    </text>
                  </g>
                );
              })}

              <path d={spectrumData.biPath} fill="none" stroke="#f59e0b" strokeWidth="2.2" />
              <path d={spectrumData.triPath} fill="none" stroke="#2563eb" strokeWidth="2.4" />
              <text x="10" y="178" fill="#64748b" fontFamily="monospace" fontSize="10">
                0 Hz — 130 Hz — 260 Hz (Resonance Ratio r = {active.resonanceRatio.toFixed(2)})
              </text>
            </svg>
          </div>

          {/* Von Mises Stress Sweep vs ΔP */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Kurva Tegangan Puncak Von Mises vs Tekanan (ΔP)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dibanding batas desain SF 2.5× (124 MPa) & yield baja poros (310 MPa)
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono shrink-0">
                <span className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                  <span className="w-3 h-0.5 bg-indigo-600 inline-block" />
                  σ_vm
                </span>
                <span className="flex items-center gap-1.5 text-amber-600 font-semibold">
                  <span className="w-3 h-0.5 bg-amber-500 inline-block" />
                  124 MPa
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${stressChart.w} ${stressChart.h}`}
              className="w-full h-48 bg-[#F8FAFC] rounded border border-slate-200"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = stressChart.padT + stressChart.ph * t;
                const val = stressChart.maxStress * (1 - t);
                return (
                  <g key={t}>
                    <line
                      x1={stressChart.padL}
                      y1={y}
                      x2={stressChart.w - stressChart.padR}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <text
                      x={stressChart.padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fill="#64748b"
                      fontFamily="monospace"
                      fontSize="9"
                    >
                      {val.toFixed(0)}
                    </text>
                  </g>
                );
              })}

              {/* 124 MPa design limit (SF = 2.5x) */}
              {124 < stressChart.maxStress && (
                <>
                  <line
                    x1={stressChart.padL}
                    y1={stressChart.yOfS(124)}
                    x2={stressChart.w - stressChart.padR}
                    y2={stressChart.yOfS(124)}
                    stroke="#f59e0b"
                    strokeDasharray="5 4"
                    strokeWidth="1.4"
                  />
                  <text
                    x={stressChart.w - stressChart.padR - 4}
                    y={stressChart.yOfS(124) - 4}
                    textAnchor="end"
                    fill="#b45309"
                    fontFamily="monospace"
                    fontSize="9"
                  >
                    Batas Desain SF 2.5× (124 MPa)
                  </text>
                </>
              )}

              {/* Active ΔP marker */}
              <line
                x1={stressChart.xOf(Math.min(stressChart.maxP, inputs.pressureKpa))}
                y1={stressChart.padT}
                x2={stressChart.xOf(Math.min(stressChart.maxP, inputs.pressureKpa))}
                y2={stressChart.padT + stressChart.ph}
                stroke="#0f172a"
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />

              <path d={stressChart.stressPath} fill="none" stroke="#4f46e5" strokeWidth="2.4" />
              <circle
                cx={stressChart.xOf(Math.min(stressChart.maxP, inputs.pressureKpa))}
                cy={stressChart.yOfS(active.maxVonMisesMpa)}
                r="4"
                fill="#4f46e5"
              />
              <text
                x={stressChart.padL}
                y={stressChart.h - 8}
                fill="#64748b"
                fontFamily="monospace"
                fontSize="10"
              >
                0 kPa — {(stressChart.maxP / 2).toFixed(0)} kPa — {stressChart.maxP.toFixed(0)} kPa (σ_vm aktif: {active.maxVonMisesMpa.toFixed(1)} MPa)
              </text>
            </svg>
          </div>
        </div>

        {/* MathJax FEA Governing Equations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-indigo-700">Torsi & Tegangan Geser</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`T = \\frac{9550 P}{N} = ${active.torqueNm.toFixed(1)}\\;\\text{N}\\cdot\\text{m}, \\quad \\tau = \\frac{16T}{\\pi d^3} = ${active.torsionalStressMpa.toFixed(1)}\\;\\text{MPa}`}
              />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-indigo-700">Tegangan Kombinasi Von Mises</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`\\sigma_{vm} = K_t\\sqrt{\\sigma_b^2 + 3\\tau^2} = ${active.maxVonMisesMpa.toFixed(1)}\\;\\text{MPa}`}
              />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-indigo-700">Defleksi Poros & Safety Factor</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`\\delta = \\frac{FL^3}{48EI} = ${active.shaftDeflectionMm.toFixed(3)}\\;\\text{mm}, \\quad SF = \\frac{S_y}{\\sigma_{vm}} = ${active.safetyFactor.toFixed(2)}\\times`}
              />
            </div>
          </div>
        </div>

        {/* FEA Comparison Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-bold text-slate-900">
              Matriks Evaluasi ANSYS Mechanical FEA (3-Lobe vs Bi-Lobe)
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              Bore {activeSpec.dnLabel} · Poros Ø{active.shaftDiamMm} mm · Material 42CrMo4 / GGG-50 (Sᵧ 310 MPa)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600 bg-[#F8FAFC]">
                  <th className="py-2.5 px-4 font-semibold">Parameter Mechanical FEA</th>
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
