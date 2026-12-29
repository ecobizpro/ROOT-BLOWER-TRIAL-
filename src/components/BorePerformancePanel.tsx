import { useMemo, useState } from 'react';
import { Box, Download } from 'lucide-react';
import type { LobeType } from '../data/blowerPhysics';
import {
  BORE_CLASS_CATALOG,
  computeBorePoint,
  computeBoreSummary,
  computePackageDimensions,
  type BoreClassSpec,
} from '../data/boreCatalog';

interface BorePerformancePanelProps {
  lobeType: LobeType;
  selectedBoreMm: number;
  onSelectBoreMm: (boreMm: number) => void;
  onChangeLobe: (lobe: LobeType) => void;
  onApplyTo3D: (boreMm: number, rpm: number, pressureKpa: number) => void;
}

type DutyFilter = 'all' | 'light' | 'medium' | 'heavy';

function matchesDuty(spec: BoreClassSpec, filter: DutyFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'light') return spec.boreMm <= 65;
  if (filter === 'medium') return spec.boreMm >= 80 && spec.boreMm <= 150;
  return spec.boreMm >= 200;
}

export function BorePerformancePanel({
  lobeType,
  selectedBoreMm,
  onSelectBoreMm,
  onChangeLobe,
  onApplyTo3D,
}: BorePerformancePanelProps) {
  const [dutyFilter, setDutyFilter] = useState<DutyFilter>('all');

  const activeSpec = useMemo(
    () =>
      BORE_CLASS_CATALOG.find((s) => s.boreMm === selectedBoreMm) ??
      BORE_CLASS_CATALOG[5], // DN125 fallback
    [selectedBoreMm]
  );

  const [targetRpm, setTargetRpm] = useState<number>(activeSpec.rpmTiers[2]);
  const [targetPressureKpa, setTargetPressureKpa] = useState<number>(
    Math.min(50, activeSpec.maxPressureKpa)
  );

  const clampedRpm = Math.max(
    activeSpec.rpmMin,
    Math.min(activeSpec.rpmMax, targetRpm)
  );
  const clampedP = Math.max(
    0,
    Math.min(activeSpec.maxPressureKpa, targetPressureKpa)
  );

  const handlePickBore = (boreMm: number) => {
    const next = BORE_CLASS_CATALOG.find((s) => s.boreMm === boreMm);
    onSelectBoreMm(boreMm);
    if (next) {
      setTargetRpm(next.rpmTiers[Math.min(2, next.rpmTiers.length - 1)]);
      setTargetPressureKpa((prev) => Math.min(prev, next.maxPressureKpa));
    }
  };

  const summaryRows = useMemo(
    () =>
      BORE_CLASS_CATALOG.filter((s) => matchesDuty(s, dutyFilter)).map((spec) =>
        computeBoreSummary(spec, lobeType)
      ),
    [dutyFilter, lobeType]
  );

  const activePoint = useMemo(
    () => computeBorePoint(activeSpec, lobeType, clampedRpm, clampedP),
    [activeSpec, lobeType, clampedRpm, clampedP]
  );

  const activePkg = useMemo(
    () => computePackageDimensions(activeSpec, activePoint.motorKw),
    [activeSpec, activePoint.motorKw]
  );

  // Matrix rows (RPM tiers × 0..maxPressureKpa)
  const matrixRows = useMemo(
    () =>
      activeSpec.rpmTiers.map((rpm) => ({
        rpm,
        cells: activeSpec.pressureStepsKpa.map((p) =>
          computeBorePoint(activeSpec, lobeType, rpm, p)
        ),
      })),
    [activeSpec, lobeType]
  );

  // SVG Performance Curves (Qs & Shaft Power vs 0..maxPressureKpa)
  const chartGeom = useMemo(() => {
    const w = 640;
    const h = 230;
    const padL = 48;
    const padR = 48;
    const padT = 18;
    const padB = 34;
    const maxP = activeSpec.maxPressureKpa;

    const maxQ =
      computeBorePoint(activeSpec, lobeType, activeSpec.rpmMax, 0).qsM3Min * 1.08;
    const maxKw =
      computeBorePoint(activeSpec, lobeType, activeSpec.rpmMax, maxP).shaftPowerKw *
      1.12;

    const xForP = (p: number) => padL + (p / maxP) * (w - padL - padR);
    const yForQ = (q: number) =>
      padT + (1 - q / Math.max(0.5, maxQ)) * (h - padT - padB);
    const yForKw = (kw: number) =>
      padT + (1 - kw / Math.max(1, maxKw)) * (h - padT - padB);

    const buildLine = (rpm: number, kind: 'q' | 'kw') =>
      activeSpec.pressureStepsKpa
        .map((p, idx) => {
          const pt = computeBorePoint(activeSpec, lobeType, rpm, p);
          const x = xForP(p);
          const y = kind === 'q' ? yForQ(pt.qsM3Min) : yForKw(pt.shaftPowerKw);
          return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      maxP,
      maxQ,
      maxKw,
      xForP,
      yForQ,
      yForKw,
      qMinCurve: buildLine(activeSpec.rpmMin, 'q'),
      qMidCurve: buildLine(activeSpec.rpmTiers[2], 'q'),
      qMaxCurve: buildLine(activeSpec.rpmMax, 'q'),
      kwCurveActive: buildLine(clampedRpm, 'kw'),
      qCurveActive: buildLine(clampedRpm, 'q'),
    };
  }, [activeSpec, lobeType, clampedRpm]);

  // Export CSV containing DN40–DN300 summary + selected bore matrix + dimensions
  const exportCsv = () => {
    const lines: string[] = [];
    lines.push(
      `Klasifikasi Performa & Dimensi Roots Blower (${lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'})`
    );
    lines.push(
      'Bore_mm,DN,Model,Flange,RPM_Min,RPM_Max,Qs_Min_m3min,Qs_Max_m3min,P_Max_kPa,Shaft_Min_kW,Shaft_Max_kW,Motor_Min_kW,Motor_Max_kW,Impeller_OD_mm,Impeller_Len_mm,Blower_LxWxH_mm,Skid_Profile,Skid_LxWxH_mm,Motor_Max_Frame'
    );
    BORE_CLASS_CATALOG.forEach((spec) => {
      const r = computeBoreSummary(spec, lobeType);
      lines.push(
        [
          spec.boreMm,
          spec.dnLabel,
          spec.modelCode,
          spec.flangeStd,
          spec.rpmMin,
          spec.rpmMax,
          r.qMinM3Min.toFixed(2),
          r.qMaxM3Min.toFixed(2),
          spec.maxPressureKpa,
          r.shaftMinKw.toFixed(2),
          r.shaftMaxKw.toFixed(2),
          r.motorMinKw,
          r.motorMaxKw,
          spec.mech.impellerOdMm,
          spec.mech.impellerLengthMm,
          `${spec.mech.blowerLengthMm}x${spec.mech.blowerWidthMm}x${spec.mech.blowerHeightMm}`,
          spec.mech.skidProfile,
          `${r.pkgAtMax.skidLengthMm}x${r.pkgAtMax.skidWidthMm}x${r.pkgAtMax.skidHeightMm}`,
          r.pkgAtMax.motor.frameSize,
        ].join(',')
      );
    });
    lines.push('');
    lines.push(`Detail Matriks ${activeSpec.dnLabel} (${activeSpec.modelCode})`);
    lines.push('RPM,Tekanan_kPa,Qs_m3min,Qs_CFM,Vol_Eff_pct,Shaft_kW,Motor_kW,Discharge_C');
    matrixRows.forEach((row) => {
      row.cells.forEach((c) => {
        lines.push(
          [
            c.rpm,
            c.pressureKpa,
            c.qsM3Min.toFixed(2),
            c.qsCfm.toFixed(0),
            c.volEffPct.toFixed(1),
            c.shaftPowerKw.toFixed(2),
            c.motorKw,
            c.dischargeTempC.toFixed(1),
          ].join(',')
        );
      });
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Klasifikasi_Roots_Blower_DN40_DN300_${lobeType}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Proportional 2D side-elevation schematic geometry (scaled to real millimeters against fixed reference box)
  const schematic = useMemo(() => {
    // Fixed max visual box represents ~ 4600 mm wide x 2900 mm high (sized around DN300)
    const svgW = 560;
    const svgH = 260;
    const marginX = 28;
    const floorY = 228;
    const pxPerMm = 0.098;

    const skidH = Math.max(10, activePkg.skidHeightMm * pxPerMm);
    const skidL = Math.max(76, activePkg.skidLengthMm * pxPerMm);
    const disL = Math.max(40, activePkg.dischargeSilencerLenMm * pxPerMm);
    const disOD = Math.max(14, activePkg.dischargeSilencerOdMm * pxPerMm);
    const blowW = Math.max(26, activePkg.blowerWidthMm * pxPerMm);
    const blowH = Math.max(28, activePkg.blowerHeightMm * pxPerMm);
    const impR = Math.max(7, (activePkg.impellerOdMm * pxPerMm) / 2);
    const inOD = Math.max(16, activePkg.intakeSilencerOdMm * pxPerMm);
    const inH = Math.max(36, activePkg.intakeSilencerHeightMm * pxPerMm);
    const mtrW = Math.max(24, activePkg.motor.lengthMm * pxPerMm * 0.65);
    const mtrH = Math.max(20, activePkg.motor.heightMm * pxPerMm);

    const totalDrawW = skidL + disL + 26;
    const startX = Math.max(marginX, (svgW - totalDrawW) / 2);
    const skidX = startX;
    const skidY = floorY - skidH;

    // Blower sits left side of skid, motor sits right side of skid, discharge silencer extends left
    const blowX = skidX + 12;
    const blowY = skidY - blowH;
    const mtrX = skidX + skidL - mtrW - 12;
    const mtrY = skidY - mtrH;

    // Intake filter-silencer vertically above blower left flange
    const inX = blowX + blowW * 0.5 - inOD * 0.5;
    const inY = blowY - inH + 4;

    // Discharge silencer extends right of skid (consistent with user's side-outlet layout)
    const disX = skidX + skidL + 16;
    const disY = skidY - disOD - Math.max(6, blowH * 0.14);

    return {
      svgW,
      svgH,
      floorY,
      pxPerMm,
      skidX,
      skidY,
      skidL,
      skidH,
      blowX,
      blowY,
      blowW,
      blowH,
      impR,
      inX,
      inY,
      inOD,
      inH,
      mtrX,
      mtrY,
      mtrW,
      mtrH,
      disX,
      disY,
      disL,
      disOD,
      refBarPx: 1000 * pxPerMm,
    };
  }, [activePkg]);

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-8">
      <div className="max-w-[1400px] mx-auto space-y-5 sm:space-y-6">
        {/* Page Header */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-amber-700 tracking-wide mb-1.5">
              Klasifikasi Lengkap Bore Diameter 40 mm – 300 mm · JIS 10K · IEC 60034
            </p>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Performa & Dimensi Roots Blower DN40 s/d DN300
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Klasifikasi RPM, kapasitas Qs, tekanan 0 – max kPa, daya shaft, daya elektromotor, serta penyesuaian dimensi body blower (impeller), motor, skid, dan seluruh aksesoris.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1 p-0.5 bg-white border border-slate-200 rounded-md">
              <button
                type="button"
                onClick={() => onChangeLobe('3lobes')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lobeType === '3lobes'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                3-Lobe
              </button>
              <button
                type="button"
                onClick={() => onChangeLobe('bilobes')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lobeType === 'bilobes'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bi-Lobe
              </button>
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 rounded-md whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV
            </button>

            <button
              type="button"
              onClick={() => onApplyTo3D(activeSpec.boreMm, clampedRpm, Math.max(10, clampedP))}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5 text-amber-400" />
              Terapkan {activeSpec.dnLabel} ke 3D
            </button>
          </div>
        </div>

        {/* Master Summary Table DN40–DN300 */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Tabel Klasifikasi Utama (Ø40 mm – Ø300 mm)
              </h2>
              <p className="text-xs text-slate-500">
                Klik baris bore diameter untuk melihat kurva performa, tabel RPM × tekanan, serta dimensi lengkap paket.
              </p>
            </div>

            <div className="flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar p-0.5 bg-[#F8FAFC] border border-slate-200 rounded-md">
              {(
                [
                  { id: 'all', label: 'Semua (40–300)' },
                  { id: 'light', label: 'Ringan (40–65)' },
                  { id: 'medium', label: 'Menengah (80–150)' },
                  { id: 'heavy', label: 'Berat (200–300)' },
                ] as { id: DutyFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDutyFilter(f.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                    dutyFilter === f.id
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-600 bg-[#F8FAFC]">
                  <th className="py-2.5 px-4">Bore / Model</th>
                  <th className="py-2.5 px-3">Kelas Aplikasi</th>
                  <th className="py-2.5 px-3">Rentang RPM</th>
                  <th className="py-2.5 px-3">Kapasitas Qs (m³/min)</th>
                  <th className="py-2.5 px-3">Tekanan (kPa)</th>
                  <th className="py-2.5 px-3">Daya Shaft (kW)</th>
                  <th className="py-2.5 px-3">Electromotor (kW)</th>
                  <th className="py-2.5 px-3">Body Blower / Impeller</th>
                  <th className="py-2.5 px-4">Skid Frame (mm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {summaryRows.map((row) => {
                  const isSelected = row.spec.boreMm === activeSpec.boreMm;
                  return (
                    <tr
                      key={row.spec.boreMm}
                      onClick={() => handlePickBore(row.spec.boreMm)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-amber-50/80 ring-1 ring-inset ring-amber-300'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          Ø{row.spec.boreMm} mm ({row.spec.dnLabel})
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {row.spec.modelCode} · {row.spec.inchLabel}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                        {row.spec.dutyClass}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                        {row.spec.rpmMin} – {row.spec.rpmMax}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-blue-700 whitespace-nowrap">
                        {row.qMinM3Min.toFixed(2)} – {row.qMaxM3Min.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                        0 – {row.spec.maxPressureKpa} max
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                        {row.shaftMinKw.toFixed(2)} – {row.shaftMaxKw.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {row.motorMinKw} – {row.motorMaxKw} kW
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        {row.spec.mech.blowerLengthMm}×{row.spec.mech.blowerWidthMm}×{row.spec.mech.blowerHeightMm}
                        <span className="block text-slate-500">
                          Impeller Ø{row.spec.mech.impellerOdMm}×{row.spec.mech.impellerLengthMm}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        {row.spec.mech.skidProfile}
                        <span className="block text-slate-500">
                          {row.pkgAtMax.skidLengthMm}×{row.pkgAtMax.skidWidthMm}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Bore Quick Selector Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {BORE_CLASS_CATALOG.map((spec) => {
            const active = spec.boreMm === activeSpec.boreMm;
            return (
              <button
                key={spec.boreMm}
                type="button"
                onClick={() => handlePickBore(spec.boreMm)}
                className={`px-3 py-2 text-xs font-mono font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400'
                }`}
              >
                Ø{spec.boreMm} mm
              </button>
            );
          })}
        </div>

        {/* Interactive Operating Point Controls + 4 KPIs */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Detail {activeSpec.dnLabel} ({activeSpec.modelCode} · Ø{activeSpec.boreMm} mm / {activeSpec.inchLabel})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeSpec.flangeStd} · Aplikasi: {activeSpec.typicalApps}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full lg:w-[460px]">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Putaran Rotor (RPM)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {clampedRpm} RPM
                  </span>
                </div>
                <input
                  type="range"
                  min={activeSpec.rpmMin}
                  max={activeSpec.rpmMax}
                  step={20}
                  value={clampedRpm}
                  onChange={(e) => setTargetRpm(Number(e.target.value))}
                  className="w-full cad-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Tekanan Kerja (ΔP)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {clampedP} / {activeSpec.maxPressureKpa} kPa
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={activeSpec.maxPressureKpa}
                  step={5}
                  value={clampedP}
                  onChange={(e) => setTargetPressureKpa(Number(e.target.value))}
                  className="w-full cad-slider"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500 uppercase tracking-wider font-medium">
                Kapasitas Qs
              </div>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-slate-900">
                {activePoint.qsM3Min.toFixed(2)}
                <span className="text-xs font-normal text-slate-500 ml-1">m³/min</span>
              </div>
              <div className="text-[11px] font-mono text-blue-700 mt-0.5">
                {activePoint.qsCfm.toFixed(0)} CFM · ηv {activePoint.volEffPct.toFixed(1)}%
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500 uppercase tracking-wider font-medium">
                Tekanan & Suhu Keluar
              </div>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-slate-900">
                {activePoint.pressureKpa}
                <span className="text-xs font-normal text-slate-500 ml-1">kPa</span>
              </div>
              <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                T keluar ≈ {activePoint.dischargeTempC.toFixed(1)} °C
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500 uppercase tracking-wider font-medium">
                Daya Shaft
              </div>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-slate-900">
                {activePoint.shaftPowerKw.toFixed(2)}
                <span className="text-xs font-normal text-slate-500 ml-1">kW</span>
              </div>
              <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                Poros Ø{activePkg.shaftDiamMm} mm
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-amber-300 rounded-md p-3">
              <div className="text-[11px] text-amber-800 uppercase tracking-wider font-medium">
                Electromotor Rekomendasi
              </div>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-slate-900">
                {activePoint.motorKw}
                <span className="text-xs font-normal text-slate-500 ml-1">kW</span>
              </div>
              <div className="text-[11px] font-mono text-amber-700 mt-0.5">
                {activePkg.motor.frameSize} · 4-Pole TEFC
              </div>
            </div>
          </div>
        </div>

        {/* Coordinated Dimensions: Schematic + 4 Sub-Assembly Dimension Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
          {/* Scaled 2D Side Elevation Envelope Schematic */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Skema Proporsional Paket {activeSpec.dnLabel}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan skala nyata body blower, motor ({activePkg.motor.frameSize}), skid ({activePkg.skidProfile}), dan silencer.
              </p>
            </div>

            <div className="my-3 overflow-x-auto">
              <svg
                viewBox={`0 0 ${schematic.svgW} ${schematic.svgH}`}
                className="w-full min-w-[320px] h-auto bg-[#F8FAFC] rounded border border-slate-200"
              >
                {/* Floor line */}
                <line
                  x1="12"
                  y1={schematic.floorY}
                  x2={schematic.svgW - 12}
                  y2={schematic.floorY}
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                />

                {/* Scale Reference Bar (1000 mm) */}
                <g>
                  <line
                    x1="20"
                    y1="20"
                    x2={20 + schematic.refBarPx}
                    y2="20"
                    stroke="#0f172a"
                    strokeWidth="1.6"
                  />
                  <line x1="20" y1="16" x2="20" y2="24" stroke="#0f172a" strokeWidth="1.4" />
                  <line
                    x1={20 + schematic.refBarPx}
                    y1="16"
                    x2={20 + schematic.refBarPx}
                    y2="24"
                    stroke="#0f172a"
                    strokeWidth="1.4"
                  />
                  <text
                    x={20 + schematic.refBarPx + 6}
                    y="23"
                    fontFamily="monospace"
                    fontSize="10"
                    fill="#334155"
                  >
                    Skala 1000 mm
                  </text>
                </g>

                {/* Skid Base Frame */}
                <rect
                  x={schematic.skidX}
                  y={schematic.skidY}
                  width={schematic.skidL}
                  height={schematic.skidH}
                  fill="#475569"
                  stroke="#0f172a"
                  strokeWidth="1.2"
                />

                {/* Intake Filter-Silencer (Vertical on Blower) */}
                <rect
                  x={schematic.inX}
                  y={schematic.inY}
                  width={schematic.inOD}
                  height={schematic.inH}
                  rx="2"
                  fill="#e2e8f0"
                  stroke="#334155"
                  strokeWidth="1.2"
                />
                <rect
                  x={schematic.inX - 2}
                  y={schematic.inY}
                  width={schematic.inOD + 4}
                  height="6"
                  fill="#94a3b8"
                  stroke="#334155"
                  strokeWidth="1"
                />

                {/* Bare-Shaft Blower Body */}
                <rect
                  x={schematic.blowX}
                  y={schematic.blowY}
                  width={schematic.blowW}
                  height={schematic.blowH}
                  rx="3"
                  fill="#2563eb"
                  fillOpacity="0.18"
                  stroke="#1d4ed8"
                  strokeWidth="1.5"
                />
                {/* Impeller Circle Inside */}
                <circle
                  cx={schematic.blowX + schematic.blowW / 2}
                  cy={schematic.blowY + schematic.blowH / 2}
                  r={schematic.impR}
                  fill="none"
                  stroke="#1d4ed8"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />

                {/* Electromotor Body */}
                <rect
                  x={schematic.mtrX}
                  y={schematic.mtrY}
                  width={schematic.mtrW}
                  height={schematic.mtrH}
                  rx="3"
                  fill="#f59e0b"
                  fillOpacity="0.22"
                  stroke="#b45309"
                  strokeWidth="1.5"
                />

                {/* V-Belt Guard hint line between Blower and Motor */}
                <line
                  x1={schematic.blowX + schematic.blowW}
                  y1={schematic.blowY + schematic.blowH * 0.6}
                  x2={schematic.mtrX}
                  y2={schematic.mtrY + schematic.mtrH * 0.6}
                  stroke="#334155"
                  strokeWidth="1.4"
                  strokeDasharray="3 2"
                />

                {/* Discharge Pipe + Silencer */}
                <line
                  x1={schematic.blowX + schematic.blowW}
                  y1={schematic.disY + schematic.disOD / 2}
                  x2={schematic.disX}
                  y2={schematic.disY + schematic.disOD / 2}
                  stroke="#334155"
                  strokeWidth="3"
                />
                <rect
                  x={schematic.disX}
                  y={schematic.disY}
                  width={schematic.disL}
                  height={schematic.disOD}
                  rx="3"
                  fill="#cbd5e1"
                  stroke="#334155"
                  strokeWidth="1.3"
                />

                {/* Bottom Total Dimension Caption */}
                <text
                  x={schematic.svgW / 2}
                  y={schematic.svgH - 10}
                  textAnchor="middle"
                  fontFamily="monospace"
                  fontSize="10.5"
                  fontWeight="600"
                  fill="#0f172a"
                >
                  Total Paket ≈ {activePkg.totalLengthMm} (P) × {activePkg.totalWidthMm} (L) × {activePkg.totalHeightMm} (T) mm · ~{activePkg.totalWeightKg} kg
                </text>
              </svg>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-blue-200 border border-blue-700 inline-block" />
                Blower & Impeller
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-amber-200 border border-amber-700 inline-block" />
                Motor ({activePkg.motor.frameSize})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-slate-600 inline-block" />
                Skid ({activePkg.skidProfile})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-slate-300 border border-slate-600 inline-block" />
                Silencer
              </span>
            </div>
          </div>

          {/* 4 Dimensional Specification Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Blower Body & Impeller */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                1. Body Blower & Impeller (Bare-Shaft)
              </div>
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Dimensi Body (P×L×T)</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {activePkg.blowerLengthMm}×{activePkg.blowerWidthMm}×{activePkg.blowerHeightMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Impeller / Rotor (Ø × P)</dt>
                  <dd className="font-mono font-semibold text-blue-700">
                    Ø{activePkg.impellerOdMm} × {activePkg.impellerLengthMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Jarak Sumbu Poros</dt>
                  <dd className="font-mono text-slate-800">{activePkg.centerDistMm} mm</dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Poros Input / Berat</dt>
                  <dd className="font-mono text-slate-800">
                    Ø{activePkg.shaftDiamMm} mm · {activePkg.blowerWeightKg} kg
                  </dd>
                </div>
              </dl>
            </div>

            {/* 2. Electromotor Body */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                2. Body Electromotor ({activePoint.motorKw} kW)
              </div>
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Frame Standar</dt>
                  <dd className="font-mono font-semibold text-amber-700">
                    {activePkg.motor.frameSize}
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Dimensi Body (P×L×T)</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {activePkg.motor.lengthMm}×{activePkg.motor.widthMm}×{activePkg.motor.heightMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Diameter Poros Motor</dt>
                  <dd className="font-mono text-slate-800">Ø{activePkg.motor.shaftDiamMm} mm</dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Berat Motor (est.)</dt>
                  <dd className="font-mono text-slate-800">{activePkg.motor.weightKg} kg</dd>
                </div>
              </dl>
            </div>

            {/* 3. Skid Base Frame */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                3. Skid Base Frame & Total Paket
              </div>
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Profil Rangka Baja</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {activePkg.skidProfile} (SS400)
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Ukuran Skid (P×L×T)</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {activePkg.skidLengthMm}×{activePkg.skidWidthMm}×{activePkg.skidHeightMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Footprint Paket Total</dt>
                  <dd className="font-mono text-slate-800">
                    {activePkg.totalLengthMm}×{activePkg.totalWidthMm}×{activePkg.totalHeightMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Berat Skid / Total</dt>
                  <dd className="font-mono text-slate-800">
                    {activePkg.skidWeightKg} / {activePkg.totalWeightKg} kg
                  </dd>
                </div>
              </dl>
            </div>

            {/* 4. All Skid Accessories */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-2">
                4. Dimensi Semua Aksesoris
              </div>
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Intake Silencer</dt>
                  <dd className="font-mono text-slate-900 text-right">
                    Ø{activePkg.intakeSilencerOdMm} × {activePkg.intakeSilencerHeightMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Discharge Silencer</dt>
                  <dd className="font-mono text-slate-900 text-right">
                    Ø{activePkg.dischargeSilencerOdMm} × {activePkg.dischargeSilencerLenMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">V-Belt / Pulley</dt>
                  <dd className="font-mono text-slate-800 text-right">
                    {activePkg.beltDriveSpec}
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">Flex Joint / Check</dt>
                  <dd className="font-mono text-slate-800 text-right">
                    {activeSpec.dnLabel} · {activeSpec.mech.flexibleJointLenMm}/{activeSpec.mech.checkValveFaceMm} mm
                  </dd>
                </div>
                <div className="py-1.5 flex justify-between gap-2">
                  <dt className="text-slate-500">PRV / Pressure Gauge</dt>
                  <dd className="font-mono text-slate-800 text-right">
                    {activePkg.safetyValveSpec} · {activePkg.gaugeSpec}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Performance Curve Chart */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Kurva Kapasitas Qs & Daya Shaft terhadap Tekanan (0 – {activeSpec.maxPressureKpa} kPa)
              </h3>
              <p className="text-xs text-slate-500">
                Model {activeSpec.modelCode} ({activeSpec.dnLabel}) · Titik aktif: {clampedRpm} RPM @ {clampedP} kPa
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono">
              <span className="flex items-center gap-1.5 text-blue-700">
                <span className="w-3 h-0.5 bg-blue-600 inline-block" />
                Qs @ {clampedRpm} RPM
              </span>
              <span className="flex items-center gap-1.5 text-amber-700">
                <span className="w-3 h-0.5 bg-amber-500 inline-block" />
                Shaft kW @ {clampedRpm} RPM
              </span>
              <span className="flex items-center gap-1.5 text-slate-500">
                <span className="w-3 border-t border-dashed border-slate-400 inline-block" />
                Batas Min/Max RPM
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${chartGeom.w} ${chartGeom.h}`}
            className="w-full h-56 sm:h-64 bg-[#F8FAFC] rounded border border-slate-200"
          >
            {/* Horizontal grid & dual Y-axes labels */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y =
                chartGeom.padT + t * (chartGeom.h - chartGeom.padT - chartGeom.padB);
              const qTick = chartGeom.maxQ * (1 - t);
              const kwTick = chartGeom.maxKw * (1 - t);
              return (
                <g key={t}>
                  <line
                    x1={chartGeom.padL}
                    y1={y}
                    x2={chartGeom.w - chartGeom.padR}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={chartGeom.padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontFamily="monospace"
                    fontSize="9.5"
                    fill="#2563eb"
                  >
                    {qTick.toFixed(qTick < 10 ? 1 : 0)}
                  </text>
                  <text
                    x={chartGeom.w - chartGeom.padR + 6}
                    y={y + 3}
                    textAnchor="start"
                    fontFamily="monospace"
                    fontSize="9.5"
                    fill="#b45309"
                  >
                    {kwTick.toFixed(kwTick < 10 ? 1 : 0)}
                  </text>
                </g>
              );
            })}

            {/* X-axis pressure ticks */}
            {activeSpec.pressureStepsKpa.map((p) => (
              <text
                key={p}
                x={chartGeom.xForP(p)}
                y={chartGeom.h - 12}
                textAnchor="middle"
                fontFamily="monospace"
                fontSize="10"
                fill={p === clampedP ? '#0f172a' : '#64748b'}
                fontWeight={p === clampedP ? '700' : '400'}
              >
                {p}
              </text>
            ))}

            {/* Envelope min/max Qs curves */}
            <path d={chartGeom.qMinCurve} fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
            <path d={chartGeom.qMaxCurve} fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />

            {/* Active RPM curves */}
            <path d={chartGeom.qCurveActive} fill="none" stroke="#2563eb" strokeWidth="2.4" />
            <path d={chartGeom.kwCurveActive} fill="none" stroke="#f59e0b" strokeWidth="2.4" />

            {/* Vertical marker & active dots */}
            <line
              x1={chartGeom.xForP(clampedP)}
              y1={chartGeom.padT}
              x2={chartGeom.xForP(clampedP)}
              y2={chartGeom.h - chartGeom.padB}
              stroke="#0f172a"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <circle
              cx={chartGeom.xForP(clampedP)}
              cy={chartGeom.yForQ(activePoint.qsM3Min)}
              r="4.5"
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <circle
              cx={chartGeom.xForP(clampedP)}
              cy={chartGeom.yForKw(activePoint.shaftPowerKw)}
              r="4.5"
              fill="#f59e0b"
              stroke="#ffffff"
              strokeWidth="1.5"
            />

            <text
              x={chartGeom.w / 2}
              y={chartGeom.h - 1}
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="9"
              fill="#64748b"
            >
              Tekanan Kerja ΔP (kPa) · Kiri: Qs [m³/min] · Kanan: Daya Shaft [kW]
            </text>
          </svg>
        </div>

        {/* Full Matrix Table: RPM × Pressure (0 to max kPa) */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Matriks Performa {activeSpec.dnLabel} ({activeSpec.modelCode}): RPM × Tekanan (0 – {activeSpec.maxPressureKpa} kPa)
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Format sel: Qs [m³/min] · Shaft / Motor [kW]
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-[11px] font-mono text-slate-600">
                  <th className="py-2.5 px-3.5 font-semibold sticky left-0 bg-[#F8FAFC] z-10 border-r border-slate-200">
                    RPM \ ΔP
                  </th>
                  {activeSpec.pressureStepsKpa.map((p) => (
                    <th key={p} className="py-2.5 px-2.5 text-center font-semibold whitespace-nowrap">
                      {p} kPa
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px] font-mono">
                {matrixRows.map((row) => (
                  <tr key={row.rpm} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3.5 font-bold text-slate-900 sticky left-0 bg-white border-r border-slate-200 whitespace-nowrap">
                      {row.rpm} RPM
                    </td>
                    {row.cells.map((cell) => {
                      const isClosest =
                        Math.abs(cell.rpm - clampedRpm) <= 80 &&
                        Math.abs(cell.pressureKpa - clampedP) <= 5;
                      return (
                        <td
                          key={cell.pressureKpa}
                          onClick={() => {
                            setTargetRpm(cell.rpm);
                            setTargetPressureKpa(cell.pressureKpa);
                          }}
                          className={`py-2 px-2 text-center cursor-pointer transition-colors whitespace-nowrap ${
                            isClosest ? 'bg-amber-50 ring-1 ring-inset ring-amber-400' : ''
                          }`}
                        >
                          <div className="font-semibold text-blue-700">
                            {cell.qsM3Min.toFixed(2)}
                          </div>
                          <div className="text-[10px] text-slate-600">
                            {cell.shaftPowerKw.toFixed(1)}/{cell.motorKw}kW
                          </div>
                        </td>
                      );
                    })}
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
