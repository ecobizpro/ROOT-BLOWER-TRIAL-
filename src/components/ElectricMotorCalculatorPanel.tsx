import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Zap,
} from 'lucide-react';
import { STANDARD_IEC_MOTORS_KW } from '../data/boreCatalog';
import {
  computeElectricMotor,
  recommendElectricMotorPreset,
  type EfficiencyClass,
  type ElectricMotorInputs,
  type StarterType,
} from '../data/electricMotorPhysics';
import { MathFormula } from './MathFormula';

interface ElectricMotorCalculatorPanelProps {
  activeBoreLabel: string;
  activeShaftPowerKw: number;
  onOpenCalculator: () => void;
}

function formatIdr(val: number): string {
  return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
}

export function ElectricMotorCalculatorPanel({
  activeBoreLabel,
  activeShaftPowerKw,
  onOpenCalculator,
}: ElectricMotorCalculatorPanelProps) {
  const [inputs, setInputs] = useState<ElectricMotorInputs>(() =>
    recommendElectricMotorPreset(activeShaftPowerKw)
  );

  const result = useMemo(() => computeElectricMotor(inputs), [inputs]);

  const update = <K extends keyof ElectricMotorInputs>(
    key: K,
    val: ElectricMotorInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: val }));
  };

  const resetToIdeal = () => {
    setInputs(recommendElectricMotorPreset(activeShaftPowerKw));
  };

  const syncFromBlower = () => {
    setInputs((prev) => ({
      ...recommendElectricMotorPreset(activeShaftPowerKw),
      hoursPerDay: prev.hoursPerDay,
      tariffIdrPerKwh: prev.tariffIdrPerKwh,
    }));
  };

  // SVG 1: Load Curve (Efficiency % & Power Factor vs Load 25%–125%)
  const loadChart = useMemo(() => {
    const w = 580;
    const h = 195;
    const padL = 42;
    const padR = 42;
    const padT = 18;
    const padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    const xOf = (pct: number) => padL + ((pct - 25) / 100) * pw;
    const yEff = (eff: number) => padT + ph - ((Math.max(40, eff) - 40) / 60) * ph;
    const yPf = (pf: number) => padT + ph - ((Math.max(0.3, pf) - 0.3) / 0.7) * ph;

    const effPath = result.loadCurve
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.loadPct).toFixed(1)},${yEff(p.effPct).toFixed(1)}`)
      .join(' ');
    const pfPath = result.loadCurve
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.loadPct).toFixed(1)},${yPf(p.pf).toFixed(1)}`)
      .join(' ');

    const opLoadClamped = Math.min(125, Math.max(25, result.loadFactorPct));

    return { w, h, padL, padR, padT, padB, pw, ph, xOf, yEff, yPf, effPath, pfPath, opLoadClamped };
  }, [result.loadCurve, result.loadFactorPct]);

  const maxStartCurrent = useMemo(
    () => Math.max(10, ...result.starters.map((s) => s.startCurrentA)),
    [result.starters]
  );

  const formulaCards = [
    {
      no: '01',
      title: 'Kecepatan Sinkron & Slip Motor Induksi',
      symbolic: 'n_s = \\frac{120 f}{p}, \\qquad s = \\frac{n_s - n}{n_s} \\times 100\\%',
      substituted: `n_s = \\frac{120 \\times ${inputs.frequencyHz}}{${inputs.poles}} = ${result.syncRpm}\\;\\text{RPM}, \\quad n = \\mathbf{${Math.round(result.ratedRpm)}\\;\\text{RPM}} \\; (s=${result.slipPct.toFixed(1)}\\%)`,
      ref: 'Chapman (2012), Ch. 6 · IEC 60034-1',
    },
    {
      no: '02',
      title: 'Daya Motor Dibutuhkan & Pemilihan IEC',
      symbolic: 'P_{\\text{req}} = \\frac{P_{\\text{shaft}}}{\\eta_{\\text{drive}}} \\cdot SF',
      substituted: `P_{\\text{req}} = \\frac{${inputs.requiredShaftKw.toFixed(2)}}{${inputs.driveEff.toFixed(2)}} \\times ${inputs.serviceFactor.toFixed(2)} = ${result.requiredMotorOutKw.toFixed(2)}\\;\\text{kW} \\implies \\mathbf{${result.selectedMotorKw}\\;\\text{kW}}`,
      ref: 'IEC 60034-1:2022 · IEC 60072 (Frame)',
    },
    {
      no: '03',
      title: 'Arus Beban Penuh (Full-Load Current)',
      symbolic:
        inputs.phase === '3P'
          ? 'I_n = \\frac{1000 \\cdot P_N}{\\sqrt{3} \\cdot V \\cdot \\eta \\cdot \\cos\\varphi}'
          : 'I_n = \\frac{1000 \\cdot P_N}{V \\cdot \\eta \\cdot \\cos\\varphi}',
      substituted: `I_n = \\mathbf{${result.fullLoadCurrentA.toFixed(1)}\\;\\text{A}}, \\quad I_{\\text{op}} = \\mathbf{${result.operatingCurrentA.toFixed(1)}\\;\\text{A}} \\; (\\text{LF } ${result.loadFactorPct.toFixed(0)}\\%)`,
      ref: 'IEC 60034-1:2022 · PUIL 2020 (SNI 0225)',
    },
    {
      no: '04',
      title: 'Torsi Poros Rated & Torsi Operasi',
      symbolic: 'T = \\frac{9550 \\cdot P}{n}',
      substituted: `T_N = \\frac{9550 \\times ${result.selectedMotorKw}}{${Math.round(result.ratedRpm)}} = \\mathbf{${result.ratedTorqueNm.toFixed(1)}\\;\\text{N}\\cdot\\text{m}}, \\quad T_{\\text{op}} = ${result.operatingTorqueNm.toFixed(1)}\\;\\text{N}\\cdot\\text{m}`,
      ref: 'Chapman (2012), Eq. (6-36)',
    },
    {
      no: '05',
      title: 'Daya Listrik Input, Semu & Rugi Panas',
      symbolic: 'P_{\\text{in}} = \\frac{P_{\\text{out}}}{\\eta}, \\qquad S = \\frac{P_{\\text{in}}}{\\cos\\varphi}, \\qquad P_{\\text{loss}} = P_{\\text{in}} - P_{\\text{out}}',
      substituted: `P_{\\text{in}} = ${result.inputKwOp.toFixed(2)}\\;\\text{kW}, \\quad S = ${result.apparentPowerKva.toFixed(2)}\\;\\text{kVA}, \\quad P_{\\text{loss}} = \\mathbf{${result.heatLossKw.toFixed(2)}\\;\\text{kW}}`,
      ref: 'IEC 60034-30-1:2014 (IE1–IE4)',
    },
    {
      no: '06',
      title: 'Jatuh Tegangan Kabel Tembaga (ΔV)',
      symbolic:
        inputs.phase === '3P'
          ? '\\Delta V = \\sqrt{3}\\, I_n\\, L\\, (R\\cos\\varphi + X\\sin\\varphi)'
          : '\\Delta V = 2\\, I_n\\, L\\, (R\\cos\\varphi + X\\sin\\varphi)',
      substituted: `\\Delta V = ${result.voltageDropV.toFixed(2)}\\;\\text{V} \\; (\\mathbf{${result.voltageDropPct.toFixed(2)}\\%}), \\quad A = \\mathbf{${result.cableSizeMm2}\\;\\text{mm}^2}`,
      ref: 'IEC 60364-5-52 · PUIL 2020 (≤3%)',
    },
    {
      no: '07',
      title: 'Koreksi Faktor Daya (Capacitor Bank)',
      symbolic: 'Q_c = P_{\\text{in}} (\\tan\\varphi_1 - \\tan\\varphi_2)',
      substituted: `Q_c = \\mathbf{${result.capBankKvar.toFixed(2)}\\;\\text{kVAR}} \\quad (\\to \\cos\\varphi_2 = ${inputs.targetPowerFactor.toFixed(2)})`,
      ref: 'IEEE Std 1036 · Chapman Ch. 2',
    },
    {
      no: '08',
      title: 'Arus Start Metode Starter Terpilih',
      symbolic: 'I_{\\text{start}} = k_{\\text{start}} \\cdot I_n',
      substituted: `I_{\\text{start}} = ${result.startCurrentMult.toFixed(2)} \\times ${result.fullLoadCurrentA.toFixed(1)} = \\mathbf{${result.startCurrentA.toFixed(0)}\\;\\text{A}} \\quad (${result.startTorquePct}\\%\\; T_N)`,
      ref: 'IEC 60947-4-1 (AC-3 Starting Duty)',
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-amber-700 tracking-wide mb-1">
              IEC 60034-1 · IEC 60034-30-1 (IE1–IE4) · IEC 60947-4-1 · PUIL 2020 (SNI 0225)
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <Zap className="w-6 h-6 text-amber-600 shrink-0" />
              Kalkulator Electric Motor Induksi
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={syncFromBlower}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sinkron dari {activeBoreLabel} ({activeShaftPowerKw.toFixed(1)} kW)
            </button>
            <button
              type="button"
              onClick={resetToIdeal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              title="Kembalikan seluruh parameter ke nilai default ideal tanpa peringatan"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
              Reset Default
            </button>
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-slate-600" />
              Kalkulator Blower
            </button>
          </div>
        </div>

        {/* Status / Warning Banner */}
        {result.warnings.length > 0 ? (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {result.warnings.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={resetToIdeal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset ke Default Ideal
            </button>
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Pemilihan motor ({result.selectedMotorKw} kW {inputs.effClass}), arus start, dan jatuh tegangan kabel memenuhi standar IEC 60034 & PUIL 2020.
          </div>
        )}

        {/* 5 Primary KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Motor IEC & Frame</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {result.selectedMotorKw}{' '}
              <span className="text-xs font-medium text-slate-500">kW {inputs.effClass}</span>
            </div>
            <div className="text-[11px] font-mono text-amber-700 mt-0.5">
              {result.motorDim.frameSize} · LF {result.loadFactorPct.toFixed(0)}%
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Arus Beban Penuh (Iₙ)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {result.fullLoadCurrentA.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">A</span>
            </div>
            <div className="text-[11px] font-mono text-sky-700 mt-0.5">
              Operasi {result.operatingCurrentA.toFixed(1)} A
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Efisiensi & Rugi Panas</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {result.operatingEffPct.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">%</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Rugi {result.heatLossKw.toFixed(2)} kW · Pᵢₙ {result.inputKwOp.toFixed(1)} kW
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Torsi & Putaran</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {result.ratedTorqueNm.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">N·m</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              {Math.round(result.ratedRpm)} RPM (slip {result.slipPct.toFixed(1)}%)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 col-span-2 md:col-span-1">
            <div className="text-[11px] text-slate-500 font-medium">Arus Start ({inputs.starterType.replace('_', '-')})</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {result.startCurrentA.toFixed(0)}{' '}
              <span className="text-xs font-medium text-slate-500">A</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              {result.startCurrentMult.toFixed(2)}× Iₙ · Torsi {result.startTorquePct}%
            </div>
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Inputs */}
          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
            <div className="pb-2 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">Parameter Listrik & Beban</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Atur sistem suplai, kelas efisiensi IE, starter, kabel, dan tarif PLN.
              </p>
            </div>

            {/* Phase & Freq */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">Sistem Fasa</label>
                <div className="grid grid-cols-2 bg-slate-50 border border-slate-200 rounded p-0.5">
                  {(['3P', '1P'] as const).map((ph) => (
                    <button
                      key={ph}
                      type="button"
                      onClick={() =>
                        setInputs((prev) => ({
                          ...prev,
                          phase: ph,
                          voltageV: ph === '3P' ? 380 : 220,
                        }))
                      }
                      className={`py-1 text-xs font-mono rounded cursor-pointer ${
                        inputs.phase === ph
                          ? 'bg-slate-900 text-white font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {ph === '3P' ? '3-Fasa' : '1-Fasa'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">Frekuensi</label>
                <div className="grid grid-cols-2 bg-slate-50 border border-slate-200 rounded p-0.5">
                  {([50, 60] as const).map((hz) => (
                    <button
                      key={hz}
                      type="button"
                      onClick={() => update('frequencyHz', hz)}
                      className={`py-1 text-xs font-mono rounded cursor-pointer ${
                        inputs.frequencyHz === hz
                          ? 'bg-slate-900 text-white font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {hz} Hz
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Voltage & Poles */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">Tegangan (V)</label>
                <select
                  value={inputs.voltageV}
                  onChange={(e) => update('voltageV', Number(e.target.value))}
                  className="w-full px-2 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded cursor-pointer"
                >
                  {inputs.phase === '3P' ? (
                    <>
                      <option value={220}>220 V</option>
                      <option value={380}>380 V (PLN)</option>
                      <option value={400}>400 V (IEC)</option>
                      <option value={440}>440 V</option>
                      <option value={690}>690 V</option>
                    </>
                  ) : (
                    <>
                      <option value={110}>110 V</option>
                      <option value={220}>220 V (PLN)</option>
                      <option value={230}>230 V (IEC)</option>
                    </>
                  )}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">Jumlah Kutub</label>
                <select
                  value={inputs.poles}
                  onChange={(e) => update('poles', Number(e.target.value) as 2 | 4 | 6 | 8)}
                  className="w-full px-2 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded cursor-pointer"
                >
                  <option value={2}>2-Pole (~2900 RPM)</option>
                  <option value={4}>4-Pole (~1450 RPM)</option>
                  <option value={6}>6-Pole (~960 RPM)</option>
                  <option value={8}>8-Pole (~720 RPM)</option>
                </select>
              </div>
            </div>

            {/* IE Class */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-700 block">
                Kelas Efisiensi (IEC 60034-30-1)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['IE1', 'IE2', 'IE3', 'IE4'] as EfficiencyClass[]).map((ie) => (
                  <button
                    key={ie}
                    type="button"
                    onClick={() => update('effClass', ie)}
                    className={`py-1.5 rounded text-xs font-mono font-bold border cursor-pointer ${
                      inputs.effClass === ie
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {ie}
                  </button>
                ))}
              </div>
            </div>

            {/* Starter Type */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-700 block">Metode Starting</label>
              <select
                value={inputs.starterType}
                onChange={(e) => update('starterType', e.target.value as StarterType)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded cursor-pointer"
              >
                <option value="DOL">Direct-On-Line (DOL)</option>
                <option value="STAR_DELTA">Star-Delta (Y–Δ)</option>
                <option value="SOFT_STARTER">Soft Starter</option>
                <option value="VFD">VFD / Inverter</option>
              </select>
            </div>

            {/* Shaft Power & Manual Motor Override */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Daya Poros (kW)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={250}
                  step={0.5}
                  value={inputs.requiredShaftKw}
                  onChange={(e) =>
                    update('requiredShaftKw', Math.max(0.2, Number(e.target.value) || 0.2))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Service Factor
                </label>
                <input
                  type="number"
                  min={1.0}
                  max={1.5}
                  step={0.05}
                  value={inputs.serviceFactor}
                  onChange={(e) =>
                    update('serviceFactor', Math.max(1.0, Number(e.target.value) || 1.0))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
            </div>

            {/* Optional Manual Motor Rating Override */}
            <div className="bg-slate-50 border border-slate-200 rounded p-2.5 space-y-1.5">
              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.useManualMotorKw}
                  onChange={(e) =>
                    setInputs((prev) => ({
                      ...prev,
                      useManualMotorKw: e.target.checked,
                      manualMotorKw: result.selectedMotorKw,
                    }))
                  }
                  className="rounded accent-amber-600"
                />
                Pilih ukuran motor kW secara manual
              </label>
              {inputs.useManualMotorKw && (
                <select
                  value={inputs.manualMotorKw}
                  onChange={(e) => update('manualMotorKw', Number(e.target.value))}
                  className="w-full px-2 py-1 text-xs font-mono font-semibold bg-white border border-slate-300 rounded cursor-pointer"
                >
                  {STANDARD_IEC_MOTORS_KW.map((kw) => (
                    <option key={kw} value={kw}>
                      {kw} kW
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Power Factor & Cable */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  cos φ Motor
                </label>
                <input
                  type="number"
                  min={0.6}
                  max={0.96}
                  step={0.01}
                  value={inputs.powerFactor}
                  onChange={(e) =>
                    update('powerFactor', Math.max(0.5, Math.min(0.98, Number(e.target.value) || 0.85)))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Target cos φ₂
                </label>
                <input
                  type="number"
                  min={0.85}
                  max={0.99}
                  step={0.01}
                  value={inputs.targetPowerFactor}
                  onChange={(e) =>
                    update('targetPowerFactor', Math.max(0.8, Math.min(0.99, Number(e.target.value) || 0.95)))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Panjang Kabel (m)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step={5}
                  value={inputs.cableLengthM}
                  onChange={(e) => update('cableLengthM', Math.max(1, Number(e.target.value) || 25))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Efisiensi Drive (η)
                </label>
                <input
                  type="number"
                  min={0.85}
                  max={1.0}
                  step={0.01}
                  value={inputs.driveEff}
                  onChange={(e) =>
                    update('driveEff', Math.max(0.75, Math.min(1.0, Number(e.target.value) || 0.96)))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
            </div>

            {/* Energy Cost */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Jam Operasi / Hari
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  step={1}
                  value={inputs.hoursPerDay}
                  onChange={(e) =>
                    update('hoursPerDay', Math.max(1, Math.min(24, Number(e.target.value) || 16)))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Tarif (Rp / kWh)
                </label>
                <input
                  type="number"
                  min={100}
                  max={5000}
                  step={50}
                  value={inputs.tariffIdrPerKwh}
                  onChange={(e) =>
                    update('tariffIdrPerKwh', Math.max(0, Number(e.target.value) || 1445))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>

          {/* Right Charts + Switchgear + Energy Cost */}
          <div className="xl:col-span-8 space-y-4">
            {/* Dual SVG Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Load Curve */}
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Kurva Efisiensi & cos φ vs Beban
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Rentang beban 25%–125% (Titik aktif: {result.loadFactorPct.toFixed(0)}%)
                    </p>
                  </div>
                  <div className="flex gap-2.5 text-[10px] font-mono shrink-0">
                    <span className="text-emerald-700 font-bold">■ η (%)</span>
                    <span className="text-sky-700 font-bold">■ cos φ</span>
                  </div>
                </div>
                <svg
                  viewBox={`0 0 ${loadChart.w} ${loadChart.h}`}
                  className="w-full h-48 bg-[#F8FAFC] rounded border border-slate-200"
                >
                  {[40, 55, 70, 85, 100].map((v) => {
                    const y = loadChart.yEff(v);
                    return (
                      <g key={v}>
                        <line
                          x1={loadChart.padL}
                          y1={y}
                          x2={loadChart.w - loadChart.padR}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeWidth="1"
                        />
                        <text
                          x={loadChart.padL - 6}
                          y={y + 3}
                          textAnchor="end"
                          fill="#059669"
                          fontFamily="monospace"
                          fontSize="9"
                        >
                          {v}%
                        </text>
                      </g>
                    );
                  })}
                  <line
                    x1={loadChart.xOf(loadChart.opLoadClamped)}
                    y1={loadChart.padT}
                    x2={loadChart.xOf(loadChart.opLoadClamped)}
                    y2={loadChart.padT + loadChart.ph}
                    stroke="#0f172a"
                    strokeDasharray="3 3"
                    strokeWidth="1.2"
                  />
                  <path d={loadChart.effPath} fill="none" stroke="#059669" strokeWidth="2.4" />
                  <path d={loadChart.pfPath} fill="none" stroke="#0284c7" strokeWidth="2.2" />
                  <text
                    x={loadChart.padL}
                    y={loadChart.h - 8}
                    fill="#64748b"
                    fontFamily="monospace"
                    fontSize="10"
                  >
                    25% — 75% — 125% Beban Motor
                  </text>
                </svg>
              </div>

              {/* Starter Comparison Bar Chart */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Perbandingan Arus Start (4 Metode)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Basis arus beban penuh Iₙ = {result.fullLoadCurrentA.toFixed(1)} A
                  </p>
                </div>
                <div className="space-y-2.5 pt-1">
                  {result.starters.map((s) => {
                    const pct = Math.min(100, (s.startCurrentA / maxStartCurrent) * 100);
                    const isActive = s.id === inputs.starterType;
                    return (
                      <div key={s.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span
                            className={`font-semibold ${
                              isActive ? 'text-amber-800' : 'text-slate-700'
                            }`}
                          >
                            {s.label} {isActive ? '(Aktif)' : ''}
                          </span>
                          <span className="font-mono font-bold text-slate-900">
                            {s.startCurrentA.toFixed(0)} A ({s.currentMult.toFixed(2)}×)
                          </span>
                        </div>
                        <div className="h-3.5 w-full bg-slate-100 rounded overflow-hidden">
                          <div
                            className={`h-full rounded transition-all ${
                              isActive ? 'bg-amber-500' : 'bg-slate-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3 Practical Electrical Engineering Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {/* Switchgear & Cable */}
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-sky-700 uppercase tracking-wide">
                  Proteksi & Kabel (PUIL 2020)
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">MCB / MCCB</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.breakerRatingA} A
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">TOR (Line / Δ)</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.torSettingA.toFixed(1)} / {result.torDeltaPhaseA.toFixed(1)} A
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kontaktor AC-3</span>
                    <span className="font-mono font-bold text-slate-900">
                      ≥ {result.contactorRatingA} A
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kabel Cu</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.cableSizeMm2} mm² ({result.cableAmpacityA} A)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Drop Tegangan</span>
                    <span
                      className={`font-mono font-bold ${
                        result.voltageDropOk ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {result.voltageDropPct.toFixed(2)}% ({result.voltageDropV.toFixed(1)} V)
                    </span>
                  </div>
                </div>
              </div>

              {/* Power Factor Correction */}
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-indigo-700 uppercase tracking-wide">
                  Koreksi Faktor Daya
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Daya Aktif Pᵢₙ</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.inputKwOp.toFixed(2)} kW
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Daya Semu S</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.apparentPowerKva.toFixed(2)} kVA
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Daya Reaktif Q</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.reactivePowerKvar.toFixed(2)} kVAR
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1">
                    <span className="text-slate-600 font-medium">Kapasitor Bank</span>
                    <span className="font-mono font-bold text-indigo-700">
                      {result.capBankKvar.toFixed(2)} kVAR
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Menuju cos φ₂ = {inputs.targetPowerFactor.toFixed(2)} (hindari denda kVARh PLN)
                  </div>
                </div>
              </div>

              {/* Operating Energy Cost */}
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide">
                  Estimasi Biaya Energi
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">kWh / Bulan</span>
                    <span className="font-mono font-bold text-slate-900">
                      {Math.round(result.monthlyKwh).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Biaya / Bulan</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatIdr(result.monthlyCostIdr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Biaya / Tahun</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatIdr(result.annualCostIdr)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1">
                    <span className="text-emerald-800 font-medium">Hemat vs IE1/th</span>
                    <span className="font-mono font-bold text-emerald-700">
                      {formatIdr(result.annualSavingsVsIe1Idr)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 8 MathJax Formula Cards with Official References */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600 shrink-0" />
            <h2 className="text-sm font-bold text-slate-900">
              Persamaan MathJax & Notasi Referensi Ilmiah Resmi (Electric Motor)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {formulaCards.map((card) => (
              <div
                key={card.no}
                className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col gap-2.5 min-w-0"
              >
                <div>
                  <div className="text-[10px] font-mono font-semibold text-amber-700">
                    RUMUS {card.no}
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 leading-snug">{card.title}</h3>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2 text-[11px] overflow-x-auto no-scrollbar">
                  <MathFormula display tex={card.symbolic} />
                </div>
                <div className="border-t border-slate-100 pt-1.5 text-[11px] overflow-x-auto no-scrollbar">
                  <MathFormula display tex={card.substituted} />
                </div>
                <div className="mt-auto pt-1.5 border-t border-dashed border-slate-200 text-[10px] text-slate-500 font-medium">
                  Ref: <span className="text-slate-700 font-semibold">{card.ref}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
