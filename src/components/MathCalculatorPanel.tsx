import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  Cog,
  Delete,
  Flame,
  History,
  RotateCcw,
  Sigma,
  Trash2,
  Wind,
} from 'lucide-react';
import type { LobeType } from '../data/blowerPhysics';
import {
  BORE_CLASS_CATALOG,
  getIecMotorDimensions,
  selectStandardMotorKw,
} from '../data/boreCatalog';
import type { CfdFeaResult } from '../data/cfdFeaPhysics';
import type { MbdMetrics } from '../data/multibodyPhysics';
import type {
  SharedCalcInputs,
  ThermoAnalysisResult,
} from '../data/thermodynamics';
import { MathFormula } from './MathFormula';

interface MathCalculatorPanelProps {
  lobeType: LobeType;
  selectedBoreMm: number;
  inputs: SharedCalcInputs;
  thermo: ThermoAnalysisResult;
  cfdFea: CfdFeaResult;
  mbd: MbdMetrics;
  onChangeLobe: (lobe: LobeType) => void;
  onSelectBoreMm: (boreMm: number) => void;
  onUpdateField: <K extends keyof SharedCalcInputs>(
    key: K,
    value: SharedCalcInputs[K]
  ) => void;
  onResetPreset: (boreMm: number, lobe: LobeType) => void;
  onOpenThermo: () => void;
  onOpenCfd: () => void;
  onOpenFea: () => void;
  onOpenMbd: () => void;
}

interface HistoryEntry {
  id: number;
  expr: string;
  latex: string;
  result: string;
}

/** Safe recursive-descent arithmetic/scientific expression parser (no eval). */
function evaluateMathExpression(raw: string): number {
  const src = raw
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .replaceAll('π', 'pi')
    .replace(/\s+/g, '')
    .toLowerCase();

  if (!src) throw new Error('Kosong');

  let pos = 0;

  const peek = () => src[pos] ?? '';
  const consume = () => src[pos++] ?? '';

  const parseExpression = (): number => {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      if (op === '*') {
        val *= right;
      } else {
        if (right === 0) throw new Error('Bagi nol');
        val /= right;
      }
    }
    return val;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower(); // right-associative
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (peek() !== ')') throw new Error('Kurung tidak lengkap');
      consume();
      return val;
    }

    // Constants & functions
    if (/[a-z]/.test(peek())) {
      let ident = '';
      while (/[a-z]/.test(peek())) ident += consume();
      if (ident === 'pi') return Math.PI;
      if (ident === 'e') return Math.E;

      if (peek() !== '(') throw new Error(`Gunakan ${ident}(...)`);
      consume();
      const arg = parseExpression();
      if (peek() !== ')') throw new Error('Kurung tidak lengkap');
      consume();

      switch (ident) {
        case 'sqrt':
          if (arg < 0) throw new Error('Akar negatif');
          return Math.sqrt(arg);
        case 'sin':
          return Math.sin((arg * Math.PI) / 180);
        case 'cos':
          return Math.cos((arg * Math.PI) / 180);
        case 'tan':
          return Math.tan((arg * Math.PI) / 180);
        case 'log':
          if (arg <= 0) throw new Error('Log <= 0');
          return Math.log10(arg);
        case 'ln':
          if (arg <= 0) throw new Error('Ln <= 0');
          return Math.log(arg);
        case 'abs':
          return Math.abs(arg);
        default:
          throw new Error(`Fungsi tidak dikenal: ${ident}`);
      }
    }

    // Number literal
    let numStr = '';
    while (/[0-9.]/.test(peek())) numStr += consume();
    if (!numStr || Number.isNaN(Number(numStr))) {
      throw new Error('Sintaks tidak valid');
    }
    const parsed = Number(numStr);
    if (peek() === '%') {
      consume();
      return parsed / 100;
    }
    return parsed;
  };

  const result = parseExpression();
  if (pos < src.length) throw new Error('Sintaks tidak valid');
  if (!Number.isFinite(result)) throw new Error('Hasil tak hingga');
  return result;
}

function expressionToLatex(expr: string): string {
  return expr
    .replaceAll('*', ' \\times ')
    .replaceAll('×', ' \\times ')
    .replaceAll('÷', ' \\div ')
    .replaceAll('−', '-')
    .replaceAll('π', '\\pi ')
    .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/pi/gi, '\\pi ');
}

interface NumberControlProps {
  label: string;
  symbol: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

function NumberControl({
  label,
  symbol,
  unit,
  value,
  min,
  max,
  step,
  onChange,
}: NumberControlProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-medium text-slate-700 flex items-center gap-1.5 min-w-0">
          <span className="truncate">{label}</span>
          <MathFormula tex={symbol} className="text-[11px] text-amber-800 shrink-0" />
        </label>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="number"
            value={Number.isFinite(value) ? value : 0}
            min={0}
            step={step}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              onChange(Number.isFinite(v) ? v : 0);
            }}
            className="w-20 px-1.5 py-0.5 text-right text-xs font-mono font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500"
          />
          <span className="text-[10px] font-mono text-slate-500 w-10 text-left">
            {unit}
          </span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full cad-slider"
      />
    </div>
  );
}

export function MathCalculatorPanel({
  lobeType,
  selectedBoreMm,
  inputs,
  thermo,
  cfdFea,
  mbd,
  onChangeLobe,
  onSelectBoreMm,
  onUpdateField,
  onResetPreset,
  onOpenThermo,
  onOpenCfd,
  onOpenFea,
  onOpenMbd,
}: MathCalculatorPanelProps) {
  const [subMode, setSubMode] = useState<'engineering' | 'manual'>('engineering');
  const [highlightedRef, setHighlightedRef] = useState<string | null>(null);

  const jumpToRef = (refId: string) => {
    setHighlightedRef(refId);
    const el = document.getElementById(`sci-ref-${refId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setHighlightedRef((prev) => (prev === refId ? null : prev));
    }, 2600);
  };

  // Manual scientific calculator state
  const [expr, setExpr] = useState<string>('sqrt(50) * 0.132');
  const [calcError, setCalcError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<string>('0.9334');
  const [history, setHistory] = useState<HistoryEntry[]>([
    {
      id: 1,
      expr: '(8.85 * 1450) / 1000',
      latex: '\\frac{8.85 \\times 1450}{1000}',
      result: '12.8325',
    },
    {
      id: 2,
      expr: '(12.8325 * 50) / (60 * 0.83)',
      latex: '\\frac{12.8325 \\times 50}{60 \\times 0.83}',
      result: '12.8840',
    },
  ]);

  const activeSpec = useMemo(
    () =>
      BORE_CLASS_CATALOG.find((b) => b.boreMm === selectedBoreMm) ??
      BORE_CLASS_CATALOG[5],
    [selectedBoreMm]
  );

  const loadPreset = onResetPreset;
  const updateField = onUpdateField;

  const results = useMemo(() => {
    const vd = Math.max(0.01, inputs.vdLRev);
    const rpm = Math.max(0, inputs.rpm);
    const dP = Math.max(0, inputs.pressureKpa);
    const ks = Math.max(0, inputs.slipCoeff);
    const etaM = Math.max(0.1, Math.min(1, inputs.mechEff));
    const pf = Math.max(0, inputs.frictionKw);
    const sf = Math.max(1, inputs.serviceFactor);
    const t1C = inputs.ambientC;
    const t1K = t1C + 273.15;
    const etaT = Math.max(0.1, Math.min(1, inputs.thermalEff));
    const dImpMm = Math.max(1, inputs.impellerOdMm);
    const distM = Math.max(0.1, inputs.measureDistM);
    const lp1 = inputs.refNoiseDba;
    const lobes = lobeType === '3lobes' ? 3 : 2;
    const pAtm = thermo.p1Kpa;

    const qTh = (vd * rpm) / 1000;
    const qSlip = dP === 0 ? 0 : ks * Math.sqrt(dP);
    const qs = Math.max(0, qTh - qSlip);
    const qsCfm = qs * 35.3147;
    const etaV = qTh > 0 ? Math.max(0, Math.min(100, (qs / qTh) * 100)) : 0;

    const pComp = (qTh * dP) / (60 * etaM);
    const pShaft = pComp + pf;
    const pReqMotor = pShaft * sf;
    const stdMotorKw = selectStandardMotorKw(pShaft);
    const motorInfo = getIecMotorDimensions(stdMotorKw);

    const pRatio = (pAtm + dP) / pAtm;
    const deltaT =
      dP === 0
        ? 0
        : (t1K * (Math.pow(pRatio, 0.2857) - 1)) / etaT;
    const t2C = t1C + deltaT;

    const fShaft = rpm / 60;
    const bpf = 2 * lobes * fShaft;

    const dImpM = dImpMm / 1000;
    const vTip = (Math.PI * dImpM * rpm) / 60;
    const lpDist = lp1 - 20 * Math.log10(distM);

    return {
      vd,
      rpm,
      dP,
      ks,
      etaM,
      pf,
      sf,
      t1C,
      t1K,
      etaT,
      dImpMm,
      dImpM,
      distM,
      lp1,
      lobes,
      pAtm,
      qTh,
      qSlip,
      qs,
      qsCfm,
      etaV,
      pComp,
      pShaft,
      pReqMotor,
      stdMotorKw,
      motorInfo,
      pRatio,
      deltaT,
      t2C,
      fShaft,
      bpf,
      vTip,
      lpDist,
    };
  }, [inputs, lobeType, thermo.p1Kpa]);

  const handleEvaluateManual = () => {
    try {
      const value = evaluateMathExpression(expr);
      const formatted =
        Math.abs(value) >= 100000 || (Math.abs(value) > 0 && Math.abs(value) < 0.001)
          ? value.toExponential(4)
          : Number(value.toFixed(6)).toString();
      setLastResult(formatted);
      setCalcError(null);
      setHistory((prev) => [
        {
          id: Date.now(),
          expr,
          latex: expressionToLatex(expr),
          result: formatted,
        },
        ...prev.slice(0, 11),
      ]);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'Error');
    }
  };

  const appendToken = (token: string) => {
    setCalcError(null);
    setExpr((prev) => `${prev}${token}`);
  };

  const scientificReferences: {
    id: string;
    code: string;
    authors: string;
    title: string;
    edition: string;
    scope: string;
    formulas: string;
  }[] = [
    {
      id: '1',
      code: 'ISO 1217:2009',
      authors: 'International Organization for Standardization',
      title: 'Displacement compressors — Acceptance tests (Annex C & E)',
      edition: '4th Ed., Geneva (2009)',
      scope: 'Kapasitas teoritis, kebocoran slip, efisiensi volumetrik, dan daya poros Roots blower.',
      formulas: '01, 02, 03, 04',
    },
    {
      id: '2',
      code: 'IEC 60034-1:2022',
      authors: 'International Electrotechnical Commission / NEMA MG 1',
      title: 'Rotating electrical machines — Part 1: Rating and performance',
      edition: '14th Ed., Geneva (2022)',
      scope: 'Pemilihan daya standar elektromotor induksi (S1) dengan Service Factor (SF).',
      formulas: '05',
    },
    {
      id: '3',
      code: 'Çengel & Boles (2019)',
      authors: 'Çengel, Y. A. & Boles, M. A.',
      title: 'Thermodynamics: An Engineering Approach',
      edition: '9th Ed., McGraw-Hill, Ch. 6–8',
      scope: 'Kompresi adiabatik/isentropik, laju massa, perubahan entropi, dan destruksi eksergi Gouy–Stodola.',
      formulas: '06, 09, 10',
    },
    {
      id: '4',
      code: 'ISO 3744:2010',
      authors: 'International Organization for Standardization',
      title: 'Acoustics — Determination of sound power & sound pressure levels',
      edition: '3rd Ed., Geneva (2010)',
      scope: 'Frekuensi harmonik Blade Passing Frequency (BPF) dan peluruhan suara medan bebas (inverse-square law).',
      formulas: '07, 08',
    },
    {
      id: '5',
      code: 'White (2016) / ASME PTC 10',
      authors: 'White, F. M.',
      title: 'Fluid Mechanics (Ch. 6 & 9) & Sutherland Viscosity Law',
      edition: '8th Ed., McGraw-Hill (2016)',
      scope: 'Kecepatan aliran pipa, bilangan Reynolds, tekanan dinamis, bilangan Mach, dan Strouhal.',
      formulas: '11, 12',
    },
    {
      id: '6',
      code: "Shigley's MED (2020)",
      authors: 'Budynas, R. G. & Nisbett, J. K.',
      title: "Shigley's Mechanical Engineering Design",
      edition: '11th Ed., McGraw-Hill, Ch. 3–5 & 7',
      scope: 'Torsi poros, tegangan kombinasi Von Mises dengan Kt, defleksi Euler–Bernoulli, dan Safety Factor.',
      formulas: '13, 14',
    },
    {
      id: '7',
      code: 'ISO 20816-3:2022',
      authors: 'International Organization for Standardization',
      title: 'Mechanical vibration — Evaluation of machine vibration (ex-ISO 10816-3)',
      edition: '1st Ed., Geneva (2022)',
      scope: 'Klasifikasi batas vibrasi RMS Zone A/B/C untuk mesin industri stasioner > 15 kW.',
      formulas: '07, 14',
    },
    {
      id: '8',
      code: 'AGMA 2001-D04 / ISO 6336',
      authors: 'American Gear Manufacturers Association / ISO',
      title: 'Fundamental Rating Factors & Helical Gear Mesh Forces',
      edition: 'ISO 6336-1:2019 / AGMA 2001-D04',
      scope: 'Gaya tangensial, radial, aksial gigi heliks timing gear, faktor dinamis Kv, dan GMF.',
      formulas: '15',
    },
    {
      id: '9',
      code: 'ISO 281:2007',
      authors: 'International Organization for Standardization',
      title: 'Rolling bearings — Dynamic load ratings and rating life',
      edition: '2nd Ed., Geneva (2007)',
      scope: 'Perhitungan umur lelah bantalan gelinding rol (eksponen p = 10/3) dalam jam operasi.',
      formulas: '16',
    },
    {
      id: '10',
      code: 'Rao (2018)',
      authors: 'Rao, S. S.',
      title: 'Mechanical Vibrations',
      edition: '6th Ed., Pearson, Ch. 3',
      scope: 'Transmisibilitas harmonik 1-DOF teredam dan efisiensi isolasi getaran 4 isolator elastomer skid.',
      formulas: '16',
    },
  ];

  const formulaCards = [
    {
      no: '01',
      title: 'Kapasitas Teoritis (Displacement Flow)',
      symbolic: 'Q_{\\text{th}} = \\frac{V_d \\cdot N}{1000}',
      substituted: `Q_{\\text{th}} = \\frac{${results.vd.toFixed(2)} \\times ${results.rpm.toFixed(0)}}{1000} = \\mathbf{${results.qTh.toFixed(2)}}\\;\\text{m}^3/\\text{min}`,
      badge: `${results.qTh.toFixed(2)} m³/min`,
      refIds: ['1'],
      refNotation: 'ISO 1217:2009, Annex C, Eq. (C.1)',
    },
    {
      no: '02',
      title: 'Kebocoran Slip & Kapasitas Efektif',
      symbolic: 'Q_{\\text{slip}} = k_s\\sqrt{\\Delta P}, \\qquad Q_s = Q_{\\text{th}} - Q_{\\text{slip}}',
      substituted: `Q_{\\text{slip}} = ${results.ks.toFixed(3)}\\sqrt{${results.dP.toFixed(1)}} = ${results.qSlip.toFixed(2)}, \\quad Q_s = ${results.qTh.toFixed(2)} - ${results.qSlip.toFixed(2)} = \\mathbf{${results.qs.toFixed(2)}}\\;\\text{m}^3/\\text{min}`,
      badge: `${results.qs.toFixed(2)} m³/min · ${results.qsCfm.toFixed(0)} CFM`,
      refIds: ['1'],
      refNotation: 'ISO 1217:2009, Annex E (Roots-type slip model)',
    },
    {
      no: '03',
      title: 'Efisiensi Volumetrik',
      symbolic: '\\eta_v = \\frac{Q_s}{Q_{\\text{th}}} \\times 100\\%',
      substituted: `\\eta_v = \\frac{${results.qs.toFixed(2)}}{${results.qTh.toFixed(2)}} \\times 100\\% = \\mathbf{${results.etaV.toFixed(1)}\\%}`,
      badge: `${results.etaV.toFixed(1)} %`,
      refIds: ['1'],
      refNotation: 'ISO 1217:2009, Clause 3.5 & Annex C',
    },
    {
      no: '04',
      title: 'Daya Poros (Shaft Power)',
      symbolic: 'P_{\\text{shaft}} = \\frac{Q_{\\text{th}} \\cdot \\Delta P}{60 \\cdot \\eta_m} + P_f',
      substituted: `P_{\\text{shaft}} = \\frac{${results.qTh.toFixed(2)} \\times ${results.dP.toFixed(1)}}{60 \\times ${results.etaM.toFixed(3)}} + ${results.pf.toFixed(2)} = ${results.pComp.toFixed(2)} + ${results.pf.toFixed(2)} = \\mathbf{${results.pShaft.toFixed(2)}}\\;\\text{kW}`,
      badge: `${results.pShaft.toFixed(2)} kW`,
      refIds: ['1'],
      refNotation: 'ISO 1217:2009, Annex C, Eq. (C.7)',
    },
    {
      no: '05',
      title: 'Pemilihan Daya Electromotor (IEC 60034)',
      symbolic: 'P_{\\text{motor}} \\ge SF \\cdot P_{\\text{shaft}}',
      substituted: `P_{\\text{req}} = ${results.sf.toFixed(2)} \\times ${results.pShaft.toFixed(2)} = ${results.pReqMotor.toFixed(2)}\\;\\text{kW} \\implies P_{\\text{IEC}} = \\mathbf{${results.stdMotorKw}\\;\\text{kW}}\\text{ (${results.motorInfo.frameSize})}`,
      badge: `${results.stdMotorKw} kW · ${results.motorInfo.frameSize}`,
      refIds: ['2'],
      refNotation: 'IEC 60034-1:2022, S1 Duty · NEMA MG 1 Part 12',
    },
    {
      no: '06',
      title: 'Kenaikan Suhu Adiabatik-Termal (Discharge)',
      symbolic: '\\Delta T = \\frac{T_1 \\left[\\left(\\frac{P_1 + \\Delta P}{P_1}\\right)^{0.2857} - 1\\right]}{\\eta_t}, \\quad T_2 = T_1 + \\Delta T',
      substituted: `\\Delta T = \\frac{${results.t1K.toFixed(2)}\\left[(${results.pRatio.toFixed(3)})^{0.2857} - 1\\right]}{${results.etaT.toFixed(2)}} = ${results.deltaT.toFixed(1)}\\;^\\circ\\text{C}, \\quad T_2 = \\mathbf{${results.t2C.toFixed(1)}\\;^\\circ\\text{C}}`,
      badge: `ΔT ${results.deltaT.toFixed(1)} °C · T₂ ${results.t2C.toFixed(1)} °C`,
      refIds: ['3'],
      refNotation: 'Çengel & Boles (2019), Eq. (7-43), γ = 1.4',
    },
    {
      no: '07',
      title: 'Frekuensi Poros & Blade Passing Frequency (BPF)',
      symbolic: 'f_{\\text{shaft}} = \\frac{N}{60}, \\qquad \\text{BPF} = 2 \\cdot Z \\cdot f_{\\text{shaft}}',
      substituted: `f_{\\text{shaft}} = \\frac{${results.rpm.toFixed(0)}}{60} = ${results.fShaft.toFixed(2)}\\;\\text{Hz}, \\quad \\text{BPF} = 2 \\times ${results.lobes} \\times ${results.fShaft.toFixed(2)} = \\mathbf{${results.bpf.toFixed(1)}\\;\\text{Hz}}`,
      badge: `${results.bpf.toFixed(1)} Hz (${results.lobes * 2}X)`,
      refIds: ['4', '7'],
      refNotation: 'ISO 20816-3:2022 · ISO 3744:2010 (BPF harmonic)',
    },
    {
      no: '08',
      title: 'Kecepatan Ujung Rotor & Peluruhan Kebisingan',
      symbolic: 'v_{\\text{tip}} = \\frac{\\pi \\cdot D_{\\text{imp}} \\cdot N}{60}, \\qquad L_p(r) = L_{p1} - 20\\log_{10}\\!\\left(\\frac{r}{1\\,\\text{m}}\\right)',
      substituted: `v_{\\text{tip}} = \\frac{\\pi \\times ${results.dImpM.toFixed(3)} \\times ${results.rpm.toFixed(0)}}{60} = ${results.vTip.toFixed(2)}\\;\\text{m/s}, \\quad L_p(${results.distM.toFixed(1)}\\text{m}) = \\mathbf{${results.lpDist.toFixed(1)}\\;\\text{dBA}}`,
      badge: `${results.vTip.toFixed(1)} m/s · ${results.lpDist.toFixed(1)} dBA`,
      refIds: ['4'],
      refNotation: 'ISO 3744:2010, Free-field divergence (20 log₁₀ r)',
    },
    {
      no: '09',
      title: 'Termodinamika: Laju Massa & Daya Isentropik',
      symbolic: '\\dot{m} = \\frac{\\rho_1 \\cdot Q_s}{60}, \\qquad P_{\\text{isen}} = \\dot{m}_{\\text{th}} c_p (T_{2s} - T_1)',
      substituted: `\\rho_1 = ${thermo.rho1.toFixed(3)}\\;\\text{kg/m}^3, \\; \\dot{m} = ${thermo.mDotKgS.toFixed(4)}\\;\\text{kg/s}, \\; P_{\\text{isen}} = \\mathbf{${thermo.pIsenKw.toFixed(2)}\\;\\text{kW}}`,
      badge: `T₂s ${thermo.t2sC.toFixed(1)} °C · ηᵢₛₑₙ ${thermo.etaIsenOverallPct.toFixed(1)}%`,
      refIds: ['3'],
      refNotation: 'Çengel & Boles (2019), Eq. (7-54), Ch. 7',
    },
    {
      no: '10',
      title: 'Termodinamika: Entropi & Destruksi Eksergi',
      symbolic: '\\Delta s = c_p \\ln\\!\\frac{T_2}{T_1} - R \\ln r_p, \\qquad \\dot{I} = T_1 \\dot{m} \\Delta s',
      substituted: `\\Delta s = ${thermo.deltaSKjKgK.toFixed(4)}\\;\\text{kJ/(kg}\\cdot\\text{K)}, \\; W_{\\text{bf}} = ${thermo.pBackflowLossKw.toFixed(2)}\\;\\text{kW}, \\; \\dot{I} = \\mathbf{${thermo.exergyLossKw.toFixed(2)}\\;\\text{kW}}`,
      badge: `ηᵢᵢ ${thermo.etaSecondLawPct.toFixed(1)}% · İ ${thermo.exergyLossKw.toFixed(2)} kW`,
      refIds: ['3'],
      refNotation: 'Çengel & Boles (2019), Eq. (7-34) & (8-21) Gouy–Stodola',
    },
    {
      no: '11',
      title: 'CFD Fluent: Kecepatan Pipa & Bilangan Reynolds',
      symbolic: 'v_1 = \\frac{Q_s}{60 A}, \\qquad Re = \\frac{\\rho_1 v_1 D}{\\mu}',
      substituted: `v_1 = ${cfdFea.cfd.pipeVelocityInMs.toFixed(2)}\\;\\text{m/s}, \\; v_2 = ${cfdFea.cfd.pipeVelocityOutMs.toFixed(2)}\\;\\text{m/s}, \\; Re = \\mathbf{${Math.round(cfdFea.cfd.reynoldsNo).toLocaleString()}}`,
      badge: `${cfdFea.cfd.flowRegime} · Ma ${cfdFea.cfd.machNo.toFixed(3)}`,
      refIds: ['5'],
      refNotation: 'White (2016), Eq. (6.1) & Sutherland μ(T)',
    },
    {
      no: '12',
      title: 'CFD Fluent: Tekanan Dinamis & Pulsasi BPF',
      symbolic: 'q_1 = \\tfrac{1}{2}\\rho_1 v_1^2, \\qquad \\Delta P_{\\text{ripple}} = \\Delta P \\cdot \\delta_p',
      substituted: `q_1 = ${cfdFea.cfd.dynamicPressureInKpa.toFixed(2)}\\;\\text{kPa}, \\; \\Delta P_{\\text{sil}} = ${cfdFea.cfd.silencerDeltaPKpa.toFixed(2)}\\;\\text{kPa}, \\; \\text{Ripple} = \\mathbf{\\pm${cfdFea.cfd.deltaPRippleKpa.toFixed(1)}\\;\\text{kPa}}`,
      badge: `±${cfdFea.cfd.pulsationRipplePct.toFixed(1)}% · St ${cfdFea.cfd.strouhalNo.toFixed(2)}`,
      refIds: ['5'],
      refNotation: 'White (2016), Ch. 3 & Ch. 5 (St = fD/v)',
    },
    {
      no: '13',
      title: 'Mechanical FEA: Torsi & Tegangan Von Mises',
      symbolic: 'T = \\frac{9550 P}{N}, \\qquad \\sigma_{vm} = K_t\\sqrt{\\sigma_b^2 + 3\\tau^2}',
      substituted: `T = ${cfdFea.fea.torqueNm.toFixed(1)}\\;\\text{N}\\cdot\\text{m}, \\; \\sigma_b = ${cfdFea.fea.bendingStressMpa.toFixed(1)}, \\; \\tau = ${cfdFea.fea.torsionalStressMpa.toFixed(1)}, \\; \\sigma_{vm} = \\mathbf{${cfdFea.fea.maxVonMisesMpa.toFixed(1)}\\;\\text{MPa}}`,
      badge: `Kt ${cfdFea.fea.stressConcentrationKt.toFixed(2)} · Sy 310 MPa`,
      refIds: ['6'],
      refNotation: "Shigley's MED (2020), Eq. (5-15) & (7-7) DE Theory",
    },
    {
      no: '14',
      title: 'Mechanical FEA: Defleksi Poros & Safety Factor',
      symbolic: '\\delta = \\frac{FL^3}{48EI}, \\qquad SF = \\frac{S_y}{\\sigma_{vm}}',
      substituted: `F = ${cfdFea.fea.totalRadialForceN.toFixed(0)}\\;\\text{N}, \\; \\delta = \\mathbf{${cfdFea.fea.shaftDeflectionMm.toFixed(4)}\\;\\text{mm}}, \\; SF = \\mathbf{${cfdFea.fea.safetyFactor.toFixed(2)}\\times}`,
      badge: `${cfdFea.fea.vibrationGrade}`,
      refIds: ['6', '7'],
      refNotation: "Shigley's MED (2020), Table A-9 · ISO 20816-3:2022",
    },
    {
      no: '15',
      title: 'Multibody (MBD): Gaya Kontak Timing Gear & Riak Torsi',
      symbolic: 'F_t = K_v\\frac{2T_g}{d_p}, \\qquad \\text{GMF} = \\frac{z_g N}{60}',
      substituted: `F_t = ${mbd.gearTangentialForceN.toFixed(0)}\\;\\text{N}, \\; F_a = ${mbd.gearAxialForceN.toFixed(0)}\\;\\text{N}, \\; \\text{GMF} = \\mathbf{${mbd.gearMeshFreqHz.toFixed(0)}\\;\\text{Hz}}`,
      badge: `±${mbd.speedFluctuationPct.toFixed(2)}% Δω · ${mbd.beltWhipRisk}`,
      refIds: ['8'],
      refNotation: 'AGMA 2001-D04 · ISO 6336-1:2019 (Helical Kv & Ft)',
    },
    {
      no: '16',
      title: 'Multibody (MBD): Umur Bearing ISO 281 & Isolasi Skid',
      symbolic: 'L_{10h} = \\frac{10^6}{60N}\\left(\\frac{C}{P_{\\text{eq}}}\\right)^{10/3}, \\qquad T_r = \\frac{\\sqrt{1+(2\\zeta r)^2}}{\\sqrt{(1-r^2)^2+(2\\zeta r)^2}}',
      substituted: `L_{10h} = \\mathbf{${Math.round(mbd.bearingL10hHours).toLocaleString()}\\;\\text{jam}}, \\; T_r = ${mbd.transmissibilityTr.toFixed(2)}, \\; \\eta_{\\text{iso}} = \\mathbf{${mbd.isolationEffPct.toFixed(0)}\\%}`,
      badge: `fₙ ${mbd.bounceNaturalFreqHz.toFixed(1)} Hz · Pₑq ${mbd.bearingEquivLoadKn.toFixed(2)} kN`,
      refIds: ['9', '10'],
      refNotation: 'ISO 281:2007, Eq. (1) · Rao (2018), Eq. (3.73)',
    },
  ];

  const keypadButtons: { label: string; value: string; variant?: 'op' | 'fn' | 'eq' | 'clear' | 'del' }[] = [
    { label: 'sqrt', value: 'sqrt(', variant: 'fn' },
    { label: 'x²', value: '^2', variant: 'fn' },
    { label: 'xʸ', value: '^', variant: 'fn' },
    { label: 'log', value: 'log(', variant: 'fn' },
    { label: 'ln', value: 'ln(', variant: 'fn' },
    { label: '(', value: '(', variant: 'fn' },
    { label: ')', value: ')', variant: 'fn' },
    { label: 'π', value: 'pi', variant: 'fn' },
    { label: 'AC', value: 'AC', variant: 'clear' },
    { label: 'DEL', value: 'DEL', variant: 'del' },
    { label: '7', value: '7' },
    { label: '8', value: '8' },
    { label: '9', value: '9' },
    { label: '÷', value: ' / ', variant: 'op' },
    { label: 'sin', value: 'sin(', variant: 'fn' },
    { label: '4', value: '4' },
    { label: '5', value: '5' },
    { label: '6', value: '6' },
    { label: '×', value: ' * ', variant: 'op' },
    { label: 'cos', value: 'cos(', variant: 'fn' },
    { label: '1', value: '1' },
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '−', value: ' - ', variant: 'op' },
    { label: 'tan', value: 'tan(', variant: 'fn' },
    { label: '0', value: '0' },
    { label: '.', value: '.' },
    { label: '%', value: '%', variant: 'fn' },
    { label: '+', value: ' + ', variant: 'op' },
    { label: '=', value: '=', variant: 'eq' },
  ];

  const handleKeyPress = (btnValue: string) => {
    if (btnValue === 'AC') {
      setExpr('');
      setCalcError(null);
      setLastResult('0');
      return;
    }
    if (btnValue === 'DEL') {
      setExpr((prev) => prev.slice(0, -1));
      setCalcError(null);
      return;
    }
    if (btnValue === '=') {
      handleEvaluateManual();
      return;
    }
    appendToken(btnValue);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header & Mode Switch */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-amber-700 tracking-wide mb-1">
              MathJax 3 LaTeX Engine · Perhitungan Langkah Demi Langkah
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Kalkulator Manual & Persamaan Roots Blower
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sub-mode Toggle */}
            <div className="flex items-center bg-white border border-slate-200 rounded-md p-0.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSubMode('engineering')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  subMode === 'engineering'
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sigma className="w-3.5 h-3.5" />
                Rumus Blower
              </button>
              <button
                type="button"
                onClick={() => setSubMode('manual')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  subMode === 'manual'
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                Kalkulator Ilmiah
              </button>
            </div>
          </div>
        </div>

        {subMode === 'engineering' && (
          <>
          <div className="bg-white border border-slate-200 rounded-lg p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium">Preset Bore:</span>
                <select
                  value={selectedBoreMm}
                  onChange={(e) => {
                    const bore = Number(e.target.value);
                    onSelectBoreMm(bore);
                    loadPreset(bore, lobeType);
                  }}
                  className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {BORE_CLASS_CATALOG.map((b) => (
                    <option key={b.boreMm} value={b.boreMm}>
                      Ø{b.boreMm} mm ({b.dnLabel} · {b.modelCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-md p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onChangeLobe('3lobes');
                    loadPreset(selectedBoreMm, '3lobes');
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    lobeType === '3lobes'
                      ? 'bg-white text-slate-900 font-semibold border border-slate-300 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3-Lobe (Z=3)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeLobe('bilobes');
                    loadPreset(selectedBoreMm, 'bilobes');
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    lobeType === 'bilobes'
                      ? 'bg-white text-slate-900 font-semibold border border-slate-300 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bi-Lobe (Z=2)
                </button>
              </div>

              <span className="text-[11px] font-mono text-slate-500">
                P₁ {thermo.p1Kpa.toFixed(1)} kPa · Max {activeSpec.maxPressureKpa} kPa · {activeSpec.rpmMin}–{activeSpec.rpmMax} RPM
              </span>
            </div>

            <button
              type="button"
              onClick={() => loadPreset(selectedBoreMm, lobeType)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Preset
            </button>
          </div>

            {/* 4-KPI Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500 font-medium">
                  Kapasitas Efektif (Qₛ)
                </div>
                <div className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {results.qs.toFixed(2)}{' '}
                  <span className="text-xs font-medium text-slate-500">m³/min</span>
                </div>
                <div className="text-[11px] font-mono text-amber-700 mt-0.5">
                  {results.qsCfm.toFixed(0)} CFM · ηᵥ {results.etaV.toFixed(1)}%
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500 font-medium">
                  Daya Poros (P shaft)
                </div>
                <div className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {results.pShaft.toFixed(2)}{' '}
                  <span className="text-xs font-medium text-slate-500">kW</span>
                </div>
                <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                  Kompresi {results.pComp.toFixed(2)} + Rugi {results.pf.toFixed(2)} kW
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500 font-medium">
                  Electromotor IEC (SF {results.sf.toFixed(2)})
                </div>
                <div className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {results.stdMotorKw}{' '}
                  <span className="text-xs font-medium text-slate-500">kW</span>
                </div>
                <div className="text-[11px] font-mono text-sky-700 mt-0.5">
                  {results.motorInfo.frameSize} · Min {results.pReqMotor.toFixed(2)} kW
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500 font-medium">
                  Suhu Keluar & BPF
                </div>
                <div className="mt-1 text-xl font-bold font-mono text-slate-900">
                  {results.t2C.toFixed(1)}{' '}
                  <span className="text-xs font-medium text-slate-500">°C</span>
                </div>
                <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                  BPF {results.bpf.toFixed(1)} Hz · vₜᵢₚ {results.vTip.toFixed(1)} m/s
                </div>
              </div>
            </div>

            {/* Ringkasan Kalkulasi Termodinamika (Synced with Tab Termodinamika) */}
            <div className="bg-white border border-amber-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-amber-100">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-600 shrink-0" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Informasi Kalkulasi Termodinamika (Real-Time)
                  </h2>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                      thermo.thermalStatus === 'critical'
                        ? 'bg-rose-100 text-rose-800'
                        : thermo.thermalStatus === 'warning'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {thermo.thermalStatus === 'critical'
                      ? 'KRITIS ≥120°C'
                      : thermo.thermalStatus === 'warning'
                      ? 'WASPADA 95–119°C'
                      : 'AMAN <95°C'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenThermo}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-md transition-colors whitespace-nowrap"
                >
                  Analisis P–V & T–s Lengkap
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Tekanan Inlet P₁</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {thermo.p1Kpa.toFixed(1)} kPa
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">rₚ {thermo.rP.toFixed(2)}</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Densitas & Massa</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {thermo.mDotKgS.toFixed(3)} kg/s
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">ρ₁ {thermo.rho1.toFixed(3)}</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Suhu Isentropik T₂s</div>
                  <div className="font-mono font-bold text-sky-700 mt-0.5">
                    {thermo.t2sC.toFixed(1)} °C
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">T₂ {thermo.t2ActC.toFixed(1)} °C</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Daya Isentropik</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {thermo.pIsenKw.toFixed(2)} kW
                  </div>
                  <div className="text-[10px] font-mono text-amber-700">BF {thermo.pBackflowLossKw.toFixed(2)} kW</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Efisiensi ηᵢₛₑₙ / ηᵢᵢ</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {thermo.etaIsenOverallPct.toFixed(1)}%
                  </div>
                  <div className="text-[10px] font-mono text-sky-700">ηᵢᵢ {thermo.etaSecondLawPct.toFixed(1)}%</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Rugi Eksergi (İ)</div>
                  <div className="font-mono font-bold text-rose-700 mt-0.5">
                    {thermo.exergyLossKw.toFixed(2)} kW
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">Δs {thermo.deltaSKjKgK.toFixed(3)}</div>
                </div>
              </div>
            </div>

            {/* Ringkasan Kalkulasi CFD Fluent & Mechanical FEA (Synced) */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {/* Live CFD Fluent Card */}
              <div className="bg-white border border-sky-200 rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-100">
                  <div className="flex items-center gap-2">
                    <Wind className="w-4 h-4 text-sky-600 shrink-0" />
                    <h2 className="text-sm font-bold text-slate-900">
                      Informasi Kalkulasi CFD Fluent
                    </h2>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800 whitespace-nowrap">
                      {cfdFea.cfd.flowRegime}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCfd}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-900 rounded-md transition-colors whitespace-nowrap"
                  >
                    Analisis CFD Lengkap
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Kecepatan Pipa v₁ / v₂</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.cfd.pipeVelocityInMs.toFixed(1)} m/s
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      Out {cfdFea.cfd.pipeVelocityOutMs.toFixed(1)} · Ma {cfdFea.cfd.machNo.toFixed(3)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Bilangan Reynolds</div>
                    <div className="font-mono font-bold text-sky-700 mt-0.5">
                      {(cfdFea.cfd.reynoldsNo / 1000).toFixed(1)}k
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">Ø{cfdFea.cfd.boreMm} mm</div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Tekanan Dinamis q₁</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.cfd.dynamicPressureInKpa.toFixed(2)} kPa
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      vₜᵢₚ {cfdFea.cfd.tipSpeedMs.toFixed(1)} m/s
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Pulsasi & BPF</div>
                    <div className="font-mono font-bold text-amber-700 mt-0.5">
                      ±{cfdFea.cfd.pulsationRipplePct.toFixed(1)}%
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      ±{cfdFea.cfd.deltaPRippleKpa.toFixed(1)} kPa · {cfdFea.cfd.pulsationFreqHz.toFixed(0)} Hz
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Rugi Tekan Silencer</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.cfd.silencerDeltaPKpa.toFixed(2)} kPa
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      Total {cfdFea.cfd.totalHeadKpa.toFixed(1)} kPa
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Jet Celah & Strouhal</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.cfd.clearanceLeakJetMs.toFixed(1)} m/s
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      St {cfdFea.cfd.strouhalNo.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Mechanical FEA Card */}
              <div className="bg-white border border-indigo-200 rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-indigo-100">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-600 shrink-0" />
                    <h2 className="text-sm font-bold text-slate-900">
                      Informasi Kalkulasi Mechanical FEA
                    </h2>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                        cfdFea.fea.safetyStatus === 'critical'
                          ? 'bg-rose-100 text-rose-800'
                          : cfdFea.fea.safetyStatus === 'caution'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {cfdFea.fea.safetyStatus === 'critical'
                        ? 'KRITIS SF<1.8'
                        : cfdFea.fea.safetyStatus === 'caution'
                        ? 'WASPADA SF<2.5'
                        : 'AMAN SF≥2.5'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenFea}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-900 rounded-md transition-colors whitespace-nowrap"
                  >
                    Analisis FEA Lengkap
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Torsi Poros (T)</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.fea.torqueNm.toFixed(1)} N·m
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      Ø{cfdFea.fea.shaftDiamMm} mm
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Lentur σ_b / Torsi τ</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.fea.bendingStressMpa.toFixed(1)} MPa
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      τ {cfdFea.fea.torsionalStressMpa.toFixed(1)} MPa
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Von Mises Puncak</div>
                    <div className="font-mono font-bold text-indigo-700 mt-0.5">
                      {cfdFea.fea.maxVonMisesMpa.toFixed(1)} MPa
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      Kt {cfdFea.fea.stressConcentrationKt.toFixed(2)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Safety Factor</div>
                    <div className="font-mono font-bold text-emerald-700 mt-0.5">
                      {cfdFea.fea.safetyFactor.toFixed(2)}×
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">Sy 310 MPa</div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Defleksi Poros (δ)</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.fea.shaftDeflectionMm.toFixed(3)} mm
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      F {cfdFea.fea.totalRadialForceN.toFixed(0)} N
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                    <div className="text-[10px] text-slate-500">Vibrasi RMS</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {cfdFea.fea.rmsVibrationMmS.toFixed(2)} mm/s
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {cfdFea.fea.vibrationGrade}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Ringkasan Kalkulasi Multibody Dynamics (RecurDyn-Style, Synced) */}
            <div className="bg-white border border-emerald-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-100">
                <div className="flex items-center gap-2">
                  <Cog className="w-4 h-4 text-emerald-600 shrink-0" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Informasi Kalkulasi Multibody Dynamics (MBD)
                  </h2>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                      mbd.isolatorStatus === 'amplifikasi'
                        ? 'bg-rose-100 text-rose-800'
                        : mbd.isolatorStatus === 'transisi'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {mbd.isolatorStatus === 'amplifikasi'
                      ? 'CEK ISOLATOR'
                      : mbd.isolatorStatus === 'transisi'
                      ? 'ISOLASI TRANSISI'
                      : 'ISOLASI OPTIMAL'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenMbd}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-md transition-colors whitespace-nowrap"
                >
                  Analisis MBD Lengkap
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Gaya Gear Ft / GMF</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {mbd.gearTangentialForceN.toFixed(0)} N
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {mbd.gearMeshFreqHz.toFixed(0)} Hz ({mbd.gearTeethZ}T)
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Riak Kecepatan Δω</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    ±{mbd.speedFluctuationPct.toFixed(2)}%
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    J {mbd.combinedInertiaKgM2.toFixed(3)} kg·m²
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Tegangan V-Belt T₁</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {mbd.beltTightTensionN.toFixed(0)} N
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    T₂ {mbd.beltSlackTensionN.toFixed(0)} N · {mbd.beltWhipRisk}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Umur Bearing L₁₀ₕ</div>
                  <div className="font-mono font-bold text-emerald-700 mt-0.5">
                    {(mbd.bearingL10hHours / 1000).toFixed(1)}k jam
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    Pₑq {mbd.bearingEquivLoadKn.toFixed(2)} kN
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Isolasi Skid (Tr)</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {mbd.isolationEffPct.toFixed(0)}%
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    Tr {mbd.transmissibilityTr.toFixed(2)} · fₙ {mbd.bounceNaturalFreqHz.toFixed(1)} Hz
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded p-2.5">
                  <div className="text-[10px] text-slate-500">Margin Celah Rotor</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">
                    {mbd.dynamicClearanceMarginMm.toFixed(3)} mm
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    BL {mbd.gearBacklashMm.toFixed(3)} mm
                  </div>
                </div>
              </div>
            </div>

            {/* Main 2-Column Layout: Inputs + MathJax Formula Cards */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left Input Panel */}
              <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
                <div className="pb-2.5 border-b border-slate-100">
                  <h2 className="text-sm font-bold text-slate-900">
                    Parameter Input Manual
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Ketik angka langsung atau geser slider untuk menghitung ulang semua rumus MathJax.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3.5">
                  <NumberControl
                    label="Displacement"
                    symbol="V_d"
                    unit="L/rev"
                    value={inputs.vdLRev}
                    min={0.5}
                    max={100}
                    step={0.05}
                    onChange={(v) => updateField('vdLRev', v)}
                  />
                  <NumberControl
                    label="Putaran Rotor"
                    symbol="N"
                    unit="RPM"
                    value={inputs.rpm}
                    min={400}
                    max={3000}
                    step={10}
                    onChange={(v) => updateField('rpm', v)}
                  />
                  <NumberControl
                    label="Beda Tekanan"
                    symbol="\Delta P"
                    unit="kPa"
                    value={inputs.pressureKpa}
                    min={0}
                    max={100}
                    step={1}
                    onChange={(v) => updateField('pressureKpa', v)}
                  />
                  <NumberControl
                    label="Koefisien Slip"
                    symbol="k_s"
                    unit="—"
                    value={inputs.slipCoeff}
                    min={0.01}
                    max={1.2}
                    step={0.005}
                    onChange={(v) => updateField('slipCoeff', v)}
                  />
                  <NumberControl
                    label="Efisiensi Mekanis"
                    symbol="\eta_m"
                    unit="0–1"
                    value={inputs.mechEff}
                    min={0.5}
                    max={0.98}
                    step={0.005}
                    onChange={(v) => updateField('mechEff', v)}
                  />
                  <NumberControl
                    label="Rugi Gesek"
                    symbol="P_f"
                    unit="kW"
                    value={inputs.frictionKw}
                    min={0.1}
                    max={8}
                    step={0.05}
                    onChange={(v) => updateField('frictionKw', v)}
                  />
                  <NumberControl
                    label="Service Factor"
                    symbol="SF"
                    unit="×"
                    value={inputs.serviceFactor}
                    min={1.0}
                    max={1.5}
                    step={0.01}
                    onChange={(v) => updateField('serviceFactor', v)}
                  />
                  <NumberControl
                    label="Suhu Udara Masuk"
                    symbol="T_1"
                    unit="°C"
                    value={inputs.ambientC}
                    min={10}
                    max={55}
                    step={1}
                    onChange={(v) => updateField('ambientC', v)}
                  />
                  <NumberControl
                    label="Efisiensi Termal"
                    symbol="\eta_t"
                    unit="0–1"
                    value={inputs.thermalEff}
                    min={0.5}
                    max={0.95}
                    step={0.01}
                    onChange={(v) => updateField('thermalEff', v)}
                  />
                  <NumberControl
                    label="Elevasi Lokasi"
                    symbol="h"
                    unit="m"
                    value={inputs.altitudeM}
                    min={0}
                    max={3000}
                    step={50}
                    onChange={(v) => updateField('altitudeM', v)}
                  />
                  <NumberControl
                    label="Kelembaban Relatif"
                    symbol="RH"
                    unit="%"
                    value={inputs.relHumidityPct}
                    min={0}
                    max={100}
                    step={5}
                    onChange={(v) => updateField('relHumidityPct', v)}
                  />
                  <NumberControl
                    label="Diameter Impeller"
                    symbol="D_{\text{imp}}"
                    unit="mm"
                    value={inputs.impellerOdMm}
                    min={80}
                    max={600}
                    step={1}
                    onChange={(v) => updateField('impellerOdMm', v)}
                  />
                  <NumberControl
                    label="Jarak Ukur Noise"
                    symbol="r"
                    unit="m"
                    value={inputs.measureDistM}
                    min={0.5}
                    max={20}
                    step={0.5}
                    onChange={(v) => updateField('measureDistM', v)}
                  />
                  <NumberControl
                    label="Noise Ref (1 m)"
                    symbol="L_{p1}"
                    unit="dBA"
                    value={inputs.refNoiseDba}
                    min={55}
                    max={110}
                    step={0.5}
                    onChange={(v) => updateField('refNoiseDba', v)}
                  />
                </div>
              </div>

              {/* Right MathJax Formula Cards */}
              <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                {formulaCards.map((card) => (
                  <div
                    key={card.no}
                    className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col gap-3 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono font-semibold text-amber-700">
                          RUMUS {card.no}
                        </div>
                        <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
                          {card.title}
                        </h3>
                      </div>
                      <span className="text-[10px] font-mono font-semibold bg-slate-100 border border-slate-200 text-slate-800 px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                        {card.badge}
                      </span>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-md px-2.5 py-2 text-slate-800 text-[13px] overflow-x-auto no-scrollbar">
                      <MathFormula display tex={card.symbolic} />
                    </div>

                    <div className="border-t border-slate-100 pt-2 text-[12px] text-slate-900 overflow-x-auto no-scrollbar">
                      <div className="text-[10px] font-medium text-slate-400 mb-0.5">
                        Substitusi Nilai:
                      </div>
                      <MathFormula display tex={card.substituted} />
                    </div>

                    <div className="mt-auto border-t border-dashed border-slate-200 pt-2 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                      <span className="text-slate-500 font-medium leading-tight">
                        Ref: <span className="text-slate-700 font-semibold">{card.refNotation}</span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {card.refIds.map((rid) => (
                          <button
                            key={rid}
                            type="button"
                            onClick={() => jumpToRef(rid)}
                            className="font-mono font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                            title={`Lihat referensi resmi [${rid}]`}
                          >
                            [{rid}]
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Daftar Referensi Ilmiah & Standar Resmi */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-600 shrink-0" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Notasi Referensi Ilmiah & Standar Rekayasa Resmi
                  </h2>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  Klik nomor [1]–[10] pada setiap kartu rumus untuk menyorot rujukan
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-600 bg-[#F8FAFC]">
                      <th className="py-2.5 px-4 font-semibold w-14">Notasi</th>
                      <th className="py-2.5 px-4 font-semibold">Standar / Kode</th>
                      <th className="py-2.5 px-4 font-semibold">Judul & Penulis / Institusi</th>
                      <th className="py-2.5 px-4 font-semibold">Cakupan Persamaan</th>
                      <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Rumus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {scientificReferences.map((ref) => (
                      <tr
                        key={ref.id}
                        id={`sci-ref-${ref.id}`}
                        className={`transition-colors ${
                          highlightedRef === ref.id
                            ? 'bg-amber-50'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-mono font-bold text-amber-800 whitespace-nowrap">
                          [{ref.id}]
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {ref.code}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          <div className="font-semibold text-slate-900">{ref.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {ref.authors} · {ref.edition}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{ref.scope}</td>
                        <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {ref.formulas}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {subMode === 'manual' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Scientific Keypad Calculator */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 block">
                  Ekspresi Matematika (mendukung sqrt, sin, cos, tan, log, ln, pi, ^, %, kurung)
                </label>
                <div className="bg-slate-900 text-white rounded-lg p-3.5 sm:p-4 space-y-2">
                  <input
                    type="text"
                    value={expr}
                    onChange={(e) => {
                      setExpr(e.target.value);
                      setCalcError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleEvaluateManual();
                    }}
                    placeholder="Contoh: (8.85 * 1450) / 1000"
                    className="w-full bg-transparent text-right font-mono text-base sm:text-lg text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  <div className="border-t border-slate-700/80 pt-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-amber-400">
                      {calcError ? 'Error' : 'Hasil'}
                    </span>
                    <span
                      className={`font-mono font-bold text-2xl sm:text-3xl truncate ${
                        calcError ? 'text-rose-400 text-base sm:text-lg' : 'text-white'
                      }`}
                    >
                      {calcError ?? lastResult}
                    </span>
                  </div>
                </div>

                {/* Live MathJax Preview of typed expression */}
                {expr.trim() && (
                  <div className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs text-slate-700 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                      Pratinjau MathJax:
                    </span>
                    <MathFormula
                      tex={expressionToLatex(expr)}
                      className="text-sm text-slate-900"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-5 gap-2">
                {keypadButtons.map((btn) => {
                  let cls =
                    'bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200';
                  if (btn.variant === 'fn') {
                    cls =
                      'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs';
                  } else if (btn.variant === 'op') {
                    cls =
                      'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold';
                  } else if (btn.variant === 'eq') {
                    cls =
                      'bg-[#0F172A] hover:bg-slate-800 text-white border border-[#0F172A] font-bold';
                  } else if (btn.variant === 'clear') {
                    cls =
                      'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold';
                  } else if (btn.variant === 'del') {
                    cls =
                      'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200';
                  }
                  return (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleKeyPress(btn.value)}
                      className={`h-11 sm:h-12 rounded-md text-sm font-mono transition-colors flex items-center justify-center cursor-pointer active:scale-[0.98] ${cls}`}
                    >
                      {btn.variant === 'del' ? <Delete className="w-4 h-4" /> : btn.label}
                    </button>
                  );
                })}
              </div>

              {/* Quick Insert from Active Blower Preset */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="text-[11px] font-medium text-slate-500">
                  Sisipkan cepat nilai aktif ({activeSpec.dnLabel}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: `Vd = ${results.vd}`, val: `${results.vd}` },
                    { label: `N = ${results.rpm}`, val: `${results.rpm}` },
                    { label: `ΔP = ${results.dP}`, val: `${results.dP}` },
                    { label: `Qs = ${results.qs.toFixed(2)}`, val: `${results.qs.toFixed(2)}` },
                    { label: `Pshaft = ${results.pShaft.toFixed(2)}`, val: `${results.pShaft.toFixed(2)}` },
                    { label: `ṁ = ${thermo.mDotKgS.toFixed(3)}`, val: `${thermo.mDotKgS.toFixed(4)}` },
                    { label: `ρ₁ = ${thermo.rho1.toFixed(3)}`, val: `${thermo.rho1.toFixed(3)}` },
                    { label: `T₂s = ${thermo.t2sC.toFixed(1)}`, val: `${thermo.t2sC.toFixed(1)}` },
                    { label: `İ = ${thermo.exergyLossKw.toFixed(2)}`, val: `${thermo.exergyLossKw.toFixed(2)}` },
                    { label: `v₁ = ${cfdFea.cfd.pipeVelocityInMs.toFixed(1)}`, val: `${cfdFea.cfd.pipeVelocityInMs.toFixed(2)}` },
                    { label: `Re = ${Math.round(cfdFea.cfd.reynoldsNo)}`, val: `${Math.round(cfdFea.cfd.reynoldsNo)}` },
                    { label: `T = ${cfdFea.fea.torqueNm.toFixed(1)}`, val: `${cfdFea.fea.torqueNm.toFixed(2)}` },
                    { label: `σvm = ${cfdFea.fea.maxVonMisesMpa.toFixed(1)}`, val: `${cfdFea.fea.maxVonMisesMpa.toFixed(2)}` },
                    { label: `SF = ${cfdFea.fea.safetyFactor.toFixed(2)}`, val: `${cfdFea.fea.safetyFactor.toFixed(2)}` },
                    { label: `Ft = ${mbd.gearTangentialForceN.toFixed(0)}`, val: `${mbd.gearTangentialForceN.toFixed(1)}` },
                    { label: `L10h = ${Math.round(mbd.bearingL10hHours)}`, val: `${Math.round(mbd.bearingL10hHours)}` },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => appendToken(chip.val)}
                      className="px-2 py-1 text-[11px] font-mono bg-white border border-slate-300 hover:border-amber-400 hover:bg-amber-50 rounded text-slate-700 transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calculation History */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <History className="w-4 h-4 text-amber-600" />
                  Riwayat Perhitungan
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Belum ada riwayat perhitungan. Tekan tombol = untuk menyimpan.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setExpr(item.expr);
                        setLastResult(item.result);
                        setCalcError(null);
                      }}
                      className="w-full text-left bg-slate-50 hover:bg-amber-50/60 border border-slate-200 hover:border-amber-300 rounded-md p-3 transition-colors space-y-1 cursor-pointer"
                    >
                      <div className="text-xs text-slate-600 overflow-x-auto no-scrollbar">
                        <MathFormula tex={item.latex} />
                      </div>
                      <div className="text-right font-mono text-sm font-bold text-slate-900">
                        = {item.result}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
