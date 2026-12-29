import type { LobeType } from './blowerPhysics';
import { BORE_CLASS_CATALOG, selectStandardMotorKw } from './boreCatalog';
import type { CfdFeaResult } from './cfdFeaPhysics';
import type { SharedCalcInputs } from './thermodynamics';

export interface MbdMetrics {
  // Timing Gear Pair (Helical Synchronizing Gears)
  gearPitchDiamMm: number;
  gearTeethZ: number;
  gearHelixDeg: number;
  gearMeshFreqHz: number;
  gearPitchVelocityMs: number;
  gearTorquePerRotorNm: number;
  gearTangentialForceN: number;
  gearRadialForceN: number;
  gearAxialForceN: number;
  gearBacklashMm: number;
  gearDynamicFactorKv: number;

  // Counter-Rotating Rotor Inertia & Torsional Ripple
  omegaRadS: number;
  rotorInertiaKgM2: number;
  combinedInertiaKgM2: number;
  angularAccelPeakRadS2: number;
  torqueRippleNm: number;
  speedFluctuationPct: number;
  dynamicClearanceMarginMm: number;

  // V-Belt Transmission Multi-Body Dynamics
  beltRatio: number;
  pulleyMotorOdMm: number;
  pulleyBlowerOdMm: number;
  beltVelocityMs: number;
  beltTightTensionN: number;
  beltSlackTensionN: number;
  beltCentrifugalTensionN: number;
  beltSpanLengthMm: number;
  beltNaturalFreqHz: number;
  beltWhipRisk: 'Aman' | 'Waspada' | 'Resonansi';

  // Bearing Dynamic Reaction & ISO 281 L10h Life
  bearingDeRadialN: number;
  bearingNdeRadialN: number;
  bearingAxialN: number;
  bearingEquivLoadKn: number;
  bearingDynamicRatingCKn: number;
  bearingL10hHours: number;
  bearingStatus: 'prima' | 'baik' | 'ganti';

  // Skid Rigid-Body on 4 Rubber Vibration Isolators
  totalPackageMassKg: number;
  mountStaticLoadN: number;
  mountStiffnessPerUnitKNm: number;
  bounceNaturalFreqHz: number;
  pitchNaturalFreqHz: number;
  dampingRatioZeta: number;
  freqRatioR: number;
  transmissibilityTr: number;
  isolationEffPct: number;
  transmittedForceN: number;
  isolatorStatus: 'optimal' | 'transisi' | 'amplifikasi';
}

export interface MbdTimePoint {
  angleDeg: number;
  torqueTriNm: number;
  torqueBiNm: number;
  gearForceTriN: number;
  gearForceBiN: number;
  omegaRippleTriPct: number;
  omegaRippleBiPct: number;
}

export interface MbdTransmissibilityPoint {
  freqHz: number;
  tr: number;
}

/**
 * Computes analytical Multibody Dynamics (MBD) metrics for a complete Roots Blower package:
 * timing gear mesh forces, rotor inertia & torsional fluctuation, V-belt tension/whip,
 * bearing dynamic reactions & ISO 281 L10h life, and 4-mount isolator transmissibility.
 */
export function computeMultibodyDynamics(
  inputs: SharedCalcInputs,
  boreMm: number,
  lobeType: LobeType,
  cfdFea: CfdFeaResult
): MbdMetrics {
  const isTri = lobeType === '3lobes';
  const spec =
    BORE_CLASS_CATALOG.find((b) => b.boreMm === boreMm) ?? BORE_CLASS_CATALOG[5];

  const rpm = Math.max(100, inputs.rpm);
  const omegaRadS = (2 * Math.PI * rpm) / 60;
  const dP = Math.max(0, inputs.pressureKpa);
  const totalTorqueNm = Math.max(0.5, cfdFea.fea.torqueNm);
  const pShaftKw = cfdFea.fea.pShaftKw;
  const motorKw = selectStandardMotorKw(pShaftKw);

  // 1. Helical Timing Gear Pair (1:1 synchronizing ratio, pitch diam ≈ center distance)
  const gearPitchDiamMm = Math.max(70, spec.mech.centerDistMm);
  const gearPitchDiamM = gearPitchDiamMm / 1000;
  const gearTeethZ = Math.max(24, Math.round(gearPitchDiamMm / 4.2));
  const gearHelixDeg = 18;
  const helixRad = (gearHelixDeg * Math.PI) / 180;
  const pressureRad = (20 * Math.PI) / 180;

  const gearMeshFreqHz = (gearTeethZ * rpm) / 60;
  const gearPitchVelocityMs = (Math.PI * gearPitchDiamM * rpm) / 60;
  // ~48% of total shaft torque passes through timing gear to driven rotor
  const gearTorquePerRotorNm = totalTorqueNm * 0.48;
  const gearDynamicFactorKv = 1 + Math.min(0.45, Math.sqrt(gearPitchVelocityMs) * 0.08);
  const gearTangentialForceN =
    ((2 * gearTorquePerRotorNm) / gearPitchDiamM) * gearDynamicFactorKv;
  const gearRadialForceN =
    gearTangentialForceN * (Math.tan(pressureRad) / Math.cos(helixRad));
  const gearAxialForceN = gearTangentialForceN * Math.tan(helixRad);
  const gearBacklashMm = 0.04 + (spec.boreMm / 300) * 0.06;

  // 2. Rotor Inertia & Torsional Ripple (Coupled 2-rotor mass moment of inertia)
  const impRadiusM = spec.mech.impellerOdMm / 2000;
  const impLenM = spec.mech.impellerLengthMm / 1000;
  const rhoIron = 7100; // Ductile iron GGG-50
  const fillFactor = isTri ? 0.56 : 0.49;
  const singleRotorMassKg = Math.PI * impRadiusM * impRadiusM * impLenM * rhoIron * fillFactor;
  const rotorInertiaKgM2 = 0.5 * singleRotorMassKg * impRadiusM * impRadiusM * (isTri ? 0.88 : 0.94);
  const combinedInertiaKgM2 = rotorInertiaKgM2 * 2;

  const rippleFactor = isTri ? 0.14 : 0.36;
  const torqueRippleNm = totalTorqueNm * rippleFactor * (dP > 0 ? 1 : 0.15);
  const angularAccelPeakRadS2 = torqueRippleNm / Math.max(0.002, combinedInertiaKgM2);
  const pulsesPerRev = isTri ? 6 : 4;
  const pulseOmega = omegaRadS * pulsesPerRev;
  const deltaOmega = angularAccelPeakRadS2 / Math.max(10, pulseOmega);
  const speedFluctuationPct = (deltaOmega / Math.max(1, omegaRadS)) * 100;
  // Minimum dynamic clearance margin accounting for nominal 0.12 mm minus shaft deflection & backlash
  const dynamicClearanceMarginMm = Math.max(
    0.005,
    0.12 - cfdFea.fea.shaftDeflectionMm * 0.55 - gearBacklashMm * 0.25
  );

  // 3. V-Belt Transmission Multi-Body Dynamics (assuming 1450 RPM 4-pole motor)
  const motorRpm = rpm > 2000 ? 2900 : 1450;
  const beltRatio = motorRpm / rpm;
  const pulleyBlowerOdMm = Math.round(Math.max(125, spec.mech.impellerOdMm * 0.95));
  const pulleyMotorOdMm = Math.round(Math.max(95, pulleyBlowerOdMm / Math.max(0.7, beltRatio)));
  const beltVelocityMs = (Math.PI * (pulleyBlowerOdMm / 1000) * rpm) / 60;

  const effectivePullFt = (pShaftKw * 1000) / Math.max(1, beltVelocityMs);
  const frictionWrapFactor = Math.exp(0.32 * 2.8); // mu=0.32, wrap angle ~160 deg
  const beltUnitMassKgM = motorKw >= 30 ? 0.26 : motorKw >= 15 ? 0.19 : 0.12;
  const beltCentrifugalTensionN = beltUnitMassKgM * beltVelocityMs * beltVelocityMs;
  const beltSlackTensionN =
    effectivePullFt / Math.max(0.2, frictionWrapFactor - 1) + beltCentrifugalTensionN;
  const beltTightTensionN = beltSlackTensionN + effectivePullFt;
  const beltSpanLengthMm = Math.round(Math.max(380, pulleyBlowerOdMm * 2.15 + 160));
  const spanM = beltSpanLengthMm / 1000;
  const effectiveTension = Math.max(20, (beltTightTensionN + beltSlackTensionN) * 0.5 - beltCentrifugalTensionN);
  const beltNaturalFreqHz =
    (1 / (2 * spanM)) * Math.sqrt(effectiveTension / Math.max(0.05, beltUnitMassKgM));

  const beltRatioToShaft = beltNaturalFreqHz / Math.max(1, rpm / 60);
  let beltWhipRisk: MbdMetrics['beltWhipRisk'] = 'Aman';
  if (Math.abs(beltRatioToShaft - 1) < 0.14 || Math.abs(beltNaturalFreqHz - cfdFea.cfd.pulsationFreqHz) < 6) {
    beltWhipRisk = 'Resonansi';
  } else if (Math.abs(beltRatioToShaft - 1) < 0.25) {
    beltWhipRisk = 'Waspada';
  }

  // 4. Bearing Dynamic Reactions & ISO 281 L10h Life
  const beltRadialPullN = cfdFea.fea.beltPullForceN;
  const gasRadialN = cfdFea.fea.radialGasForceN;
  const bearingDeRadialN =
    beltRadialPullN * 0.85 + gasRadialN * 0.55 + gearRadialForceN * 0.2;
  const bearingNdeRadialN =
    gasRadialN * 0.45 + gearTangentialForceN * 0.52 + gearRadialForceN * 0.65;
  const bearingAxialN = gearAxialForceN;

  // Equivalent dynamic bearing load (roller bearing X=1, Y=0.6)
  const controllingRadialN = Math.max(bearingDeRadialN, bearingNdeRadialN);
  const bearingEquivLoadKn = (controllingRadialN + 0.6 * bearingAxialN) / 1000;
  // Roller bearing dynamic load rating C scaled with shaft diameter
  const bearingDynamicRatingCKn = Math.max(
    18,
    0.042 * Math.pow(spec.mech.shaftDiamMm, 2.02)
  );
  // ISO 281 for roller bearings (p = 10/3)
  const bearingL10hHours = Math.min(
    250000,
    (1e6 / (60 * rpm)) *
      Math.pow(bearingDynamicRatingCKn / Math.max(0.1, bearingEquivLoadKn), 10 / 3)
  );
  let bearingStatus: MbdMetrics['bearingStatus'] = 'prima';
  if (bearingL10hHours < 15000) {
    bearingStatus = 'ganti';
  } else if (bearingL10hHours < 30000) {
    bearingStatus = 'baik';
  }

  // 5. Skid Rigid-Body on 4 Rubber-Steel Vibration Isolators
  const motorEstMassKg = 22 + motorKw * 6.8;
  const totalPackageMassKg =
    spec.mech.blowerWeightKg +
    spec.mech.skidWeightKg +
    spec.mech.accessoriesWeightKg +
    motorEstMassKg;
  const mountStaticLoadN = (totalPackageMassKg * 9.81) / 4;
  // Target static deflection ~ 4.5 mm for elastomer mounts => k = F / x
  const mountStiffnessPerUnitKNm = mountStaticLoadN / 0.0045 / 1000;
  const totalStiffnessNm = mountStiffnessPerUnitKNm * 1000 * 4;
  const bounceNaturalFreqHz =
    (1 / (2 * Math.PI)) * Math.sqrt(totalStiffnessNm / totalPackageMassKg);
  const pitchNaturalFreqHz = bounceNaturalFreqHz * 1.28;
  const dampingRatioZeta = 0.075; // Typical neoprene/elastomer mount damping

  const shaftFreqHz = rpm / 60;
  const freqRatioR = shaftFreqHz / Math.max(0.5, bounceNaturalFreqHz);
  const num = Math.sqrt(1 + Math.pow(2 * dampingRatioZeta * freqRatioR, 2));
  const den = Math.sqrt(
    Math.pow(1 - freqRatioR * freqRatioR, 2) +
      Math.pow(2 * dampingRatioZeta * freqRatioR, 2)
  );
  const transmissibilityTr = num / Math.max(0.05, den);
  const isolationEffPct = Math.max(-100, (1 - transmissibilityTr) * 100);
  const dynamicUnbalanceN =
    totalPackageMassKg * 0.015 * Math.pow(shaftFreqHz / 25, 1.3) * (isTri ? 0.65 : 1.15);
  const transmittedForceN = dynamicUnbalanceN * transmissibilityTr;

  let isolatorStatus: MbdMetrics['isolatorStatus'] = 'optimal';
  if (freqRatioR < Math.SQRT2) {
    isolatorStatus = 'amplifikasi';
  } else if (isolationEffPct < 55) {
    isolatorStatus = 'transisi';
  }

  return {
    gearPitchDiamMm,
    gearTeethZ,
    gearHelixDeg,
    gearMeshFreqHz,
    gearPitchVelocityMs,
    gearTorquePerRotorNm,
    gearTangentialForceN,
    gearRadialForceN,
    gearAxialForceN,
    gearBacklashMm,
    gearDynamicFactorKv,
    omegaRadS,
    rotorInertiaKgM2,
    combinedInertiaKgM2,
    angularAccelPeakRadS2,
    torqueRippleNm,
    speedFluctuationPct,
    dynamicClearanceMarginMm,
    beltRatio,
    pulleyMotorOdMm,
    pulleyBlowerOdMm,
    beltVelocityMs,
    beltTightTensionN,
    beltSlackTensionN,
    beltCentrifugalTensionN,
    beltSpanLengthMm,
    beltNaturalFreqHz,
    beltWhipRisk,
    bearingDeRadialN,
    bearingNdeRadialN,
    bearingAxialN,
    bearingEquivLoadKn,
    bearingDynamicRatingCKn,
    bearingL10hHours,
    bearingStatus,
    totalPackageMassKg,
    mountStaticLoadN,
    mountStiffnessPerUnitKNm,
    bounceNaturalFreqHz,
    pitchNaturalFreqHz,
    dampingRatioZeta,
    freqRatioR,
    transmissibilityTr,
    isolationEffPct,
    transmittedForceN,
    isolatorStatus,
  };
}

export function buildMbdTimeSeries(
  baseTorqueNm: number,
  gearPitchDiamMm: number,
  rpm: number
): MbdTimePoint[] {
  const pts: MbdTimePoint[] = [];
  const dM = Math.max(0.05, gearPitchDiamMm / 1000);
  const pitchVel = (Math.PI * dM * rpm) / 60;
  const kv = 1 + Math.min(0.45, Math.sqrt(pitchVel) * 0.08);

  for (let deg = 0; deg <= 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const waveTri = Math.sin(rad * 6) + 0.24 * Math.sin(rad * 12 - 0.4);
    const waveBi = Math.sin(rad * 4) + 0.32 * Math.sin(rad * 8 - 0.5);

    const torqueTriNm = Math.max(0, baseTorqueNm * (1 + 0.14 * waveTri));
    const torqueBiNm = Math.max(0, baseTorqueNm * (1 + 0.36 * waveBi));
    const gearForceTriN = ((2 * torqueTriNm * 0.48) / dM) * kv;
    const gearForceBiN = ((2 * torqueBiNm * 0.48) / dM) * kv;
    const omegaRippleTriPct = -0.35 * Math.cos(rad * 6);
    const omegaRippleBiPct = -1.15 * Math.cos(rad * 4);

    pts.push({
      angleDeg: deg,
      torqueTriNm,
      torqueBiNm,
      gearForceTriN,
      gearForceBiN,
      omegaRippleTriPct,
      omegaRippleBiPct,
    });
  }
  return pts;
}

export function buildTransmissibilityCurve(
  fnHz: number,
  zeta: number,
  maxFreqHz: number = 60
): MbdTransmissibilityPoint[] {
  const pts: MbdTransmissibilityPoint[] = [];
  const steps = 80;
  for (let i = 0; i <= steps; i++) {
    const f = (i / steps) * maxFreqHz;
    const r = f / Math.max(0.5, fnHz);
    const tr =
      Math.sqrt(1 + Math.pow(2 * zeta * r, 2)) /
      Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
    pts.push({ freqHz: f, tr: Math.min(4.5, tr) });
  }
  return pts;
}
