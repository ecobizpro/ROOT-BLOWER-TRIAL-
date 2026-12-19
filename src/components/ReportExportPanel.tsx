import { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Cog,
  FileDown,
  FileText,
  Flame,
  Gauge,
  HardDriveDownload,
  Layers,
  Loader2,
  Volume2,
  Wind,
  Zap,
} from 'lucide-react';
import {
  computeAcousticAnalysis,
  type ActiveTab,
  type LobeType,
} from '../data/blowerPhysics';
import {
  BORE_CLASS_CATALOG,
  computePackageDimensions,
  selectStandardMotorKw,
} from '../data/boreCatalog';
import type { CfdFeaResult } from '../data/cfdFeaPhysics';
import { computeElectricMotor } from '../data/electricMotorPhysics';
import { ALL_DETAIL_PARTS } from '../data/explodedPartsCatalog';
import type { MbdMetrics } from '../data/multibodyPhysics';
import {
  computePulleyBeltDrive,
  recommendPulleyPreset,
} from '../data/pulleyBeltPhysics';
import type {
  SharedCalcInputs,
  ThermoAnalysisResult,
} from '../data/thermodynamics';
import { exportStandaloneOfflineHtml } from '../utils/exportOfflineHtml';
import {
  generateEngineeringPdf,
  type EngineeringReportMeta,
} from '../utils/generateEngineeringPdf';

interface ReportExportPanelProps {
  lobeType: LobeType;
  selectedBoreMm: number;
  calcInputs: SharedCalcInputs;
  thermo: ThermoAnalysisResult;
  cfdFea: CfdFeaResult;
  mbd: MbdMetrics;
  onNavigateTab: (tab: ActiveTab) => void;
}

const REPORT_SECTIONS: { code: string; title: string; detail: string; tab?: ActiveTab }[] = [
  { code: 'A', title: 'Ringkasan Eksekutif & KPI', detail: 'Kapasitas, tekanan, daya poros, suhu buang, kebisingan, status SF' },
  { code: 'B', title: 'Basis Desain & Dimensi Paket', detail: 'Bore DN40–300, flange, dimensi skid, massa & konfigurasi rotor', tab: 'catalog' },
  { code: 'C', title: 'Sweep Performa ISO 1217', detail: 'Tabel performa lintas RPM & tekanan diferensial terhadap kurva kerja', tab: 'catalog' },
  { code: 'D', title: 'Analisis Termodinamika', detail: 'Sifat udara psikrometrik, proses isentropik/politropik, P–V, T–s, panas buang', tab: 'thermo' },
  { code: 'E', title: 'Simulasi CFD Fluent', detail: 'Bilangan Re/Ma, pulsa aliran, aliran balik, pressure drop & rugi tip', tab: 'cfd' },
  { code: 'F', title: 'Analisis FEA & Modal', detail: 'Tegangan Von Mises, lendutan poros, fatigue Goodman, frekuensi natural', tab: 'fea' },
  { code: 'G', title: 'Multibody Dynamics (MBD)', detail: 'Timing gear heliks, inersia rotor, belt whip, umur ISO 281 L10h, isolator', tab: 'mbd' },
  { code: 'H', title: 'Transmisi Pulley & V-Belt', detail: 'ISO 4183/5292, rasio kecepatan, jumlah sabuk, tegangan & cek defleksi', tab: 'pulley' },
  { code: 'I', title: 'Electric Motor & PUIL 2020', detail: 'IEC 60034 IE3, arus FLA/start, breaker, TOR, kabel, ΔV & estimasi PLN', tab: 'motor' },
  { code: 'J', title: 'Akustik & Kepatuhan K3', detail: 'Spektrum oktaf, atenuasi silencer/enclosure, batas paparan Permenaker', tab: 'noise' },
  { code: 'K', title: 'Daftar Komponen (BOM #1–#31)', detail: 'Seluruh part assembly, kode, material, kuantitas & spesifikasi teknis', tab: 'exploded' },
  { code: 'L', title: 'Referensi Ilmiah Resmi [1]–[12]', detail: 'ISO 1217, ISO 281, ISO 5292, IEC 60034, PUIL 2020, Shigley, ANSYS, dsb.', tab: 'calculator' },
  { code: 'M', title: 'Peringatan & Rekomendasi Teknis', detail: 'Evaluasi otomatis potensi bahaya beban, kecepatan sabuk, ΔV & kebisingan' },
  { code: 'N', title: 'Pengesahan & Disclaimer', detail: 'Blok tanda tangan penyusun, pemeriksa & penanggung jawab dokumen' },
];

export function ReportExportPanel({
  lobeType,
  selectedBoreMm,
  calcInputs,
  thermo,
  cfdFea,
  mbd,
  onNavigateTab,
}: ReportExportPanelProps) {
  const [meta, setMeta] = useState<EngineeringReportMeta>(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    return {
      projectName: `Paket Roots Blower DN${selectedBoreMm} (${lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'})`,
      clientName: 'Internal Engineering / Proyek Industri',
      docNumber: `MST-RB-DN${selectedBoreMm}-${y}${m}-001`,
      revision: 'Rev. 0',
      preparedBy: 'Mechanical Engineering Team',
      reviewedBy: 'Lead Rotating Equipment Engineer',
      location: 'Indonesia',
      notes: 'Laporan kalkulasi rekayasa dihasilkan otomatis dari parameter operasi aktif.',
    };
  });

  const [hasIntakeSilencer, setHasIntakeSilencer] = useState<boolean>(true);
  const [hasDischargeSilencer, setHasDischargeSilencer] = useState<boolean>(true);
  const [hasEnclosure, setHasEnclosure] = useState<boolean>(false);
  const [noiseDistanceM, setNoiseDistanceM] = useState<number>(1);

  const [pdfBusy, setPdfBusy] = useState<boolean>(false);
  const [htmlBusy, setHtmlBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const spec = useMemo(
    () =>
      BORE_CLASS_CATALOG.find((b) => b.boreMm === selectedBoreMm) ??
      BORE_CLASS_CATALOG[5],
    [selectedBoreMm]
  );

  const pulleyInputs = useMemo(
    () => recommendPulleyPreset(cfdFea.fea.pShaftKw, calcInputs.rpm),
    [cfdFea.fea.pShaftKw, calcInputs.rpm]
  );

  const pulley = useMemo(
    () => computePulleyBeltDrive(pulleyInputs),
    [pulleyInputs]
  );

  const motor = useMemo(
    () =>
      computeElectricMotor({
        phase: '3P',
        voltageV: 380,
        frequencyHz: 50,
        poles: 4,
        effClass: 'IE3',
        starterType: cfdFea.fea.pShaftKw >= 11 ? 'STAR_DELTA' : 'DOL',
        requiredShaftKw: cfdFea.fea.pShaftKw,
        driveEff: pulleyInputs.beltEff,
        serviceFactor: 1.15,
        useManualMotorKw: false,
        manualMotorKw: selectStandardMotorKw(cfdFea.fea.pShaftKw),
        powerFactor: 0.85,
        targetPowerFactor: 0.95,
        cableLengthM: 35,
        hoursPerDay: 16,
        tariffIdrPerKwh: 1445,
      }),
    [cfdFea.fea.pShaftKw, pulleyInputs.beltEff]
  );

  const acoustic = useMemo(
    () =>
      computeAcousticAnalysis(
        calcInputs.rpm,
        calcInputs.pressureKpa,
        noiseDistanceM,
        hasIntakeSilencer,
        hasDischargeSilencer,
        hasEnclosure
      ),
    [
      calcInputs.rpm,
      calcInputs.pressureKpa,
      noiseDistanceM,
      hasIntakeSilencer,
      hasDischargeSilencer,
      hasEnclosure,
    ]
  );

  const pkg = useMemo(
    () => computePackageDimensions(spec, motor.selectedMotorKw),
    [spec, motor.selectedMotorKw]
  );

  const activeNoiseDba =
    lobeType === '3lobes' ? acoustic.total3LobeDba : acoustic.totalBiLobeDba;
  const activeCompliance =
    lobeType === '3lobes' ? acoustic.compliance3Lobe : acoustic.complianceBiLobe;

  const updateMeta = <K extends keyof EngineeringReportMeta>(
    key: K,
    value: EngineeringReportMeta[K]
  ) => {
    setMeta((prev) => ({ ...prev, [key]: value }));
  };

  const handleDownloadPdf = async () => {
    setFeedback(null);
    setPdfBusy(true);
    try {
      await generateEngineeringPdf({
        meta,
        lobeType,
        selectedBoreMm,
        calcInputs,
        thermo,
        cfdFea,
        mbd,
        pulleyInputs,
        pulley,
        motor,
        hasIntakeSilencer,
        hasDischargeSilencer,
        hasEnclosure,
        noiseDistanceM,
      });
      setFeedback({
        type: 'success',
        message: `Laporan PDF A–Z (${meta.docNumber}) berhasil diunduh.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `Gagal membuat laporan PDF: ${
          err instanceof Error ? err.message : 'terjadi kesalahan tidak terduga'
        }.`,
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const handleExportHtml = async () => {
    setFeedback(null);
    setHtmlBusy(true);
    try {
      await exportStandaloneOfflineHtml({
        boreMm: selectedBoreMm,
        lobeType,
        rpm: calcInputs.rpm,
        pressureKpa: calcInputs.pressureKpa,
      });
      setFeedback({
        type: 'success',
        message: `WebApp offline standalone (.html) untuk DN${selectedBoreMm} berhasil diunduh dan siap dibuka tanpa internet.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `Gagal mengekspor HTML offline: ${
          err instanceof Error ? err.message : 'terjadi kesalahan tidak terduga'
        }.`,
      });
    } finally {
      setHtmlBusy(false);
    }
  };

  return (
    <div className="flex-1 min-w-0 h-full overflow-y-auto bg-[#F8FAFC] text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 uppercase tracking-wider mb-1">
              <FileDown className="w-4 h-4" />
              Dokumentasi & Distribusi Offline
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Engineering & Calculation Report (PDF A–Z) & Export Offline HTML
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Susun laporan rekayasa A4 multi-halaman lengkap dari seluruh modul aktif
              (DN{selectedBoreMm} · {lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'} ·{' '}
              {calcInputs.rpm} RPM · {calcInputs.pressureKpa} kPa) atau ekspor paket
              kalkulator standalone agar dapat dijalankan 100% offline via browser.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-600 bg-white border border-slate-200 rounded-md px-3 py-2 shrink-0">
            <div>
              Unit Aktif:{' '}
              <strong className="text-slate-900">
                DN{selectedBoreMm} ({spec.dnLabel})
              </strong>
            </div>
            <div>
              Motor Rekomendasi:{' '}
              <strong className="text-slate-900">
                {motor.selectedMotorKw} kW · {motor.motorDim.frameSize}
              </strong>
            </div>
          </div>
        </div>

        {/* Status Toast */}
        {feedback && (
          <div
            role="status"
            className={`flex items-start justify-between gap-3 px-4 py-3 rounded-lg border text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold underline shrink-0 opacity-75 hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Primary Action Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 1: PDF Report */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Engineering & Calculation Report (PDF)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Format A4 Multi-Halaman · Siap Cetak & Lampiran Tender
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                  Bagian A–N
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Memuat halaman sampul, logo watermark MST, ringkasan eksekutif, tabel
                sweep ISO 1217, Termodinamika, CFD Fluent, FEA, Multibody Dynamics,
                Pulley & V-Belt, Electric Motor & PUIL 2020, Akustik K3, BOM lengkap
                (#1–#31), referensi ilmiah resmi [1]–[12], rekomendasi teknis, dan blok
                pengesahan.
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                  <div className="text-[11px] text-slate-500">Item BOM</div>
                  <div className="text-sm font-mono font-bold text-slate-900">
                    {ALL_DETAIL_PARTS.length}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                  <div className="text-[11px] text-slate-500">Referensi</div>
                  <div className="text-sm font-mono font-bold text-slate-900">[1]–[12]</div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                  <div className="text-[11px] text-slate-500">Revisi</div>
                  <div className="text-sm font-mono font-bold text-slate-900">
                    {meta.revision || 'Rev. 0'}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {pdfBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyusun Dokumen PDF A–Z...
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4 text-amber-400" />
                  Unduh Report PDF (A–Z)
                </>
              )}
            </button>
          </div>

          {/* Card 2: Standalone Offline HTML */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                    <HardDriveDownload className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Export HTML Offline Standalone
                    </h2>
                    <p className="text-xs text-slate-500">
                      1 File .HTML Mandiri · Jalan Tanpa Internet (file://)
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  0 CDN
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Membundel katalog DN40–DN300, daftar BOM #1–#31, logo MST (base64),
                dan 8 tab kalkulasi interaktif beserta grafik SVG (Termodinamika P–V/T–s,
                CFD & FEA, MBD, Pulley & V-Belt, Electric Motor & PUIL 2020, Akustik,
                serta Kalkulator Ilmiah) dalam satu berkas portabel yang dapat langsung
                dibuka di Chrome/Edge/Firefox tanpa koneksi internet.
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                  <div className="text-[11px] text-slate-500">Tab Offline</div>
                  <div className="text-sm font-mono font-bold text-slate-900">8 Modul</div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                  <div className="text-[11px] text-slate-500">Preset Awal</div>
                  <div className="text-sm font-mono font-bold text-slate-900">
                    DN{selectedBoreMm}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2">
                  <div className="text-[11px] text-slate-500">Ketergantungan</div>
                  <div className="text-sm font-mono font-bold text-emerald-700">Offline</div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportHtml}
              disabled={htmlBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {htmlBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Membangun File HTML Standalone...
                </>
              ) : (
                <>
                  <HardDriveDownload className="w-4 h-4" />
                  Export HTML Offline (.html)
                </>
              )}
            </button>
          </div>
        </div>

        {/* Document Metadata & Acoustic Options */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Informasi Dokumen & Proyek (Tercetak di Sampul & Header PDF)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Nama Proyek</span>
                <input
                  type="text"
                  value={meta.projectName}
                  onChange={(e) => updateMeta('projectName', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Nama Klien / Instansi</span>
                <input
                  type="text"
                  value={meta.clientName}
                  onChange={(e) => updateMeta('clientName', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Nomor Dokumen</span>
                <input
                  type="text"
                  value={meta.docNumber}
                  onChange={(e) => updateMeta('docNumber', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Revisi</span>
                  <input
                    type="text"
                    value={meta.revision}
                    onChange={(e) => updateMeta('revision', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Lokasi</span>
                  <input
                    type="text"
                    value={meta.location}
                    onChange={(e) => updateMeta('location', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                  />
                </label>
              </div>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Disusun Oleh</span>
                <input
                  type="text"
                  value={meta.preparedBy}
                  onChange={(e) => updateMeta('preparedBy', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Diperiksa Oleh</span>
                <input
                  type="text"
                  value={meta.reviewedBy}
                  onChange={(e) => updateMeta('reviewedBy', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </label>
              <label className="sm:col-span-2 space-y-1">
                <span className="font-semibold text-slate-700">Catatan Tambahan</span>
                <textarea
                  rows={2}
                  value={meta.notes}
                  onChange={(e) => updateMeta('notes', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500 resize-none"
                />
              </label>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
              Konfigurasi Akustik (Bagian J)
            </h2>
            <div className="space-y-2.5 text-xs">
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-medium text-slate-800">Intake Filter-Silencer</span>
                <input
                  type="checkbox"
                  checked={hasIntakeSilencer}
                  onChange={(e) => setHasIntakeSilencer(e.target.checked)}
                  className="accent-amber-500 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-medium text-slate-800">Discharge Silencer</span>
                <input
                  type="checkbox"
                  checked={hasDischargeSilencer}
                  onChange={(e) => setHasDischargeSilencer(e.target.checked)}
                  className="accent-amber-500 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <span className="font-medium text-slate-800">Acoustic Enclosure</span>
                <input
                  type="checkbox"
                  checked={hasEnclosure}
                  onChange={(e) => setHasEnclosure(e.target.checked)}
                  className="accent-amber-500 w-4 h-4"
                />
              </label>
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Jarak Ukur (m)</span>
                  <span className="font-mono font-bold text-slate-900">
                    {noiseDistanceM} m
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={noiseDistanceM}
                  onChange={(e) => setNoiseDistanceM(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>
              <div className="p-3 rounded-lg bg-slate-900 text-white space-y-1">
                <div className="text-[11px] text-slate-400">
                  Estimasi Tingkat Kebisingan ({lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'})
                </div>
                <div className="text-lg font-mono font-bold text-amber-400">
                  {activeNoiseDba.toFixed(1)} dBA
                </div>
                <div className="text-[11px] text-slate-200">{activeCompliance}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Data Snapshot Preview */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <h2 className="text-sm font-bold text-slate-900">
              Preview Ringkasan Data Aktif dalam Laporan (A–N)
            </h2>
            <span className="text-xs text-slate-500">
              Ubah parameter di tab masing-masing sebelum mengunduh PDF
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Gauge className="w-3.5 h-3.5 text-amber-600" />
                Kapasitas & Dimensi
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                {thermo.qsM3Min.toFixed(2)} m³/min
              </div>
              <div className="text-slate-600">
                Skid {pkg.skidLengthMm} × {pkg.skidWidthMm} mm · {pkg.totalWeightKg} kg
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Flame className="w-3.5 h-3.5 text-orange-600" />
                Termodinamika
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                T2 = {thermo.t2ActC.toFixed(1)} °C
              </div>
              <div className="text-slate-600">
                ΔT = +{thermo.deltaTActC.toFixed(1)} °C · Q = {thermo.pEnthalpyRateKw.toFixed(2)} kW
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Wind className="w-3.5 h-3.5 text-sky-600" />
                CFD Fluent
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                Pulsa {cfdFea.cfd.pulsationRipplePct.toFixed(1)}%
              </div>
              <div className="text-slate-600">
                BPF {cfdFea.cfd.pulsationFreqHz.toFixed(1)} Hz · Re = {(cfdFea.cfd.reynoldsNo / 1e4).toFixed(1)}×10⁴
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Activity className="w-3.5 h-3.5 text-rose-600" />
                FEA & Modal
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                σ = {cfdFea.fea.maxVonMisesMpa.toFixed(1)} MPa
              </div>
              <div className="text-slate-600">
                SF = {cfdFea.fea.safetyFactor.toFixed(2)} · f1 = {cfdFea.fea.naturalFreqsHz[0].toFixed(1)} Hz
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Cog className="w-3.5 h-3.5 text-indigo-600" />
                Multibody Dynamics
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                L10h = {Math.round(mbd.bearingL10hHours).toLocaleString('id-ID')} jam
              </div>
              <div className="text-slate-600">
                Fgear = {mbd.gearTangentialForceN.toFixed(0)} N · Transm. {(mbd.transmissibilityTr * 100).toFixed(1)}%
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <CircleDot className="w-3.5 h-3.5 text-teal-600" />
                Pulley & V-Belt
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                {pulley.numBelts}× {pulley.standardBeltCode}
              </div>
              <div className="text-slate-600">
                Ø{pulleyInputs.d1Mm}/Ø{pulleyInputs.d2Mm} mm · v = {pulley.beltSpeedMs.toFixed(1)} m/s
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Zap className="w-3.5 h-3.5 text-amber-600" />
                Electric Motor (IE3)
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                {motor.selectedMotorKw} kW · {motor.fullLoadCurrentA.toFixed(1)} A
              </div>
              <div className="text-slate-600">
                Kabel {motor.cableSizeMm2} mm² · ΔV {motor.voltageDropPct.toFixed(2)}%
              </div>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Volume2 className="w-3.5 h-3.5 text-slate-700" />
                Akustik & BOM
              </div>
              <div className="text-sm font-mono font-bold text-slate-900">
                {activeNoiseDba.toFixed(1)} dBA @ {noiseDistanceM} m
              </div>
              <div className="text-slate-600">
                {ALL_DETAIL_PARTS.length} Komponen BOM (#1–#31)
              </div>
            </div>
          </div>
        </div>

        {/* Section Index A–N */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Layers className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Struktur Isi Laporan Engineering PDF (Bagian A–N)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
            {REPORT_SECTIONS.map((sec) => (
              <div
                key={sec.code}
                className="flex items-start justify-between gap-3 p-2.5 rounded-lg border border-slate-200 bg-slate-50/70"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded bg-slate-900 text-amber-400 font-mono font-bold flex items-center justify-center shrink-0">
                    {sec.code}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">{sec.title}</div>
                    <div className="text-slate-600 leading-snug">{sec.detail}</div>
                  </div>
                </div>
                {sec.tab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(sec.tab!)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:text-amber-700 bg-white border border-slate-200 hover:border-amber-300 rounded shrink-0 cursor-pointer"
                  >
                    Buka
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
