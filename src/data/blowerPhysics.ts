export type LobeType = '3lobes' | 'bilobes';

export type EngineeringMode = 'cad' | 'cfd' | 'fea' | 'vibration' | 'acoustic';

export type ActiveTab =
  | 'viewport'
  | 'exploded'
  | 'parts'
  | 'cfd'
  | 'fea'
  | 'mbd'
  | 'pulley'
  | 'motor'
  | 'noise'
  | 'thermo'
  | 'catalog'
  | 'calculator'
  | 'drawing'
  | 'manual'
  | 'report'
  | 'specs';

export interface OctaveBandPoint {
  freqHz: number;
  label: string;
  bare3LobeDb: number;
  bareBiLobeDb: number;
  silenced3LobeDb: number;
  silencedBiLobeDb: number;
  intakeLossDb: number;
  dischargeLossDb: number;
  enclosureLossDb: number;
}

export interface NoiseSourceBreakdown {
  id: string;
  sourceName: string;
  triDba: number;
  biDba: number;
  notes: string;
}

export interface AcousticAnalysisResult {
  bands: OctaveBandPoint[];
  bare3LobeDba: number;
  bareBiLobeDba: number;
  total3LobeDba: number;
  totalBiLobeDba: number;
  attenuation3LobeDb: number;
  attenuationBiLobeDb: number;
  bpf3LobeHz: number;
  bpfBiLobeHz: number;
  oshaLimitHours3Lobe: number;
  oshaLimitHoursBiLobe: number;
  compliance3Lobe: 'Aman (< 85 dBA)' | 'Wajib APD (85–90 dBA)' | 'Perlu Enclosure (> 90 dBA)';
  complianceBiLobe: 'Aman (< 85 dBA)' | 'Wajib APD (85–90 dBA)' | 'Perlu Enclosure (> 90 dBA)';
  sources: NoiseSourceBreakdown[];
  distanceCurve: { distanceM: number; triDba: number; biDba: number; bareBiDba: number }[];
}

export interface BlowerParams {
  lobeType: LobeType;
  rpm: number; // 900 - 2900 RPM
  pressureKpa: number; // 10 - 80 kPa gauge differential
  exploded: number; // 0 - 1
  cutaway: boolean;
  playing: boolean;
  feaDeformScale: number; // 1 - 40x
  vibrationMode: 1 | 2 | 3;
}

export interface BlowerMetrics {
  theoreticalFlowM3Min: number;
  slipLossM3Min: number;
  effectiveFlowM3Min: number;
  effectiveFlowCfm: number;
  volumetricEfficiencyPct: number;
  shaftPowerKw: number;
  motorRecommendedKw: number;
  dischargeTempC: number;
  pulsationRipplePct: number;
  pulsationFreqHz: number;
  shaftFreqHz: number;
  bareNoiseDba: number;
  silencedNoiseDba: number;
  silencerAttenuationDba: number;
  maxVonMisesMpa: number;
  safetyFactor: number;
  shaftDeflectionMm: number;
  framePeakStressMpa: number;
  naturalFreqsHz: [number, number, number];
  resonanceRatio: number;
  rmsVibrationMmS: number;
  vibrationGrade: 'Baik (Zone A)' | 'Diizinkan (Zone B)' | 'Waspada (Zone C)';
}

/**
 * Computes realistic Roots Blower thermodynamic, Fluent CFD pulsation,
 * Mechanical FEA stress, and modal vibration metrics for 3-Lobe vs Bi-Lobe.
 * Baseline geometry: DN125 class bare-shaft blower (displacement ~ 3.45 L/rev).
 */
export function computeBlowerMetrics(
  lobeType: LobeType,
  rpm: number,
  pressureKpa: number,
  vibrationMode: 1 | 2 | 3 = 1
): BlowerMetrics {
  const isTri = lobeType === '3lobes';
  const ambientTempC = 28;
  const pAtm = 101.325;
  const pressureRatio = (pAtm + pressureKpa) / pAtm;

  // 3-Lobe slightly smaller theoretical pocket area (~3.38 L/rev vs 3.56 L/rev)
  // but significantly lower internal slip leakage due to 2-line sealing vs 1-line.
  const displacementLRev = isTri ? 3.38 : 3.56;
  const theoreticalFlowM3Min = (displacementLRev * rpm) / 1000;

  // Slip leakage proportional to sqrt(deltaP) and rotor seal factor
  const slipFactor = isTri ? 0.088 : 0.125;
  const slipLossM3Min = slipFactor * Math.sqrt(pressureKpa) * (isTri ? 0.92 : 1.08);
  const effectiveFlowM3Min = Math.max(0.5, theoreticalFlowM3Min - slipLossM3Min);
  const effectiveFlowCfm = effectiveFlowM3Min * 35.3147;
  const volumetricEfficiencyPct = Math.min(
    96,
    Math.max(58, (effectiveFlowM3Min / theoreticalFlowM3Min) * 100)
  );

  // Adiabatic + mechanical efficiency power
  const mechEff = isTri ? 0.84 : 0.81;
  const shaftPowerKw = (theoreticalFlowM3Min * pressureKpa) / (60 * mechEff) + 0.65;
  const standardMotors = [5.5, 7.5, 11, 15, 18.5, 22, 30, 37];
  const motorRecommendedKw =
    standardMotors.find((kw) => kw >= shaftPowerKw * 1.15) ?? 37;

  // Discharge temperature rise (adiabatic gamma=1.4, Roots blower isochoric compression efficiency ~0.72-0.78)
  const thermalEff = isTri ? 0.78 : 0.73;
  const tAbsIn = ambientTempC + 273.15;
  const deltaT =
    (tAbsIn * (Math.pow(pressureRatio, 0.2857) - 1)) / thermalEff;
  const dischargeTempC = ambientTempC + deltaT;

  // ANSYS Fluent CFD Pulsation:
  // 3-Lobe produces 6 pulses/rev (~13.5% pressure ripple)
  // Bi-Lobe produces 4 pulses/rev (~36.5% pressure ripple due to sudden backflow)
  const pulsesPerRev = isTri ? 6 : 4;
  const shaftFreqHz = rpm / 60;
  const pulsationFreqHz = shaftFreqHz * pulsesPerRev;
  const pulsationRipplePct =
    (isTri ? 12.8 : 34.5) + (pressureKpa / 80) * (isTri ? 3.2 : 8.4);

  // Acoustic Noise (dBA) before & after Intake + Discharge Silencer
  const bareNoiseDba =
    78 +
    12 * Math.log10(rpm / 1000) +
    0.16 * pressureKpa +
    (isTri ? -4.5 : 3.2);
  const silencerAttenuationDba = isTri ? 22.5 : 19.5;
  const silencedNoiseDba = bareNoiseDba - silencerAttenuationDba;

  // ANSYS Mechanical FEA (Rotor + Shaft + Base Frame under DeltaP + V-belt pull)
  // Yield strength of Ductile Iron GGG-50 / Alloy Steel 42CrMo4 shaft = 310 MPa
  const baseLoadFactor = pressureKpa / 50;
  const maxVonMisesMpa =
    (isTri ? 46.5 : 64.8) * (0.45 + 0.65 * baseLoadFactor) +
    (rpm / 2900) * 8.5;
  const safetyFactor = Math.max(1.8, 310 / maxVonMisesMpa);
  const shaftDeflectionMm =
    (isTri ? 0.032 : 0.054) * (0.4 + 0.65 * baseLoadFactor);
  const framePeakStressMpa =
    (isTri ? 24.2 : 33.6) * (0.5 + 0.55 * baseLoadFactor);

  // ANSYS Mechanical Modal & Harmonic Vibration
  // Skid frame + motor + vertical intake silencer natural modes
  const naturalFreqsHz: [number, number, number] = isTri
    ? [58.4, 114.2, 196.5]
    : [56.8, 110.5, 189.0];
  const targetNatural = naturalFreqsHz[vibrationMode - 1];
  const resonanceRatio = pulsationFreqHz / targetNatural;

  // Proximity magnification factor (single-DOF damped harmonic response, zeta = 0.045)
  const zeta = 0.045;
  const r = resonanceRatio;
  const magnification =
    1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
  const baseVib = (isTri ? 1.15 : 2.35) * (0.5 + 0.5 * (pressureKpa / 60));
  const rmsVibrationMmS = Math.min(18.5, baseVib * (0.65 + 0.35 * magnification));

  let vibrationGrade: BlowerMetrics['vibrationGrade'] = 'Baik (Zone A)';
  if (rmsVibrationMmS > 4.5) {
    vibrationGrade = 'Waspada (Zone C)';
  } else if (rmsVibrationMmS > 2.3) {
    vibrationGrade = 'Diizinkan (Zone B)';
  }

  return {
    theoreticalFlowM3Min,
    slipLossM3Min,
    effectiveFlowM3Min,
    effectiveFlowCfm,
    volumetricEfficiencyPct,
    shaftPowerKw,
    motorRecommendedKw,
    dischargeTempC,
    pulsationRipplePct,
    pulsationFreqHz,
    shaftFreqHz,
    bareNoiseDba,
    silencedNoiseDba,
    silencerAttenuationDba,
    maxVonMisesMpa,
    safetyFactor,
    shaftDeflectionMm,
    framePeakStressMpa,
    naturalFreqsHz,
    resonanceRatio,
    rmsVibrationMmS,
    vibrationGrade,
  };
}

export interface CadComponentInfo {
  id: string;
  name: string;
  category: string;
  material: string;
  massKg: string;
  cadNote: string;
  cfdNote: string;
  feaNote: string;
}

export const CAD_COMPONENT_CATALOG: Record<string, CadComponentInfo> = {
  baseFrame: {
    id: 'baseFrame',
    name: 'Skid Base Frame (UNP 120 Structural Steel)',
    category: 'Struktur Dudukan',
    material: 'ASTM A36 / SS400 Welded C-Channel',
    massKg: '118 kg',
    cadNote:
      'Rangka dudukan terpadu dengan rel geser elektromotor, pedestal mesin presisi, dan 4 isolator vibrasi karet-baja.',
    cfdNote:
      'Menahan gaya dorong aerodinamika pipa hisap-buang tanpa menghambat sirkulasi pendinginan casing bawah.',
    feaNote:
      'Tegangan Von Mises maksimum 24–34 MPa pada sambungan las pedestal blower; faktor keamanan > 6.5.',
  },
  bareShaftBlower: {
    id: 'bareShaftBlower',
    name: 'Bare-Shaft Roots Blower Unit',
    category: 'Mesin Utama',
    material: 'Casing FC250 Cast Iron · Rotor GGG-50 / 42CrMo4',
    massKg: '164 kg',
    cadNote:
      'Rumah rotor bersirip pendingin, timing gear heliks terendam oli, bearing roller ganda, dan poros input keyway.',
    cfdNote:
      'Ruang kompresi isokorik; 3-Lobe mengurangi aliran balik (backflow pulse) hingga 60% dibanding Bi-Lobe.',
    feaNote:
      'Konsentrasi tegangan berada pada pangkal lobe (root fillet) dan alur pasak (keyway) poros penggerak.',
  },
  rotors: {
    id: 'rotors',
    name: 'Synchronized Intermeshing Lobes',
    category: 'Elemen Putar Presisi',
    material: 'Nodular Cast Iron GGG-50 CNC Profiled',
    massKg: '42 kg (Pair)',
    cadNote:
      'Profil epikikloid-hipokikloid konjugat dengan celah operasi presisi 0.12 mm antara dua rotor kontra-rotasi.',
    cfdNote:
      '3-Lobe menghasilkan 6 pulsa per putaran (aliran lebih rata); Bi-Lobe menghasilkan 4 pulsa per putaran dengan puncak tekanan tajam.',
    feaNote:
      'Rotor 3-Lobe memiliki kekakuan lentur (section modulus) 38% lebih tinggi terhadap beban ΔP melintang.',
  },
  electricMotor: {
    id: 'electricMotor',
    name: 'Electromotor TEFC 3-Phase Induction',
    category: 'Penggerak Utama',
    material: 'IEC 160M/180M Cast Iron Frame · Copper Winding',
    massKg: '132 kg',
    cadNote:
      'Motor induksi 4-pole bersirip pendingin radial, terminal box samping, eyebolt angkat, dan kaki baut terpasang pada rel pengencang.',
    cfdNote:
      'Aliran udara pendingin eksternal melalui cowl kipas belakang menjaga suhu stator di bawah batas isolasi Class F.',
    feaNote:
      'Beban tarik V-belt bekerja pada ujung poros DE motor dan ditransfer ke rel geser rangka bawah.',
  },
  beltDrive: {
    id: 'beltDrive',
    name: 'V-Belt Pulley Drive & Safety Guard',
    category: 'Transmisi Daya',
    material: 'GG25 Taper-Lock Pulleys · 3x SPB Belts · Perforated Guard',
    massKg: '26 kg',
    cadNote:
      'Sistem transmisi sabuk 3-alur dengan rasio puli presisi dan pelindung jaring baja standar keselamatan industri.',
    cfdNote:
      'Pelindung berlubang memungkinkan disipasi panas gesekan sabuk V selama operasi kontinu.',
    feaNote:
      'Gaya tarik sabuk statis + dinamis menimbulkan momen lentur tambahan pada overhang poros bare-shaft blower.',
  },
  intakeSilencer: {
    id: 'intakeSilencer',
    name: 'Intake Filter-Silencer (Sisi Hisap)',
    category: 'Akustik & Filtrasi',
    material: 'Carbon Steel Powder-Coated · Perforated SS304 Core',
    massKg: '28 kg',
    cadNote:
      'Terpasang vertikal di flensa atas DN125 lengkap dengan tudung hujan, elemen filter udara, dan ruang baffle penyerap suara.',
    cfdNote:
      'Menurunkan kecepatan masuk udara dan menstabilkan profil tekanan hisap dengan pressure drop < 1.2 kPa.',
    feaNote:
      'Berperan sebagai massa kantilever atas pada analisis modal (Mode 2: goyangan lateral pada 110–115 Hz).',
  },
  dischargeSilencer: {
    id: 'dischargeSilencer',
    name: 'Discharge Silencer & Relief Manifold',
    category: 'Akustik & Keselamatan',
    material: 'Schedule 40 Carbon Steel · Spring PRV · Bourdon Gauge',
    massKg: '46 kg',
    cadNote:
      'Silencer reaktif horizontal pada flensa tekan bawah, ditopang sadel baja ke skid frame, lengkap dengan katup pelepas tekanan (PRV) dan sambungan fleksibel.',
    cfdNote:
      'Ruang ekspansi dua-bilik meredam gelombang pulsa tekanan (BPF) sebelum memasuki jaringan pipa proses.',
    feaNote:
      'Ekspansi termal pipa tekan diredam oleh flexible bellows agar flensa casing blower bebas tegangan berlebih.',
  },
};

function logSumDb(levels: number[]): number {
  const sum = levels.reduce((acc, db) => acc + Math.pow(10, db / 10), 0);
  return 10 * Math.log10(Math.max(1e-6, sum));
}

export function computeAcousticAnalysis(
  rpm: number,
  pressureKpa: number,
  distanceM: number,
  hasIntakeSilencer: boolean,
  hasDischargeSilencer: boolean,
  hasEnclosure: boolean
): AcousticAnalysisResult {
  const octaveFreqs = [
    { freqHz: 63, label: '63 Hz', aWeight: -26.2, inLoss: 7.5, disLoss: 12.0, encLoss: 7.0 },
    { freqHz: 125, label: '125 Hz', aWeight: -16.1, inLoss: 12.0, disLoss: 16.5, encLoss: 10.5 },
    { freqHz: 250, label: '250 Hz', aWeight: -8.6, inLoss: 17.5, disLoss: 19.0, encLoss: 14.0 },
    { freqHz: 500, label: '500 Hz', aWeight: -3.2, inLoss: 22.0, disLoss: 16.0, encLoss: 17.5 },
    { freqHz: 1000, label: '1 kHz', aWeight: 0.0, inLoss: 24.5, disLoss: 14.0, encLoss: 21.0 },
    { freqHz: 2000, label: '2 kHz', aWeight: 1.2, inLoss: 21.0, disLoss: 11.5, encLoss: 23.0 },
    { freqHz: 4000, label: '4 kHz', aWeight: 1.0, inLoss: 17.0, disLoss: 9.5, encLoss: 24.0 },
    { freqHz: 8000, label: '8 kHz', aWeight: -1.1, inLoss: 13.5, disLoss: 8.0, encLoss: 22.0 },
  ];

  const bpf3LobeHz = (rpm / 60) * 6;
  const bpfBiLobeHz = (rpm / 60) * 4;

  // Base aerodynamic + pulsation level scaling from RPM and Pressure
  const rpmShift = 13.5 * Math.log10(rpm / 1500);
  const pressShift = 0.145 * pressureKpa;
  const distLoss = 20 * Math.log10(Math.max(1, distanceM) / 1.0);

  // Baseline unattenuated octave spectrum (dB unweighted at 1m)
  const baseSpectrum = [83.0, 88.5, 91.0, 90.0, 87.5, 84.5, 80.5, 75.5];

  const bands: OctaveBandPoint[] = octaveFreqs.map((b, idx) => {
    // Tonal BPF boost centered near the band matching each rotor's BPF & 2xBPF
    const distTri = Math.abs(Math.log2(b.freqHz / bpf3LobeHz));
    const distBi = Math.abs(Math.log2(b.freqHz / bpfBiLobeHz));

    const tonalTri = distTri < 0.85 ? 5.2 * (1 - distTri / 0.85) : 0;
    const tonalBi = distBi < 0.95 ? 11.4 * (1 - distBi / 0.95) : 0;

    // A-weighted bare levels at selected distance
    const bare3LobeDb =
      baseSpectrum[idx] + rpmShift + pressShift + tonalTri - 2.4 + b.aWeight - distLoss;
    const bareBiLobeDb =
      baseSpectrum[idx] + rpmShift + pressShift + tonalBi + 1.8 + b.aWeight - distLoss;

    // Combined insertion loss of active silencers
    // Intake silencer dominates mid/high suction noise; Discharge silencer dominates low/mid BPF
    const intakeLossDb = hasIntakeSilencer ? b.inLoss * 0.52 : 0;
    const dischargeLossDb = hasDischargeSilencer ? b.disLoss * 0.55 : 0;
    const enclosureLossDb = hasEnclosure ? b.encLoss : 0;

    // Physical floor: structure-borne frame/motor radiation prevents infinite attenuation
    const motorFloorDb = 66 + rpmShift * 0.6 + b.aWeight - distLoss;

    const silenced3LobeDb = logSumDb([
      bare3LobeDb - intakeLossDb - dischargeLossDb - enclosureLossDb,
      motorFloorDb - (hasEnclosure ? enclosureLossDb * 0.85 : 0),
    ]);
    const silencedBiLobeDb = logSumDb([
      bareBiLobeDb - intakeLossDb - dischargeLossDb * 0.92 - enclosureLossDb,
      motorFloorDb + 1.5 - (hasEnclosure ? enclosureLossDb * 0.85 : 0),
    ]);

    return {
      freqHz: b.freqHz,
      label: b.label,
      bare3LobeDb,
      bareBiLobeDb,
      silenced3LobeDb,
      silencedBiLobeDb,
      intakeLossDb,
      dischargeLossDb,
      enclosureLossDb,
    };
  });

  const bare3LobeDba = logSumDb(bands.map((b) => b.bare3LobeDb));
  const bareBiLobeDba = logSumDb(bands.map((b) => b.bareBiLobeDb));
  const total3LobeDba = logSumDb(bands.map((b) => b.silenced3LobeDb));
  const totalBiLobeDba = logSumDb(bands.map((b) => b.silencedBiLobeDb));

  // Permenaker No. 5/2018 & ISO 1999 (85 dBA for 8 hours, 3 dB exchange rate)
  const calcAllowableHours = (dba: number) =>
    Math.min(24, Math.max(0.05, 8 * Math.pow(2, (85 - dba) / 3)));

  const classify = (
    dba: number
  ): AcousticAnalysisResult['compliance3Lobe'] => {
    if (dba <= 85) return 'Aman (< 85 dBA)';
    if (dba <= 90) return 'Wajib APD (85–90 dBA)';
    return 'Perlu Enclosure (> 90 dBA)';
  };

  // Component source breakdown (1m reference shifted by distanceM)
  const encCut = hasEnclosure ? 16.5 : 0;
  const sources: NoiseSourceBreakdown[] = [
    {
      id: 'intake',
      sourceName: 'Intake Suction & Filter-Silencer',
      triDba: (hasIntakeSilencer ? 74.5 : 95.2) + rpmShift + pressShift * 0.4 - distLoss - encCut,
      biDba: (hasIntakeSilencer ? 77.8 : 99.6) + rpmShift + pressShift * 0.4 - distLoss - encCut,
      notes: hasIntakeSilencer
        ? 'Teredam baffle & elemen filter (-20.7 dBA pada suction)'
        : 'Tanpa intake silencer: turbulensi udara hisap langsung ke atmosfer',
    },
    {
      id: 'discharge',
      sourceName: 'Discharge Manifold & Silencer',
      triDba: (hasDischargeSilencer ? 73.2 : 93.8) + rpmShift * 0.8 + pressShift - distLoss - encCut,
      biDba: (hasDischargeSilencer ? 79.4 : 101.2) + rpmShift * 0.8 + pressShift - distLoss - encCut,
      notes: hasDischargeSilencer
        ? 'Ruang reaktif 2-bilik meredam pulsa tekanan BPF'
        : 'Tanpa discharge silencer: gelombang kejut pulsa keluar bebas',
    },
    {
      id: 'casing',
      sourceName: 'Radiasi Casing Bare-Shaft & Rotor',
      triDba: 72.8 + rpmShift * 0.7 + pressShift * 0.65 - distLoss - encCut,
      biDba: 76.5 + rpmShift * 0.7 + pressShift * 0.65 - distLoss - encCut,
      notes: 'Radiasi struktur besi cor FC250 akibat gaya pulsa internal',
    },
    {
      id: 'motor',
      sourceName: 'Electromotor TEFC (Kipas Pendingin)',
      triDba: 71.0 + rpmShift * 0.9 - distLoss - encCut * 0.9,
      biDba: 71.5 + rpmShift * 0.9 - distLoss - encCut * 0.9,
      notes: 'Kebisingan aerodinamika kipas cowl belakang motor induksi',
    },
    {
      id: 'frame',
      sourceName: 'Skid Frame, V-Belt & Isolator',
      triDba: 64.2 + rpmShift * 0.6 - distLoss - encCut * 0.7,
      biDba: 67.4 + rpmShift * 0.6 - distLoss - encCut * 0.7,
      notes: 'Getaran struktur UNP 120 yang diredam oleh 4 elastomer isolator',
    },
  ];

  // Distance decay curve 1m to 30m
  const distances = [1, 2, 3, 5, 8, 10, 15, 20, 25, 30];
  const distanceCurve = distances.map((d) => {
    const dDelta = 20 * Math.log10(d / Math.max(1, distanceM));
    return {
      distanceM: d,
      triDba: total3LobeDba - dDelta,
      biDba: totalBiLobeDba - dDelta,
      bareBiDba: bareBiLobeDba - dDelta,
    };
  });

  return {
    bands,
    bare3LobeDba,
    bareBiLobeDba,
    total3LobeDba,
    totalBiLobeDba,
    attenuation3LobeDb: bare3LobeDba - total3LobeDba,
    attenuationBiLobeDb: bareBiLobeDba - totalBiLobeDba,
    bpf3LobeHz,
    bpfBiLobeHz,
    oshaLimitHours3Lobe: calcAllowableHours(total3LobeDba),
    oshaLimitHoursBiLobe: calcAllowableHours(totalBiLobeDba),
    compliance3Lobe: classify(total3LobeDba),
    complianceBiLobe: classify(totalBiLobeDba),
    sources,
    distanceCurve,
  };
}

