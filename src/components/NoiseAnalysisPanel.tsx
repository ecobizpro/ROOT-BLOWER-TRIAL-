import { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  computeAcousticAnalysis,
  type BlowerParams,
} from '../data/blowerPhysics';

interface NoiseAnalysisPanelProps {
  params: BlowerParams;
  onChangeParams: (patch: Partial<BlowerParams>) => void;
  onOpen3DAcoustic: () => void;
}

export function NoiseAnalysisPanel({
  params,
  onChangeParams,
  onOpen3DAcoustic,
}: NoiseAnalysisPanelProps) {
  const [distanceM, setDistanceM] = useState<number>(1);
  const [hasIntakeSilencer, setHasIntakeSilencer] = useState<boolean>(true);
  const [hasDischargeSilencer, setHasDischargeSilencer] = useState<boolean>(true);
  const [hasEnclosure, setHasEnclosure] = useState<boolean>(false);
  const [hoveredBandIdx, setHoveredBandIdx] = useState<number | null>(null);

  const acoustic = useMemo(
    () =>
      computeAcousticAnalysis(
        params.rpm,
        params.pressureKpa,
        distanceM,
        hasIntakeSilencer,
        hasDischargeSilencer,
        hasEnclosure
      ),
    [
      params.rpm,
      params.pressureKpa,
      distanceM,
      hasIntakeSilencer,
      hasDischargeSilencer,
      hasEnclosure,
    ]
  );

  const complianceTone = (status: string) => {
    if (status.startsWith('Aman')) return 'text-emerald-700';
    if (status.startsWith('Wajib')) return 'text-amber-700';
    return 'text-rose-700';
  };

  const specW = 640;
  const specH = 250;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const dbMin = 40;
  const dbMax = 115;

  const yForDb = (db: number) => {
    const clamped = Math.max(dbMin, Math.min(dbMax, db));
    return (
      padT +
      ((dbMax - clamped) / (dbMax - dbMin)) * (specH - padT - padB)
    );
  };

  const bareBiLinePath = useMemo(() => {
    const bw = (specW - padL - padR) / acoustic.bands.length;
    return acoustic.bands
      .map((b, i) => {
        const x = padL + i * bw + bw * 0.5;
        const y = yForDb(b.bareBiLobeDb);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [acoustic.bands]);

  const bareTriLinePath = useMemo(() => {
    const bw = (specW - padL - padR) / acoustic.bands.length;
    return acoustic.bands
      .map((b, i) => {
        const x = padL + i * bw + bw * 0.5;
        const y = yForDb(b.bare3LobeDb);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [acoustic.bands]);

  const distW = 540;
  const distH = 250;
  const dMin = 45;
  const dMax = 110;
  const yForDistDb = (db: number) => {
    const clamped = Math.max(dMin, Math.min(dMax, db));
    return padT + ((dMax - clamped) / (dMax - dMin)) * (distH - padT - padB);
  };
  const xForDist = (m: number) =>
    padL + ((m - 1) / 29) * (distW - padL - padR);

  const distPaths = useMemo(() => {
    const makePath = (pick: (p: typeof acoustic.distanceCurve[number]) => number) =>
      acoustic.distanceCurve
        .map((pt, i) => {
          const x = xForDist(pt.distanceM);
          const y = yForDistDb(pick(pt));
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    return {
      tri: makePath((p) => p.triDba),
      bi: makePath((p) => p.biDba),
      bareBi: makePath((p) => p.bareBiDba),
    };
  }, [acoustic.distanceCurve]);

  const hoveredBand =
    hoveredBandIdx !== null ? acoustic.bands[hoveredBandIdx] : null;

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-8">
      <div className="max-w-[1380px] mx-auto space-y-5 sm:space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 sm:gap-6 pb-4 sm:pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-amber-700 tracking-wide mb-1.5">
              Analisis Akustik · Spektrum Pita Oktaf 1/1 · Standar ISO 1999 & Permenaker 5/2018
            </p>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Analisis Tingkat Kebisingan Roots Blower 3-Lobe vs Bi-Lobe
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-4 sm:gap-5 w-full xl:w-auto">
            <div className="w-full sm:w-44">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600">Putaran</span>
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

            <div className="w-full sm:w-44">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600">Tekanan (ΔP)</span>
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

            <div>
              <div className="text-[11px] text-slate-600 mb-1">Jarak Ukur</div>
              <div className="inline-flex items-center gap-1 p-0.5 bg-white border border-slate-200 rounded-md">
                {[1, 3, 10, 15].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDistanceM(d)}
                    className={`px-2.5 py-1.5 sm:py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 ${
                      distanceM === d
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {d} m
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpen3DAcoustic}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Peta Radiasi 3D
            </button>
          </div>
        </div>

        {/* Silencer & Acoustic Enclosure Configuration Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 bg-white border border-slate-200 rounded-lg px-3.5 sm:px-5 py-3">
          <div className="flex flex-wrap items-center gap-3.5 sm:gap-6">
            <span className="text-xs font-semibold text-slate-700">
              Konfigurasi Peredam Suara:
            </span>
            <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hasIntakeSilencer}
                onChange={(e) => setHasIntakeSilencer(e.target.checked)}
                className="accent-amber-600"
              />
              Intake Filter-Silencer
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hasDischargeSilencer}
                onChange={(e) => setHasDischargeSilencer(e.target.checked)}
                className="accent-amber-600"
              />
              Discharge Reactive Silencer
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hasEnclosure}
                onChange={(e) => setHasEnclosure(e.target.checked)}
                className="accent-amber-600"
              />
              Acoustic Enclosure Hood (+16 dBA)
            </label>
          </div>

          <div className="text-xs font-mono text-slate-500">
            Referensi Jarak: {distanceM} m Free-Field Hemispherical
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-medium">
              3-Lobe Tingkat Kebisingan
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-3xl font-mono font-bold text-slate-900">
                {acoustic.total3LobeDba.toFixed(1)}
              </span>
              <span className="text-xs font-mono uppercase text-slate-500 ml-1.5">
                dBA
              </span>
            </div>
            <div className="mt-1.5 text-xs font-mono text-blue-700">
              Redaman: -{acoustic.attenuation3LobeDb.toFixed(1)} dB (Bare:{' '}
              {acoustic.bare3LobeDba.toFixed(1)} dBA)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-medium">
              Bi-Lobe Tingkat Kebisingan
            </div>
            <div className="mt-2 flex items-baseline">
              <span className="text-3xl font-mono font-bold text-slate-900">
                {acoustic.totalBiLobeDba.toFixed(1)}
              </span>
              <span className="text-xs font-mono uppercase text-slate-500 ml-1.5">
                dBA
              </span>
            </div>
            <div className="mt-1.5 text-xs font-mono text-amber-700">
              +{(acoustic.totalBiLobeDba - acoustic.total3LobeDba).toFixed(1)} dBA
              lebih bising dari 3-Lobe
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-medium">
              Frekuensi Tonal Utama (BPF)
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-mono font-bold text-slate-900">
                {acoustic.bpf3LobeHz.toFixed(0)}
              </span>
              <span className="text-xs font-mono text-slate-500">
                Hz (3L) / {acoustic.bpfBiLobeHz.toFixed(0)} Hz (2L)
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500">
              Dominan pada pita oktaf 125–250 Hz
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-medium">
              Kepatuhan K3 (Batas 85 dBA TWA)
            </div>
            <div
              className={`mt-2 text-lg font-semibold ${complianceTone(
                acoustic.compliance3Lobe
              )}`}
            >
              3-Lobe: {acoustic.compliance3Lobe}
            </div>
            <div className="mt-1.5 text-xs font-mono text-slate-600">
              Batas Paparan: {acoustic.oshaLimitHours3Lobe.toFixed(1)} jam/hari ·
              Bi-Lobe: {acoustic.oshaLimitHoursBiLobe.toFixed(1)} jam
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
          {/* Chart 1: Octave Band Spectrum */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Spektrum Kebisingan Pita Oktaf 1/1 (63 Hz – 8 kHz)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbandingan dBA terpasang silencer vs kondisi tanpa silencer (garis putus-putus)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
                <span className="flex items-center gap-1.5 text-blue-700">
                  <span className="w-2.5 h-2.5 bg-blue-600 inline-block rounded-xs" />
                  3-Lobe Aktif
                </span>
                <span className="flex items-center gap-1.5 text-amber-700">
                  <span className="w-2.5 h-2.5 bg-amber-500 inline-block rounded-xs" />
                  Bi-Lobe Aktif
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-3 border-t border-dashed border-slate-500 inline-block" />
                  Tanpa Silencer
                </span>
              </div>
            </div>

            <div className="relative">
              <svg
                viewBox={`0 0 ${specW} ${specH}`}
                className="w-full h-64 bg-[#F8FAFC] rounded border border-slate-200"
              >
                {[50, 65, 85, 100].map((db) => {
                  const y = yForDb(db);
                  const isLimit = db === 85;
                  return (
                    <g key={db}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={specW - padR}
                        y2={y}
                        stroke={isLimit ? '#dc2626' : '#e2e8f0'}
                        strokeDasharray={isLimit ? '5 4' : undefined}
                        strokeWidth={isLimit ? '1.2' : '1'}
                      />
                      <text
                        x={padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fontFamily="monospace"
                        fontSize="10"
                        fill={isLimit ? '#dc2626' : '#64748b'}
                      >
                        {db}
                      </text>
                    </g>
                  );
                })}

                <text
                  x={specW - padR - 4}
                  y={yForDb(85) - 5}
                  textAnchor="end"
                  fontFamily="monospace"
                  fontSize="9.5"
                  fill="#dc2626"
                >
                  Batas TWA 85 dBA
                </text>

                {acoustic.bands.map((b, i) => {
                  const bw = (specW - padL - padR) / acoustic.bands.length;
                  const gx = padL + i * bw;
                  const barW = Math.min(20, bw * 0.28);
                  const baseY = specH - padB;
                  const yTri = yForDb(b.silenced3LobeDb);
                  const yBi = yForDb(b.silencedBiLobeDb);

                  return (
                    <g
                      key={b.freqHz}
                      onMouseEnter={() => setHoveredBandIdx(i)}
                      onMouseLeave={() => setHoveredBandIdx(null)}
                      onClick={() =>
                        setHoveredBandIdx((prev) => (prev === i ? null : i))
                      }
                      className="cursor-pointer"
                    >
                      <rect
                        x={gx}
                        y={padT}
                        width={bw}
                        height={specH - padT - padB}
                        fill={hoveredBandIdx === i ? 'rgba(245,158,11,0.08)' : 'transparent'}
                      />
                      <rect
                        x={gx + bw * 0.5 - barW - 2}
                        y={yTri}
                        width={barW}
                        height={Math.max(2, baseY - yTri)}
                        fill="#2563eb"
                        rx="2"
                      />
                      <rect
                        x={gx + bw * 0.5 + 2}
                        y={yBi}
                        width={barW}
                        height={Math.max(2, baseY - yBi)}
                        fill="#f59e0b"
                        rx="2"
                      />
                      <text
                        x={gx + bw * 0.5}
                        y={specH - 12}
                        textAnchor="middle"
                        fontFamily="monospace"
                        fontSize="10"
                        fill="#475569"
                      >
                        {b.label}
                      </text>
                    </g>
                  );
                })}

                <path
                  d={bareTriLinePath}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="1.4"
                  strokeDasharray="3 3"
                  opacity="0.7"
                />
                <path
                  d={bareBiLinePath}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="1.6"
                  strokeDasharray="5 3"
                  opacity="0.85"
                />
              </svg>

              <div className="mt-2.5 flex flex-wrap items-center justify-between text-xs font-mono text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded px-3 py-2">
                {hoveredBand ? (
                  <>
                    <span className="text-slate-900 font-semibold">
                      Pita {hoveredBand.label}
                    </span>
                    <span>
                      3-Lobe: {hoveredBand.silenced3LobeDb.toFixed(1)} dBA (Bare:{' '}
                      {hoveredBand.bare3LobeDb.toFixed(1)})
                    </span>
                    <span>
                      Bi-Lobe: {hoveredBand.silencedBiLobeDb.toFixed(1)} dBA (Bare:{' '}
                      {hoveredBand.bareBiLobeDb.toFixed(1)})
                    </span>
                    <span className="text-blue-700 font-semibold">
                      Loss: -
                      {(
                        hoveredBand.intakeLossDb +
                        hoveredBand.dischargeLossDb +
                        hoveredBand.enclosureLossDb
                      ).toFixed(1)}{' '}
                      dB
                    </span>
                  </>
                ) : (
                  <span className="text-slate-500">
                    Sentuh atau arahkan kursor ke batang frekuensi untuk membaca detail redaman intake & discharge silencer.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Chart 2: Distance Decay Curve */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5">
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Propagasi Kebisingan Terhadap Jarak (1 m – 30 m)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Peluruhan medan bebas (-6 dB per penggandaan jarak)
              </p>
            </div>

            <svg
              viewBox={`0 0 ${distW} ${distH}`}
              className="w-full h-64 bg-[#F8FAFC] rounded border border-slate-200"
            >
              {[55, 70, 85, 100].map((db) => {
                const y = yForDistDb(db);
                const is85 = db === 85;
                const is70 = db === 70;
                return (
                  <g key={db}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={distW - padR}
                      y2={y}
                      stroke={is85 ? '#dc2626' : is70 ? '#059669' : '#e2e8f0'}
                      strokeDasharray={is85 || is70 ? '4 4' : undefined}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontFamily="monospace"
                      fontSize="10"
                      fill={is85 ? '#dc2626' : is70 ? '#059669' : '#64748b'}
                    >
                      {db}
                    </text>
                  </g>
                );
              })}

              <text
                x={distW - padR - 4}
                y={yForDistDb(85) - 5}
                textAnchor="end"
                fontFamily="monospace"
                fontSize="9"
                fill="#dc2626"
              >
                85 dBA Industri
              </text>
              <text
                x={distW - padR - 4}
                y={yForDistDb(70) - 5}
                textAnchor="end"
                fontFamily="monospace"
                fontSize="9"
                fill="#059669"
              >
                70 dBA Pemukiman
              </text>

              <line
                x1={xForDist(distanceM)}
                y1={padT}
                x2={xForDist(distanceM)}
                y2={distH - padB}
                stroke="#0f172a"
                strokeWidth="1.2"
                strokeDasharray="2 3"
              />

              <path
                d={distPaths.bareBi}
                fill="none"
                stroke="#d97706"
                strokeWidth="1.3"
                strokeDasharray="4 3"
                opacity="0.6"
              />
              <path
                d={distPaths.bi}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.2"
              />
              <path
                d={distPaths.tri}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.4"
              />

              {[1, 5, 10, 15, 20, 25, 30].map((m) => (
                <text
                  key={m}
                  x={xForDist(m)}
                  y={distH - 12}
                  textAnchor="middle"
                  fontFamily="monospace"
                  fontSize="10"
                  fill={m === distanceM ? '#0f172a' : '#64748b'}
                  fontWeight={m === distanceM ? '700' : '400'}
                >
                  {m}m
                </text>
              ))}
            </svg>

            <div className="mt-2.5 text-xs text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded px-3 py-2 font-mono">
              Radius aman 85 dBA: 3-Lobe ≈{' '}
              {Math.max(
                1,
                Math.pow(10, (acoustic.total3LobeDba - 85) / 20) * distanceM
              ).toFixed(1)}{' '}
              m · Bi-Lobe ≈{' '}
              {Math.max(
                1,
                Math.pow(10, (acoustic.totalBiLobeDba - 85) / 20) * distanceM
              ).toFixed(1)}{' '}
              m
            </div>
          </div>
        </div>

        {/* Component Source Breakdown Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Kontribusi Kebisingan per Komponen Skid (Jarak {distanceM} m)
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Penjumlahan Logaritmik dBA
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600 bg-[#F8FAFC]">
                  <th className="py-3 px-5 font-semibold">Sumber Kebisingan</th>
                  <th className="py-3 px-5 font-semibold text-blue-700">
                    3-Lobe (dBA)
                  </th>
                  <th className="py-3 px-5 font-semibold text-amber-700">
                    Bi-Lobe (dBA)
                  </th>
                  <th className="py-3 px-5 font-semibold">Keterangan Akustik</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {acoustic.sources.map((src) => (
                  <tr
                    key={src.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-slate-900">
                      {src.sourceName}
                    </td>
                    <td className="py-3 px-5 font-mono text-xs text-slate-900 font-semibold">
                      {src.triDba.toFixed(1)} dBA
                    </td>
                    <td className="py-3 px-5 font-mono text-xs text-slate-900 font-semibold">
                      {src.biDba.toFixed(1)} dBA
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600">
                      {src.notes}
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
