import type { LobeType } from './blowerPhysics';
import { BORE_CLASS_CATALOG } from './boreCatalog';

export interface SharedCalcInputs {
  vdLRev: number;
  rpm: number;
  pressureKpa: number;
  slipCoeff: number;
  mechEff: number;
  frictionKw: number;
  serviceFactor: number;
  ambientC: number;
  thermalEff: number;
  altitudeM: number;
  relHumidityPct: number;
  impellerOdMm: number;
  measureDistM: number;
  refNoiseDba: number;
}

export function getSharedCalcPreset(
  boreMm: number,
  lobeType: LobeType
): SharedCalcInputs {
  const spec =
    BORE_CLASS_CATALOG.find((b) => b.boreMm === boreMm) ??
    BORE_CLASS_CATALOG[5]; // DN125 default
  const isTri = lobeType === '3lobes';
  return {
    vdLRev: isTri ? spec.displacementTriLRev : spec.displacementBiLRev,
    rpm: Math.round((spec.rpmMin + spec.rpmMax) / 2),
    pressureKpa: Math.min(50, spec.maxPressureKpa),
    slipCoeff: isTri ? spec.slipCoeffTri : spec.slipCoeffBi,
    mechEff: isTri
      ? spec.mechEffBase
      : Number((spec.mechEffBase - 0.025).toFixed(3)),
    frictionKw: spec.frictionKwBase,
    serviceFactor: boreMm >= 150 ? 1.12 : 1.15,
    ambientC: 28,
    thermalEff: isTri ? 0.78 : 0.73,
    altitudeM: 0,
    relHumidityPct: 60,
    impellerOdMm: spec.mech.impellerOdMm,
    measureDistM: 1,
    refNoiseDba: isTri ? 79 : 84,
  };
}

export interface ThermoInputs {
  vdLRev: number;
  rpm: number;
  pressureKpa: number;
  slipCoeff: number;
  mechEff: number;
  frictionKw: number;
  serviceFactor: number;
  ambientC: number;
  thermalEff: number;
  altitudeM: number;
  relHumidityPct: number;
  lobes: 2 | 3;
}

export interface ThermoStatePoint {
  label: string;
  pKpaAbs: number;
  tempC: number;
  tempK: number;
  densityKgM3: number;
  specVolM3Kg: number;
  flowM3Min: number;
  enthalpyKjKg: number;
  entropyKjKgK: number;
}

export interface ThermoSweepPoint {
  dP: number;
  rP: number;
  t2sC: number;
  t2ActC: number;
  pRootsThKw: number;
  pIsenKw: number;
  pIsothKw: number;
  pShaftKw: number;
  etaIsenPct: number;
  exergyLossKw: number;
  enthalpyRateKw: number;
}

export interface ThermoAnalysisResult {
  // Constants
  gamma: number;
  cpKjKgK: number;
  cvKjKgK: number;
  rMixJKgK: number;
  // Ambient / Inlet conditions
  p1Kpa: number;
  p2Kpa: number;
  rP: number;
  t1C: number;
  t1K: number;
  pSatKpa: number;
  pVaporKpa: number;
  rho1: number;
  // Flow
  qThM3Min: number;
  qSlipM3Min: number;
  qsM3Min: number;
  q2ActM3Min: number;
  mDotKgS: number;
  etaVolPct: number;
  // Temperatures
  t2sK: number;
  t2sC: number;
  t2RootsIdealK: number;
  t2RootsIdealC: number;
  t2ActK: number;
  t2ActC: number;
  deltaTActC: number;
  deltaTsC: number;
  // Powers & Work
  pRootsThKw: number;
  pIsenKw: number;
  pIsothKw: number;
  pCompKw: number;
  pShaftKw: number;
  pBackflowLossKw: number;
  pEnthalpyRateKw: number;
  pMechHeatLossKw: number;
  // Energy shares (% of P_shaft)
  shareIsenPct: number;
  shareBackflowPct: number;
  shareLossPct: number;
  // Efficiencies
  etaRootsTheoPct: number;
  etaIsenOverallPct: number;
  etaIsothOverallPct: number;
  etaSecondLawPct: number;
  // Entropy & Exergy
  deltaHKjKg: number;
  deltaSKjKgK: number;
  sGenKwK: number;
  exergyLossKw: number;
  // State table
  states: ThermoStatePoint[];
  // Thermal status
  thermalStatus: 'normal' | 'warning' | 'critical';
  thermalAdvice: string;
  // Curves
  sweep: ThermoSweepPoint[];
}

const CP_DRY = 1.005; // kJ/(kg·K)
const CV_DRY = 0.718; // kJ/(kg·K)
const R_DRY = 287.05; // J/(kg·K)
const R_VAPOR = 461.495; // J/(kg·K)
const GAMMA = 1.4;

/** Barometric pressure in kPa from elevation (ISA standard atmosphere). */
export function barometricPressureKpa(altitudeM: number): number {
  const h = Math.max(0, Math.min(5000, altitudeM));
  return 101.325 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
}

/** Saturation vapor pressure of water (kPa) using Tetens equation. */
function saturationVaporPressureKpa(tempC: number): number {
  return 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

export function computeThermodynamics(inputs: ThermoInputs): ThermoAnalysisResult {
  const vd = Math.max(0.01, inputs.vdLRev);
  const rpm = Math.max(1, inputs.rpm);
  const dP = Math.max(0, inputs.pressureKpa);
  const ks = Math.max(0, inputs.slipCoeff);
  const etaM = Math.max(0.15, Math.min(1, inputs.mechEff));
  const pf = Math.max(0, inputs.frictionKw);
  const t1C = inputs.ambientC;
  const t1K = t1C + 273.15;
  const etaT = Math.max(0.25, Math.min(1, inputs.thermalEff));
  const rh = Math.max(0, Math.min(100, inputs.relHumidityPct)) / 100;

  const p1Kpa = barometricPressureKpa(inputs.altitudeM);
  const p2Kpa = p1Kpa + dP;
  const rP = p2Kpa / p1Kpa;

  // Moist air ideal gas properties
  const pSatKpa = saturationVaporPressureKpa(t1C);
  const pVaporKpa = Math.min(p1Kpa * 0.25, rh * pSatKpa);
  const pDryKpa = p1Kpa - pVaporKpa;
  const rho1 = (pDryKpa * 1000) / (R_DRY * t1K) + (pVaporKpa * 1000) / (R_VAPOR * t1K);
  const rMixJKgK = (p1Kpa * 1000) / (rho1 * t1K);
  const cpKjKgK = CP_DRY * (1 + 0.008 * rh); // subtle moist air Cp adjustment
  const cvKjKgK = CV_DRY;

  // Volumetric & mass flow
  const qThM3Min = (vd * rpm) / 1000;
  const qSlipM3Min = dP === 0 ? 0 : ks * Math.sqrt(dP);
  const qsM3Min = Math.max(0.05, qThM3Min - qSlipM3Min);
  const etaVolPct = Math.min(100, Math.max(0, (qsM3Min / qThM3Min) * 100));
  const mDotKgS = (rho1 * qsM3Min) / 60;
  const mDotTheoKgS = (rho1 * qThM3Min) / 60;

  // Compression processes
  const expIsen = (GAMMA - 1) / GAMMA; // 0.2857
  const t2sK = t1K * Math.pow(rP, expIsen);
  const t2sC = t2sK - 273.15;
  const deltaTsC = t2sK - t1K;

  // Ideal Roots isochoric backflow temperature rise
  const t2RootsIdealK = t1K * (1 + (rP - 1) / GAMMA);
  const t2RootsIdealC = t2RootsIdealK - 273.15;

  // Actual discharge temperature
  const deltaTActC = dP === 0 ? 0 : deltaTsC / etaT;
  const t2ActK = t1K + deltaTActC;
  const t2ActC = t2ActK - 273.15;

  // Discharge density & actual hot volume flow
  const rho2s = (p2Kpa * 1000) / (rMixJKgK * t2sK);
  const rho2Act = (p2Kpa * 1000) / (rMixJKgK * t2ActK);
  const q2sM3Min = (mDotKgS / rho2s) * 60;
  const q2ActM3Min = (mDotKgS / rho2Act) * 60;

  // Powers (kW)
  const pRootsThKw = (qThM3Min * dP) / 60;
  const pIsenKw = mDotTheoKgS * cpKjKgK * (t2sK - t1K);
  const pIsothKw = dP === 0 ? 0 : p1Kpa * (qThM3Min / 60) * Math.log(rP);
  const pCompKw = pRootsThKw / etaM;
  const pShaftKw = pCompKw + pf;

  // Backflow loss = difference between ideal Roots rectangular work and ideal isentropic work
  const pBackflowLossKw = Math.max(0, pRootsThKw - pIsenKw);
  const pEnthalpyRateKw = mDotKgS * cpKjKgK * deltaTActC;
  const pMechHeatLossKw = Math.max(0, pShaftKw - pIsenKw - pBackflowLossKw);

  const safeDenom = Math.max(0.01, pShaftKw);
  const shareIsenPct = Math.min(100, (pIsenKw / safeDenom) * 100);
  const shareBackflowPct = Math.min(100 - shareIsenPct, (pBackflowLossKw / safeDenom) * 100);
  const shareLossPct = Math.max(0, 100 - shareIsenPct - shareBackflowPct);

  // Efficiencies
  const etaRootsTheoPct = pRootsThKw > 0.001 ? Math.min(100, (pIsenKw / pRootsThKw) * 100) : 100;
  const etaIsenOverallPct = pShaftKw > 0.001 && dP > 0 ? Math.min(100, (pIsenKw / pShaftKw) * 100) : 0;
  const etaIsothOverallPct = pShaftKw > 0.001 && dP > 0 ? Math.min(100, (pIsothKw / pShaftKw) * 100) : 0;

  // Second law: Entropy & Exergy destruction (Gouy-Stodola)
  const deltaHKjKg = cpKjKgK * deltaTActC;
  const deltaSKjKgK =
    dP === 0
      ? 0
      : cpKjKgK * Math.log(t2ActK / t1K) - (rMixJKgK / 1000) * Math.log(rP);
  const sGenKwK = Math.max(0, mDotKgS * deltaSKjKgK);
  const exergyLossKw = t1K * sGenKwK;
  const etaSecondLawPct =
    pShaftKw > 0.001 && dP > 0
      ? Math.max(0, Math.min(100, (1 - exergyLossKw / pShaftKw) * 100))
      : 100;

  // State points table (Ref h1 = 0 at 0°C, s1 = 0 at inlet state 1)
  const h1 = cpKjKgK * t1C;
  const h2s = cpKjKgK * t2sC;
  const h2Act = cpKjKgK * t2ActC;

  const states: ThermoStatePoint[] = [
    {
      label: '1 · Inlet (Isap)',
      pKpaAbs: p1Kpa,
      tempC: t1C,
      tempK: t1K,
      densityKgM3: rho1,
      specVolM3Kg: 1 / rho1,
      flowM3Min: qsM3Min,
      enthalpyKjKg: h1,
      entropyKjKgK: 0,
    },
    {
      label: '2s · Isentropik Ideal',
      pKpaAbs: p2Kpa,
      tempC: t2sC,
      tempK: t2sK,
      densityKgM3: rho2s,
      specVolM3Kg: 1 / rho2s,
      flowM3Min: q2sM3Min,
      enthalpyKjKg: h2s,
      entropyKjKgK: 0,
    },
    {
      label: '2 · Discharge Aktual',
      pKpaAbs: p2Kpa,
      tempC: t2ActC,
      tempK: t2ActK,
      densityKgM3: rho2Act,
      specVolM3Kg: 1 / rho2Act,
      flowM3Min: q2ActM3Min,
      enthalpyKjKg: h2Act,
      entropyKjKgK: deltaSKjKgK,
    },
  ];

  // Thermal safety assessment
  let thermalStatus: ThermoAnalysisResult['thermalStatus'] = 'normal';
  let thermalAdvice =
    'Suhu discharge berada di zona aman (< 95 °C). Celah rotor 0.12 mm dan pelumas ISO VG 220/320 bekerja stabil tanpa risiko ekspansi termal berlebih.';
  if (t2ActC >= 120) {
    thermalStatus = 'critical';
    thermalAdvice =
      'Suhu discharge kritis (≥ 120 °C). Pertimbangkan blower dua tingkat (2-stage), penambahan aftercooler, penurunan ΔP, atau peningkatan RPM untuk mengurangi backflow slip.';
  } else if (t2ActC >= 95) {
    thermalStatus = 'warning';
    thermalAdvice =
      'Suhu discharge tinggi (95–119 °C). Gunakan oli sintetis PAO suhu tinggi, pantau ventilasi ruang blower, dan periksa kebutuhan heat exchanger pipa tekan.';
  }

  // Sweep ΔP from 0 to max 100 kPa (step 10 kPa)
  const maxSweepP = Math.max(80, Math.ceil(dP / 10) * 10);
  const sweep: ThermoSweepPoint[] = [];
  for (let p = 0; p <= maxSweepP; p += 10) {
    const p2 = p1Kpa + p;
    const ratio = p2 / p1Kpa;
    const tsK = t1K * Math.pow(ratio, expIsen);
    const dT = p === 0 ? 0 : (tsK - t1K) / etaT;
    const tActK = t1K + dT;
    const qsP = Math.max(0.05, qThM3Min - (p === 0 ? 0 : ks * Math.sqrt(p)));
    const mDotP = (rho1 * qsP) / 60;
    const pRoots = (qThM3Min * p) / 60;
    const pIs = mDotTheoKgS * cpKjKgK * (tsK - t1K);
    const pIt = p === 0 ? 0 : p1Kpa * (qThM3Min / 60) * Math.log(ratio);
    const pSh = pRoots / etaM + pf;
    const dS =
      p === 0
        ? 0
        : cpKjKgK * Math.log(tActK / t1K) - (rMixJKgK / 1000) * Math.log(ratio);
    const exLoss = Math.max(0, t1K * mDotP * dS);
    sweep.push({
      dP: p,
      rP: ratio,
      t2sC: tsK - 273.15,
      t2ActC: tActK - 273.15,
      pRootsThKw: pRoots,
      pIsenKw: pIs,
      pIsothKw: pIt,
      pShaftKw: pSh,
      etaIsenPct: p === 0 ? 0 : Math.min(100, (pIs / pSh) * 100),
      exergyLossKw: exLoss,
      enthalpyRateKw: mDotP * cpKjKgK * dT,
    });
  }

  return {
    gamma: GAMMA,
    cpKjKgK,
    cvKjKgK,
    rMixJKgK,
    p1Kpa,
    p2Kpa,
    rP,
    t1C,
    t1K,
    pSatKpa,
    pVaporKpa,
    rho1,
    qThM3Min,
    qSlipM3Min,
    qsM3Min,
    q2ActM3Min,
    mDotKgS,
    etaVolPct,
    t2sK,
    t2sC,
    t2RootsIdealK,
    t2RootsIdealC,
    t2ActK,
    t2ActC,
    deltaTActC,
    deltaTsC,
    pRootsThKw,
    pIsenKw,
    pIsothKw,
    pCompKw,
    pShaftKw,
    pBackflowLossKw,
    pEnthalpyRateKw,
    pMechHeatLossKw,
    shareIsenPct,
    shareBackflowPct,
    shareLossPct,
    etaRootsTheoPct,
    etaIsenOverallPct,
    etaIsothOverallPct,
    etaSecondLawPct,
    deltaHKjKg,
    deltaSKjKgK,
    sGenKwK,
    exergyLossKw,
    states,
    thermalStatus,
    thermalAdvice,
    sweep,
  };
}
