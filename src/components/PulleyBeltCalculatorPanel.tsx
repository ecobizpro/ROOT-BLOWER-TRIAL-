import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckCircle2,
  CircleDot,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  BELT_PROFILES,
  computePulleyBeltDrive,
  recommendPulleyPreset,
  STANDARD_PULLEY_DIAMS_MM,
  type BeltProfileId,
  type PulleyBeltInputs,
} from '../data/pulleyBeltPhysics';
import { MathFormula } from './MathFormula';

interface PulleyBeltCalculatorPanelProps {
  activeBoreLabel: string;
  activeShaftPowerKw: number;
  activeBlowerRpm: number;
  onOpenCalculator: () => void;
}

export function PulleyBeltCalculatorPanel({
  activeBoreLabel,
  activeShaftPowerKw,
  activeBlowerRpm,
  onOpenCalculator,
}: PulleyBeltCalculatorPanelProps) {
  const [inputs, setInputs] = useState<PulleyBeltInputs>(() =>
    recommendPulleyPreset(activeShaftPowerKw, activeBlowerRpm)
  );
  const [animPlaying, setAnimPlaying] = useState<boolean>(true);

  const pulley1Ref = useRef<SVGGElement | null>(null);
  const pulley2Ref = useRef<SVGGElement | null>(null);
  const beltTicksRef = useRef<SVGPathElement | null>(null);
  const tightDashRef = useRef<SVGLineElement | null>(null);
  const slackDashRef = useRef<SVGLineElement | null>(null);

  const result = useMemo(() => computePulleyBeltDrive(inputs), [inputs]);

  const update = <K extends keyof PulleyBeltInputs>(
    key: K,
    val: PulleyBeltInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: val }));
  };

  const syncFromBlower = () => {
    setInputs(recommendPulleyPreset(activeShaftPowerKw, activeBlowerRpm));
  };

  // Dynamic SVG schematic of Driver Pulley (d1), Driven Pulley (d2), V-Belt tangents, Wrap Angles, and Center Distance
  const schematic = useMemo(() => {
    const w = 640;
    const h = 235;
    const d1 = inputs.d1Mm;
    const d2 = inputs.d2Mm;
    const c = result.actualCenterMm;

    const totalRealW = c + (d1 + d2) / 2;
    const maxRealH = Math.max(d1, d2);
    const scale = Math.min((w - 110) / Math.max(200, totalRealW), (h - 90) / Math.max(100, maxRealH));

    const r1 = Math.max(18, (d1 / 2) * scale);
    const r2 = Math.max(18, (d2 / 2) * scale);
    const cPx = Math.max(r1 + r2 + 28, c * scale);

    const startX = (w - (cPx + r1 + r2)) / 2 + r1;
    const x1 = startX;
    const x2 = startX + cPx;
    const cy = h / 2 - 4;

    // External tangent angle alpha
    const sinA = Math.max(-0.92, Math.min(0.92, (r2 - r1) / cPx));
    const cosA = Math.sqrt(Math.max(0.05, 1 - sinA * sinA));

    // Top tangent points (tight side T1)
    const tx1 = x1 - r1 * sinA;
    const ty1 = cy - r1 * cosA;
    const tx2 = x2 - r2 * sinA;
    const ty2 = cy - r2 * cosA;

    // Bottom tangent points (slack side T2)
    const bx1 = x1 - r1 * sinA;
    const by1 = cy + r1 * cosA;
    const bx2 = x2 - r2 * sinA;
    const by2 = cy + r2 * cosA;

    // Arc flags for exact CCW external wrap around both pulleys
    const largeArc1 = r1 > r2 ? 1 : 0;
    const largeArc2 = r2 > r1 ? 1 : 0;

    // Closed CCW belt loop path: Tight T1 (right->left) -> arc d1 -> Slack T2 (left->right) -> arc d2
    const beltLoopPath = [
      `M ${tx2.toFixed(2)} ${ty2.toFixed(2)}`,
      `L ${tx1.toFixed(2)} ${ty1.toFixed(2)}`,
      `A ${r1.toFixed(2)} ${r1.toFixed(2)} 0 ${largeArc1} 0 ${bx1.toFixed(2)} ${by1.toFixed(2)}`,
      `L ${bx2.toFixed(2)} ${by2.toFixed(2)}`,
      `A ${r2.toFixed(2)} ${r2.toFixed(2)} 0 ${largeArc2} 0 ${tx2.toFixed(2)} ${ty2.toFixed(2)}`,
      'Z',
    ].join(' ');

    return {
      w,
      h,
      x1,
      x2,
      cy,
      r1,
      r2,
      tx1,
      ty1,
      tx2,
      ty2,
      bx1,
      by1,
      bx2,
      by2,
      largeArc1,
      largeArc2,
      beltLoopPath,
    };
  }, [inputs.d1Mm, inputs.d2Mm, result.actualCenterMm]);

  // Smooth 60fps physics-synced SVG animation (zero React re-renders per frame)
  const animStateRef = useRef({ angle1: 0, angle2: 0, dashOffset: 0 });
  useEffect(() => {
    if (!animPlaying) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      // Visual angular speed scaled smoothly from motor RPM (keeps spokes clearly readable)
      const visualOmega1Rad = Math.min(6.2, Math.max(0.8, (inputs.motorRpm / 1450) * 2.4));
      const ratio = inputs.d1Mm / Math.max(1, inputs.d2Mm);
      const visualOmega2Rad = visualOmega1Rad * ratio * 0.985; // includes ~1.5% V-belt creep

      // Exact rim linear speed in SVG px/s so belt dashes lock to pulley teeth/spokes
      const linearPxPerS = visualOmega1Rad * schematic.r1;

      const s = animStateRef.current;
      // Rotate CCW so top span T1 pulls tight toward driver motor (d1)
      s.angle1 = (s.angle1 - (visualOmega1Rad * 180) / Math.PI * dt) % 360;
      s.angle2 = (s.angle2 - (visualOmega2Rad * 180) / Math.PI * dt) % 360;
      // Decrease dashoffset so dashes travel forward along the CCW closed belt loop
      s.dashOffset = (s.dashOffset - linearPxPerS * dt) % 1000;

      if (pulley1Ref.current) {
        pulley1Ref.current.setAttribute(
          'transform',
          `rotate(${s.angle1.toFixed(2)} ${schematic.x1.toFixed(2)} ${schematic.cy.toFixed(2)})`
        );
      }
      if (pulley2Ref.current) {
        pulley2Ref.current.setAttribute(
          'transform',
          `rotate(${s.angle2.toFixed(2)} ${schematic.x2.toFixed(2)} ${schematic.cy.toFixed(2)})`
        );
      }
      if (beltTicksRef.current) {
        beltTicksRef.current.setAttribute('stroke-dashoffset', s.dashOffset.toFixed(2));
      }
      if (tightDashRef.current) {
        tightDashRef.current.setAttribute('stroke-dashoffset', s.dashOffset.toFixed(2));
      }
      if (slackDashRef.current) {
        // Slack side line already runs left->right (bx1 -> bx2), so decrease dashOffset moves forward
        slackDashRef.current.setAttribute('stroke-dashoffset', s.dashOffset.toFixed(2));
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    animPlaying,
    inputs.motorRpm,
    inputs.d1Mm,
    inputs.d2Mm,
    schematic.x1,
    schematic.x2,
    schematic.cy,
    schematic.r1,
  ]);

  const formulaCards = [
    {
      no: '01',
      title: 'Rasio Kecepatan & Putaran Blower',
      symbolic: 'i = \\frac{d_2}{d_1}, \\qquad N_2 = \\frac{N_1}{i} \\cdot (1 - s)',
      substituted: `i = \\frac{${inputs.d2Mm}}{${inputs.d1Mm}} = \\mathbf{${result.speedRatio.toFixed(3)}}, \\quad N_{2,\\text{eff}} = \\mathbf{${Math.round(result.drivenRpmEff)}\\;\\text{RPM}}`,
      ref: 'ISO 4183:2022 · Shigley (2020) Ch. 17',
    },
    {
      no: '02',
      title: 'Kecepatan Linear Sabuk (V-Belt Speed)',
      symbolic: 'v = \\frac{\\pi \\cdot d_1 \\cdot N_1}{60\\,000}',
      substituted: `v = \\frac{\\pi \\times ${inputs.d1Mm} \\times ${inputs.motorRpm}}{60\\,000} = \\mathbf{${result.beltSpeedMs.toFixed(2)}\\;\\text{m/s}}\\quad (\\le ${result.profileSpec.maxSpeedMs}\\;\\text{m/s})`,
      ref: 'ISO 4184:1992 · DIN 7753',
    },
    {
      no: '03',
      title: 'Panjang Pitch Sabuk & Jarak Sumbu Aktual',
      symbolic: 'L = 2C + \\frac{\\pi}{2}(d_2 + d_1) + \\frac{(d_2 - d_1)^2}{4C}',
      substituted: `L_{\\text{th}} = ${result.theoreticalLengthMm.toFixed(0)}\\;\\text{mm} \\implies \\mathbf{${result.standardBeltCode}}, \\quad C_{\\text{act}} = \\mathbf{${result.actualCenterMm.toFixed(1)}\\;\\text{mm}}`,
      ref: 'ISO 5292:1995 · Shigley Eq. (17-16b)',
    },
    {
      no: '04',
      title: 'Sudut Kontak (Wrap Angle) Puli Kecil',
      symbolic: '\\theta_1 = 180^\\circ - 2\\arcsin\\!\\left(\\frac{|d_2 - d_1|}{2 C_{\\text{act}}}\\right)',
      substituted: `\\theta_1 = \\mathbf{${result.wrapAngleSmallDeg.toFixed(1)}^\\circ}, \\quad \\theta_2 = ${result.wrapAngleLargeDeg.toFixed(1)}^\\circ, \\quad K_\\theta = ${result.kTheta.toFixed(3)}`,
      ref: 'ISO 5292:1995, Clause 5',
    },
    {
      no: '05',
      title: 'Daya Desain & Jumlah Jalur Sabuk (z)',
      symbolic: 'P_d = K_s \\cdot P, \\qquad z = \\left\\lceil \\frac{P_d}{P_{\\text{belt}} \\cdot K_\\theta \\cdot K_L} \\right\\rceil',
      substituted: `P_d = ${result.designPowerKw.toFixed(2)}\\;\\text{kW}, \\quad P_r = ${result.ratedPowerPerBeltKw.toFixed(2)}\\;\\text{kW/jalur}, \\quad z = ${result.exactBelts.toFixed(2)} \\implies \\mathbf{${result.numBelts}\\;\\text{jalur}}`,
      ref: 'ISO 5292:1995 · DIN 7753 Narrow V-Belt',
    },
    {
      no: '06',
      title: 'Tegangan Euler–Eytelwein Alur V (40°)',
      symbolic: '\\mu\' = \\frac{\\mu}{\\sin(\\alpha/2)}, \\qquad \\frac{T_1 - T_c}{T_2 - T_c} = e^{\\mu\' \\theta_1}',
      substituted: `\\mu\' = ${result.effectiveMu.toFixed(3)}, \\quad T_c = ${result.centrifugalTensionPerBeltN.toFixed(1)}\\;\\text{N}, \\quad T_1 = \\mathbf{${result.tightSidePerBeltN.toFixed(0)}\\;\\text{N}}, \\quad T_2 = \\mathbf{${result.slackSidePerBeltN.toFixed(0)}\\;\\text{N}}`,
      ref: 'Shigley (2020), Eq. (17-12) (α = 40°)',
    },
    {
      no: '07',
      title: 'Beban Radial Overhang Poros & Torsi',
      symbolic: 'F_r = \\sqrt{T_{1,\\text{tot}}^2 + T_{2,\\text{tot}}^2 + 2 T_{1,\\text{tot}} T_{2,\\text{tot}}\\cos(180^\\circ - \\theta_1)}',
      substituted: `F_r = \\mathbf{${result.radialShaftLoadN.toFixed(0)}\\;\\text{N}}, \\quad T_{m1} = ${result.torqueDriverNm.toFixed(1)}\\;\\text{N}\\cdot\\text{m}, \\quad T_{m2} = ${result.torqueDrivenNm.toFixed(1)}\\;\\text{N}\\cdot\\text{m}`,
      ref: 'ISO 281:2007 (Bearing load input)',
    },
    {
      no: '08',
      title: 'Frekuensi Natural Span Sabuk (Whip Check)',
      symbolic: 'f_n = \\frac{1}{2t}\\sqrt{\\frac{T_0 - T_c}{m}}',
      substituted: `t = ${(result.spanLengthMm / 1000).toFixed(3)}\\;\\text{m}, \\quad T_0 = ${result.staticPreTensionPerBeltN.toFixed(0)}\\;\\text{N}, \\quad f_n = \\mathbf{${result.beltNaturalFreqHz.toFixed(1)}\\;\\text{Hz}}`,
      ref: 'Rao (2018), Transverse String Eq. Ch. 8',
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-amber-700 tracking-wide mb-1">
              ISO 4183 · ISO 4184 · ISO 5292 · DIN 7753 Narrow V-Belt Transmission
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <CircleDot className="w-6 h-6 text-amber-600 shrink-0" />
              Kalkulator Sistem Pulley & V-Belt
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={syncFromBlower}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Hitung Otomatis dari {activeBoreLabel} ({activeShaftPowerKw.toFixed(1)} kW)
            </button>
            <button
              type="button"
              onClick={syncFromBlower}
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

        {/* Warning / Safety Banner */}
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
              onClick={syncFromBlower}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset ke Default Ideal
            </button>
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Desain transmisi Pulley & V-Belt memenuhi batas aman ISO 4184 / ISO 5292 (diameter minimum, sudut kontak ≥120°, dan kecepatan sabuk aman).
          </div>
        )}

        {/* 5 Primary KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Kode Sabuk Standar</div>
            <div className="mt-1 text-lg sm:text-xl font-bold font-mono text-slate-900">
              {result.standardBeltCode}
            </div>
            <div className="text-[11px] font-mono text-amber-700 mt-0.5">
              Cₐ𝒸ₜ {result.actualCenterMm.toFixed(1)} mm
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Jumlah Jalur Sabuk</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {result.numBelts}{' '}
              <span className="text-xs font-medium text-slate-500">× {inputs.profile}</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Tepat {result.exactBelts.toFixed(2)} ({result.ratedPowerPerBeltKw.toFixed(2)} kW/bh)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Putaran Blower (N₂)</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {Math.round(result.drivenRpmEff)}{' '}
              <span className="text-xs font-medium text-slate-500">RPM</span>
            </div>
            <div className="text-[11px] font-mono text-sky-700 mt-0.5">
              Rasio {result.speedRatio.toFixed(3)}:1 (slip 1.5%)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Kecepatan Sabuk (v)</div>
            <div
              className={`mt-1 text-xl font-bold font-mono ${
                result.speedStatus === 'overspeed'
                  ? 'text-rose-700'
                  : result.speedStatus === 'high'
                  ? 'text-amber-700'
                  : 'text-slate-900'
              }`}
            >
              {result.beltSpeedMs.toFixed(1)}{' '}
              <span className="text-xs font-medium text-slate-500">m/s</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Wrap θ₁ {result.wrapAngleSmallDeg.toFixed(1)}°
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 col-span-2 md:col-span-1">
            <div className="text-[11px] text-slate-500 font-medium">Beban Radial Poros</div>
            <div className="mt-1 text-xl font-bold font-mono text-slate-900">
              {result.radialShaftLoadN.toFixed(0)}{' '}
              <span className="text-xs font-medium text-slate-500">N</span>
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              T₁ {result.totalTightSideN.toFixed(0)} · T₂ {result.totalSlackSideN.toFixed(0)} N
            </div>
          </div>
        </div>

        {/* Main 2-Column Layout: Inputs + Live Schematic & Checks */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Controls */}
          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="pb-2 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">Parameter Desain Transmisi</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Pilih profil sabuk, diameter puli standar Taper-Lock, dan jarak sumbu.
              </p>
            </div>

            {/* Profile Buttons */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 block">
                Profil V-Belt (ISO 4184 / DIN 7753)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['SPZ', 'SPA', 'SPB', 'SPC'] as BeltProfileId[]).map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      const minD = BELT_PROFILES[pid].minPulleyMm;
                      setInputs((prev) => ({
                        ...prev,
                        profile: pid,
                        d1Mm: Math.max(prev.d1Mm, minD),
                        d2Mm: Math.max(prev.d2Mm, minD),
                      }));
                    }}
                    className={`py-1.5 rounded text-xs font-mono font-bold border transition-colors cursor-pointer ${
                      inputs.profile === pid
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {pid}
                  </button>
                ))}
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                {result.profileSpec.label} · Min Ø{result.profileSpec.minPulleyMm} mm · {result.profileSpec.typicalPowerRange}
              </div>
            </div>

            {/* Power & Service Factor */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Daya Motor/Poros (kW)
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={250}
                  step={0.5}
                  value={inputs.powerKw}
                  onChange={(e) => update('powerKw', Math.max(0.2, Number(e.target.value) || 0.2))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Service Factor (Kₛ)
                </label>
                <input
                  type="number"
                  min={1.0}
                  max={2.0}
                  step={0.05}
                  value={inputs.serviceFactor}
                  onChange={(e) =>
                    update('serviceFactor', Math.max(1.0, Number(e.target.value) || 1.0))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Motor RPM */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-slate-700">
                  Putaran Motor N₁ (RPM)
                </label>
                <div className="flex gap-1">
                  {[960, 1450, 2900].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => update('motorRpm', r)}
                      className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                        inputs.motorRpm === r
                          ? 'bg-amber-100 border-amber-400 text-amber-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min={300}
                max={3600}
                step={10}
                value={inputs.motorRpm}
                onChange={(e) => update('motorRpm', Math.max(100, Number(e.target.value) || 1450))}
                className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Driver & Driven Pulley Diameters */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Puli Motor d₁ (mm)
                </label>
                <select
                  value={inputs.d1Mm}
                  onChange={(e) => update('d1Mm', Number(e.target.value))}
                  className="w-full px-2 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {STANDARD_PULLEY_DIAMS_MM.map((d) => (
                    <option key={d} value={d}>
                      Ø{d} mm
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Puli Blower d₂ (mm)
                </label>
                <select
                  value={inputs.d2Mm}
                  onChange={(e) => update('d2Mm', Number(e.target.value))}
                  className="w-full px-2 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {STANDARD_PULLEY_DIAMS_MM.map((d) => (
                    <option key={d} value={d}>
                      Ø{d} mm
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Target Center Distance */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-700">Target Jarak Sumbu C</span>
                <span className="font-mono font-bold text-slate-900">
                  {inputs.targetCenterMm} mm
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={1800}
                step={10}
                value={inputs.targetCenterMm}
                onChange={(e) => update('targetCenterMm', Number(e.target.value))}
                className="w-full cad-slider"
              />
            </div>

            {/* Friction & Efficiency */}
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Koef. Gesek (μ)
                </label>
                <input
                  type="number"
                  min={0.18}
                  max={0.55}
                  step={0.01}
                  value={inputs.frictionCoeff}
                  onChange={(e) =>
                    update('frictionCoeff', Math.max(0.15, Math.min(0.6, Number(e.target.value) || 0.32)))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-700 block">
                  Efisiensi Sabuk (η)
                </label>
                <input
                  type="number"
                  min={0.88}
                  max={0.99}
                  step={0.01}
                  value={inputs.beltEff}
                  onChange={(e) =>
                    update('beltEff', Math.max(0.85, Math.min(0.995, Number(e.target.value) || 0.96)))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Right Live Schematic + Tension Gauge + Allowance */}
          <div className="xl:col-span-8 space-y-4">
            {/* Live SVG Pulley & V-Belt Schematic */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Skematik Dinamis Pulley Motor (d₁) ↔ Pulley Blower (d₂)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Skala proporsional terhadap Ø{inputs.d1Mm} mm, Ø{inputs.d2Mm} mm, dan jarak sumbu aktual {result.actualCenterMm.toFixed(1)} mm
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
                  <span className="flex items-center gap-1.5 text-rose-700 font-semibold">
                    <span className="w-3 h-0.5 bg-rose-600 inline-block" />
                    Tight T₁
                  </span>
                  <span className="flex items-center gap-1.5 text-sky-700 font-semibold">
                    <span className="w-3 h-0.5 bg-sky-600 inline-block" />
                    Slack T₂
                  </span>
                  <button
                    type="button"
                    onClick={() => setAnimPlaying((p) => !p)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-sans font-semibold transition-colors cursor-pointer ${
                      animPlaying
                        ? 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {animPlaying ? (
                      <>
                        <Pause className="w-3 h-3" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        Play
                      </>
                    )}
                  </button>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${schematic.w} ${schematic.h}`}
                className="w-full h-56 sm:h-60 bg-[#F8FAFC] rounded border border-slate-200"
              >
                {/* Centerline */}
                <line
                  x1={schematic.x1 - schematic.r1 - 18}
                  y1={schematic.cy}
                  x2={schematic.x2 + schematic.r2 + 18}
                  y2={schematic.cy}
                  stroke="#cbd5e1"
                  strokeDasharray="6 4"
                  strokeWidth="1"
                />

                {/* Full Closed V-Belt Base Loop (hugs both pulleys) */}
                <path
                  d={schematic.beltLoopPath}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="7.5"
                  strokeLinejoin="round"
                />

                {/* Moving Belt Rib Ticks (locked to rim linear speed) */}
                <path
                  ref={beltTicksRef}
                  d={schematic.beltLoopPath}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2.5"
                  strokeDasharray="5 13"
                  strokeLinecap="round"
                />

                {/* Tight Side Belt Highlight (T1 Top, moves right -> left toward motor) */}
                <line
                  x1={schematic.tx2}
                  y1={schematic.ty2}
                  x2={schematic.tx1}
                  y2={schematic.ty1}
                  stroke="#e11d48"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <line
                  ref={tightDashRef}
                  x1={schematic.tx2}
                  y1={schematic.ty2}
                  x2={schematic.tx1}
                  y2={schematic.ty1}
                  stroke="#ffe4e6"
                  strokeWidth="1.8"
                  strokeDasharray="6 14"
                  strokeLinecap="round"
                />

                {/* Slack Side Belt Highlight (T2 Bottom, moves left -> right toward blower) */}
                <line
                  x1={schematic.bx1}
                  y1={schematic.by1}
                  x2={schematic.bx2}
                  y2={schematic.by2}
                  stroke="#0284c7"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
                <line
                  ref={slackDashRef}
                  x1={schematic.bx1}
                  y1={schematic.by1}
                  x2={schematic.bx2}
                  y2={schematic.by2}
                  stroke="#e0f2fe"
                  strokeWidth="1.6"
                  strokeDasharray="6 14"
                  strokeLinecap="round"
                />

                {/* Driver Pulley d1 (Animated Spokes & Taper-Lock Keyway Hub) */}
                <g ref={pulley1Ref}>
                  <circle
                    cx={schematic.x1}
                    cy={schematic.cy}
                    r={schematic.r1}
                    fill="#e2e8f0"
                    stroke="#0f172a"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx={schematic.x1}
                    cy={schematic.cy}
                    r={Math.max(8, schematic.r1 * 0.8)}
                    fill="#f1f5f9"
                    stroke="#64748b"
                    strokeWidth="1.2"
                  />
                  {[0, 72, 144, 216, 288].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const innerR = Math.max(5, schematic.r1 * 0.28);
                    const outerR = Math.max(7, schematic.r1 * 0.78);
                    const holeR = Math.max(2.2, schematic.r1 * 0.13);
                    const midR = (innerR + outerR) / 2;
                    return (
                      <g key={deg}>
                        <line
                          x1={schematic.x1 + Math.cos(rad) * innerR}
                          y1={schematic.cy + Math.sin(rad) * innerR}
                          x2={schematic.x1 + Math.cos(rad) * outerR}
                          y2={schematic.cy + Math.sin(rad) * outerR}
                          stroke="#334155"
                          strokeWidth="2"
                        />
                        {schematic.r1 >= 26 && (
                          <circle
                            cx={schematic.x1 + Math.cos(rad + Math.PI / 5) * midR}
                            cy={schematic.cy + Math.sin(rad + Math.PI / 5) * midR}
                            r={holeR}
                            fill="#cbd5e1"
                            stroke="#64748b"
                            strokeWidth="0.9"
                          />
                        )}
                      </g>
                    );
                  })}
                  {/* Taper-Lock Hub & Keyway Notch */}
                  <circle
                    cx={schematic.x1}
                    cy={schematic.cy}
                    r={Math.max(6, schematic.r1 * 0.28)}
                    fill="#475569"
                    stroke="#0f172a"
                    strokeWidth="1.2"
                  />
                  <rect
                    x={schematic.x1 - 2.2}
                    y={schematic.cy - Math.max(5, schematic.r1 * 0.22)}
                    width="4.4"
                    height={Math.max(3, schematic.r1 * 0.12)}
                    fill="#fbbf24"
                  />
                  {/* Rotation reference marker on rim */}
                  <circle
                    cx={schematic.x1 + schematic.r1 * 0.89}
                    cy={schematic.cy}
                    r="2.4"
                    fill="#e11d48"
                  />
                </g>

                {/* Driven Pulley d2 (Animated Spokes & Taper-Lock Keyway Hub) */}
                <g ref={pulley2Ref}>
                  <circle
                    cx={schematic.x2}
                    cy={schematic.cy}
                    r={schematic.r2}
                    fill="#e2e8f0"
                    stroke="#0f172a"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx={schematic.x2}
                    cy={schematic.cy}
                    r={Math.max(9, schematic.r2 * 0.82)}
                    fill="#f1f5f9"
                    stroke="#64748b"
                    strokeWidth="1.2"
                  />
                  {[0, 60, 120, 180, 240, 300].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const innerR = Math.max(6, schematic.r2 * 0.27);
                    const outerR = Math.max(8, schematic.r2 * 0.80);
                    const holeR = Math.max(2.4, schematic.r2 * 0.13);
                    const midR = (innerR + outerR) / 2;
                    return (
                      <g key={deg}>
                        <line
                          x1={schematic.x2 + Math.cos(rad) * innerR}
                          y1={schematic.cy + Math.sin(rad) * innerR}
                          x2={schematic.x2 + Math.cos(rad) * outerR}
                          y2={schematic.cy + Math.sin(rad) * outerR}
                          stroke="#334155"
                          strokeWidth="2"
                        />
                        {schematic.r2 >= 26 && (
                          <circle
                            cx={schematic.x2 + Math.cos(rad + Math.PI / 6) * midR}
                            cy={schematic.cy + Math.sin(rad + Math.PI / 6) * midR}
                            r={holeR}
                            fill="#cbd5e1"
                            stroke="#64748b"
                            strokeWidth="0.9"
                          />
                        )}
                      </g>
                    );
                  })}
                  {/* Taper-Lock Hub & Keyway Notch */}
                  <circle
                    cx={schematic.x2}
                    cy={schematic.cy}
                    r={Math.max(6.5, schematic.r2 * 0.27)}
                    fill="#475569"
                    stroke="#0f172a"
                    strokeWidth="1.2"
                  />
                  <rect
                    x={schematic.x2 - 2.4}
                    y={schematic.cy - Math.max(5.5, schematic.r2 * 0.22)}
                    width="4.8"
                    height={Math.max(3.2, schematic.r2 * 0.12)}
                    fill="#fbbf24"
                  />
                  {/* Rotation reference marker on rim */}
                  <circle
                    cx={schematic.x2 + schematic.r2 * 0.90}
                    cy={schematic.cy}
                    r="2.6"
                    fill="#0284c7"
                  />
                </g>

                {/* Live Direction Arrows & Speed Caption */}
                <text
                  x={(schematic.x1 + schematic.x2) / 2}
                  y={schematic.cy + 4}
                  textAnchor="middle"
                  fill="#64748b"
                  fontFamily="monospace"
                  fontSize="9.5"
                  fontWeight="600"
                >
                  {animPlaying ? `◀ T₁  ·  v = ${result.beltSpeedMs.toFixed(1)} m/s  ·  T₂ ▶` : 'ANIMASI DIJEDA'}
                </text>

                {/* Center Distance Dimension Line */}
                <line
                  x1={schematic.x1}
                  y1={schematic.cy}
                  x2={schematic.x1}
                  y2={schematic.h - 20}
                  stroke="#94a3b8"
                  strokeWidth="1"
                />
                <line
                  x1={schematic.x2}
                  y1={schematic.cy}
                  x2={schematic.x2}
                  y2={schematic.h - 20}
                  stroke="#94a3b8"
                  strokeWidth="1"
                />
                <line
                  x1={schematic.x1}
                  y1={schematic.h - 26}
                  x2={schematic.x2}
                  y2={schematic.h - 26}
                  stroke="#334155"
                  strokeWidth="1.2"
                />
                <text
                  x={(schematic.x1 + schematic.x2) / 2}
                  y={schematic.h - 32}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontFamily="monospace"
                  fontSize="11"
                  fontWeight="700"
                >
                  C_act = {result.actualCenterMm.toFixed(1)} mm (Span t = {result.spanLengthMm.toFixed(0)} mm)
                </text>

                {/* Labels for T1 and T2 */}
                <text
                  x={(schematic.tx1 + schematic.tx2) / 2}
                  y={(schematic.ty1 + schematic.ty2) / 2 - 9}
                  textAnchor="middle"
                  fill={
                    result.t1Status === 'melebihi'
                      ? '#b91c1c'
                      : result.t1Status === 'tinggi'
                      ? '#b45309'
                      : result.t1Status === 'rendah'
                      ? '#0369a1'
                      : '#be123c'
                  }
                  fontFamily="monospace"
                  fontSize="10"
                  fontWeight="700"
                >
                  T₁ = {result.totalTightSideN.toFixed(0)} N ({result.tightSidePerBeltN.toFixed(0)} / maks {result.profileSpec.t1LimitMaxN} N/bh ·{' '}
                  {result.t1Status === 'melebihi'
                    ? 'OVER LIMIT'
                    : result.t1Status === 'tinggi'
                    ? 'TINGGI'
                    : result.t1Status === 'rendah'
                    ? 'RENDAH'
                    : 'NORMAL'}
                  )
                </text>
                <text
                  x={(schematic.bx1 + schematic.bx2) / 2}
                  y={(schematic.by1 + schematic.by2) / 2 + 16}
                  textAnchor="middle"
                  fill="#0369a1"
                  fontFamily="monospace"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  T₂ = {result.totalSlackSideN.toFixed(0)} N ({result.slackSidePerBeltN.toFixed(0)} N/bh)
                </text>

                {/* Pulley Labels */}
                <text
                  x={schematic.x1}
                  y={schematic.cy - schematic.r1 - 10}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontFamily="monospace"
                  fontSize="10"
                  fontWeight="700"
                >
                  d₁ Ø{inputs.d1Mm} ({inputs.motorRpm} RPM)
                </text>
                <text
                  x={schematic.x2}
                  y={schematic.cy - schematic.r2 - 10}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontFamily="monospace"
                  fontSize="10"
                  fontWeight="700"
                >
                  d₂ Ø{inputs.d2Mm} ({Math.round(result.drivenRpmEff)} RPM)
                </text>
              </svg>
            </div>

            {/* Limitasi Tegangan T1 (ISO 5292 / DIN 7753) */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    Limitasi Tegangan T₁ per Sabuk — Profil {inputs.profile} (ISO 5292 / DIN 7753)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Rentang normal ideal: <strong className="font-mono text-slate-800">{result.profileSpec.t1MinN}–{result.profileSpec.t1IdealMaxN} N/bh</strong> · Batas maksimum izin: <strong className="font-mono text-slate-800">{result.profileSpec.t1LimitMaxN} N/bh</strong>
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold border ${
                    result.t1Status === 'melebihi'
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : result.t1Status === 'tinggi'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : result.t1Status === 'rendah'
                      ? 'bg-sky-50 border-sky-300 text-sky-800'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  }`}
                >
                  {result.tightSidePerBeltN.toFixed(0)} N/bh ({result.t1UtilizationPct.toFixed(0)}% dari Maks) ·{' '}
                  {result.t1Status === 'melebihi'
                    ? 'OVER LIMIT'
                    : result.t1Status === 'tinggi'
                    ? 'ZONA TINGGI'
                    : result.t1Status === 'rendah'
                    ? 'TERLALU RENDAH'
                    : 'NORMAL / AMAN'}
                </span>
              </div>

              {/* Multi-Zone Bar */}
              <div className="space-y-1">
                <div className="relative h-3.5 rounded-full overflow-hidden flex border border-slate-200 bg-slate-100">
                  <div
                    className="h-full bg-sky-200"
                    style={{ width: `${(result.profileSpec.t1MinN / (result.profileSpec.t1LimitMaxN * 1.15)) * 100}%` }}
                    title="Zona Rendah (Risiko Slip)"
                  />
                  <div
                    className="h-full bg-emerald-400"
                    style={{
                      width: `${((result.profileSpec.t1IdealMaxN - result.profileSpec.t1MinN) / (result.profileSpec.t1LimitMaxN * 1.15)) * 100}%`,
                    }}
                    title="Zona Normal Ideal"
                  />
                  <div
                    className="h-full bg-amber-400"
                    style={{
                      width: `${((result.profileSpec.t1LimitMaxN - result.profileSpec.t1IdealMaxN) / (result.profileSpec.t1LimitMaxN * 1.15)) * 100}%`,
                    }}
                    title="Zona Tinggi (Waspada)"
                  />
                  <div
                    className="h-full bg-rose-500 flex-1"
                    title="Over Limit (Melebihi Batas)"
                  />
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-slate-900 shadow-sm"
                    style={{
                      left: `calc(${Math.min(
                        99,
                        Math.max(1, (result.tightSidePerBeltN / (result.profileSpec.t1LimitMaxN * 1.15)) * 100)
                      )}% - 2px)`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500">
                  <span>0 N</span>
                  <span>Min {result.profileSpec.t1MinN} N</span>
                  <span>Ideal ≤ {result.profileSpec.t1IdealMaxN} N</span>
                  <span>Maks {result.profileSpec.t1LimitMaxN} N</span>
                  <span>&gt;{result.profileSpec.t1LimitMaxN} N</span>
                </div>
              </div>

              {/* Compact Standard Limits Table */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono pt-1">
                {(['SPZ', 'SPA', 'SPB', 'SPC'] as BeltProfileId[]).map((pid) => {
                  const sp = BELT_PROFILES[pid];
                  const active = pid === inputs.profile;
                  return (
                    <div
                      key={pid}
                      className={`rounded-md border px-2.5 py-2 ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{pid}</span>
                        <span className={active ? 'text-amber-400' : 'text-slate-500'}>
                          Maks {sp.t1LimitMaxN} N
                        </span>
                      </div>
                      <div className={`text-[10px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        Normal {sp.t1MinN}–{sp.t1IdealMaxN} N/bh
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tension Gauge & Rail Adjustment Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1">
                <div className="text-[11px] font-semibold text-amber-700">
                  Cek Defleksi Penyetelan (Gauge)
                </div>
                <div className="text-lg font-bold font-mono text-slate-900">
                  {result.deflectionTargetMm.toFixed(1)} mm
                </div>
                <div className="text-[11px] text-slate-600">
                  Gaya tekan tengah span:{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {result.deflectionForceMinN.toFixed(0)}–{result.deflectionForceMaxN.toFixed(0)} N
                  </span>{' '}
                  (1.6 mm / 100 mm)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1">
                <div className="text-[11px] font-semibold text-sky-700">
                  Allowance Rel Geser Motor (Skid)
                </div>
                <div className="text-sm font-bold font-mono text-slate-900 pt-0.5">
                  Min {(result.actualCenterMm - result.profileSpec.installAllowMm).toFixed(0)} mm · Max{' '}
                  {(result.actualCenterMm + result.profileSpec.takeUpAllowMm).toFixed(0)} mm
                </div>
                <div className="text-[11px] text-slate-600">
                  Pasang: −{result.profileSpec.installAllowMm} mm · Kencangkan: +
                  {result.profileSpec.takeUpAllowMm} mm
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-1">
                <div className="text-[11px] font-semibold text-emerald-700">
                  Frekuensi Natural & Siklus Lentur
                </div>
                <div className="text-lg font-bold font-mono text-slate-900">
                  {result.beltNaturalFreqHz.toFixed(1)} Hz
                </div>
                <div className="text-[11px] text-slate-600">
                  Pre-tension statis T₀:{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {result.staticPreTensionPerBeltN.toFixed(0)} N/bh
                  </span>{' '}
                  · {result.beltFrequencyPerMin.toFixed(1)} pass/s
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
              Persamaan MathJax & Notasi Referensi Ilmiah Resmi (Pulley & V-Belt)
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
