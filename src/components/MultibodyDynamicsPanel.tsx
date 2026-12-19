import { useMemo } from 'react';
import { Calculator, Cog, RotateCcw } from 'lucide-react';
import type { LobeType } from '../data/blowerPhysics';
import { BORE_CLASS_CATALOG } from '../data/boreCatalog';
import { computeCfdFea } from '../data/cfdFeaPhysics';
import {
  buildMbdTimeSeries,
  buildTransmissibilityCurve,
  computeMultibodyDynamics,
} from '../data/multibodyPhysics';
import type { SharedCalcInputs, ThermoAnalysisResult } from '../data/thermodynamics';
import { MathFormula } from './MathFormula';

interface MultibodyDynamicsPanelProps {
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
  onOpenFea: () => void;
}

export function MultibodyDynamicsPanel({
  lobeType,
  selectedBoreMm,
  inputs,
  thermo,
  onChangeLobe,
  onSelectBoreMm,
  onUpdateField,
  onResetPreset,
  onOpenCalculator,
  onOpenFea,
}: MultibodyDynamicsPanelProps) {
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

  const triCfdFea = useMemo(
    () =>
      computeCfdFea(
        lobeType === '3lobes' ? inputs : triInputs,
        selectedBoreMm,
        '3lobes',
        thermo
      ),
    [lobeType, inputs, triInputs, selectedBoreMm, thermo]
  );

  const biCfdFea = useMemo(
    () =>
      computeCfdFea(
        lobeType === 'bilobes' ? inputs : biInputs,
        selectedBoreMm,
        'bilobes',
        thermo
      ),
    [lobeType, inputs, biInputs, selectedBoreMm, thermo]
  );

  const tri = useMemo(
    () =>
      computeMultibodyDynamics(
        lobeType === '3lobes' ? inputs : triInputs,
        selectedBoreMm,
        '3lobes',
        triCfdFea
      ),
    [lobeType, inputs, triInputs, selectedBoreMm, triCfdFea]
  );

  const bi = useMemo(
    () =>
      computeMultibodyDynamics(
        lobeType === 'bilobes' ? inputs : biInputs,
        selectedBoreMm,
        'bilobes',
        biCfdFea
      ),
    [lobeType, inputs, biInputs, selectedBoreMm, biCfdFea]
  );

  const active = lobeType === '3lobes' ? tri : bi;
  const activeTorqueNm =
    lobeType === '3lobes' ? triCfdFea.fea.torqueNm : biCfdFea.fea.torqueNm;

  const series = useMemo(
    () => buildMbdTimeSeries(activeTorqueNm, active.gearPitchDiamMm, inputs.rpm),
    [activeTorqueNm, active.gearPitchDiamMm, inputs.rpm]
  );

  const transCurve = useMemo(
    () =>
      buildTransmissibilityCurve(
        active.bounceNaturalFreqHz,
        active.dampingRatioZeta,
        60
      ),
    [active.bounceNaturalFreqHz, active.dampingRatioZeta]
  );

  // SVG 1: Dynamic Timing Gear Mesh Force over 360°
  const gearChart = useMemo(() => {
    const w = 600;
    const h = 190;
    const padL = 46;
    const padR = 14;
    const padT = 18;
    const padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const maxF = Math.max(
      100,
      Math.max(...series.map((p) => Math.max(p.gearForceTriN, p.gearForceBiN))) * 1.15
    );
    const xOf = (deg: number) => padL + (deg / 360) * pw;
    const yOf = (f: number) => padT + ph - (f / maxF) * ph;

    const triPath = series
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.angleDeg).toFixed(1)},${yOf(p.gearForceTriN).toFixed(1)}`)
      .join(' ');
    const biPath = series
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.angleDeg).toFixed(1)},${yOf(p.gearForceBiN).toFixed(1)}`)
      .join(' ');

    return { w, h, padL, padR, padT, padB, pw, ph, maxF, triPath, biPath };
  }, [series]);

  // SVG 2: Rigid-Body Isolator Transmissibility Tr vs Frequency
  const isoChart = useMemo(() => {
    const w = 600;
    const h = 190;
    const padL = 44;
    const padR = 14;
    const padT = 18;
    const padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const maxFreq = 60;
    const maxTr = 4.2;

    const xOf = (f: number) => padL + (f / maxFreq) * pw;
    const yOf = (tr: number) => padT + ph - (Math.min(maxTr, tr) / maxTr) * ph;
    const path = transCurve
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.freqHz).toFixed(1)},${yOf(p.tr).toFixed(1)}`)
      .join(' ');
    const shaftF = Math.min(maxFreq, inputs.rpm / 60);

    return { w, h, padL, padR, padT, padB, pw, ph, maxFreq, maxTr, path, xOf, yOf, shaftF };
  }, [transCurve, inputs.rpm]);

  const rows: {
    domain: string;
    metric: string;
    triVal: string;
    biVal: string;
    winner: '3lobes' | 'bilobes' | 'tie';
  }[] = [
    {
      domain: 'Timing Gear',
      metric: `Gaya Tangensial (Ft) & GMF (${tri.gearTeethZ}T)`,
      triVal: `${tri.gearTangentialForceN.toFixed(0)} N · ${tri.gearMeshFreqHz.toFixed(0)} Hz`,
      biVal: `${bi.gearTangentialForceN.toFixed(0)} N · ${bi.gearMeshFreqHz.toFixed(0)} Hz`,
      winner: tri.gearTangentialForceN <= bi.gearTangentialForceN ? '3lobes' : 'bilobes',
    },
    {
      domain: 'Timing Gear',
      metric: 'Gaya Radial (Fr) / Aksial Heliks (Fa)',
      triVal: `${tri.gearRadialForceN.toFixed(0)} / ${tri.gearAxialForceN.toFixed(0)} N`,
      biVal: `${bi.gearRadialForceN.toFixed(0)} / ${bi.gearAxialForceN.toFixed(0)} N`,
      winner: tri.gearRadialForceN <= bi.gearRadialForceN ? '3lobes' : 'bilobes',
    },
    {
      domain: 'Inersia Rotor',
      metric: 'Momen Inersia Gabungan (2 Rotor)',
      triVal: `${tri.combinedInertiaKgM2.toFixed(3)} kg·m²`,
      biVal: `${bi.combinedInertiaKgM2.toFixed(3)} kg·m²`,
      winner: 'tie',
    },
    {
      domain: 'Torsional Ripple',
      metric: 'Riak Torsi (ΔT) & Fluktuasi Kecepatan',
      triVal: `±${tri.torqueRippleNm.toFixed(1)} N·m · ±${tri.speedFluctuationPct.toFixed(2)}%`,
      biVal: `±${bi.torqueRippleNm.toFixed(1)} N·m · ±${bi.speedFluctuationPct.toFixed(2)}%`,
      winner: '3lobes',
    },
    {
      domain: 'Kontak Celah',
      metric: 'Margin Celah Dinamis (Nominal 0.12 mm)',
      triVal: `${tri.dynamicClearanceMarginMm.toFixed(3)} mm (Backlash ${tri.gearBacklashMm.toFixed(3)})`,
      biVal: `${bi.dynamicClearanceMarginMm.toFixed(3)} mm (Backlash ${bi.gearBacklashMm.toFixed(3)})`,
      winner: tri.dynamicClearanceMarginMm >= bi.dynamicClearanceMarginMm ? '3lobes' : 'bilobes',
    },
    {
      domain: 'V-Belt Drive',
      metric: 'Tegangan Sabuk Tight (T₁) / Slack (T₂)',
      triVal: `${tri.beltTightTensionN.toFixed(0)} / ${tri.beltSlackTensionN.toFixed(0)} N`,
      biVal: `${bi.beltTightTensionN.toFixed(0)} / ${bi.beltSlackTensionN.toFixed(0)} N`,
      winner: tri.beltTightTensionN <= bi.beltTightTensionN ? '3lobes' : 'bilobes',
    },
    {
      domain: 'V-Belt Drive',
      metric: 'Frekuensi Span Sabuk & Risiko Whip',
      triVal: `${tri.beltNaturalFreqHz.toFixed(1)} Hz (${tri.beltWhipRisk})`,
      biVal: `${bi.beltNaturalFreqHz.toFixed(1)} Hz (${bi.beltWhipRisk})`,
      winner: 'tie',
    },
    {
      domain: 'Bearing (ISO 281)',
      metric: 'Beban Ekuivalen (Pₑq) & Umur L₁₀ₕ',
      triVal: `${tri.bearingEquivLoadKn.toFixed(2)} kN · ${Math.round(tri.bearingL10hHours).toLocaleString()} jam`,
      biVal: `${bi.bearingEquivLoadKn.toFixed(2)} kN · ${Math.round(bi.bearingL10hHours).toLocaleString()} jam`,
      winner: tri.bearingL10hHours >= bi.bearingL10hHours ? '3lobes' : 'bilobes',
    },
    {
      domain: 'Skid Isolator',
      metric: 'Frekuensi Bounce (fₙz) & Efisiensi Isolasi',
      triVal: `${tri.bounceNaturalFreqHz.toFixed(1)} Hz · ${tri.isolationEffPct.toFixed(1)}% (Tr ${tri.transmissibilityTr.toFixed(2)})`,
      biVal: `${bi.bounceNaturalFreqHz.toFixed(1)} Hz · ${bi.isolationEffPct.toFixed(1)}% (Tr ${bi.transmissibilityTr.toFixed(2)})`,
      winner: 'tie',
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-emerald-700 tracking-wide mb-1">
              RecurDyn-Style Multibody Dynamics · Timing Gear, V-Belt, Bearing ISO 281 & Isolator Skid
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Cog className="w-6 h-6 text-emerald-600 shrink-0" />
              Analisis Multibody Dynamics (MBD) Roots Blower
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
              onClick={onOpenFea}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap"
            >
              Lihat Analisis FEA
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
                className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-emerald-500 cursor-pointer"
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

        {/* 5 Active MBD KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Gaya Gear (Ft) & GMF</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.gearTangentialForceN.toFixed(0)}{' '}
              <span className="text-xs font-medium text-slate-500">N</span>
            </div>
            <div className="text-[11px] font-mono text-emerald-700 mt-0.5">
              GMF {active.gearMeshFreqHz.toFixed(0)} Hz · Kv {active.gearDynamicFactorKv.toFixed(2)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Riak Kecepatan (Δω)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              ±{active.speedFluctuationPct.toFixed(2)}{' '}
              <span className="text-xs font-medium text-slate-500">%</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              J {active.combinedInertiaKgM2.toFixed(3)} kg·m²
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Tegangan V-Belt T₁</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {active.beltTightTensionN.toFixed(0)}{' '}
              <span className="text-xs font-medium text-slate-500">N</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              v {active.beltVelocityMs.toFixed(1)} m/s · {active.beltWhipRisk}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Umur Bearing L₁₀ₕ</div>
            <div
              className={`mt-1 text-xl font-bold font-mono ${
                active.bearingStatus === 'ganti'
                  ? 'text-rose-700'
                  : active.bearingStatus === 'baik'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {(active.bearingL10hHours / 1000).toFixed(1)}k{' '}
              <span className="text-xs font-medium text-slate-500">jam</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Pₑq {active.bearingEquivLoadKn.toFixed(2)} kN
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 col-span-2 md:col-span-1">
            <div className="text-[11px] text-slate-500 font-medium">Isolasi Skid (4 Mount)</div>
            <div
              className={`mt-1 text-xl font-bold font-mono ${
                active.isolatorStatus === 'amplifikasi'
                  ? 'text-rose-700'
                  : active.isolatorStatus === 'transisi'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {active.isolationEffPct.toFixed(0)}{' '}
              <span className="text-xs font-medium text-slate-500">%</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Tr {active.transmissibilityTr.toFixed(2)} · fₙ {active.bounceNaturalFreqHz.toFixed(1)} Hz
            </div>
          </div>
        </div>

        {/* Dual SVG MBD Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Dynamic Timing Gear Mesh Force over 360° */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Dinamika Gaya Kontak Timing Gear (1 Putaran 360°)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Beban meshing gigi heliks {active.gearTeethZ}T ({active.gearHelixDeg}°) akibat riak torsi rotor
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
              viewBox={`0 0 ${gearChart.w} ${gearChart.h}`}
              className="w-full h-48 bg-[#F8FAFC] rounded border border-slate-200"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = gearChart.padT + gearChart.ph * t;
                const val = gearChart.maxF * (1 - t);
                return (
                  <g key={t}>
                    <line
                      x1={gearChart.padL}
                      y1={y}
                      x2={gearChart.w - gearChart.padR}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <text
                      x={gearChart.padL - 6}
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
              <path d={gearChart.biPath} fill="none" stroke="#f59e0b" strokeWidth="2.1" />
              <path d={gearChart.triPath} fill="none" stroke="#2563eb" strokeWidth="2.4" />
              <text
                x={gearChart.padL}
                y={gearChart.h - 8}
                fill="#64748b"
                fontFamily="monospace"
                fontSize="10"
              >
                0° — 180° — 360° Sudut Rotor (Satuan: Newton [N])
              </text>
            </svg>
          </div>

          {/* Rigid-Body Mount Transmissibility Curve */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Kurva Transmisibilitas Isolator Skid (Tr vs Frekuensi)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Model rigid-body 4 isolator karet (Massa total {active.totalPackageMassKg.toFixed(0)} kg, ζ={active.dampingRatioZeta})
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono shrink-0">
                <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span className="w-3 h-0.5 bg-emerald-600 inline-block" />
                  Tr(f)
                </span>
                <span className="flex items-center gap-1.5 text-slate-600 font-semibold">
                  <span className="w-3 h-0.5 border-b border-dashed border-slate-500 inline-block" />
                  Tr=1
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${isoChart.w} ${isoChart.h}`}
              className="w-full h-48 bg-[#F8FAFC] rounded border border-slate-200"
            >
              {[0, 1, 2, 3, 4].map((val) => {
                const y = isoChart.yOf(val);
                return (
                  <g key={val}>
                    <line
                      x1={isoChart.padL}
                      y1={y}
                      x2={isoChart.w - isoChart.padR}
                      y2={y}
                      stroke={val === 1 ? '#64748b' : '#e2e8f0'}
                      strokeDasharray={val === 1 ? '4 4' : undefined}
                      strokeWidth={val === 1 ? '1.3' : '1'}
                    />
                    <text
                      x={isoChart.padL - 6}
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

              {/* Operating 1X shaft frequency line */}
              <line
                x1={isoChart.xOf(isoChart.shaftF)}
                y1={isoChart.padT}
                x2={isoChart.xOf(isoChart.shaftF)}
                y2={isoChart.padT + isoChart.ph}
                stroke="#0f172a"
                strokeDasharray="3 3"
                strokeWidth="1.3"
              />
              <path d={isoChart.path} fill="none" stroke="#059669" strokeWidth="2.4" />
              <circle
                cx={isoChart.xOf(isoChart.shaftF)}
                cy={isoChart.yOf(active.transmissibilityTr)}
                r="4"
                fill="#059669"
              />
              <text
                x={isoChart.padL}
                y={isoChart.h - 8}
                fill="#64748b"
                fontFamily="monospace"
                fontSize="10"
              >
                0 Hz — 30 Hz — 60 Hz (1X aktif: {(inputs.rpm / 60).toFixed(1)} Hz · Tr = {active.transmissibilityTr.toFixed(2)})
              </text>
            </svg>
          </div>
        </div>

        {/* MathJax MBD Governing Equations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-emerald-700">Gaya Kontak Timing Gear & GMF</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`F_t = K_v\\frac{2T_g}{d_p} = ${active.gearTangentialForceN.toFixed(0)}\\;\\text{N}, \\quad \\text{GMF} = \\frac{z_g N}{60} = ${active.gearMeshFreqHz.toFixed(0)}\\;\\text{Hz}`}
              />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-emerald-700">Umur Lelah Bearing (ISO 281)</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`L_{10h} = \\frac{10^6}{60N}\\left(\\frac{C}{P_{\\text{eq}}}\\right)^{10/3} = ${Math.round(active.bearingL10hHours).toLocaleString()}\\;\\text{jam}`}
              />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-emerald-700">Transmisibilitas Isolator Skid</div>
            <div className="bg-slate-50 rounded p-2 text-xs overflow-x-auto no-scrollbar">
              <MathFormula
                display
                tex={`T_r = \\frac{\\sqrt{1+(2\\zeta r)^2}}{\\sqrt{(1-r^2)^2+(2\\zeta r)^2}} = ${active.transmissibilityTr.toFixed(2)}, \\; r=${active.freqRatioR.toFixed(2)}`}
              />
            </div>
          </div>
        </div>

        {/* MBD Comparison Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-bold text-slate-900">
              Matriks Evaluasi Multibody Dynamics (3-Lobe vs Bi-Lobe)
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              Bore {activeSpec.dnLabel} · Massa Paket ~{active.totalPackageMassKg.toFixed(0)} kg · Rasio Puli {active.beltRatio.toFixed(2)}:1
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600 bg-[#F8FAFC]">
                  <th className="py-2.5 px-4 font-semibold">Subsistem</th>
                  <th className="py-2.5 px-4 font-semibold">Parameter MBD</th>
                  <th className="py-2.5 px-4 font-semibold text-blue-700">3-Lobe (Tri-Rotor)</th>
                  <th className="py-2.5 px-4 font-semibold text-amber-700">Bi-Lobe (2-Rotor)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-[13px]">
                {rows.map((r) => (
                  <tr key={r.metric} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                      {r.domain}
                    </td>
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
