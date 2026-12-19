import type { LobeType } from './blowerPhysics';
import { BORE_CLASS_CATALOG } from './boreCatalog';
import type { SharedCalcInputs, ThermoAnalysisResult } from './thermodynamics';

export interface CfdMetrics {
  boreMm: number;
  boreAreaM2: number;
  qThM3Min: number;
  qSlipM3Min: number;
  qsM3Min: number;
  qsCfm: number;
  etaVPct: number;
  pipeVelocityInMs: number;
  pipeVelocityOutMs: number;
  tipSpeedMs: number;
  clearanceLeakJetMs: number;
  dynamicPressureInKpa: number;
  dynamicPressureOutKpa: number;
  airViscosityPaS: number;
  reynoldsNo: number;
  machNo: number;
  speedOfSoundMs: number;
  flowRegime: 'Turbulen Penuh' | 'Transisi' | 'Laminar';
  pulsesPerRev: number;
  shaftFreqHz: number;
  pulsationFreqHz: number;
  pulsationRipplePct: number;
  deltaPRippleKpa: number;
  strouhalNo: number;
  silencerDeltaPKpa: number;
  totalHeadKpa: number;
}

export interface FeaMetrics {
  shaftDiamMm: number;
  impellerOdMm: number;
  impellerLengthMm: number;
  bearingSpanMm: number;
  pShaftKw: number;
  torqueNm: number;
  radialGasForceN: number;
  beltPullForceN: number;
  totalRadialForceN: number;
  bendingMomentNm: number;
  torsionalStressMpa: number;
  bendingStressMpa: number;
  vonMisesShaftMpa: number;
  stressConcentrationKt: number;
  maxVonMisesMpa: number;
  yieldStrengthMpa: number;
  safetyFactor: number;
  safetyStatus: 'safe' | 'caution' | 'critical';
  shaftDeflectionMm: number;
  framePeakStressMpa: number;
  naturalFreqsHz: [number, number, number];
  resonanceRatio: number;
  rmsVibrationMmS: number;
  vibrationGrade: 'Baik (Zone A)' | 'Diizinkan (Zone B)' | 'Waspada (Zone C)';
}

export interface CfdFeaResult {
  cfd: CfdMetrics;
  fea: FeaMetrics;
}

export interface CfdFeaSweepPoint {
  pressureKpa: number;
  qsM3Min: number;
  qSlipM3Min: number;
  pipeVelocityOutMs: number;
  deltaPRippleKpa: number;
  maxVonMisesMpa: number;
  safetyFactor: number;
  shaftDeflectionMm: number;
}

/** Sutherland's dynamic viscosity approximation for dry air (Pa·s). */
function airDynamicViscosityPaS(tempC: number): number {
  const tK = Math.max(200, tempC + 273.15);
  const t0 = 273.15;
  const mu0 = 1.716e-5;
  const s = 110.4;
  return mu0 * Math.pow(tK / t0, 1.5) * ((t0 + s) / (tK + s));
}

export function computeCfdFea(
  inputs: SharedCalcInputs,
  boreMm: number,
  lobeType: LobeType,
  thermo: Pick<ThermoAnalysisResult, 'p1Kpa' | 'rho1' | 't2ActC'>,
  vibrationMode: 1 | 2 | 3 = 1
): CfdFeaResult {
  const isTri = lobeType === '3lobes';
  const spec =
    BORE_CLASS_CATALOG.find((b) => b.boreMm === boreMm) ?? BORE_CLASS_CATALOG[5];

  const vd = Math.max(0.01, inputs.vdLRev);
  const rpm = Math.max(100, inputs.rpm);
  const dP = Math.max(0, inputs.pressureKpa);
  const ks = Math.max(0, inputs.slipCoeff);
  const etaM = Math.max(0.1, Math.min(1, inputs.mechEff));
  const pf = Math.max(0, inputs.frictionKw);
  const dImpMm = Math.max(40, inputs.impellerOdMm);
  const dImpM = dImpMm / 1000;
  const dBoreM = spec.boreMm / 1000;

  // --- CFD FLUENT METRICS ---
  const boreAreaM2 = (Math.PI * dBoreM * dBoreM) / 4;
  const qThM3Min = (vd * rpm) / 1000;
  const qSlipM3Min = dP === 0 ? 0 : ks * Math.sqrt(dP);
  const qsM3Min = Math.max(0.05, qThM3Min - qSlipM3Min);
  const qsCfm = qsM3Min * 35.3147;
  const etaVPct = Math.min(99, Math.max(0, (qsM3Min / qThM3Min) * 100));

  const qInM3S = qsM3Min / 60;
  const pipeVelocityInMs = qInM3S / boreAreaM2;

  const p1 = Math.max(40, thermo.p1Kpa);
  const p2 = p1 + dP;
  const t1K = Math.max(220, inputs.ambientC + 273.15);
  const t2K = Math.max(220, thermo.t2ActC + 273.15);
  const rho1 = Math.max(0.4, thermo.rho1);
  const rho2 = rho1 * (p2 / p1) * (t1K / t2K);
  const qOutM3S = (qInM3S * rho1) / Math.max(0.3, rho2);
  const pipeVelocityOutMs = qOutM3S / boreAreaM2;

  const tipSpeedMs = (Math.PI * dImpM * rpm) / 60;
  const clearanceLeakJetMs = Math.sqrt((2 * dP * 1000) / Math.max(0.4, rho2)) * 0.62;

  const dynamicPressureInKpa = (0.5 * rho1 * pipeVelocityInMs * pipeVelocityInMs) / 1000;
  const dynamicPressureOutKpa = (0.5 * rho2 * pipeVelocityOutMs * pipeVelocityOutMs) / 1000;

  const airViscosityPaS = airDynamicViscosityPaS(inputs.ambientC);
  const reynoldsNo = (rho1 * pipeVelocityInMs * dBoreM) / airViscosityPaS;
  const speedOfSoundMs = Math.sqrt(1.4 * 287.058 * t1K);
  const machNo = Math.max(pipeVelocityInMs, pipeVelocityOutMs) / speedOfSoundMs;

  let flowRegime: CfdMetrics['flowRegime'] = 'Turbulen Penuh';
  if (reynoldsNo < 2300) {
    flowRegime = 'Laminar';
  } else if (reynoldsNo < 4000) {
    flowRegime = 'Transisi';
  }

  const pulsesPerRev = isTri ? 6 : 4;
  const shaftFreqHz = rpm / 60;
  const pulsationFreqHz = shaftFreqHz * pulsesPerRev;
  const pulsationRipplePct =
    dP === 0
      ? 0
      : (isTri ? 12.8 : 34.5) + (dP / 80) * (isTri ? 3.2 : 8.4);
  const deltaPRippleKpa = (dP * pulsationRipplePct) / 100;
  const strouhalNo =
    pipeVelocityOutMs > 0.1 ? (pulsationFreqHz * dBoreM) / pipeVelocityOutMs : 0;

  // Intake filter + discharge silencer pressure drop scales with dynamic head
  const silencerDeltaPKpa = Math.max(
    0.15,
    (isTri ? 1.8 : 2.3) * (dynamicPressureInKpa + 0.35 * dynamicPressureOutKpa) + 0.45
  );
  const totalHeadKpa = dP + silencerDeltaPKpa;

  // --- MECHANICAL FEA METRICS ---
  const shaftDiamMm = spec.mech.shaftDiamMm;
  const impellerLengthMm = spec.mech.impellerLengthMm;
  const bearingSpanMm = impellerLengthMm * 1.45 + 65;

  const pCompKw = (qThM3Min * dP) / (60 * etaM);
  const pShaftKw = pCompKw + pf;
  const torqueNm = (9550 * pShaftKw) / rpm;

  // Projected gas load across one rotor lobe face
  const areaProjM2 = dImpM * (impellerLengthMm / 1000);
  const radialGasForceN = dP * 1000 * areaProjM2 * (isTri ? 0.52 : 0.62);

  // V-belt pull force approximated from shaft torque and pulley pitch radius (~1.15× impeller OD / 2)
  const pulleyRadiusM = Math.max(0.055, dImpM * 0.52);
  const beltPullForceN = (torqueNm / pulleyRadiusM) * 1.55;
  const totalRadialForceN = radialGasForceN + beltPullForceN * 0.65;

  const spanM = bearingSpanMm / 1000;
  const dShaftM = shaftDiamMm / 1000;
  const bendingMomentNm = (radialGasForceN * spanM) / 4 + beltPullForceN * 0.065;

  const sectionModPolar = (Math.PI * Math.pow(dShaftM, 3)) / 16;
  const sectionModBending = (Math.PI * Math.pow(dShaftM, 3)) / 32;
  const torsionalStressMpa = torqueNm / sectionModPolar / 1e6;
  const bendingStressMpa = bendingMomentNm / sectionModBending / 1e6;
  const vonMisesShaftMpa = Math.sqrt(
    bendingStressMpa * bendingStressMpa + 3 * torsionalStressMpa * torsionalStressMpa
  );

  // Keyway & rotor root fillet concentration factor
  const stressConcentrationKt = isTri ? 1.72 : 2.15;
  const maxVonMisesMpa = Math.max(
    8,
    vonMisesShaftMpa * stressConcentrationKt + (rpm / 2900) * 5.2
  );
  const yieldStrengthMpa = 310; // Alloy steel 42CrMo4 / GGG-50 conservative baseline
  const safetyFactor = Math.min(25, Math.max(0.5, yieldStrengthMpa / maxVonMisesMpa));

  let safetyStatus: FeaMetrics['safetyStatus'] = 'safe';
  if (safetyFactor < 1.8) {
    safetyStatus = 'critical';
  } else if (safetyFactor < 2.5) {
    safetyStatus = 'caution';
  }

  // Simply supported shaft deflection δ = F L³ / (48 E I), E = 206 GPa
  const E = 206e9;
  const I = (Math.PI * Math.pow(dShaftM, 4)) / 64;
  const shaftDeflectionMm =
    ((totalRadialForceN * Math.pow(spanM, 3)) / (48 * E * I)) * 1000;

  // Skid base frame peak weld stress
  const frameLoadFactor = Math.max(0.25, dP / 50);
  const framePeakStressMpa =
    (isTri ? 24.2 : 33.6) * (0.45 + 0.55 * frameLoadFactor) * Math.pow(spec.boreMm / 125, 0.12);

  // Modal & harmonic vibration (ISO 10816-3), natural frequencies slightly shift with bore frame size
  const sizeFactor = Math.pow(125 / spec.boreMm, 0.18);
  const naturalFreqsHz: [number, number, number] = isTri
    ? [58.4 * sizeFactor, 114.2 * sizeFactor, 196.5 * sizeFactor]
    : [56.8 * sizeFactor, 110.5 * sizeFactor, 189.0 * sizeFactor];

  const targetNatural = naturalFreqsHz[vibrationMode - 1];
  const resonanceRatio = pulsationFreqHz / targetNatural;
  const zeta = 0.045;
  const magnification =
    1 /
    Math.sqrt(
      Math.pow(1 - resonanceRatio * resonanceRatio, 2) +
        Math.pow(2 * zeta * resonanceRatio, 2)
    );
  const baseVib = (isTri ? 1.15 : 2.35) * (0.45 + 0.55 * (Math.max(5, dP) / 60));
  const rmsVibrationMmS = Math.min(18.5, baseVib * (0.65 + 0.35 * magnification));

  let vibrationGrade: FeaMetrics['vibrationGrade'] = 'Baik (Zone A)';
  if (rmsVibrationMmS > 4.5) {
    vibrationGrade = 'Waspada (Zone C)';
  } else if (rmsVibrationMmS > 2.3) {
    vibrationGrade = 'Diizinkan (Zone B)';
  }

  return {
    cfd: {
      boreMm: spec.boreMm,
      boreAreaM2,
      qThM3Min,
      qSlipM3Min,
      qsM3Min,
      qsCfm,
      etaVPct,
      pipeVelocityInMs,
      pipeVelocityOutMs,
      tipSpeedMs,
      clearanceLeakJetMs,
      dynamicPressureInKpa,
      dynamicPressureOutKpa,
      airViscosityPaS,
      reynoldsNo,
      machNo,
      speedOfSoundMs,
      flowRegime,
      pulsesPerRev,
      shaftFreqHz,
      pulsationFreqHz,
      pulsationRipplePct,
      deltaPRippleKpa,
      strouhalNo,
      silencerDeltaPKpa,
      totalHeadKpa,
    },
    fea: {
      shaftDiamMm,
      impellerOdMm: dImpMm,
      impellerLengthMm,
      bearingSpanMm,
      pShaftKw,
      torqueNm,
      radialGasForceN,
      beltPullForceN,
      totalRadialForceN,
      bendingMomentNm,
      torsionalStressMpa,
      bendingStressMpa,
      vonMisesShaftMpa,
      stressConcentrationKt,
      maxVonMisesMpa,
      yieldStrengthMpa,
      safetyFactor,
      safetyStatus,
      shaftDeflectionMm,
      framePeakStressMpa,
      naturalFreqsHz,
      resonanceRatio,
      rmsVibrationMmS,
      vibrationGrade,
    },
  };
}

export function buildCfdFeaSweep(
  inputs: SharedCalcInputs,
  boreMm: number,
  lobeType: LobeType,
  thermo: Pick<ThermoAnalysisResult, 'p1Kpa' | 'rho1' | 't2ActC'>,
  maxPressureKpa: number
): CfdFeaSweepPoint[] {
  const maxP = Math.max(40, maxPressureKpa);
  const steps = 10;
  const pts: CfdFeaSweepPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = (i / steps) * maxP;
    const res = computeCfdFea({ ...inputs, pressureKpa: p }, boreMm, lobeType, thermo);
    pts.push({
      pressureKpa: p,
      qsM3Min: res.cfd.qsM3Min,
      qSlipM3Min: res.cfd.qSlipM3Min,
      pipeVelocityOutMs: res.cfd.pipeVelocityOutMs,
      deltaPRippleKpa: res.cfd.deltaPRippleKpa,
      maxVonMisesMpa: res.fea.maxVonMisesMpa,
      safetyFactor: res.fea.safetyFactor,
      shaftDeflectionMm: res.fea.shaftDeflectionMm,
    });
  }
  return pts;
}
