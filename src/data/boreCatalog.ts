import type { LobeType } from './blowerPhysics';

export interface BoreMechanicalSpec {
  // Bare-shaft blower body & impeller (rotor) dimensions (mm)
  blowerLengthMm: number;
  blowerWidthMm: number;
  blowerHeightMm: number;
  impellerOdMm: number;
  impellerLengthMm: number;
  centerDistMm: number;
  shaftDiamMm: number;
  blowerWeightKg: number;
  // Base skid structural channel
  skidProfile: string;
  skidLengthMm: number;
  skidWidthMm: number;
  skidHeightMm: number;
  skidWeightKg: number;
  // Accessories baseline dimensions (mm)
  intakeSilencerOdMm: number;
  intakeSilencerHeightMm: number;
  dischargeSilencerOdMm: number;
  dischargeSilencerLenMm: number;
  flexibleJointLenMm: number;
  checkValveFaceMm: number;
  safetyValveSize: string;
  beltProfile: string;
  gaugeSpec: string;
  accessoriesWeightKg: number;
}

export interface BoreClassSpec {
  boreMm: number;
  dnLabel: string;
  modelCode: string;
  inchLabel: string;
  flangeStd: string;
  dutyClass: 'Ringan / Akuakultur' | 'Menengah / IPAL & STP' | 'Berat / Industri & Pneumatik';
  rpmMin: number;
  rpmMax: number;
  rpmTiers: number[];
  maxPressureKpa: number;
  pressureStepsKpa: number[];
  displacementTriLRev: number;
  displacementBiLRev: number;
  slipCoeffTri: number;
  slipCoeffBi: number;
  mechEffBase: number;
  frictionKwBase: number;
  typicalApps: string;
  mech: BoreMechanicalSpec;
}

export interface IecMotorDim {
  powerKw: number;
  frameSize: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  shaftDiamMm: number;
  weightKg: number;
}

export interface PackageDimensions {
  boreMm: number;
  modelCode: string;
  // Blower body & impeller
  blowerLengthMm: number;
  blowerWidthMm: number;
  blowerHeightMm: number;
  impellerOdMm: number;
  impellerLengthMm: number;
  centerDistMm: number;
  shaftDiamMm: number;
  blowerWeightKg: number;
  // Motor body (dynamically matched to active kW)
  motor: IecMotorDim;
  // Skid base frame (expanded dynamically if larger motor requires extra width/length)
  skidProfile: string;
  skidLengthMm: number;
  skidWidthMm: number;
  skidHeightMm: number;
  skidWeightKg: number;
  // Overall package footprint
  totalLengthMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  totalWeightKg: number;
  // Accessories
  intakeSilencerOdMm: number;
  intakeSilencerHeightMm: number;
  dischargeSilencerOdMm: number;
  dischargeSilencerLenMm: number;
  flexibleJointSpec: string;
  checkValveSpec: string;
  safetyValveSpec: string;
  beltDriveSpec: string;
  gaugeSpec: string;
  // Normalized 3D viewport scale factors relative to DN125 baseline
  scaleBlower3D: number;
  scaleMotor3D: number;
  scaleSkidX3D: number;
  scaleSkidZ3D: number;
  scaleAccessory3D: number;
}

export interface OperatingPointResult {
  rpm: number;
  pressureKpa: number;
  qTheoM3Min: number;
  slipLossM3Min: number;
  qsM3Min: number;
  qsCfm: number;
  volEffPct: number;
  shaftPowerKw: number;
  motorKw: number;
  dischargeTempC: number;
}

export const STANDARD_IEC_MOTORS_KW: number[] = [
  0.55, 0.75, 1.1, 1.5, 2.2, 3.0, 3.7, 4.0, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37,
  45, 55, 75, 90, 110, 132, 160, 185, 200, 220, 250, 280, 315,
];

/**
 * Standard 4-pole (1450 RPM) IEC 60034 TEFC Cast Iron motor body envelopes.
 */
const IEC_MOTOR_TABLE: IecMotorDim[] = [
  { powerKw: 0.55, frameSize: 'IEC 80M', lengthMm: 295, widthMm: 158, heightMm: 200, shaftDiamMm: 19, weightKg: 14 },
  { powerKw: 0.75, frameSize: 'IEC 80M', lengthMm: 295, widthMm: 158, heightMm: 200, shaftDiamMm: 19, weightKg: 16 },
  { powerKw: 1.1, frameSize: 'IEC 90S', lengthMm: 325, widthMm: 176, heightMm: 222, shaftDiamMm: 24, weightKg: 20 },
  { powerKw: 1.5, frameSize: 'IEC 90L', lengthMm: 350, widthMm: 176, heightMm: 222, shaftDiamMm: 24, weightKg: 24 },
  { powerKw: 2.2, frameSize: 'IEC 100L', lengthMm: 385, widthMm: 198, heightMm: 248, shaftDiamMm: 28, weightKg: 32 },
  { powerKw: 3.0, frameSize: 'IEC 100L', lengthMm: 395, widthMm: 198, heightMm: 248, shaftDiamMm: 28, weightKg: 36 },
  { powerKw: 3.7, frameSize: 'IEC 112M', lengthMm: 410, widthMm: 224, heightMm: 274, shaftDiamMm: 28, weightKg: 42 },
  { powerKw: 4.0, frameSize: 'IEC 112M', lengthMm: 410, widthMm: 224, heightMm: 274, shaftDiamMm: 28, weightKg: 44 },
  { powerKw: 5.5, frameSize: 'IEC 132S', lengthMm: 470, widthMm: 262, heightMm: 318, shaftDiamMm: 38, weightKg: 62 },
  { powerKw: 7.5, frameSize: 'IEC 132M', lengthMm: 505, widthMm: 262, heightMm: 318, shaftDiamMm: 38, weightKg: 74 },
  { powerKw: 11, frameSize: 'IEC 160M', lengthMm: 615, widthMm: 316, heightMm: 388, shaftDiamMm: 42, weightKg: 108 },
  { powerKw: 15, frameSize: 'IEC 160L', lengthMm: 655, widthMm: 316, heightMm: 388, shaftDiamMm: 42, weightKg: 128 },
  { powerKw: 18.5, frameSize: 'IEC 180M', lengthMm: 695, widthMm: 356, heightMm: 432, shaftDiamMm: 48, weightKg: 162 },
  { powerKw: 22, frameSize: 'IEC 180L', lengthMm: 735, widthMm: 356, heightMm: 432, shaftDiamMm: 48, weightKg: 184 },
  { powerKw: 30, frameSize: 'IEC 200L', lengthMm: 785, widthMm: 396, heightMm: 486, shaftDiamMm: 55, weightKg: 245 },
  { powerKw: 37, frameSize: 'IEC 225S', lengthMm: 830, widthMm: 442, heightMm: 545, shaftDiamMm: 60, weightKg: 305 },
  { powerKw: 45, frameSize: 'IEC 225M', lengthMm: 865, widthMm: 442, heightMm: 545, shaftDiamMm: 60, weightKg: 345 },
  { powerKw: 55, frameSize: 'IEC 250M', lengthMm: 935, widthMm: 492, heightMm: 608, shaftDiamMm: 65, weightKg: 420 },
  { powerKw: 75, frameSize: 'IEC 280S', lengthMm: 1010, widthMm: 550, heightMm: 682, shaftDiamMm: 75, weightKg: 545 },
  { powerKw: 90, frameSize: 'IEC 280M', lengthMm: 1065, widthMm: 550, heightMm: 682, shaftDiamMm: 75, weightKg: 625 },
  { powerKw: 110, frameSize: 'IEC 315S', lengthMm: 1190, widthMm: 625, heightMm: 790, shaftDiamMm: 80, weightKg: 820 },
  { powerKw: 132, frameSize: 'IEC 315M', lengthMm: 1295, widthMm: 625, heightMm: 790, shaftDiamMm: 80, weightKg: 930 },
  { powerKw: 160, frameSize: 'IEC 315L', lengthMm: 1345, widthMm: 625, heightMm: 790, shaftDiamMm: 80, weightKg: 1040 },
  { powerKw: 185, frameSize: 'IEC 315L', lengthMm: 1380, widthMm: 625, heightMm: 790, shaftDiamMm: 80, weightKg: 1120 },
  { powerKw: 200, frameSize: 'IEC 315L', lengthMm: 1410, widthMm: 625, heightMm: 790, shaftDiamMm: 80, weightKg: 1190 },
  { powerKw: 220, frameSize: 'IEC 355M', lengthMm: 1520, widthMm: 705, heightMm: 910, shaftDiamMm: 95, weightKg: 1520 },
  { powerKw: 250, frameSize: 'IEC 355M', lengthMm: 1560, widthMm: 705, heightMm: 910, shaftDiamMm: 95, weightKg: 1680 },
  { powerKw: 280, frameSize: 'IEC 355L', lengthMm: 1640, widthMm: 705, heightMm: 910, shaftDiamMm: 95, weightKg: 1850 },
  { powerKw: 315, frameSize: 'IEC 355L', lengthMm: 1690, widthMm: 705, heightMm: 910, shaftDiamMm: 95, weightKg: 1990 },
];

export function getIecMotorDimensions(powerKw: number): IecMotorDim {
  return (
    IEC_MOTOR_TABLE.find((m) => m.powerKw >= powerKw) ??
    IEC_MOTOR_TABLE[IEC_MOTOR_TABLE.length - 1]
  );
}

export const BORE_CLASS_CATALOG: BoreClassSpec[] = [
  {
    boreMm: 40,
    dnLabel: 'DN40',
    modelCode: 'RB-40',
    inchLabel: '1½"',
    flangeStd: 'JIS 10K - 40A',
    dutyClass: 'Ringan / Akuakultur',
    rpmMin: 1150,
    rpmMax: 2900,
    rpmTiers: [1150, 1450, 1750, 2200, 2900],
    maxPressureKpa: 60,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60],
    displacementTriLRev: 0.62,
    displacementBiLRev: 0.66,
    slipCoeffTri: 0.024,
    slipCoeffBi: 0.036,
    mechEffBase: 0.78,
    frictionKwBase: 0.16,
    typicalApps: 'Kolam tambak kecil, aerasi STP domestik, bak elektroplating',
    mech: {
      blowerLengthMm: 370,
      blowerWidthMm: 270,
      blowerHeightMm: 285,
      impellerOdMm: 108,
      impellerLengthMm: 105,
      centerDistMm: 72,
      shaftDiamMm: 24,
      blowerWeightKg: 48,
      skidProfile: 'UNP 80',
      skidLengthMm: 760,
      skidWidthMm: 460,
      skidHeightMm: 80,
      skidWeightKg: 36,
      intakeSilencerOdMm: 165,
      intakeSilencerHeightMm: 390,
      dischargeSilencerOdMm: 140,
      dischargeSilencerLenMm: 420,
      flexibleJointLenMm: 120,
      checkValveFaceMm: 52,
      safetyValveSize: '1" BSP / DN25',
      beltProfile: '2×SPZ (V-Belt)',
      gaugeSpec: 'Ø63 mm · 0–100 kPa',
      accessoriesWeightKg: 26,
    },
  },
  {
    boreMm: 50,
    dnLabel: 'DN50',
    modelCode: 'RB-50',
    inchLabel: '2"',
    flangeStd: 'JIS 10K - 50A',
    dutyClass: 'Ringan / Akuakultur',
    rpmMin: 1050,
    rpmMax: 2800,
    rpmTiers: [1050, 1450, 1750, 2200, 2800],
    maxPressureKpa: 60,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60],
    displacementTriLRev: 1.05,
    displacementBiLRev: 1.12,
    slipCoeffTri: 0.032,
    slipCoeffBi: 0.048,
    mechEffBase: 0.79,
    frictionKwBase: 0.24,
    typicalApps: 'IPAL perkantoran/hotel, aerasi kolam bioflok, pengeringan lokal',
    mech: {
      blowerLengthMm: 425,
      blowerWidthMm: 305,
      blowerHeightMm: 325,
      impellerOdMm: 126,
      impellerLengthMm: 132,
      centerDistMm: 84,
      shaftDiamMm: 28,
      blowerWeightKg: 66,
      skidProfile: 'UNP 80',
      skidLengthMm: 830,
      skidWidthMm: 510,
      skidHeightMm: 80,
      skidWeightKg: 46,
      intakeSilencerOdMm: 190,
      intakeSilencerHeightMm: 440,
      dischargeSilencerOdMm: 165,
      dischargeSilencerLenMm: 480,
      flexibleJointLenMm: 135,
      checkValveFaceMm: 60,
      safetyValveSize: '1¼" BSP / DN32',
      beltProfile: '2×SPA (V-Belt)',
      gaugeSpec: 'Ø63 mm · 0–100 kPa',
      accessoriesWeightKg: 34,
    },
  },
  {
    boreMm: 65,
    dnLabel: 'DN65',
    modelCode: 'RB-65',
    inchLabel: '2½"',
    flangeStd: 'JIS 10K - 65A',
    dutyClass: 'Ringan / Akuakultur',
    rpmMin: 1000,
    rpmMax: 2650,
    rpmTiers: [1000, 1350, 1750, 2150, 2650],
    maxPressureKpa: 70,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70],
    displacementTriLRev: 1.85,
    displacementBiLRev: 1.96,
    slipCoeffTri: 0.046,
    slipCoeffBi: 0.068,
    mechEffBase: 0.80,
    frictionKwBase: 0.36,
    typicalApps: 'WWTP komersial, backwash sand filter, konveyor udara ringan',
    mech: {
      blowerLengthMm: 495,
      blowerWidthMm: 350,
      blowerHeightMm: 375,
      impellerOdMm: 150,
      impellerLengthMm: 165,
      centerDistMm: 100,
      shaftDiamMm: 32,
      blowerWeightKg: 92,
      skidProfile: 'UNP 100',
      skidLengthMm: 900,
      skidWidthMm: 570,
      skidHeightMm: 100,
      skidWeightKg: 62,
      intakeSilencerOdMm: 220,
      intakeSilencerHeightMm: 500,
      dischargeSilencerOdMm: 195,
      dischargeSilencerLenMm: 560,
      flexibleJointLenMm: 145,
      checkValveFaceMm: 68,
      safetyValveSize: '1½" BSP / DN40',
      beltProfile: '2×SPA (V-Belt)',
      gaugeSpec: 'Ø100 mm · 0–100 kPa',
      accessoriesWeightKg: 46,
    },
  },
  {
    boreMm: 80,
    dnLabel: 'DN80',
    modelCode: 'RB-80',
    inchLabel: '3"',
    flangeStd: 'JIS 10K - 80A',
    dutyClass: 'Menengah / IPAL & STP',
    rpmMin: 950,
    rpmMax: 2450,
    rpmTiers: [950, 1250, 1550, 1950, 2450],
    maxPressureKpa: 80,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70, 80],
    displacementTriLRev: 3.15,
    displacementBiLRev: 3.34,
    slipCoeffTri: 0.068,
    slipCoeffBi: 0.102,
    mechEffBase: 0.81,
    frictionKwBase: 0.52,
    typicalApps: 'Aerasi STP/IPAL kawasan, pabrik tekstil, tambak udang intensif',
    mech: {
      blowerLengthMm: 560,
      blowerWidthMm: 390,
      blowerHeightMm: 420,
      impellerOdMm: 180,
      impellerLengthMm: 195,
      centerDistMm: 120,
      shaftDiamMm: 35,
      blowerWeightKg: 118,
      skidProfile: 'UNP 100',
      skidLengthMm: 980,
      skidWidthMm: 640,
      skidHeightMm: 100,
      skidWeightKg: 78,
      intakeSilencerOdMm: 260,
      intakeSilencerHeightMm: 580,
      dischargeSilencerOdMm: 220,
      dischargeSilencerLenMm: 640,
      flexibleJointLenMm: 155,
      checkValveFaceMm: 76,
      safetyValveSize: '2" Flange / DN50',
      beltProfile: '3×SPA (V-Belt)',
      gaugeSpec: 'Ø100 mm · 0–160 kPa',
      accessoriesWeightKg: 58,
    },
  },
  {
    boreMm: 100,
    dnLabel: 'DN100',
    modelCode: 'RB-100',
    inchLabel: '4"',
    flangeStd: 'JIS 10K - 100A',
    dutyClass: 'Menengah / IPAL & STP',
    rpmMin: 900,
    rpmMax: 2250,
    rpmTiers: [900, 1200, 1500, 1850, 2250],
    maxPressureKpa: 80,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70, 80],
    displacementTriLRev: 5.45,
    displacementBiLRev: 5.78,
    slipCoeffTri: 0.095,
    slipCoeffBi: 0.142,
    mechEffBase: 0.82,
    frictionKwBase: 0.72,
    typicalApps: 'IPAL industri makanan & minuman, pengangkutan serbuk plastik',
    mech: {
      blowerLengthMm: 645,
      blowerWidthMm: 450,
      blowerHeightMm: 485,
      impellerOdMm: 215,
      impellerLengthMm: 240,
      centerDistMm: 145,
      shaftDiamMm: 42,
      blowerWeightKg: 152,
      skidProfile: 'UNP 120',
      skidLengthMm: 1120,
      skidWidthMm: 740,
      skidHeightMm: 120,
      skidWeightKg: 98,
      intakeSilencerOdMm: 310,
      intakeSilencerHeightMm: 660,
      dischargeSilencerOdMm: 270,
      dischargeSilencerLenMm: 740,
      flexibleJointLenMm: 170,
      checkValveFaceMm: 88,
      safetyValveSize: '2" Flange / DN50',
      beltProfile: '3×SPB (V-Belt)',
      gaugeSpec: 'Ø100 mm · 0–160 kPa',
      accessoriesWeightKg: 74,
    },
  },
  {
    boreMm: 125,
    dnLabel: 'DN125',
    modelCode: 'RB-125',
    inchLabel: '5"',
    flangeStd: 'JIS 10K - 125A',
    dutyClass: 'Menengah / IPAL & STP',
    rpmMin: 850,
    rpmMax: 2050,
    rpmTiers: [850, 1150, 1450, 1750, 2050],
    maxPressureKpa: 80,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70, 80],
    displacementTriLRev: 8.85,
    displacementBiLRev: 9.35,
    slipCoeffTri: 0.132,
    slipCoeffBi: 0.195,
    mechEffBase: 0.83,
    frictionKwBase: 0.98,
    typicalApps: 'WWTP skala kota, aerasi MBBR/MBR, pneumatic conveying semen',
    mech: {
      blowerLengthMm: 740,
      blowerWidthMm: 520,
      blowerHeightMm: 550,
      impellerOdMm: 255,
      impellerLengthMm: 290,
      centerDistMm: 170,
      shaftDiamMm: 48,
      blowerWeightKg: 196,
      skidProfile: 'UNP 120',
      skidLengthMm: 1280,
      skidWidthMm: 840,
      skidHeightMm: 120,
      skidWeightKg: 118,
      intakeSilencerOdMm: 365,
      intakeSilencerHeightMm: 760,
      dischargeSilencerOdMm: 320,
      dischargeSilencerLenMm: 860,
      flexibleJointLenMm: 185,
      checkValveFaceMm: 98,
      safetyValveSize: '2½" Flange / DN65',
      beltProfile: '3×SPB (V-Belt)',
      gaugeSpec: 'Ø100 mm · 0–160 kPa',
      accessoriesWeightKg: 94,
    },
  },
  {
    boreMm: 150,
    dnLabel: 'DN150',
    modelCode: 'RB-150',
    inchLabel: '6"',
    flangeStd: 'JIS 10K - 150A',
    dutyClass: 'Menengah / IPAL & STP',
    rpmMin: 800,
    rpmMax: 1900,
    rpmTiers: [800, 1050, 1300, 1600, 1900],
    maxPressureKpa: 80,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70, 80],
    displacementTriLRev: 14.6,
    displacementBiLRev: 15.4,
    slipCoeffTri: 0.185,
    slipCoeffBi: 0.275,
    mechEffBase: 0.84,
    frictionKwBase: 1.45,
    typicalApps: 'IPAL pabrik kertas & sawit, oksidasi desulfurisasi, fluidisasi abu',
    mech: {
      blowerLengthMm: 850,
      blowerWidthMm: 590,
      blowerHeightMm: 625,
      impellerOdMm: 300,
      impellerLengthMm: 350,
      centerDistMm: 200,
      shaftDiamMm: 55,
      blowerWeightKg: 278,
      skidProfile: 'UNP 150',
      skidLengthMm: 1460,
      skidWidthMm: 960,
      skidHeightMm: 150,
      skidWeightKg: 168,
      intakeSilencerOdMm: 430,
      intakeSilencerHeightMm: 880,
      dischargeSilencerOdMm: 380,
      dischargeSilencerLenMm: 980,
      flexibleJointLenMm: 200,
      checkValveFaceMm: 112,
      safetyValveSize: '3" Flange / DN80',
      beltProfile: '4×SPB (V-Belt)',
      gaugeSpec: 'Ø100 mm · 0–160 kPa',
      accessoriesWeightKg: 128,
    },
  },
  {
    boreMm: 200,
    dnLabel: 'DN200',
    modelCode: 'RB-200',
    inchLabel: '8"',
    flangeStd: 'JIS 10K - 200A',
    dutyClass: 'Berat / Industri & Pneumatik',
    rpmMin: 700,
    rpmMax: 1600,
    rpmTiers: [700, 920, 1150, 1380, 1600],
    maxPressureKpa: 80,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70, 80],
    displacementTriLRev: 29.8,
    displacementBiLRev: 31.4,
    slipCoeffTri: 0.295,
    slipCoeffBi: 0.435,
    mechEffBase: 0.85,
    frictionKwBase: 2.35,
    typicalApps: 'Municipal WWTP besar, pabrik semen/tepung, tungku pembakaran industri',
    mech: {
      blowerLengthMm: 1080,
      blowerWidthMm: 740,
      blowerHeightMm: 785,
      impellerOdMm: 375,
      impellerLengthMm: 460,
      centerDistMm: 250,
      shaftDiamMm: 70,
      blowerWeightKg: 485,
      skidProfile: 'UNP 180',
      skidLengthMm: 1820,
      skidWidthMm: 1180,
      skidHeightMm: 180,
      skidWeightKg: 265,
      intakeSilencerOdMm: 560,
      intakeSilencerHeightMm: 1120,
      dischargeSilencerOdMm: 480,
      dischargeSilencerLenMm: 1240,
      flexibleJointLenMm: 235,
      checkValveFaceMm: 135,
      safetyValveSize: '4" Flange / DN100',
      beltProfile: '5×SPC (V-Belt)',
      gaugeSpec: 'Ø150 mm · 0–160 kPa',
      accessoriesWeightKg: 215,
    },
  },
  {
    boreMm: 250,
    dnLabel: 'DN250',
    modelCode: 'RB-250',
    inchLabel: '10"',
    flangeStd: 'JIS 10K - 250A',
    dutyClass: 'Berat / Industri & Pneumatik',
    rpmMin: 650,
    rpmMax: 1450,
    rpmTiers: [650, 850, 1050, 1250, 1450],
    maxPressureKpa: 80,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70, 80],
    displacementTriLRev: 53.5,
    displacementBiLRev: 56.2,
    slipCoeffTri: 0.44,
    slipCoeffBi: 0.64,
    mechEffBase: 0.855,
    frictionKwBase: 3.6,
    typicalApps: 'PLTU (aerasi silo fly ash), petrokimia, instalasi pengolahan limbah pusat',
    mech: {
      blowerLengthMm: 1310,
      blowerWidthMm: 890,
      blowerHeightMm: 940,
      impellerOdMm: 455,
      impellerLengthMm: 560,
      centerDistMm: 305,
      shaftDiamMm: 85,
      blowerWeightKg: 790,
      skidProfile: 'UNP 200',
      skidLengthMm: 2160,
      skidWidthMm: 1380,
      skidHeightMm: 200,
      skidWeightKg: 420,
      intakeSilencerOdMm: 680,
      intakeSilencerHeightMm: 1320,
      dischargeSilencerOdMm: 580,
      dischargeSilencerLenMm: 1480,
      flexibleJointLenMm: 265,
      checkValveFaceMm: 158,
      safetyValveSize: '5" Flange / DN125',
      beltProfile: '6×SPC (V-Belt)',
      gaugeSpec: 'Ø150 mm · 0–160 kPa',
      accessoriesWeightKg: 340,
    },
  },
  {
    boreMm: 300,
    dnLabel: 'DN300',
    modelCode: 'RB-300',
    inchLabel: '12"',
    flangeStd: 'JIS 10K - 300A',
    dutyClass: 'Berat / Industri & Pneumatik',
    rpmMin: 600,
    rpmMax: 1300,
    rpmTiers: [600, 780, 960, 1130, 1300],
    maxPressureKpa: 80,
    pressureStepsKpa: [0, 10, 20, 30, 40, 50, 60, 70, 80],
    displacementTriLRev: 86.0,
    displacementBiLRev: 90.4,
    slipCoeffTri: 0.62,
    slipCoeffBi: 0.89,
    mechEffBase: 0.86,
    frictionKwBase: 4.9,
    typicalApps: 'Kilang & smelter, aerasi reaktor skala mega, transfer pneumatik curah',
    mech: {
      blowerLengthMm: 1560,
      blowerWidthMm: 1050,
      blowerHeightMm: 1120,
      impellerOdMm: 540,
      impellerLengthMm: 680,
      centerDistMm: 360,
      shaftDiamMm: 100,
      blowerWeightKg: 1240,
      skidProfile: 'UNP 250',
      skidLengthMm: 2520,
      skidWidthMm: 1580,
      skidHeightMm: 250,
      skidWeightKg: 620,
      intakeSilencerOdMm: 820,
      intakeSilencerHeightMm: 1540,
      dischargeSilencerOdMm: 690,
      dischargeSilencerLenMm: 1760,
      flexibleJointLenMm: 295,
      checkValveFaceMm: 182,
      safetyValveSize: '6" Flange / DN150',
      beltProfile: '8×SPC (V-Belt)',
      gaugeSpec: 'Ø150 mm · 0–160 kPa',
      accessoriesWeightKg: 495,
    },
  },
];

export function selectStandardMotorKw(shaftPowerKw: number): number {
  const safetyFactor = shaftPowerKw > 15 ? 1.12 : 1.15;
  const required = shaftPowerKw * safetyFactor;
  return (
    STANDARD_IEC_MOTORS_KW.find((kw) => kw >= required) ??
    STANDARD_IEC_MOTORS_KW[STANDARD_IEC_MOTORS_KW.length - 1]
  );
}

export function computeBorePoint(
  spec: BoreClassSpec,
  lobeType: LobeType,
  rpm: number,
  pressureKpa: number
): OperatingPointResult {
  const isTri = lobeType === '3lobes';
  const clampedP = Math.max(0, Math.min(spec.maxPressureKpa, pressureKpa));
  const displacement = isTri ? spec.displacementTriLRev : spec.displacementBiLRev;
  const slipCoeff = isTri ? spec.slipCoeffTri : spec.slipCoeffBi;

  const qTheoM3Min = (displacement * rpm) / 1000;
  // At 0 kPa gauge differential, slip leakage is zero
  const slipLossM3Min = clampedP === 0 ? 0 : slipCoeff * Math.sqrt(clampedP);
  const qsM3Min = Math.max(0.15, qTheoM3Min - slipLossM3Min);
  const qsCfm = qsM3Min * 35.3147;
  const volEffPct = Math.min(100, Math.max(55, (qsM3Min / qTheoM3Min) * 100));

  const mechEff = isTri ? spec.mechEffBase : spec.mechEffBase - 0.025;
  const speedRatio = rpm / spec.rpmMax;
  const frictionKw = spec.frictionKwBase * (0.45 + 0.55 * speedRatio);
  const compressionKw = (qTheoM3Min * clampedP) / (60 * mechEff);
  const shaftPowerKw = compressionKw + frictionKw;
  const motorKw = selectStandardMotorKw(shaftPowerKw);

  const ambientC = 28;
  const pAtm = 101.325;
  const pressureRatio = (pAtm + clampedP) / pAtm;
  const thermalEff = isTri ? 0.78 : 0.73;
  const deltaT =
    clampedP === 0
      ? 2.0 * speedRatio
      : ((ambientC + 273.15) * (Math.pow(pressureRatio, 0.2857) - 1)) / thermalEff;
  const dischargeTempC = ambientC + deltaT;

  return {
    rpm,
    pressureKpa: clampedP,
    qTheoM3Min,
    slipLossM3Min,
    qsM3Min,
    qsCfm,
    volEffPct,
    shaftPowerKw,
    motorKw,
    dischargeTempC,
  };
}

/**
 * Computes coordinated mechanical package dimensions (blower body/impeller,
 * matched IEC motor body, dynamic skid base frame, and all accessories)
 * for any bore diameter and operating motor power.
 */
export function computePackageDimensions(
  spec: BoreClassSpec,
  motorKw: number
): PackageDimensions {
  const motor = getIecMotorDimensions(motorKw);
  const m = spec.mech;

  // Skid dynamically expands if selected motor body exceeds nominal allowance
  const skidLengthMm = Math.max(
    m.skidLengthMm,
    Math.round((m.blowerWidthMm + motor.widthMm + 280) / 10) * 10
  );
  const skidWidthMm = Math.max(
    m.skidWidthMm,
    Math.round((Math.max(m.blowerLengthMm, motor.lengthMm) + 180) / 10) * 10
  );
  const totalLengthMm =
    skidLengthMm + m.dischargeSilencerLenMm + m.flexibleJointLenMm + m.checkValveFaceMm + 110;
  const totalWidthMm = Math.max(skidWidthMm, m.blowerLengthMm + 120);
  const totalHeightMm =
    m.skidHeightMm + Math.max(m.blowerHeightMm + m.intakeSilencerHeightMm, motor.heightMm + 60);
  const skidWeightExtra = Math.max(
    0,
    Math.round(((skidLengthMm * skidWidthMm - m.skidLengthMm * m.skidWidthMm) / 1000000) * 42)
  );
  const skidWeightKg = m.skidWeightKg + skidWeightExtra;
  const totalWeightKg = m.blowerWeightKg + motor.weightKg + skidWeightKg + m.accessoriesWeightKg;

  // Smooth 3D visual scale factors normalized around DN125 baseline
  const baseBlower = 255; // DN125 impeller OD
  const baseMotorLen = 655; // DN125 typical 15kW IEC 160L
  const scaleBlower3D = Math.min(1.58, Math.max(0.58, Math.pow(m.impellerOdMm / baseBlower, 0.72)));
  const scaleMotor3D = Math.min(1.55, Math.max(0.56, Math.pow(motor.lengthMm / baseMotorLen, 0.78)));
  const scaleSkidX3D = Math.min(1.52, Math.max(0.68, Math.pow(skidLengthMm / 1280, 0.72)));
  const scaleSkidZ3D = Math.min(1.48, Math.max(0.7, Math.pow(skidWidthMm / 840, 0.7)));
  const scaleAccessory3D = Math.min(
    1.48,
    Math.max(0.6, Math.pow(m.intakeSilencerOdMm / 365, 0.68))
  );

  return {
    boreMm: spec.boreMm,
    modelCode: spec.modelCode,
    blowerLengthMm: m.blowerLengthMm,
    blowerWidthMm: m.blowerWidthMm,
    blowerHeightMm: m.blowerHeightMm,
    impellerOdMm: m.impellerOdMm,
    impellerLengthMm: m.impellerLengthMm,
    centerDistMm: m.centerDistMm,
    shaftDiamMm: m.shaftDiamMm,
    blowerWeightKg: m.blowerWeightKg,
    motor,
    skidProfile: m.skidProfile,
    skidLengthMm,
    skidWidthMm,
    skidHeightMm: m.skidHeightMm,
    skidWeightKg,
    totalLengthMm,
    totalWidthMm,
    totalHeightMm,
    totalWeightKg,
    intakeSilencerOdMm: m.intakeSilencerOdMm,
    intakeSilencerHeightMm: m.intakeSilencerHeightMm,
    dischargeSilencerOdMm: m.dischargeSilencerOdMm,
    dischargeSilencerLenMm: m.dischargeSilencerLenMm,
    flexibleJointSpec: `${spec.dnLabel} · L ${m.flexibleJointLenMm} mm (${spec.flangeStd})`,
    checkValveSpec: `Wafer ${spec.dnLabel} · F-to-F ${m.checkValveFaceMm} mm`,
    safetyValveSpec: m.safetyValveSize,
    beltDriveSpec: m.beltProfile,
    gaugeSpec: m.gaugeSpec,
    scaleBlower3D,
    scaleMotor3D,
    scaleSkidX3D,
    scaleSkidZ3D,
    scaleAccessory3D,
  };
}

export interface BoreSummaryRow {
  spec: BoreClassSpec;
  qMinM3Min: number;
  qMaxM3Min: number;
  shaftMinKw: number;
  shaftMaxKw: number;
  motorMinKw: number;
  motorMaxKw: number;
  pkgAtMax: PackageDimensions;
}

export function computeBoreSummary(
  spec: BoreClassSpec,
  lobeType: LobeType
): BoreSummaryRow {
  const minRpmZeroP = computeBorePoint(spec, lobeType, spec.rpmMin, 0);
  const minRpmMaxP = computeBorePoint(spec, lobeType, spec.rpmMin, spec.maxPressureKpa);
  const minRpm10P = computeBorePoint(spec, lobeType, spec.rpmMin, 10);
  const maxRpmZeroP = computeBorePoint(spec, lobeType, spec.rpmMax, 0);
  const maxRpmMaxP = computeBorePoint(spec, lobeType, spec.rpmMax, spec.maxPressureKpa);

  return {
    spec,
    qMinM3Min: minRpmMaxP.qsM3Min,
    qMaxM3Min: maxRpmZeroP.qsM3Min,
    shaftMinKw: minRpmZeroP.shaftPowerKw,
    shaftMaxKw: maxRpmMaxP.shaftPowerKw,
    motorMinKw: minRpm10P.motorKw,
    motorMaxKw: maxRpmMaxP.motorKw,
    pkgAtMax: computePackageDimensions(spec, maxRpmMaxP.motorKw),
  };
}
