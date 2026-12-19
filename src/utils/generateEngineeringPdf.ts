import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  computeAcousticAnalysis,
  type LobeType,
} from '../data/blowerPhysics';
import {
  BORE_CLASS_CATALOG,
  computePackageDimensions,
  selectStandardMotorKw,
} from '../data/boreCatalog';
import type { CfdFeaResult } from '../data/cfdFeaPhysics';
import type { ElectricMotorResult } from '../data/electricMotorPhysics';
import { ALL_DETAIL_PARTS } from '../data/explodedPartsCatalog';
import type { MbdMetrics } from '../data/multibodyPhysics';
import type { PulleyBeltInputs, PulleyBeltResult } from '../data/pulleyBeltPhysics';
import type {
  SharedCalcInputs,
  ThermoAnalysisResult,
} from '../data/thermodynamics';

export interface EngineeringReportMeta {
  projectName: string;
  clientName: string;
  docNumber: string;
  revision: string;
  preparedBy: string;
  reviewedBy: string;
  location: string;
  notes: string;
}

export interface EngineeringReportPayload {
  meta: EngineeringReportMeta;
  lobeType: LobeType;
  selectedBoreMm: number;
  calcInputs: SharedCalcInputs;
  thermo: ThermoAnalysisResult;
  cfdFea: CfdFeaResult;
  mbd: MbdMetrics;
  pulleyInputs: PulleyBeltInputs;
  pulley: PulleyBeltResult;
  motor: ElectricMotorResult;
  hasIntakeSilencer: boolean;
  hasDischargeSilencer: boolean;
  hasEnclosure: boolean;
  noiseDistanceM: number;
}

type AutoTableDoc = jsPDF & { lastAutoTable?: { finalY: number } };

async function loadImageAsPngDataUrl(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 320;
        canvas.height = img.naturalHeight || 180;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getLastY(doc: AutoTableDoc, fallback: number): number {
  return doc.lastAutoTable?.finalY ?? fallback;
}

function addSectionHeader(doc: AutoTableDoc, code: string, title: string, y: number): number {
  if (y > 258) {
    doc.addPage();
    y = 22;
  }
  doc.setFillColor(15, 23, 42);
  doc.rect(14, y, 182, 7.5, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(14, y, 3, 7.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`${code}.  ${title.toUpperCase()}`, 20, y + 5.2);
  doc.setTextColor(15, 23, 42);
  return y + 11;
}

export async function generateEngineeringPdf(payload: EngineeringReportPayload): Promise<void> {
  const {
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
  } = payload;

  const spec =
    BORE_CLASS_CATALOG.find((b) => b.boreMm === selectedBoreMm) ??
    BORE_CLASS_CATALOG[5];
  const stdMotorKw = selectStandardMotorKw(cfdFea.fea.pShaftKw);
  const pkg = computePackageDimensions(spec, stdMotorKw);
  const acoustic = computeAcousticAnalysis(
    calcInputs.rpm,
    calcInputs.pressureKpa,
    noiseDistanceM,
    hasIntakeSilencer,
    hasDischargeSilencer,
    hasEnclosure
  );

  const rotorLabel = lobeType === '3lobes' ? '3-Lobe (Tri-Rotor)' : 'Bi-Lobe (2-Rotor)';
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const doc: AutoTableDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const wmDataUrl = await loadImageAsPngDataUrl(
    '/assets/aistudio/Logo_MST_pastinempel_a9ae50c6.webp'
  );

  // ==================== COVER PAGE ====================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 72, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 72, 210, 3.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(251, 191, 36);
  doc.text('ROOTSBLOWER CAD & FLUENT · ENGINEERING CALCULATION PACKAGE', 16, 22);

  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text('ENGINEERING &', 16, 38);
  doc.text('CALCULATION REPORT (A–Z)', 16, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    `Model ${spec.modelCode} (${spec.dnLabel}) · ${rotorLabel} · ${calcInputs.rpm.toFixed(0)} RPM · dP ${calcInputs.pressureKpa.toFixed(0)} kPa`,
    16,
    60
  );

  if (wmDataUrl) {
    try {
      doc.addImage(wmDataUrl, 'PNG', 150, 14, 46, 25);
    } catch {
      // ignore image errors
    }
  }

  // Document Control Card
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('INFORMASI DOKUMEN & IDENTITAS PROYEK', 16, 92);

  autoTable(doc, {
    startY: 96,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [15, 23, 42] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    body: [
      ['Nama Proyek', meta.projectName || 'Paket Roots Blower Industri', 'No. Dokumen', meta.docNumber || 'RB-ENG-001'],
      ['Klien / Pengguna', meta.clientName || '-', 'Revisi', meta.revision || 'Rev. 0'],
      ['Lokasi Instalasi', meta.location || 'Indonesia', 'Tanggal Terbit', todayStr],
      ['Disiapkan Oleh', meta.preparedBy || 'Engineering Dept.', 'Diperiksa Oleh', meta.reviewedBy || 'Lead Engineer'],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 36 },
      1: { cellWidth: 53 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 36 },
      3: { cellWidth: 53 },
    },
  });

  // Executive Snapshot on Cover
  let y = getLastY(doc, 140) + 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('RINGKASAN EKSEKUTIF SPESIFIKASI UTAMA', 16, y);

  autoTable(doc, {
    startY: y + 4,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    head: [['Parameter Utama', 'Nilai Desain', 'Parameter Utama', 'Nilai Desain']],
    styles: { fontSize: 8.8, cellPadding: 3, textColor: [15, 23, 42] },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    body: [
      ['Bore / Model', `${spec.dnLabel} (Ø${spec.boreMm} mm) · ${spec.modelCode}`, 'Kapasitas Efektif (Qs)', `${cfdFea.cfd.qsM3Min.toFixed(2)} m³/min (${cfdFea.cfd.qsCfm.toFixed(0)} CFM)`],
      ['Konfigurasi Rotor', rotorLabel, 'Daya Poros (Pshaft)', `${cfdFea.fea.pShaftKw.toFixed(2)} kW`],
      ['Putaran / Tekanan', `${calcInputs.rpm.toFixed(0)} RPM · ΔP ${calcInputs.pressureKpa.toFixed(0)} kPa`, 'Electromotor IEC', `${motor.selectedMotorKw} kW (${motor.motorDim.frameSize})`],
      ['Suhu Discharge (T2)', `${thermo.t2ActC.toFixed(1)} °C (Status: ${thermo.thermalStatus.toUpperCase()})`, 'Kode Sabuk V-Belt', `${pulley.numBelts}× ${pulley.standardBeltCode}`],
      ['Von Mises / SF', `${cfdFea.fea.maxVonMisesMpa.toFixed(1)} MPa / ${cfdFea.fea.safetyFactor.toFixed(2)}×`, 'Umur Bearing L10h', `${Math.round(mbd.bearingL10hHours).toLocaleString('id-ID')} jam`],
      ['Isolasi Skid (4-Mount)', `${mbd.isolationEffPct.toFixed(0)}% (Tr ${mbd.transmissibilityTr.toFixed(2)})`, 'Kebisingan @ ' + noiseDistanceM + ' m', `${(lobeType === '3lobes' ? acoustic.total3LobeDba : acoustic.totalBiLobeDba).toFixed(1)} dBA`],
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252] },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252] },
    },
  });

  // Table of Contents on Cover
  y = getLastY(doc, 200) + 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('DAFTAR ISI LAPORAN (A–N)', 16, y);

  autoTable(doc, {
    startY: y + 4,
    margin: { left: 16, right: 16 },
    theme: 'plain',
    styles: { fontSize: 8.5, cellPadding: 1.8, textColor: [51, 65, 85] },
    body: [
      ['A. Ringkasan Eksekutif & Kriteria Desain', 'H. Transmisi Pulley & V-Belt (ISO 4183/4184/5292)'],
      ['B. Basis Desain, Lingkungan & Dimensi Paket', 'I. Electric Motor, Starter & Kabel PUIL 2020'],
      ['C. Performa Aerodinamika Blower (ISO 1217)', 'J. Analisis Kebisingan & Kepatuhan K3'],
      ['D. Analisis Termodinamika & Eksergi', 'K. Daftar Komponen / BOM (#1–#31)'],
      ['E. Analisis CFD Fluent (Aliran & Pulsasi)', 'L. Rekapitulasi Rumus 01–16 & Referensi Ilmiah'],
      ['F. Analisis Struktur FEA & Vibrasi Modal', 'M. Peringatan, Rekomendasi & Checklist'],
      ['G. Analisis Multibody Dynamics (MBD)', 'N. Pengesahan, Revisi & Disclaimer Teknis'],
    ],
  });

  if (meta.notes.trim()) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    doc.text(`Catatan Proyek: ${meta.notes.slice(0, 180)}`, 16, 274);
  }

  // ==================== CONTENT PAGES ====================
  doc.addPage();
  y = 20;

  // A. Executive Summary
  y = addSectionHeader(doc, 'A', 'Ringkasan Eksekutif & Kriteria Desain', y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  const execText = `Laporan ini menyajikan verifikasi teknis dan perhitungan rekayasa menyeluruh dari A–Z untuk paket Roots Blower ${spec.modelCode} (${spec.dnLabel}, tipe rotor ${rotorLabel}) yang beroperasi pada ${calcInputs.rpm.toFixed(0)} RPM dan beda tekanan ΔP = ${calcInputs.pressureKpa.toFixed(0)} kPa. Sistem menghasilkan debit efektif ${cfdFea.cfd.qsM3Min.toFixed(2)} m³/min (${cfdFea.cfd.qsCfm.toFixed(0)} CFM) dengan efisiensi volumetrik ${cfdFea.cfd.etaVPct.toFixed(1)}%, membutuhkan daya poros ${cfdFea.fea.pShaftKw.toFixed(2)} kW, dan digerakkan elektromotor IEC ${motor.selectedMotorKw} kW (${motor.motorDim.frameSize}) melalui transmisi ${pulley.numBelts}× ${pulley.standardBeltCode}.`;
  const execLines = doc.splitTextToSize(execText, 180);
  doc.text(execLines, 15, y);
  y += execLines.length * 4.2 + 4;

  // B. Design Basis & Package Dimensions
  y = addSectionHeader(doc, 'B', 'Basis Desain, Kondisi Lingkungan & Dimensi Paket', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Parameter Desain & Dimensi', 'Nilai', 'Satuan', 'Keterangan']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59] },
    body: [
      ['Suhu Udara Masuk (T1)', calcInputs.ambientC.toFixed(1), '°C', 'Kondisi ambient desain'],
      ['Elevasi Lokasi (h)', calcInputs.altitudeM.toFixed(0), 'm dpl', `Tekanan barometrik P1 = ${thermo.p1Kpa.toFixed(2)} kPa`],
      ['Kelembaban Relatif (RH)', calcInputs.relHumidityPct.toFixed(0), '%', `Densitas udara ρ1 = ${thermo.rho1.toFixed(3)} kg/m³`],
      ['Displacement Rotor (Vd)', calcInputs.vdLRev.toFixed(2), 'L/rev', `Rotor ${rotorLabel}`],
      ['Dimensi Bare-Shaft Blower (L×W×H)', `${pkg.blowerLengthMm}×${pkg.blowerWidthMm}×${pkg.blowerHeightMm}`, 'mm', `Berat bare-shaft ${pkg.blowerWeightKg} kg`],
      ['Diameter & Panjang Impeller', `Ø${pkg.impellerOdMm} × ${pkg.impellerLengthMm}`, 'mm', `Poros Ø${pkg.shaftDiamMm} mm`],
      ['Rangka Skid Base Frame', `${pkg.skidProfile} (${pkg.skidLengthMm}×${pkg.skidWidthMm}×${pkg.skidHeightMm})`, 'mm', `Berat skid ${pkg.skidWeightKg} kg`],
      ['Total Footprint & Estimasi Berat', `${pkg.totalLengthMm}×${pkg.totalWidthMm}×${pkg.totalHeightMm} mm`, '—', `Total paket ≈ ${pkg.totalWeightKg} kg`],
    ],
  });
  y = getLastY(doc, y + 40) + 6;

  // C. Blower Performance (ISO 1217)
  y = addSectionHeader(doc, 'C', 'Performa Aerodinamika Blower (ISO 1217:2009)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    head: [['ΔP (kPa)', 'Qth (m³/min)', 'Qslip (m³/min)', 'Qs (m³/min)', 'Qs (CFM)', 'ηv (%)', 'Pshaft (kW)', 'Motor IEC']],
    styles: { fontSize: 7.8, cellPadding: 2, halign: 'right' },
    headStyles: { fillColor: [30, 41, 59], halign: 'center' },
    body: [0, 10, 20, 30, 40, 50, 60, spec.maxPressureKpa]
      .filter((v, i, a) => a.indexOf(v) === i && v <= spec.maxPressureKpa)
      .sort((a, b) => a - b)
      .map((dp) => {
        const qth = (calcInputs.vdLRev * calcInputs.rpm) / 1000;
        const qslip = dp === 0 ? 0 : calcInputs.slipCoeff * Math.sqrt(dp);
        const qs = Math.max(0, qth - qslip);
        const etav = qth > 0 ? (qs / qth) * 100 : 0;
        const psh = (qth * dp) / (60 * calcInputs.mechEff) + calcInputs.frictionKw;
        const mkw = selectStandardMotorKw(psh);
        return [
          dp.toFixed(0),
          qth.toFixed(2),
          qslip.toFixed(2),
          qs.toFixed(2),
          (qs * 35.3147).toFixed(0),
          etav.toFixed(1),
          psh.toFixed(2),
          `${mkw} kW`,
        ];
      }),
  });
  y = getLastY(doc, y + 36) + 6;

  // D. Thermodynamics
  y = addSectionHeader(doc, 'D', 'Analisis Termodinamika & Eksergi', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Parameter Termodinamika', 'Nilai', 'Parameter Termodinamika', 'Nilai']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [180, 83, 9] },
    body: [
      ['Tekanan Absolut Inlet P1', `${thermo.p1Kpa.toFixed(2)} kPa`, 'Rasio Tekanan (rp)', thermo.rP.toFixed(3)],
      ['Densitas Inlet ρ1', `${thermo.rho1.toFixed(3)} kg/m³`, 'Laju Alir Massa (ṁ)', `${thermo.mDotKgS.toFixed(4)} kg/s`],
      ['Suhu Isentropik (T2s)', `${thermo.t2sC.toFixed(1)} °C`, 'Suhu Aktual Keluar (T2)', `${thermo.t2ActC.toFixed(1)} °C`],
      ['Daya Isentropik (Pisen)', `${thermo.pIsenKw.toFixed(2)} kW`, 'Rugi Backflow (Wbf)', `${thermo.pBackflowLossKw.toFixed(2)} kW`],
      ['Efisiensi Isentropik (ηisen)', `${thermo.etaIsenOverallPct.toFixed(1)} %`, 'Efisiensi Hukum ke-2 (ηII)', `${thermo.etaSecondLawPct.toFixed(1)} %`],
      ['Perubahan Entropi (Δs)', `${thermo.deltaSKjKgK.toFixed(4)} kJ/(kg·K)`, 'Destruksi Eksergi (İ)', `${thermo.exergyLossKw.toFixed(2)} kW`],
    ],
  });
  y = getLastY(doc, y + 32) + 6;

  // E. CFD Fluent
  y = addSectionHeader(doc, 'E', 'Analisis CFD Fluent (Aliran & Pulsasi Tekanan)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Parameter CFD Fluent', 'Nilai', 'Parameter CFD Fluent', 'Nilai']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [2, 132, 199] },
    body: [
      ['Kecepatan Pipa Inlet (v1)', `${cfdFea.cfd.pipeVelocityInMs.toFixed(2)} m/s`, 'Kecepatan Pipa Out (v2)', `${cfdFea.cfd.pipeVelocityOutMs.toFixed(2)} m/s`],
      ['Kecepatan Ujung Rotor (vtip)', `${cfdFea.cfd.tipSpeedMs.toFixed(2)} m/s`, 'Jet Celah 0.12 mm', `${cfdFea.cfd.clearanceLeakJetMs.toFixed(1)} m/s`],
      ['Bilangan Reynolds (Re)', Math.round(cfdFea.cfd.reynoldsNo).toLocaleString('id-ID'), 'Rezim Aliran', cfdFea.cfd.flowRegime],
      ['Bilangan Mach (Ma)', cfdFea.cfd.machNo.toFixed(3), 'Tekanan Dinamis q1', `${cfdFea.cfd.dynamicPressureInKpa.toFixed(2)} kPa`],
      ['Frekuensi Pulsa (BPF)', `${cfdFea.cfd.pulsationFreqHz.toFixed(1)} Hz`, 'Pulsasi Tekanan (±%)', `±${cfdFea.cfd.pulsationRipplePct.toFixed(1)}% (±${cfdFea.cfd.deltaPRippleKpa.toFixed(1)} kPa)`],
      ['Rugi Tekan Silencer', `${cfdFea.cfd.silencerDeltaPKpa.toFixed(2)} kPa`, 'Bilangan Strouhal (St)', cfdFea.cfd.strouhalNo.toFixed(2)],
    ],
  });
  y = getLastY(doc, y + 32) + 6;

  // F. FEA & Modal Vibration
  y = addSectionHeader(doc, 'F', 'Analisis Struktur FEA & Vibrasi Modal (ISO 20816-3)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Parameter Mechanical FEA', 'Nilai', 'Parameter Mechanical FEA', 'Nilai']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [79, 70, 229] },
    body: [
      ['Torsi Poros Penggerak (T)', `${cfdFea.fea.torqueNm.toFixed(1)} N·m`, 'Gaya Radial Gas (ΔP)', `${cfdFea.fea.radialGasForceN.toFixed(0)} N`],
      ['Tegangan Lentur (σb)', `${cfdFea.fea.bendingStressMpa.toFixed(1)} MPa`, 'Tegangan Geser Torsi (τ)', `${cfdFea.fea.torsionalStressMpa.toFixed(1)} MPa`],
      ['Von Mises Puncak (Kt)', `${cfdFea.fea.maxVonMisesMpa.toFixed(1)} MPa (Kt ${cfdFea.fea.stressConcentrationKt.toFixed(2)})`, 'Safety Factor (Sy 310 MPa)', `${cfdFea.fea.safetyFactor.toFixed(2)}× (${cfdFea.fea.safetyStatus.toUpperCase()})`],
      ['Defleksi Poros (δ)', `${cfdFea.fea.shaftDeflectionMm.toFixed(4)} mm`, 'Tegangan Puncak Skid UNP', `${cfdFea.fea.framePeakStressMpa.toFixed(1)} MPa`],
      ['Frekuensi Natural (M1/M2/M3)', cfdFea.fea.naturalFreqsHz.map((f) => f.toFixed(0)).join(' / ') + ' Hz', 'Vibrasi RMS & Grade', `${cfdFea.fea.rmsVibrationMmS.toFixed(2)} mm/s · ${cfdFea.fea.vibrationGrade}`],
    ],
  });
  y = getLastY(doc, y + 32) + 6;

  // G. Multibody Dynamics (MBD)
  y = addSectionHeader(doc, 'G', 'Analisis Multibody Dynamics (MBD — RecurDyn Style)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Subsistem MBD', 'Nilai Utama', 'Subsistem MBD', 'Nilai Utama']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [5, 150, 105] },
    body: [
      ['Gaya Tangensial Gear (Ft)', `${mbd.gearTangentialForceN.toFixed(0)} N`, 'Gaya Radial / Aksial', `${mbd.gearRadialForceN.toFixed(0)} / ${mbd.gearAxialForceN.toFixed(0)} N`],
      ['GMF / Dynamic Factor Kv', `${mbd.gearMeshFreqHz.toFixed(0)} Hz / ${mbd.gearDynamicFactorKv.toFixed(2)}`, 'Gigi Heliks', `${mbd.gearTeethZ}T · ${mbd.gearHelixDeg}° · BL ${mbd.gearBacklashMm.toFixed(3)} mm`],
      ['Inersia Gabungan (2 Rotor)', `${mbd.combinedInertiaKgM2.toFixed(3)} kg·m²`, 'Riak Kecepatan (Δω)', `±${mbd.speedFluctuationPct.toFixed(2)}%`],
      ['Margin Celah Dinamis', `${mbd.dynamicClearanceMarginMm.toFixed(3)} mm`, 'Risiko Belt Whip', `${mbd.beltNaturalFreqHz.toFixed(1)} Hz (${mbd.beltWhipRisk})`],
      ['Beban Ekuivalen Bearing', `${mbd.bearingEquivLoadKn.toFixed(2)} kN`, 'Umur Bearing ISO 281 L10h', `${Math.round(mbd.bearingL10hHours).toLocaleString('id-ID')} jam`],
      ['Frekuensi Bounce Skid (fnz)', `${mbd.bounceNaturalFreqHz.toFixed(1)} Hz`, 'Efisiensi Isolasi (Tr)', `${mbd.isolationEffPct.toFixed(0)}% (Tr ${mbd.transmissibilityTr.toFixed(2)})`],
    ],
  });
  y = getLastY(doc, y + 36) + 6;

  // H. Pulley & V-Belt
  y = addSectionHeader(doc, 'H', 'Transmisi Pulley & V-Belt (ISO 4183 / 4184 / 5292)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Parameter Pulley & V-Belt', 'Nilai', 'Parameter Pulley & V-Belt', 'Nilai']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59] },
    body: [
      ['Profil & Kode Sabuk', `${pulley.numBelts}× ${pulley.standardBeltCode}`, 'Daya Desain (Pd)', `${pulley.designPowerKw.toFixed(2)} kW (Ks ${pulleyInputs.serviceFactor.toFixed(2)})`],
      ['Diameter Puli (d1 / d2)', `Ø${pulleyInputs.d1Mm} / Ø${pulleyInputs.d2Mm} mm`, 'Rasio & Putaran N2', `${pulley.speedRatio.toFixed(3)}:1 · ${Math.round(pulley.drivenRpmEff)} RPM`],
      ['Jarak Sumbu Aktual (Cact)', `${pulley.actualCenterMm.toFixed(1)} mm`, 'Panjang Span (t)', `${pulley.spanLengthMm.toFixed(0)} mm`],
      ['Sudut Kontak (θ1)', `${pulley.wrapAngleSmallDeg.toFixed(1)}°`, 'Kecepatan Sabuk (v)', `${pulley.beltSpeedMs.toFixed(2)} m/s`],
      ['Tegangan T1 / T2 (total)', `${pulley.totalTightSideN.toFixed(0)} / ${pulley.totalSlackSideN.toFixed(0)} N`, 'Beban Radial Poros (Fr)', `${pulley.radialShaftLoadN.toFixed(0)} N`],
      ['Cek Defleksi Gauge', `${pulley.deflectionTargetMm.toFixed(1)} mm @ ${pulley.deflectionForceMinN.toFixed(0)}–${pulley.deflectionForceMaxN.toFixed(0)} N`, 'Rel Geser (-ins / +take)', `-${pulley.profileSpec.installAllowMm} / +${pulley.profileSpec.takeUpAllowMm} mm`],
    ],
  });
  y = getLastY(doc, y + 36) + 6;

  // I. Electric Motor & PUIL 2020
  y = addSectionHeader(doc, 'I', 'Electric Motor, Starting & Proteksi PUIL 2020', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Parameter Kelistrikan', 'Nilai', 'Parameter Kelistrikan', 'Nilai']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59] },
    body: [
      ['Daya Motor & Frame IEC', `${motor.selectedMotorKw} kW · ${motor.motorDim.frameSize}`, 'Arus Beban Penuh (In)', `${motor.fullLoadCurrentA.toFixed(1)} A`],
      ['Arus Operasi / Beban', `${motor.operatingCurrentA.toFixed(1)} A (LF ${motor.loadFactorPct.toFixed(0)}%)`, 'Putaran & Slip', `${Math.round(motor.ratedRpm)} RPM (s ${motor.slipPct.toFixed(1)}%)`],
      ['Efisiensi / Rugi Panas', `${motor.operatingEffPct.toFixed(1)}% / ${motor.heatLossKw.toFixed(2)} kW`, 'Torsi Rated (TN)', `${motor.ratedTorqueNm.toFixed(1)} N·m`],
      ['Arus Start (Starter Aktif)', `${motor.startCurrentA.toFixed(0)} A (${motor.startCurrentMult.toFixed(2)}×)`, 'MCB / MCCB', `${motor.breakerRatingA} A`],
      ['TOR (Line / Δ Phase)', `${motor.torSettingA.toFixed(1)} / ${motor.torDeltaPhaseA.toFixed(1)} A`, 'Kontaktor AC-3', `>= ${motor.contactorRatingA} A`],
      ['Kabel Cu & Drop ΔV', `${motor.cableSizeMm2} mm² · ${motor.voltageDropPct.toFixed(2)}%`, 'Kapasitor Bank', `${motor.capBankKvar.toFixed(2)} kVAR`],
      ['Konsumsi Energi / Bulan', `${Math.round(motor.monthlyKwh).toLocaleString('id-ID')} kWh`, 'Biaya Listrik / Tahun', `Rp ${Math.round(motor.annualCostIdr).toLocaleString('id-ID')}`],
    ],
  });
  y = getLastY(doc, y + 40) + 6;

  // J. Acoustic & K3
  y = addSectionHeader(doc, 'J', 'Analisis Kebisingan & Kepatuhan K3 (Permenaker 5/2018)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Parameter Akustik (@ ' + noiseDistanceM + ' m)', '3-Lobe', 'Bi-Lobe']],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59] },
    body: [
      ['Tanpa Silencer (Bare dBA)', `${acoustic.bare3LobeDba.toFixed(1)} dBA`, `${acoustic.bareBiLobeDba.toFixed(1)} dBA`],
      ['Dengan Konfigurasi Aktif', `${acoustic.total3LobeDba.toFixed(1)} dBA`, `${acoustic.totalBiLobeDba.toFixed(1)} dBA`],
      ['Redaman Total (Attenuation)', `-${acoustic.attenuation3LobeDb.toFixed(1)} dB`, `-${acoustic.attenuationBiLobeDb.toFixed(1)} dB`],
      ['Frekuensi Tonal BPF', `${acoustic.bpf3LobeHz.toFixed(1)} Hz`, `${acoustic.bpfBiLobeHz.toFixed(1)} Hz`],
      ['Batas Jam Paparan K3 / Hari', `${acoustic.oshaLimitHours3Lobe.toFixed(1)} jam`, `${acoustic.oshaLimitHoursBiLobe.toFixed(1)} jam`],
      ['Status Kepatuhan K3', acoustic.compliance3Lobe, acoustic.complianceBiLobe],
    ],
  });
  y = getLastY(doc, y + 36) + 6;

  // K. BOM Parts #1–#31
  doc.addPage();
  y = 20;
  y = addSectionHeader(doc, 'K', 'Bill of Materials (BOM) — 31 Komponen Lengkap', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    head: [['No', 'Kode', 'Nama Komponen', 'Material', 'Qty', 'Kelompok']],
    styles: { fontSize: 7.1, cellPadding: 1.7 },
    headStyles: { fillColor: [15, 23, 42] },
    body: ALL_DETAIL_PARTS.map((p) => [
      String(p.no),
      p.code,
      p.nameId,
      p.material,
      String(p.qty),
      p.group,
    ]),
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 20, font: 'courier' },
      4: { cellWidth: 9, halign: 'center' },
      5: { cellWidth: 28 },
    },
  });
  y = getLastY(doc, y + 120) + 8;

  // L. Official Scientific References
  y = addSectionHeader(doc, 'L', 'Standar & Referensi Ilmiah Resmi (Rumus 01–16)', y);
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'striped',
    head: [['Ref', 'Kode Standar / Buku', 'Judul & Ruang Lingkup Persamaan']],
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
    body: [
      ['[1]', 'ISO 1217:2009', 'Displacement compressors — Acceptance tests (Annex C & E): Qth, Qslip, ηv, Pshaft.'],
      ['[2]', 'IEC 60034-1 / 30-1', 'Rotating electrical machines: rating, frame, IE1–IE4 efficiency & Service Factor.'],
      ['[3]', 'Çengel & Boles (2019)', 'Thermodynamics: An Engineering Approach (9th Ed.): isentropic, Δs, Gouy–Stodola exergy.'],
      ['[4]', 'ISO 3744:2010', 'Acoustics: sound power/pressure levels, BPF tonal peak & inverse-square decay.'],
      ['[5]', 'White (2016) / ASME PTC 10', 'Fluid Mechanics (8th Ed.): velocity, Reynolds, Mach, dynamic head, Strouhal.'],
      ['[6]', "Shigley's MED (2020)", 'Mechanical Engineering Design (11th Ed.): torque, Von Mises, shaft deflection, V-belt.'],
      ['[7]', 'ISO 20816-3:2022', 'Mechanical vibration evaluation (ex-ISO 10816-3): Zone A/B/C RMS limits.'],
      ['[8]', 'AGMA 2001 / ISO 6336', 'Helical timing gear mesh forces (Ft, Fr, Fa), dynamic factor Kv & GMF.'],
      ['[9]', 'ISO 281:2007', 'Rolling bearings: dynamic load ratings and L10h fatigue life (p = 10/3).'],
      ['[10]', 'Rao (2018)', 'Mechanical Vibrations (6th Ed.): damped harmonic transmissibility Tr & belt whip.'],
      ['[11]', 'ISO 4183 / 4184 / 5292', 'Narrow V-belt drives (SPZ/SPA/SPB/SPC), datum pulleys & DIN 7753 sizing.'],
      ['[12]', 'PUIL 2020 / IEC 60947', 'Instalasi listrik Indonesia (SNI 0225): kabel Cu, ΔV ≤3%, MCB/MCCB, TOR & AC-3.'],
    ],
  });
  y = getLastY(doc, y + 70) + 6;

  // M. Warnings & Recommendations
  y = addSectionHeader(doc, 'M', 'Peringatan, Rekomendasi & Daftar Periksa', y);
  const allWarnings = [...pulley.warnings, ...motor.warnings];
  if (thermo.thermalStatus === 'critical') {
    allWarnings.push(`Suhu buang kritis (${thermo.t2ActC.toFixed(1)} °C >= 120 °C): pertimbangkan aftercooler atau penurunan ΔP.`);
  }
  if (cfdFea.fea.safetyStatus !== 'safe') {
    allWarnings.push(`Safety factor poros ${cfdFea.fea.safetyFactor.toFixed(2)}× di bawah 2.5×: tinjau ulang ukuran bore/material poros.`);
  }
  const recItems =
    allWarnings.length > 0
      ? allWarnings.map((w, i) => [String(i + 1), 'Perhatian', w])
      : [['1', 'OK', 'Seluruh parameter utama (termal, tegangan, sabuk, motor, dan jatuh tegangan) berada dalam batas aman desain.']];
  recItems.push([String(recItems.length + 1), 'O&M', 'Periksa level oli timing gear (ISO VG 220), ketegangan V-belt, dan baut angkur skid setiap 500 jam operasi.']);

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    head: [['No', 'Status', 'Catatan Rekayasa & Tindak Lanjut']],
    styles: { fontSize: 7.8, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59] },
    body: recItems,
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
    },
  });
  y = getLastY(doc, y + 28) + 6;

  // N. Sign-off & Disclaimer
  y = addSectionHeader(doc, 'N', 'Pengesahan Dokumen & Disclaimer Teknis', y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(71, 85, 105);
  const discLines = doc.splitTextToSize(
    'DISCLAIMER: Perhitungan dalam dokumen ini bersifat analitik-parametrik berbasis standar industri untuk desain awal (preliminary engineering), perbandingan konfigurasi, dan evaluasi teknis. Sebelum fabrikasi, pengadaan, atau komisioning lapangan, verifikasi akhir wajib dilakukan terhadap datasheet resmi pabrikan, hasil uji pabrik (FAT ISO 1217), dan regulasi K3/kelistrikan setempat.',
    182
  );
  doc.text(discLines, 14, y);
  y += discLines.length * 3.8 + 4;

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    head: [['Disiapkan Oleh', 'Diperiksa Oleh', 'Disetujui Oleh']],
    styles: { fontSize: 8, halign: 'center', cellPadding: 6 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] },
    body: [
      [`\n\n( ${meta.preparedBy || '________________'} )`, `\n\n( ${meta.reviewedBy || '________________'} )`, `\n\n( ________________ )`],
    ],
  });

  // Add running headers & footers to all pages except cover
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.line(14, 12, 196, 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `RootsBlower CAD & Fluent · Engineering Report (${spec.modelCode} / ${rotorLabel})`,
      14,
      9
    );
    doc.setFont('helvetica', 'normal');
    doc.text(meta.docNumber || 'RB-ENG-001', 196, 9, { align: 'right' });

    doc.line(14, 286, 196, 286);
    doc.text(`Diterbitkan: ${todayStr}`, 14, 291);
    doc.text(`Halaman ${p} dari ${totalPages}`, 196, 291, { align: 'right' });
  }

  const cleanName = `RootsBlower_Report_${spec.dnLabel}_${lobeType}_${(meta.docNumber || 'ENG').replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;
  doc.save(cleanName);
}
