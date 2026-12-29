import { AlertTriangle, CheckCircle2, Download, Flame } from 'lucide-react';
import type { ThermoAnalysisResult } from '../data/thermodynamics';
import { MathFormula } from './MathFormula';

interface ThermodynamicAnalysisViewProps {
  thermo: ThermoAnalysisResult;
  dnLabel: string;
  altitudeM: number;
  relHumidityPct: number;
  dP: number;
  etaT: number;
  onChangeAltitude: (val: number) => void;
  onChangeHumidity: (val: number) => void;
  onChangePressure: (val: number) => void;
  onChangeThermalEff: (val: number) => void;
}

export function ThermodynamicAnalysisView({
  thermo,
  dnLabel,
  altitudeM,
  relHumidityPct,
  dP,
  etaT,
  onChangeAltitude,
  onChangeHumidity,
  onChangePressure,
  onChangeThermalEff,
}: ThermodynamicAnalysisViewProps) {
  const exportCsv = () => {
    const header = [
      'dP_kPa',
      'PressureRatio_rp',
      'T2s_C',
      'T2_Actual_C',
      'P_Isen_kW',
      'P_Isoth_kW',
      'P_Roots_Th_kW',
      'P_Shaft_kW',
      'Eta_Isen_Pct',
      'Exergy_Loss_kW',
      'Enthalpy_Rate_kW',
    ];
    const rows = thermo.sweep.map((r) => [
      r.dP,
      r.rP.toFixed(4),
      r.t2sC.toFixed(2),
      r.t2ActC.toFixed(2),
      r.pIsenKw.toFixed(3),
      r.pIsothKw.toFixed(3),
      r.pRootsThKw.toFixed(3),
      r.pShaftKw.toFixed(3),
      r.etaIsenPct.toFixed(2),
      r.exergyLossKw.toFixed(3),
      r.enthalpyRateKw.toFixed(3),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Termodinamika_RootsBlower_${dnLabel}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- SVG Geometry for P-V Indicator Diagram ---
  const pvW = 460;
  const pvH = 260;
  const pvPad = { l: 54, r: 24, t: 24, b: 40 };
  const pvPlotW = pvW - pvPad.l - pvPad.r;
  const pvPlotH = pvH - pvPad.t - pvPad.b;

  const pMaxPlot = Math.max(185, thermo.p2Kpa * 1.15);
  const vMax = 1.08;
  const v1 = 1.0; // normalized swept volume V1 = 1
  const v2Isen = Math.pow(1 / Math.max(1.01, thermo.rP), 1 / thermo.gamma);
  const v2Isoth = 1 / Math.max(1.01, thermo.rP);

  const pvX = (v: number) => pvPad.l + (v / vMax) * pvPlotW;
  const pvY = (p: number) => pvPad.t + pvPlotH - (p / pMaxPlot) * pvPlotH;

  // Curve paths
  const isenPts: string[] = [];
  const isothPts: string[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const vi = v1 - frac * (v1 - v2Isen);
    const pi = thermo.p1Kpa * Math.pow(v1 / vi, thermo.gamma);
    isenPts.push(`${i === 0 ? 'M' : 'L'}${pvX(vi).toFixed(1)},${pvY(pi).toFixed(1)}`);

    const vt = v1 - frac * (v1 - v2Isoth);
    const pt = thermo.p1Kpa * (v1 / vt);
    isothPts.push(`${i === 0 ? 'M' : 'L'}${pvX(vt).toFixed(1)},${pvY(pt).toFixed(1)}`);
  }
  const isenCurvePath = isenPts.join(' ');
  const isothCurvePath = isothPts.join(' ');
  // Shaded Backflow loss region (between Roots vertical step at V=1 and Isentropic curve)
  const backflowAreaPath = `${isenPts.join(' ')} L${pvX(v1).toFixed(1)},${pvY(thermo.p2Kpa).toFixed(1)} L${pvX(v1).toFixed(1)},${pvY(thermo.p1Kpa).toFixed(1)} Z`;

  // --- SVG Geometry for T-s Diagram ---
  const tsW = 460;
  const tsH = 260;
  const tsPad = { l: 54, r: 24, t: 24, b: 40 };
  const tsPlotW = tsW - tsPad.l - tsPad.r;
  const tsPlotH = tsH - tsPad.t - tsPad.b;

  const sMax = Math.max(0.12, thermo.deltaSKjKgK * 1.45);
  const sMin = -0.04;
  const tMinPlot = Math.min(10, thermo.t1C - 12);
  const tMaxPlot = Math.max(115, thermo.t2ActC + 22);

  const tsX = (s: number) => tsPad.l + ((s - sMin) / (sMax - sMin)) * tsPlotW;
  const tsY = (t: number) => tsPad.t + tsPlotH - ((t - tMinPlot) / (tMaxPlot - tMinPlot)) * tsPlotH;

  // Isobars: T(s) = T_ref * exp((s - s_ref) / Cp)
  const makeIsobar = (tRefC: number, sRef: number) => {
    const tRefK = tRefC + 273.15;
    const pts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const s = sMin + (i / 24) * (sMax - sMin);
      const tC = tRefK * Math.exp((s - sRef) / thermo.cpKjKgK) - 273.15;
      if (tC >= tMinPlot - 10 && tC <= tMaxPlot + 10) {
        pts.push(`${pts.length === 0 ? 'M' : 'L'}${tsX(s).toFixed(1)},${tsY(tC).toFixed(1)}`);
      }
    }
    return pts.join(' ');
  };
  const isobarP1 = makeIsobar(thermo.t1C, 0);
  const isobarP2 = makeIsobar(thermo.t2sC, 0);

  // --- SVG Geometry for ΔP Sweep (Temperature & Exergy) ---
  const swW = 540;
  const swH = 220;
  const swPad = { l: 48, r: 22, t: 20, b: 36 };
  const swPlotW = swW - swPad.l - swPad.r;
  const swPlotH = swH - swPad.t - swPad.b;
  const swMaxP = thermo.sweep[thermo.sweep.length - 1]?.dP || 80;
  const swMaxT = Math.max(145, ...thermo.sweep.map((p) => p.t2ActC + 10));
  const swMaxKw = Math.max(1, ...thermo.sweep.map((p) => p.pShaftKw * 1.1));

  const swX = (p: number) => swPad.l + (p / swMaxP) * swPlotW;
  const swYT = (t: number) => swPad.t + swPlotH - (t / swMaxT) * swPlotH;
  const swYK = (kw: number) => swPad.t + swPlotH - (kw / swMaxKw) * swPlotH;

  const lineTAct = thermo.sweep
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${swX(pt.dP).toFixed(1)},${swYT(pt.t2ActC).toFixed(1)}`)
    .join(' ');
  const lineTIsen = thermo.sweep
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${swX(pt.dP).toFixed(1)},${swYT(pt.t2sC).toFixed(1)}`)
    .join(' ');
  const linePShaft = thermo.sweep
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${swX(pt.dP).toFixed(1)},${swYK(pt.pShaftKw).toFixed(1)}`)
    .join(' ');
  const linePIsen = thermo.sweep
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${swX(pt.dP).toFixed(1)},${swYK(pt.pIsenKw).toFixed(1)}`)
    .join(' ');
  const lineExergy = thermo.sweep
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${swX(pt.dP).toFixed(1)},${swYK(pt.exergyLossKw).toFixed(1)}`)
    .join(' ');

  const statusMeta =
    thermo.thermalStatus === 'critical'
      ? {
          box: 'bg-rose-50 border-rose-300 text-rose-900',
          badge: 'bg-rose-600 text-white',
          label: 'KRITIS (≥ 120 °C)',
          Icon: Flame,
        }
      : thermo.thermalStatus === 'warning'
      ? {
          box: 'bg-amber-50 border-amber-300 text-amber-900',
          badge: 'bg-amber-600 text-white',
          label: 'WASPADA (95–119 °C)',
          Icon: AlertTriangle,
        }
      : {
          box: 'bg-emerald-50 border-emerald-300 text-emerald-900',
          badge: 'bg-emerald-600 text-white',
          label: 'AMAN (< 95 °C)',
          Icon: CheckCircle2,
        };
  const StatusIcon = statusMeta.Icon;

  const thermoEquations = [
    {
      no: 'T1',
      title: 'Tekanan Atmosfer, Densitas & Laju Massa',
      symbolic: 'P_1 = 101.325(1 - 2.256\\times10^{-5}h)^{5.256}, \\quad \\dot{m} = \\frac{\\rho_1 \\cdot Q_s}{60}',
      substituted: `P_1 = ${thermo.p1Kpa.toFixed(2)}\\;\\text{kPa}, \\; \\rho_1 = ${thermo.rho1.toFixed(3)}\\;\\text{kg/m}^3, \\; \\dot{m} = \\mathbf{${thermo.mDotKgS.toFixed(4)}\\;\\text{kg/s}}`,
    },
    {
      no: 'T2',
      title: 'Suhu & Daya Isentropik Ideal (γ = 1.4)',
      symbolic: 'T_{2s} = T_1 \\cdot r_p^{\\frac{\\gamma - 1}{\\gamma}}, \\qquad P_{\\text{isen}} = \\dot{m}_{\\text{th}} c_p (T_{2s} - T_1)',
      substituted: `r_p = ${thermo.rP.toFixed(3)}, \\; T_{2s} = ${thermo.t2sC.toFixed(1)}\\;^\\circ\\text{C}, \\; P_{\\text{isen}} = \\mathbf{${thermo.pIsenKw.toFixed(2)}\\;\\text{kW}}`,
    },
    {
      no: 'T3',
      title: 'Kerja Isochoric Roots & Rugi Backflow',
      symbolic: 'W_{\\text{Roots}} = \\frac{Q_{\\text{th}} \\Delta P}{60}, \\qquad W_{\\text{backflow}} = W_{\\text{Roots}} - P_{\\text{isen}}',
      substituted: `W_{\\text{Roots}} = ${thermo.pRootsThKw.toFixed(2)}\\;\\text{kW}, \\; W_{\\text{bf}} = ${thermo.pBackflowLossKw.toFixed(2)}\\;\\text{kW}, \\; \\eta_{\\text{Roots}} = \\mathbf{${thermo.etaRootsTheoPct.toFixed(1)}\\%}`,
    },
    {
      no: 'T4',
      title: 'Perubahan Entalpi & Suhu Discharge Aktual',
      symbolic: '\\Delta h = c_p (T_2 - T_1), \\qquad \\dot{H} = \\dot{m}\\,\\Delta h',
      substituted: `\\Delta h = ${thermo.deltaHKjKg.toFixed(2)}\\;\\text{kJ/kg}, \\; T_2 = ${thermo.t2ActC.toFixed(1)}\\;^\\circ\\text{C}, \\; \\dot{H} = \\mathbf{${thermo.pEnthalpyRateKw.toFixed(2)}\\;\\text{kW}}`,
    },
    {
      no: 'T5',
      title: 'Generasi Entropi & Destruksi Eksergi (Gouy-Stodola)',
      symbolic: '\\Delta s = c_p \\ln\\!\\frac{T_2}{T_1} - R \\ln r_p, \\qquad \\dot{I} = T_1 \\cdot \\dot{m} \\cdot \\Delta s',
      substituted: `\\Delta s = ${thermo.deltaSKjKgK.toFixed(4)}\\;\\text{kJ/(kg}\\cdot\\text{K)}, \\; \\dot{I} = \\mathbf{${thermo.exergyLossKw.toFixed(2)}\\;\\text{kW}}, \\; \\eta_{\\text{II}} = \\mathbf{${thermo.etaSecondLawPct.toFixed(1)}\\%}`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Environment & Operating Quick Controls synced with Calculator */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-700">Tekanan Operasi (ΔP)</span>
            <span className="font-mono font-bold text-slate-900">{dP.toFixed(0)} kPa</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.min(100, Math.max(0, dP))}
            onChange={(e) => onChangePressure(Number(e.target.value))}
            className="w-full cad-slider"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-700">Efisiensi Termal (ηₜ)</span>
            <span className="font-mono font-bold text-slate-900">{(etaT * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={0.95}
            step={0.01}
            value={Math.min(0.95, Math.max(0.5, etaT))}
            onChange={(e) => onChangeThermalEff(Number(e.target.value))}
            className="w-full cad-slider"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-700">Elevasi Lokasi (Altitude)</span>
            <span className="font-mono font-bold text-slate-900">{altitudeM} m</span>
          </div>
          <input
            type="range"
            min={0}
            max={3000}
            step={50}
            value={altitudeM}
            onChange={(e) => onChangeAltitude(Number(e.target.value))}
            className="w-full cad-slider"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-slate-700">Kelembaban Relatif (RH)</span>
            <span className="font-mono font-bold text-slate-900">{relHumidityPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={relHumidityPct}
            onChange={(e) => onChangeHumidity(Number(e.target.value))}
            className="w-full cad-slider"
          />
        </div>
      </div>

      {/* Thermal Safety Banner */}
      <div className={`border rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${statusMeta.box}`}>
        <div className="flex items-start gap-2.5">
          <StatusIcon className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="text-xs leading-relaxed">
            <span className="font-bold mr-2">Status Termal Discharge:</span>
            {thermo.thermalAdvice}
          </div>
        </div>
        <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded whitespace-nowrap shrink-0 self-start sm:self-center ${statusMeta.badge}`}>
          {statusMeta.label}
        </span>
      </div>

      {/* 4-KPI Thermodynamic Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-500 font-medium">Suhu Discharge (T₂ vs T₂s)</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900">
            {thermo.t2ActC.toFixed(1)} <span className="text-xs font-medium text-slate-500">°C</span>
          </div>
          <div className="text-[11px] font-mono text-amber-700 mt-0.5">
            T₂s {thermo.t2sC.toFixed(1)} °C · ΔT +{thermo.deltaTActC.toFixed(1)} K
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-500 font-medium">Efisiensi Isentropik & Exergy</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900">
            {thermo.etaIsenOverallPct.toFixed(1)} <span className="text-xs font-medium text-slate-500">%</span>
          </div>
          <div className="text-[11px] font-mono text-sky-700 mt-0.5">
            ηᵢᵢ {thermo.etaSecondLawPct.toFixed(1)}% · ηRoots {thermo.etaRootsTheoPct.toFixed(1)}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-500 font-medium">Laju Massa & Densitas</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900">
            {thermo.mDotKgS.toFixed(3)} <span className="text-xs font-medium text-slate-500">kg/s</span>
          </div>
          <div className="text-[11px] font-mono text-slate-600 mt-0.5">
            ρ₁ {thermo.rho1.toFixed(3)} kg/m³ · P₁ {thermo.p1Kpa.toFixed(1)} kPa
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-[11px] text-slate-500 font-medium">Destruksi Eksergi (İ)</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900">
            {thermo.exergyLossKw.toFixed(2)} <span className="text-xs font-medium text-slate-500">kW</span>
          </div>
          <div className="text-[11px] font-mono text-rose-700 mt-0.5">
            Δs {thermo.deltaSKjKgK.toFixed(4)} kJ/kgK · rₚ {thermo.rP.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Energy Balance Stacked Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Neraca Energi Poros (P shaft = {thermo.pShaftKw.toFixed(2)} kW)
          </h2>
          <span className="text-[11px] font-mono text-slate-500">
            Perbandingan terhadap kerja isentropik ideal
          </span>
        </div>
        <div className="w-full h-7 rounded-md overflow-hidden flex border border-slate-200 bg-slate-100">
          <div
            style={{ width: `${thermo.shareIsenPct}%` }}
            className="bg-sky-600 h-full flex items-center justify-center text-[10px] font-mono font-bold text-white overflow-hidden"
            title={`Kerja Isentropik Ideal: ${thermo.pIsenKw.toFixed(2)} kW`}
          >
            {thermo.shareIsenPct >= 14 ? `${thermo.shareIsenPct.toFixed(0)}%` : ''}
          </div>
          <div
            style={{ width: `${thermo.shareBackflowPct}%` }}
            className="bg-amber-500 h-full flex items-center justify-center text-[10px] font-mono font-bold text-white overflow-hidden"
            title={`Rugi Backflow Isochoric: ${thermo.pBackflowLossKw.toFixed(2)} kW`}
          >
            {thermo.shareBackflowPct >= 12 ? `${thermo.shareBackflowPct.toFixed(0)}%` : ''}
          </div>
          <div
            style={{ width: `${thermo.shareLossPct}%` }}
            className="bg-rose-500 h-full flex items-center justify-center text-[10px] font-mono font-bold text-white overflow-hidden"
            title={`Rugi Mekanis & Kebocoran Slip: ${thermo.pMechHeatLossKw.toFixed(2)} kW`}
          >
            {thermo.shareLossPct >= 12 ? `${thermo.shareLossPct.toFixed(0)}%` : ''}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-sky-600 shrink-0" />
            <span className="text-slate-700">
              Kerja Isentropik: <strong className="font-mono">{thermo.pIsenKw.toFixed(2)} kW</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-amber-500 shrink-0" />
            <span className="text-slate-700">
              Backflow Loss: <strong className="font-mono">{thermo.pBackflowLossKw.toFixed(2)} kW</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-rose-500 shrink-0" />
            <span className="text-slate-700">
              Rugi Mekanis/Gesek: <strong className="font-mono">{thermo.pMechHeatLossKw.toFixed(2)} kW</strong>
            </span>
          </div>
        </div>
      </div>

      {/* P-V Indicator & T-s Diagrams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* P-V Diagram */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Diagram Indikator P–V</h3>
            <span className="text-[10px] font-mono text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
              Isochoric vs Isentropik
            </span>
          </div>
          <svg viewBox={`0 0 ${pvW} ${pvH}`} className="w-full h-auto bg-[#F8FAFC] border border-slate-200 rounded">
            {/* Grid */}
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <line
                key={f}
                x1={pvPad.l}
                y1={pvPad.t + pvPlotH * f}
                x2={pvW - pvPad.r}
                y2={pvPad.t + pvPlotH * f}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            ))}
            {/* Axes */}
            <line x1={pvPad.l} y1={pvPad.t} x2={pvPad.l} y2={pvH - pvPad.b} stroke="#0f172a" strokeWidth="1.4" />
            <line x1={pvPad.l} y1={pvH - pvPad.b} x2={pvW - pvPad.r} y2={pvH - pvPad.b} stroke="#0f172a" strokeWidth="1.4" />

            {/* Shaded Roots rectangular isentropic useful + backflow loss */}
            <rect
              x={pvX(0)}
              y={pvY(thermo.p2Kpa)}
              width={pvX(v1) - pvX(0)}
              height={Math.max(0, pvY(thermo.p1Kpa) - pvY(thermo.p2Kpa))}
              fill="#0284c7"
              fillOpacity="0.12"
            />
            {dP > 0 && <path d={backflowAreaPath} fill="#f59e0b" fillOpacity="0.34" />}

            {/* Curves */}
            <path d={isothCurvePath} fill="none" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="5 3" />
            <path d={isenCurvePath} fill="none" stroke="#0284c7" strokeWidth="2.4" />
            {/* Roots Rectangular Cycle */}
            <rect
              x={pvX(0)}
              y={pvY(thermo.p2Kpa)}
              width={pvX(v1) - pvX(0)}
              height={Math.max(1, pvY(thermo.p1Kpa) - pvY(thermo.p2Kpa))}
              fill="none"
              stroke="#dc2626"
              strokeWidth="2"
            />

            {/* State Points */}
            <circle cx={pvX(v1)} cy={pvY(thermo.p1Kpa)} r="4" fill="#0f172a" />
            <text x={pvX(v1) + 6} y={pvY(thermo.p1Kpa) + 4} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#0f172a">
              1
            </text>
            <circle cx={pvX(v2Isen)} cy={pvY(thermo.p2Kpa)} r="4" fill="#0284c7" />
            <text x={pvX(v2Isen) - 14} y={pvY(thermo.p2Kpa) - 6} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#0284c7">
              2s
            </text>
            <circle cx={pvX(v1)} cy={pvY(thermo.p2Kpa)} r="4" fill="#dc2626" />
            <text x={pvX(v1) - 10} y={pvY(thermo.p2Kpa) - 6} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#dc2626">
              2R
            </text>

            {/* Labels */}
            <text x="12" y={pvPad.t + 12} fontSize="10" fontFamily="monospace" fill="#475569">
              {pMaxPlot.toFixed(0)}
            </text>
            <text x="12" y={pvY(thermo.p1Kpa) + 3} fontSize="10" fontFamily="monospace" fill="#475569">
              {thermo.p1Kpa.toFixed(0)}
            </text>
            <text x="12" y={pvH - pvPad.b + 3} fontSize="10" fontFamily="monospace" fill="#475569">
              0
            </text>
            <text x={pvW / 2 + 12} y={pvH - 10} textAnchor="middle" fontSize="10" fontFamily="sans-serif" fontWeight="600" fill="#334155">
              Volume Normalisasi (V / V₁)
            </text>
            <text x="16" y={pvH / 2} transform={`rotate(-90 16 ${pvH / 2})`} textAnchor="middle" fontSize="10" fontFamily="sans-serif" fontWeight="600" fill="#334155">
              Tekanan Absolut [kPa]
            </text>
          </svg>
          <div className="flex flex-wrap gap-3 text-[10px] font-mono text-slate-600">
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-600 inline-block" /> Roots Isochoric</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-sky-600 inline-block" /> Isentropik (PV¹·⁴)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Isotermal (PV)</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-amber-400/70 inline-block rounded-xs" /> Area Backflow Loss</span>
          </div>
        </div>

        {/* T-s Diagram */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Diagram T–s (Suhu vs Entropi)</h3>
            <span className="text-[10px] font-mono text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
              Irreversibilitas Δs &gt; 0
            </span>
          </div>
          <svg viewBox={`0 0 ${tsW} ${tsH}`} className="w-full h-auto bg-[#F8FAFC] border border-slate-200 rounded">
            {/* Grid */}
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <line
                key={f}
                x1={tsPad.l}
                y1={tsPad.t + tsPlotH * f}
                x2={tsW - tsPad.r}
                y2={tsPad.t + tsPlotH * f}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            ))}
            {/* Axes */}
            <line x1={tsPad.l} y1={tsPad.t} x2={tsPad.l} y2={tsH - tsPad.b} stroke="#0f172a" strokeWidth="1.4" />
            <line x1={tsPad.l} y1={tsH - tsPad.b} x2={tsW - tsPad.r} y2={tsH - tsPad.b} stroke="#0f172a" strokeWidth="1.4" />

            {/* Isobars P1 and P2 */}
            <path d={isobarP1} fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
            <path d={isobarP2} fill="none" stroke="#64748b" strokeWidth="1.6" strokeDasharray="4 3" />

            {/* Ideal Vertical Isentropic 1 -> 2s */}
            <line
              x1={tsX(0)}
              y1={tsY(thermo.t1C)}
              x2={tsX(0)}
              y2={tsY(thermo.t2sC)}
              stroke="#0284c7"
              strokeWidth="2.4"
            />
            {/* Actual Irreversible Path 1 -> 2act */}
            <line
              x1={tsX(0)}
              y1={tsY(thermo.t1C)}
              x2={tsX(thermo.deltaSKjKgK)}
              y2={tsY(thermo.t2ActC)}
              stroke="#dc2626"
              strokeWidth="2.2"
            />

            {/* State Points */}
            <circle cx={tsX(0)} cy={tsY(thermo.t1C)} r="4" fill="#0f172a" />
            <text x={tsX(0) - 18} y={tsY(thermo.t1C) + 12} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#0f172a">
              1
            </text>
            <circle cx={tsX(0)} cy={tsY(thermo.t2sC)} r="4" fill="#0284c7" />
            <text x={tsX(0) - 22} y={tsY(thermo.t2sC) - 6} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#0284c7">
              2s
            </text>
            <circle cx={tsX(thermo.deltaSKjKgK)} cy={tsY(thermo.t2ActC)} r="4.5" fill="#dc2626" />
            <text x={tsX(thermo.deltaSKjKgK) + 7} y={tsY(thermo.t2ActC) + 4} fontSize="10" fontFamily="monospace" fontWeight="700" fill="#dc2626">
              2 ({thermo.t2ActC.toFixed(0)}°C)
            </text>

            {/* Labels */}
            <text x="12" y={tsPad.t + 12} fontSize="10" fontFamily="monospace" fill="#475569">
              {tMaxPlot.toFixed(0)}°
            </text>
            <text x="12" y={tsH - tsPad.b + 3} fontSize="10" fontFamily="monospace" fill="#475569">
              {tMinPlot.toFixed(0)}°
            </text>
            <text x={tsX(0)} y={tsH - tsPad.b + 14} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#475569">
              0
            </text>
            <text x={tsX(thermo.deltaSKjKgK)} y={tsH - tsPad.b + 14} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#dc2626">
              +{thermo.deltaSKjKgK.toFixed(3)}
            </text>
            <text x={tsW / 2 + 12} y={tsH - 8} textAnchor="middle" fontSize="10" fontFamily="sans-serif" fontWeight="600" fill="#334155">
              Perubahan Entropi Δs [kJ/(kg·K)]
            </text>
            <text x="16" y={tsH / 2} transform={`rotate(-90 16 ${tsH / 2})`} textAnchor="middle" fontSize="10" fontFamily="sans-serif" fontWeight="600" fill="#334155">
              Suhu [°C]
            </text>
          </svg>
          <div className="flex flex-wrap gap-3 text-[10px] font-mono text-slate-600">
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-sky-600 inline-block" /> 1→2s Isentropik (Δs = 0)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-600 inline-block" /> 1→2 Aktual (Δs &gt; 0)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-slate-500 inline-block" /> Garis Isobar P₁ / P₂</span>
          </div>
        </div>
      </div>

      {/* ΔP Sensitivity Curves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Kurva Suhu Discharge vs ΔP</h3>
          <svg viewBox={`0 0 ${swW} ${swH}`} className="w-full h-auto bg-[#F8FAFC] border border-slate-200 rounded">
            {/* Warning & Critical horizontal limit lines */}
            <line x1={swPad.l} y1={swYT(95)} x2={swW - swPad.r} y2={swYT(95)} stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1.2" />
            <text x={swW - swPad.r - 4} y={swYT(95) - 3} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#b45309">
              95 °C Waspada
            </text>
            <line x1={swPad.l} y1={swYT(120)} x2={swW - swPad.r} y2={swYT(120)} stroke="#dc2626" strokeDasharray="4 3" strokeWidth="1.2" />
            <text x={swW - swPad.r - 4} y={swYT(120) - 3} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#dc2626">
              120 °C Kritis
            </text>

            {/* Axes */}
            <line x1={swPad.l} y1={swPad.t} x2={swPad.l} y2={swH - swPad.b} stroke="#0f172a" strokeWidth="1.2" />
            <line x1={swPad.l} y1={swH - swPad.b} x2={swW - swPad.r} y2={swH - swPad.b} stroke="#0f172a" strokeWidth="1.2" />

            <path d={lineTIsen} fill="none" stroke="#0284c7" strokeWidth="2" />
            <path d={lineTAct} fill="none" stroke="#dc2626" strokeWidth="2.4" />

            {/* Current operating marker */}
            <line x1={swX(dP)} y1={swPad.t} x2={swX(dP)} y2={swH - swPad.b} stroke="#0f172a" strokeDasharray="2 3" strokeWidth="1" />
            <circle cx={swX(dP)} cy={swYT(thermo.t2ActC)} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />

            <text x="10" y={swPad.t + 10} fontSize="9.5" fontFamily="monospace" fill="#475569">{swMaxT.toFixed(0)}°</text>
            <text x="10" y={swH - swPad.b + 3} fontSize="9.5" fontFamily="monospace" fill="#475569">0°</text>
            <text x={swW / 2 + 12} y={swH - 8} textAnchor="middle" fontSize="10" fontFamily="sans-serif" fontWeight="600" fill="#334155">
              Tekanan ΔP [kPa] (Aktif: {dP} kPa)
            </text>
          </svg>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Daya Poros, Isentropik & Destruksi Eksergi</h3>
          <svg viewBox={`0 0 ${swW} ${swH}`} className="w-full h-auto bg-[#F8FAFC] border border-slate-200 rounded">
            <line x1={swPad.l} y1={swPad.t} x2={swPad.l} y2={swH - swPad.b} stroke="#0f172a" strokeWidth="1.2" />
            <line x1={swPad.l} y1={swH - swPad.b} x2={swW - swPad.r} y2={swH - swPad.b} stroke="#0f172a" strokeWidth="1.2" />

            <path d={linePShaft} fill="none" stroke="#0f172a" strokeWidth="2.4" />
            <path d={linePIsen} fill="none" stroke="#0284c7" strokeWidth="2" />
            <path d={lineExergy} fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="5 3" />

            <line x1={swX(dP)} y1={swPad.t} x2={swX(dP)} y2={swH - swPad.b} stroke="#0f172a" strokeDasharray="2 3" strokeWidth="1" />
            <circle cx={swX(dP)} cy={swYK(thermo.pShaftKw)} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="1.5" />

            <text x="10" y={swPad.t + 10} fontSize="9.5" fontFamily="monospace" fill="#475569">{swMaxKw.toFixed(1)}</text>
            <text x="10" y={swH - swPad.b + 3} fontSize="9.5" fontFamily="monospace" fill="#475569">0 kW</text>
            <text x={swW / 2 + 12} y={swH - 8} textAnchor="middle" fontSize="10" fontFamily="sans-serif" fontWeight="600" fill="#334155">
              Tekanan ΔP [kPa] · Poros / Isen / Rugi Eksergi
            </text>
          </svg>
        </div>
      </div>

      {/* State Points Table + Export */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            Tabel Titik Keadaan Termodinamika ({dnLabel})
          </h3>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV Sweep ΔP
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-3.5 py-2.5 text-left">Titik Keadaan</th>
                <th className="px-3 py-2.5 text-right">P [kPa abs]</th>
                <th className="px-3 py-2.5 text-right">T [°C]</th>
                <th className="px-3 py-2.5 text-right">T [K]</th>
                <th className="px-3 py-2.5 text-right">ρ [kg/m³]</th>
                <th className="px-3 py-2.5 text-right">Q [m³/min]</th>
                <th className="px-3 py-2.5 text-right">h [kJ/kg]</th>
                <th className="px-3 py-2.5 text-right">Δs [kJ/kg·K]</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
              {thermo.states.map((st) => (
                <tr key={st.label} className="hover:bg-slate-50">
                  <td className="px-3.5 py-2.5 font-sans font-semibold text-slate-900 whitespace-nowrap">
                    {st.label}
                  </td>
                  <td className="px-3 py-2.5 text-right">{st.pKpaAbs.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-right">{st.tempC.toFixed(1)}</td>
                  <td className="px-3 py-2.5 text-right">{st.tempK.toFixed(1)}</td>
                  <td className="px-3 py-2.5 text-right">{st.densityKgM3.toFixed(3)}</td>
                  <td className="px-3 py-2.5 text-right">{st.flowM3Min.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-right">{st.enthalpyKjKg.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-right">{st.entropyKjKgK.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5 MathJax Thermodynamic Equation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {thermoEquations.map((eq) => (
          <div
            key={eq.no}
            className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 min-w-0"
          >
            <div>
              <div className="text-[10px] font-mono font-semibold text-amber-700">
                TERMO {eq.no}
              </div>
              <h3 className="text-xs sm:text-[13px] font-bold text-slate-900">
                {eq.title}
              </h3>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-md px-2.5 py-2 text-[12.5px] text-slate-800 overflow-x-auto no-scrollbar">
              <MathFormula display tex={eq.symbolic} />
            </div>
            <div className="border-t border-slate-100 pt-2 text-[12px] text-slate-900 overflow-x-auto no-scrollbar">
              <MathFormula display tex={eq.substituted} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
