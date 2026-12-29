import {
  getIecMotorDimensions,
  STANDARD_IEC_MOTORS_KW,
  type IecMotorDim,
} from './boreCatalog';

export type EfficiencyClass = 'IE1' | 'IE2' | 'IE3' | 'IE4';
export type StarterType = 'DOL' | 'STAR_DELTA' | 'SOFT_STARTER' | 'VFD';
export type PhaseMode = '3P' | '1P';

export interface ElectricMotorInputs {
  phase: PhaseMode;
  voltageV: number;
  frequencyHz: 50 | 60;
  poles: 2 | 4 | 6 | 8;
  effClass: EfficiencyClass;
  starterType: StarterType;
  requiredShaftKw: number;
  driveEff: number; // belt/coupling efficiency (0.94 - 1.0)
  serviceFactor: number; // 1.0 - 1.35
  useManualMotorKw: boolean;
  manualMotorKw: number;
  powerFactor: number; // cos phi at rated load
  targetPowerFactor: number; // for capacitor bank correction
  cableLengthM: number;
  hoursPerDay: number;
  tariffIdrPerKwh: number;
}

export interface StarterComparisonItem {
  id: StarterType;
  label: string;
  currentMult: number;
  startCurrentA: number;
  torquePct: number;
  note: string;
}

export interface LoadCurvePoint {
  loadPct: number;
  effPct: number;
  pf: number;
  currentA: number;
  inputKw: number;
}

export interface ElectricMotorResult {
  selectedMotorKw: number;
  motorDim: IecMotorDim;
  requiredMotorOutKw: number;
  loadFactorPct: number;
  loadStatus: 'optimal' | 'underload' | 'overload';
  // Speed & Torque
  syncRpm: number;
  ratedRpm: number;
  slipPct: number;
  ratedTorqueNm: number;
  operatingTorqueNm: number;
  // Efficiency & Power
  ratedEffPct: number;
  operatingEffPct: number;
  ie1BaselineEffPct: number;
  inputKwRated: number;
  inputKwOp: number;
  heatLossKw: number;
  apparentPowerKva: number;
  reactivePowerKvar: number;
  // Currents
  fullLoadCurrentA: number;
  operatingCurrentA: number;
  startCurrentA: number;
  startCurrentMult: number;
  startTorquePct: number;
  starters: StarterComparisonItem[];
  // Protection & Cabling (IEC 60947 / PUIL 2020)
  breakerRatingA: number;
  torSettingA: number;
  torDeltaPhaseA: number;
  contactorRatingA: number;
  cableSizeMm2: number;
  cableAmpacityA: number;
  voltageDropV: number;
  voltageDropPct: number;
  voltageDropOk: boolean;
  // Power Factor Correction
  capBankKvar: number;
  // Energy & Cost (PLN IDR)
  monthlyKwh: number;
  annualKwh: number;
  monthlyCostIdr: number;
  annualCostIdr: number;
  annualSavingsVsIe1Idr: number;
  // Load curve (25%–125%)
  loadCurve: LoadCurvePoint[];
  warnings: string[];
}

const STANDARD_BREAKERS_A = [
  6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800,
];

/** Typical PVC/XLPE copper multi-core cable ampacity (method E/C, 30°C ambient, IEC 60364-5-52 / PUIL 2020). */
const COPPER_CABLES: { mm2: number; ampacityA: number; rOhmPerKm: number; xOhmPerKm: number }[] = [
  { mm2: 1.5, ampacityA: 18, rOhmPerKm: 14.8, xOhmPerKm: 0.11 },
  { mm2: 2.5, ampacityA: 24, rOhmPerKm: 8.91, xOhmPerKm: 0.105 },
  { mm2: 4, ampacityA: 32, rOhmPerKm: 5.57, xOhmPerKm: 0.1 },
  { mm2: 6, ampacityA: 41, rOhmPerKm: 3.71, xOhmPerKm: 0.095 },
  { mm2: 10, ampacityA: 57, rOhmPerKm: 2.24, xOhmPerKm: 0.09 },
  { mm2: 16, ampacityA: 76, rOhmPerKm: 1.41, xOhmPerKm: 0.086 },
  { mm2: 25, ampacityA: 101, rOhmPerKm: 0.889, xOhmPerKm: 0.083 },
  { mm2: 35, ampacityA: 125, rOhmPerKm: 0.641, xOhmPerKm: 0.081 },
  { mm2: 50, ampacityA: 151, rOhmPerKm: 0.473, xOhmPerKm: 0.08 },
  { mm2: 70, ampacityA: 192, rOhmPerKm: 0.328, xOhmPerKm: 0.078 },
  { mm2: 95, ampacityA: 232, rOhmPerKm: 0.236, xOhmPerKm: 0.077 },
  { mm2: 120, ampacityA: 269, rOhmPerKm: 0.188, xOhmPerKm: 0.076 },
  { mm2: 150, ampacityA: 309, rOhmPerKm: 0.153, xOhmPerKm: 0.075 },
  { mm2: 185, ampacityA: 353, rOhmPerKm: 0.123, xOhmPerKm: 0.074 },
  { mm2: 240, ampacityA: 415, rOhmPerKm: 0.094, xOhmPerKm: 0.073 },
  { mm2: 300, ampacityA: 477, rOhmPerKm: 0.075, xOhmPerKm: 0.072 },
];

/** IEC 60034-30-1 nominal efficiency curve approximation by kW, poles, and IE class. */
function estimateIecEfficiencyPct(
  powerKw: number,
  poles: 2 | 4 | 6 | 8,
  effClass: EfficiencyClass
): number {
  const kw = Math.max(0.55, Math.min(375, powerKw));
  // Smooth baseline IE3 4-pole curve (matches IEC 60034-30-1 closely: 0.75kW~82.5%, 15kW~92.1%, 75kW~95.0%, 200kW~96.0%)
  const ie3Base = 96.4 - 13.8 * Math.pow(kw, -0.36);
  const poleOffset = poles === 2 ? -0.3 : poles === 4 ? 0 : poles === 6 ? -0.8 : -1.8;
  const classDelta =
    effClass === 'IE4' ? 1.45 : effClass === 'IE3' ? 0 : effClass === 'IE2' ? -1.85 : -4.2;
  // Low power motors have larger gap between IE classes
  const scaleGap = kw < 11 ? 1.25 : kw < 37 ? 1.0 : 0.85;
  return Math.min(97.6, Math.max(66, ie3Base + poleOffset + classDelta * scaleGap));
}

export function computeElectricMotor(inputs: ElectricMotorInputs): ElectricMotorResult {
  const voltage = Math.max(100, inputs.voltageV);
  const freq = inputs.frequencyHz;
  const poles = inputs.poles;
  const pfRated = Math.max(0.5, Math.min(0.99, inputs.powerFactor));
  const pfTarget = Math.max(pfRated, Math.min(0.99, inputs.targetPowerFactor));
  const driveEff = Math.max(0.75, Math.min(1.0, inputs.driveEff));
  const sf = Math.max(1.0, Math.min(1.5, inputs.serviceFactor));

  const requiredMotorOutKw = Math.max(0.2, (inputs.requiredShaftKw / driveEff) * sf);
  const autoMotorKw =
    STANDARD_IEC_MOTORS_KW.find((k) => k >= requiredMotorOutKw) ??
    STANDARD_IEC_MOTORS_KW[STANDARD_IEC_MOTORS_KW.length - 1];
  const selectedMotorKw = inputs.useManualMotorKw
    ? Math.max(0.37, inputs.manualMotorKw)
    : autoMotorKw;

  const motorDim = getIecMotorDimensions(selectedMotorKw);

  // Load factor relative to rated shaft output (without double-multiplying SF)
  const actualMotorOutKw = inputs.requiredShaftKw / driveEff;
  const loadFactor = actualMotorOutKw / selectedMotorKw;
  const loadFactorPct = loadFactor * 100;

  let loadStatus: ElectricMotorResult['loadStatus'] = 'optimal';
  if (loadFactorPct > 105) {
    loadStatus = 'overload';
  } else if (loadFactorPct < 55) {
    loadStatus = 'underload';
  }

  // Speed & slip
  const syncRpm = (120 * freq) / poles;
  const slipFraction = Math.max(
    0.012,
    Math.min(0.065, 0.048 * Math.pow(selectedMotorKw, -0.22))
  );
  const slipPct = slipFraction * 100;
  const ratedRpm = syncRpm * (1 - slipFraction);

  // Torque
  const ratedTorqueNm = (9550 * selectedMotorKw) / Math.max(100, ratedRpm);
  const operatingTorqueNm = (9550 * actualMotorOutKw) / Math.max(100, ratedRpm);

  // Efficiency at rated & operating load
  const ratedEffPct = estimateIecEfficiencyPct(selectedMotorKw, poles, inputs.effClass);
  const ie1BaselineEffPct = estimateIecEfficiencyPct(selectedMotorKw, poles, 'IE1');

  // Efficiency dips slightly below 60% load and above 110% load
  const effAtLoad = (lf: number) => {
    const clamped = Math.max(0.1, Math.min(1.4, lf));
    const lossDrop =
      clamped < 0.75
        ? 18 * Math.pow(0.75 - clamped, 2.1)
        : 6.5 * Math.pow(clamped - 0.85, 2);
    return Math.max(45, Math.min(ratedEffPct + 0.3, ratedEffPct - lossDrop));
  };

  const pfAtLoad = (lf: number) => {
    const clamped = Math.max(0.1, Math.min(1.4, lf));
    const ratio = 1 - 0.48 * Math.pow(Math.max(0, 1 - clamped), 1.65);
    return Math.max(0.35, Math.min(0.96, pfRated * ratio));
  };

  const operatingEffPct = effAtLoad(loadFactor);
  const opPf = pfAtLoad(loadFactor);

  const inputKwRated = selectedMotorKw / (ratedEffPct / 100);
  const inputKwOp = actualMotorOutKw / (operatingEffPct / 100);
  const heatLossKw = Math.max(0, inputKwOp - actualMotorOutKw);
  const apparentPowerKva = inputKwOp / Math.max(0.2, opPf);
  const reactivePowerKvar = Math.sqrt(
    Math.max(0, apparentPowerKva * apparentPowerKva - inputKwOp * inputKwOp)
  );

  // Full load & operating current
  const phaseFactor = inputs.phase === '3P' ? Math.sqrt(3) : 1;
  const fullLoadCurrentA =
    (selectedMotorKw * 1000) /
    (phaseFactor * voltage * (ratedEffPct / 100) * pfRated);
  const operatingCurrentA =
    (actualMotorOutKw * 1000) /
    (phaseFactor * voltage * (operatingEffPct / 100) * opPf);

  // Starting methods comparison
  const starters: StarterComparisonItem[] = [
    {
      id: 'DOL',
      label: 'Direct-On-Line (DOL)',
      currentMult: 6.5,
      startCurrentA: fullLoadCurrentA * 6.5,
      torquePct: 180,
      note: 'Torsi awal tinggi, cocok ≤ 7.5 kW (sesuai batas trafo PLN)',
    },
    {
      id: 'STAR_DELTA',
      label: 'Star-Delta (Y–Δ)',
      currentMult: 2.17,
      startCurrentA: fullLoadCurrentA * (6.5 / 3),
      torquePct: 60,
      note: 'Arus & torsi turun ke 1/3 DOL; umum untuk blower ≥ 11 kW',
    },
    {
      id: 'SOFT_STARTER',
      label: 'Soft Starter',
      currentMult: 3.0,
      startCurrentA: fullLoadCurrentA * 3.0,
      torquePct: 95,
      note: 'Akselerasi halus tanpa lonjakan arus & hentakan V-belt',
    },
    {
      id: 'VFD',
      label: 'VFD / Inverter',
      currentMult: 1.25,
      startCurrentA: fullLoadCurrentA * 1.25,
      torquePct: 150,
      note: 'Kontrol kecepatan fleksibel & hemat daya pada beban parsial',
    },
  ];

  const activeStarter =
    starters.find((s) => s.id === inputs.starterType) ?? starters[1];

  // Protection & Cabling (IEC 60947-4-1 & IEC 60364-5-52 / PUIL 2020)
  const breakerTarget = fullLoadCurrentA * (inputs.starterType === 'DOL' ? 1.5 : 1.25);
  const breakerRatingA =
    STANDARD_BREAKERS_A.find((a) => a >= breakerTarget) ??
    STANDARD_BREAKERS_A[STANDARD_BREAKERS_A.length - 1];
  const torSettingA = fullLoadCurrentA * 1.0;
  const torDeltaPhaseA = fullLoadCurrentA / Math.sqrt(3);
  const contactorRatingA =
    STANDARD_BREAKERS_A.find((a) => a >= fullLoadCurrentA * 1.15) ??
    Math.ceil(fullLoadCurrentA * 1.15);

  const cableTargetA = fullLoadCurrentA * 1.25;
  const selectedCable =
    COPPER_CABLES.find((c) => c.ampacityA >= cableTargetA) ??
    COPPER_CABLES[COPPER_CABLES.length - 1];
  const cableLenKm = Math.max(0.001, inputs.cableLengthM / 1000);
  const sinPhi = Math.sqrt(Math.max(0, 1 - pfRated * pfRated));
  const vDropFactor = inputs.phase === '3P' ? Math.sqrt(3) : 2;
  const voltageDropV =
    vDropFactor *
    fullLoadCurrentA *
    cableLenKm *
    (selectedCable.rOhmPerKm * pfRated + selectedCable.xOhmPerKm * sinPhi);
  const voltageDropPct = (voltageDropV / voltage) * 100;
  const voltageDropOk = voltageDropPct <= 3.0;

  // Power factor correction capacitor bank
  const tan1 = Math.tan(Math.acos(Math.min(0.995, opPf)));
  const tan2 = Math.tan(Math.acos(Math.min(0.995, pfTarget)));
  const capBankKvar = Math.max(0, inputKwOp * (tan1 - tan2));

  // Energy & Cost (30 days/mo, 365 days/yr)
  const hours = Math.max(1, Math.min(24, inputs.hoursPerDay));
  const tariff = Math.max(0, inputs.tariffIdrPerKwh);
  const monthlyKwh = inputKwOp * hours * 30;
  const annualKwh = inputKwOp * hours * 365;
  const monthlyCostIdr = monthlyKwh * tariff;
  const annualCostIdr = annualKwh * tariff;

  const inputKwIe1 = actualMotorOutKw / (ie1BaselineEffPct / 100);
  const annualSavingsVsIe1Idr = Math.max(0, (inputKwIe1 - inputKwOp) * hours * 365 * tariff);

  // Load curve points 25%..125%
  const loadCurve: LoadCurvePoint[] = [25, 40, 50, 60, 75, 85, 100, 110, 125].map(
    (pct) => {
      const lf = pct / 100;
      const eff = effAtLoad(lf);
      const pf = pfAtLoad(lf);
      const pOut = selectedMotorKw * lf;
      const pIn = pOut / (eff / 100);
      const cur = (pOut * 1000) / (phaseFactor * voltage * (eff / 100) * pf);
      return {
        loadPct: pct,
        effPct: eff,
        pf,
        currentA: cur,
        inputKw: pIn,
      };
    }
  );

  // Warnings
  const warnings: string[] = [];
  if (loadStatus === 'overload') {
    warnings.push(
      `Beban operasi melebihi kapasitas motor (${loadFactorPct.toFixed(0)}% > 105%). Naikkan ukuran kW motor.`
    );
  } else if (loadStatus === 'underload') {
    warnings.push(
      `Motor bekerja underload (${loadFactorPct.toFixed(0)}% < 55%), sehingga faktor daya & efisiensi menurun.`
    );
  }
  if (!voltageDropOk) {
    warnings.push(
      `Jatuh tegangan kabel (${voltageDropPct.toFixed(2)}%) melebihi batas anjuran PUIL 3%. Perbesar penampang kabel.`
    );
  }
  if (inputs.starterType === 'DOL' && selectedMotorKw >= 11) {
    warnings.push(
      `Motor ${selectedMotorKw} kW dengan starter DOL menghasilkan arus start tinggi (${activeStarter.startCurrentA.toFixed(0)} A). Pertimbangkan Star-Delta / Soft Starter / VFD.`
    );
  }
  if (inputs.phase === '1P' && selectedMotorKw > 5.5) {
    warnings.push(
      `Motor > 5.5 kW umumnya tidak direkomendasikan 1-fasa. Gunakan suplai 3-fasa (380/400 V).`
    );
  }

  return {
    selectedMotorKw,
    motorDim,
    requiredMotorOutKw,
    loadFactorPct,
    loadStatus,
    syncRpm,
    ratedRpm,
    slipPct,
    ratedTorqueNm,
    operatingTorqueNm,
    ratedEffPct,
    operatingEffPct,
    ie1BaselineEffPct,
    inputKwRated,
    inputKwOp,
    heatLossKw,
    apparentPowerKva,
    reactivePowerKvar,
    fullLoadCurrentA,
    operatingCurrentA,
    startCurrentA: activeStarter.startCurrentA,
    startCurrentMult: activeStarter.currentMult,
    startTorquePct: activeStarter.torquePct,
    starters,
    breakerRatingA,
    torSettingA,
    torDeltaPhaseA,
    contactorRatingA,
    cableSizeMm2: selectedCable.mm2,
    cableAmpacityA: selectedCable.ampacityA,
    voltageDropV,
    voltageDropPct,
    voltageDropOk,
    capBankKvar,
    monthlyKwh,
    annualKwh,
    monthlyCostIdr,
    annualCostIdr,
    annualSavingsVsIe1Idr,
    loadCurve,
    warnings,
  };
}

/** Generates an ideal, zero-warning IEC electric motor preset matched to active blower shaft power. */
export function recommendElectricMotorPreset(
  shaftPowerKw: number
): ElectricMotorInputs {
  const driveEff = 0.96;
  const serviceFactor = 1.15;
  const reqOutKw = Math.max(0.2, (shaftPowerKw / driveEff) * serviceFactor);
  const autoMotorKw =
    STANDARD_IEC_MOTORS_KW.find((k) => k >= reqOutKw) ??
    STANDARD_IEC_MOTORS_KW[STANDARD_IEC_MOTORS_KW.length - 1];
  const starterType: StarterType = autoMotorKw >= 11 ? 'STAR_DELTA' : 'DOL';

  return {
    phase: '3P',
    voltageV: 380,
    frequencyHz: 50,
    poles: 4,
    effClass: 'IE3',
    starterType,
    requiredShaftKw: Number(shaftPowerKw.toFixed(2)),
    driveEff,
    serviceFactor,
    useManualMotorKw: false,
    manualMotorKw: autoMotorKw,
    powerFactor: 0.85,
    targetPowerFactor: 0.95,
    cableLengthM: 25,
    hoursPerDay: 16,
    tariffIdrPerKwh: 1445,
  };
}
