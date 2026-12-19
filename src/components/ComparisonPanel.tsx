import { useMemo } from 'react';
import {
  computeBlowerMetrics,
  type BlowerParams,
} from '../data/blowerPhysics';

interface ComparisonPanelProps {
  params: BlowerParams;
  onChangeParams: (patch: Partial<BlowerParams>) => void;
  onOpen3DCompare: () => void;
}

export function ComparisonPanel({
  params,
  onChangeParams,
  onOpen3DCompare,
}: ComparisonPanelProps) {
  const tri = useMemo(
    () =>
      computeBlowerMetrics(
        '3lobes',
        params.rpm,
        params.pressureKpa,
        params.vibrationMode
      ),
    [params.rpm, params.pressureKpa, params.vibrationMode]
  );

  const bi = useMemo(
    () =>
      computeBlowerMetrics(
        'bilobes',
        params.rpm,
        params.pressureKpa,
        params.vibrationMode
      ),
    [params.rpm, params.pressureKpa, params.vibrationMode]
  );

  const waveformPaths = useMemo(() => {
    const w = 600;
    const h = 180;
    const midY = 92;

    const buildWave = (pulses: number, ripplePct: number) => {
      const amp = (ripplePct / 45) * 62;
      const pts: string[] = [];
      for (let i = 0; i <= 120; i++) {
        const theta = (i / 120) * Math.PI * 2;
        const primary = Math.sin(theta * pulses);
        const harmonic2 = 0.28 * Math.sin(theta * pulses * 2 - 0.5);
        const y = midY - (primary + harmonic2) * amp * 0.78;
        const x = (i / 120) * w;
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

  const spectrumData = useMemo(() => {
    const w = 600;
    const h = 180;
    const maxHz = 250;

    const buildCurve = (bpfHz: number, baseAmp: number) => {
      const pts: string[] = [];
      for (let i = 0; i <= 125; i++) {
        const f = (i / 125) * maxHz;
        const p1x =
          18 * Math.exp(-Math.pow((f - tri.shaftFreqHz) / 4.5, 2));
        const pBpf = baseAmp * Math.exp(-Math.pow((f - bpfHz) / 5.5, 2));
        const y = h - 24 - Math.min(136, p1x + pBpf);
        const x = (f / maxHz) * w;
        pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
      }
      return pts.join(' ');
    };

    return {
      triPath: buildCurve(tri.pulsationFreqHz, tri.rmsVibrationMmS * 14),
      biPath: buildCurve(bi.pulsationFreqHz, bi.rmsVibrationMmS * 14),
      w,
      h,
      maxHz,
    };
  }, [tri, bi]);

  const rows: {
    metric: string;
    domain: string;
    triVal: string;
    biVal: string;
    winner: '3lobes' | 'bilobes' | 'tie';
  }[] = [
    {
      metric: 'Profil Rotor & Jumlah Pulsa',
      domain: 'SolidWorks CAD',
      triVal: '3 Lobe · 6 pulsa / putaran',
      biVal: '2 Lobe · 4 pulsa / putaran',
      winner: '3lobes',
    },
    {
      metric: 'Debit Udara Efektif (Q)',
      domain: 'ANSYS Fluent CFD',
      triVal: `${tri.effectiveFlowM3Min.toFixed(2)} m³/min (${tri.effectiveFlowCfm.toFixed(0)} CFM)`,
      biVal: `${bi.effectiveFlowM3Min.toFixed(2)} m³/min (${bi.effectiveFlowCfm.toFixed(0)} CFM)`,
      winner:
        tri.effectiveFlowM3Min >= bi.effectiveFlowM3Min ? '3lobes' : 'bilobes',
    },
    {
      metric: 'Efisiensi Volumetrik',
      domain: 'ANSYS Fluent CFD',
      triVal: `${tri.volumetricEfficiencyPct.toFixed(1)}%`,
      biVal: `${bi.volumetricEfficiencyPct.toFixed(1)}%`,
      winner: '3lobes',
    },
    {
      metric: 'Amplitudo Pulsasi Tekanan (ΔP Ripple)',
      domain: 'ANSYS Fluent CFD',
      triVal: `±${tri.pulsationRipplePct.toFixed(1)}% (${tri.pulsationFreqHz.toFixed(1)} Hz)`,
      biVal: `±${bi.pulsationRipplePct.toFixed(1)}% (${bi.pulsationFreqHz.toFixed(1)} Hz)`,
      winner: '3lobes',
    },
    {
      metric: 'Kebisingan dengan Intake & Discharge Silencer',
      domain: 'Akustik Silencer',
      triVal: `${tri.silencedNoiseDba.toFixed(1)} dBA (Redaman -${tri.silencerAttenuationDba.toFixed(1)} dBA)`,
      biVal: `${bi.silencedNoiseDba.toFixed(1)} dBA (Redaman -${bi.silencerAttenuationDba.toFixed(1)} dBA)`,
      winner: '3lobes',
    },
    {
      metric: 'Tegangan Puncak Von Mises (Rotor & Poros)',
      domain: 'ANSYS Mechanical FEA',
      triVal: `${tri.maxVonMisesMpa.toFixed(1)} MPa (SF ${tri.safetyFactor.toFixed(2)}x)`,
      biVal: `${bi.maxVonMisesMpa.toFixed(1)} MPa (SF ${bi.safetyFactor.toFixed(2)}x)`,
      winner: '3lobes',
    },
    {
      metric: 'Defleksi Maksimum Poros Bare-Shaft',
      domain: 'ANSYS Mechanical FEA',
      triVal: `${tri.shaftDeflectionMm.toFixed(3)} mm`,
      biVal: `${bi.shaftDeflectionMm.toFixed(3)} mm`,
      winner: '3lobes',
    },
    {
      metric: 'Kecepatan Vibrasi RMS (ISO 10816-3)',
      domain: 'ANSYS Modal & Harmonik',
      triVal: `${tri.rmsVibrationMmS.toFixed(2)} mm/s · ${tri.vibrationGrade}`,
      biVal: `${bi.rmsVibrationMmS.toFixed(2)} mm/s · ${bi.vibrationGrade}`,
      winner: '3lobes',
    },
    {
      metric: 'Daya Poros & Rekomendasi Electromotor',
      domain: 'Transmisi Daya',
      triVal: `${tri.shaftPowerKw.toFixed(2)} kW → Motor ${tri.motorRecommendedKw} kW`,
      biVal: `${bi.shaftPowerKw.toFixed(2)} kW → Motor ${bi.motorRecommendedKw} kW`,
      winner: tri.shaftPowerKw <= bi.shaftPowerKw ? '3lobes' : 'bilobes',
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-8">
      <div className="max-w-[1360px] mx-auto space-y-5 sm:space-y-6">
        {/* Header + Operating Point Sliders */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 pb-4 sm:pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-amber-700 tracking-wide mb-1.5">
              SolidWorks CAD · ANSYS Fluent CFD · ANSYS Mechanical FEA
            </p>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Komparasi Performa Roots Blower 3-Lobe vs Bi-Lobe
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-4 sm:gap-6 w-full lg:w-auto">
            <div className="w-full sm:w-52">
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

            <div className="w-full sm:w-52">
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

            <button
              type="button"
              onClick={onOpen3DCompare}
              className="w-full sm:w-auto px-4 py-2 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Lihat Bersebelahan di 3D
            </button>
          </div>
        </div>

        {/* Dual Engineering Waveform Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Gelombang Pulsasi Tekanan Keluaran (ANSYS Fluent CFD)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  1 Putaran Poros Penuh (360°) pada ΔP {params.pressureKpa} kPa
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono shrink-0">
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
              className="w-full h-44 bg-[#F8FAFC] rounded border border-slate-200"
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
              <path
                d={waveformPaths.biPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
              />
              <path
                d={waveformPaths.triPath}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.4"
              />
              <text
                x="10"
                y="18"
                fill="#64748b"
                fontFamily="monospace"
                fontSize="10"
              >
                +ΔP Peak (Backflow Surge)
              </text>
              <text
                x="10"
                y="168"
                fill="#64748b"
                fontFamily="monospace"
                fontSize="10"
              >
                0° — 180° — 360° Sudut Poros
              </text>
            </svg>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Spektrum Vibrasi Harmonik & Frekuensi Natural (ANSYS Mechanical)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Eksitasi 1X ({tri.shaftFreqHz.toFixed(1)} Hz) & Blade Passing Frequency vs Mode Skid
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono shrink-0">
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
              className="w-full h-44 bg-[#F8FAFC] rounded border border-slate-200"
            >
              {tri.naturalFreqsHz.map((fn, idx) => {
                const xPos = (fn / spectrumData.maxHz) * spectrumData.w;
                return (
                  <g key={fn}>
                    <line
                      x1={xPos}
                      y1="14"
                      x2={xPos}
                      y2={spectrumData.h - 24}
                      stroke="#cbd5e1"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                    <text
                      x={xPos + 4}
                      y="24"
                      fill="#475569"
                      fontFamily="monospace"
                      fontSize="9.5"
                    >
                      Mode {idx + 1} ({fn.toFixed(0)}Hz)
                    </text>
                  </g>
                );
              })}

              <path
                d={spectrumData.biPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
              />
              <path
                d={spectrumData.triPath}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.4"
              />
              <text
                x="10"
                y="170"
                fill="#64748b"
                fontFamily="monospace"
                fontSize="10"
              >
                0 Hz — 125 Hz — 250 Hz (BPF 3-Lobe: {tri.pulsationFreqHz.toFixed(1)} Hz · Bi-Lobe: {bi.pulsationFreqHz.toFixed(1)} Hz)
              </text>
            </svg>
          </div>
        </div>

        {/* Full Comparison Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 sm:px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Matriks Analisis Teknik 3-Lobe vs Bi-Lobe
            </h2>
            <span className="text-[11px] sm:text-xs font-mono text-slate-500">
              Skid Base Frame + Bare-Shaft + Electromotor + Intake & Discharge Silencer
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600 bg-[#F8FAFC]">
                  <th className="py-3 px-5 font-semibold">Parameter Evaluasi</th>
                  <th className="py-3 px-4 font-semibold">Domain CAE / CAD</th>
                  <th className="py-3 px-5 font-semibold text-blue-700">
                    3-Lobe (Tri-Rotor)
                  </th>
                  <th className="py-3 px-5 font-semibold text-amber-700">
                    Bi-Lobe (2-Rotor)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {rows.map((r) => (
                  <tr
                    key={r.metric}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-slate-900">
                      {r.metric}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {r.domain}
                    </td>
                    <td
                      className={`py-3 px-5 font-mono text-xs ${
                        r.winner === '3lobes'
                          ? 'text-slate-900 font-semibold'
                          : 'text-slate-600'
                      }`}
                    >
                      {r.triVal}
                    </td>
                    <td
                      className={`py-3 px-5 font-mono text-xs ${
                        r.winner === 'bilobes'
                          ? 'text-slate-900 font-semibold'
                          : 'text-slate-600'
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
