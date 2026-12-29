export type BeltProfileId = 'SPZ' | 'SPA' | 'SPB' | 'SPC';

export interface BeltProfileSpec {
  id: BeltProfileId;
  label: string;
  topWidthMm: number;
  heightMm: number;
  wedgeAngleDeg: number;
  massKgPerM: number;
  minPulleyMm: number;
  maxSpeedMs: number;
  /** Nominal power capacity range helper coefficients */
  kPower: number;
  kCentrifugal: number;
  typicalPowerRange: string;
  /** Recommended take-up & installation allowances (mm) */
  installAllowMm: number;
  takeUpAllowMm: number;
  /** Standard tight-side tension T1 limits per belt (N/bh, ISO 5292 / DIN 7753) */
  t1MinN: number;
  t1IdealMaxN: number;
  t1LimitMaxN: number;
  standardLengthsMm: number[];
}

export const STANDARD_PULLEY_DIAMS_MM: number[] = [
  63, 71, 80, 90, 100, 112, 125, 140, 160, 180, 200, 224, 250, 280, 315, 355,
  400, 450, 500, 560, 630, 710, 800,
];

export const BELT_PROFILES: Record<BeltProfileId, BeltProfileSpec> = {
  SPZ: {
    id: 'SPZ',
    label: 'SPZ (9.7 × 8 mm)',
    topWidthMm: 9.7,
    heightMm: 8.0,
    wedgeAngleDeg: 40,
    massKgPerM: 0.072,
    minPulleyMm: 63,
    maxSpeedMs: 40,
    kPower: 0.28,
    kCentrifugal: 0.000072,
    typicalPowerRange: '1.5 – 15 kW',
    installAllowMm: 13,
    takeUpAllowMm: 25,
    t1MinN: 90,
    t1IdealMaxN: 260,
    t1LimitMaxN: 320,
    standardLengthsMm: [
      630, 710, 800, 900, 1000, 1120, 1180, 1250, 1320, 1400, 1500, 1600, 1700,
      1800, 1900, 2000, 2120, 2240, 2360, 2500, 2650, 2800, 3000, 3150, 3550,
    ],
  },
  SPA: {
    id: 'SPA',
    label: 'SPA (12.7 × 10 mm)',
    topWidthMm: 12.7,
    heightMm: 10.0,
    wedgeAngleDeg: 40,
    massKgPerM: 0.123,
    minPulleyMm: 90,
    maxSpeedMs: 40,
    kPower: 0.44,
    kCentrifugal: 0.000123,
    typicalPowerRange: '5.5 – 37 kW',
    installAllowMm: 15,
    takeUpAllowMm: 30,
    t1MinN: 160,
    t1IdealMaxN: 450,
    t1LimitMaxN: 560,
    standardLengthsMm: [
      800, 900, 1000, 1120, 1180, 1250, 1320, 1400, 1500, 1600, 1700, 1800,
      1900, 2000, 2120, 2240, 2360, 2500, 2650, 2800, 3000, 3150, 3350, 3550,
      3750, 4000, 4500,
    ],
  },
  SPB: {
    id: 'SPB',
    label: 'SPB (16.3 × 13 mm)',
    topWidthMm: 16.3,
    heightMm: 13.0,
    wedgeAngleDeg: 40,
    massKgPerM: 0.195,
    minPulleyMm: 140,
    maxSpeedMs: 40,
    kPower: 0.68,
    kCentrifugal: 0.000195,
    typicalPowerRange: '11 – 90 kW',
    installAllowMm: 22,
    takeUpAllowMm: 45,
    t1MinN: 280,
    t1IdealMaxN: 750,
    t1LimitMaxN: 950,
    standardLengthsMm: [
      1250, 1320, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2120, 2240, 2360,
      2500, 2650, 2800, 3000, 3150, 3350, 3550, 3750, 4000, 4250, 4500, 4750,
      5000, 5600, 6000,
    ],
  },
  SPC: {
    id: 'SPC',
    label: 'SPC (22 × 18 mm)',
    topWidthMm: 22.0,
    heightMm: 18.0,
    wedgeAngleDeg: 40,
    massKgPerM: 0.375,
    minPulleyMm: 224,
    maxSpeedMs: 40,
    kPower: 1.12,
    kCentrifugal: 0.000375,
    typicalPowerRange: '30 – 250 kW',
    installAllowMm: 30,
    takeUpAllowMm: 60,
    t1MinN: 520,
    t1IdealMaxN: 1400,
    t1LimitMaxN: 1750,
    standardLengthsMm: [
      2000, 2120, 2240, 2360, 2500, 2650, 2800, 3000, 3150, 3350, 3550, 3750,
      4000, 4250, 4500, 4750, 5000, 5300, 5600, 6000, 6300, 7100, 8000,
    ],
  },
};

export interface PulleyBeltInputs {
  profile: BeltProfileId;
  powerKw: number;
  serviceFactor: number;
  motorRpm: number;
  d1Mm: number; // driver (motor) pulley datum diameter
  d2Mm: number; // driven (blower) pulley datum diameter
  targetCenterMm: number;
  frictionCoeff: number;
  beltEff: number; // 0.94 - 0.98
}

export interface PulleyBeltResult {
  profileSpec: BeltProfileSpec;
  designPowerKw: number;
  speedRatio: number;
  drivenRpmIdeal: number;
  drivenRpmEff: number;
  beltSpeedMs: number;
  speedStatus: 'optimal' | 'high' | 'overspeed';
  pulleySizeOk: boolean;
  // Length & center distance
  theoreticalLengthMm: number;
  standardLengthMm: number;
  standardBeltCode: string;
  actualCenterMm: number;
  spanLengthMm: number;
  // Wrap angles
  wrapAngleSmallDeg: number;
  wrapAngleLargeDeg: number;
  wrapAngleDriverDeg: number;
  wrapStatus: 'aman' | 'rendah';
  // Correction factors & belt count
  kTheta: number;
  kLength: number;
  basePowerPerBeltKw: number;
  ratedPowerPerBeltKw: number;
  exactBelts: number;
  numBelts: number;
  // Tensions (Total & Per Belt)
  effectiveMu: number;
  expMuTheta: number;
  effectivePullFtN: number;
  centrifugalTensionPerBeltN: number;
  tightSidePerBeltN: number;
  slackSidePerBeltN: number;
  staticPreTensionPerBeltN: number;
  totalTightSideN: number;
  totalSlackSideN: number;
  t1Status: 'optimal' | 'rendah' | 'tinggi' | 'melebihi';
  t1UtilizationPct: number;
  // Shaft loads & torques
  torqueDriverNm: number;
  torqueDrivenNm: number;
  radialShaftLoadN: number;
  // Tension gauge check (ISO / DIN standard: 1.6 mm per 100 mm span)
  deflectionTargetMm: number;
  deflectionForceMinN: number;
  deflectionForceMaxN: number;
  // Vibration
  beltNaturalFreqHz: number;
  beltFrequencyPerMin: number;
  // Warnings
  warnings: string[];
}

export function computePulleyBeltDrive(inputs: PulleyBeltInputs): PulleyBeltResult {
  const spec = BELT_PROFILES[inputs.profile];
  const powerKw = Math.max(0.2, inputs.powerKw);
  const sf = Math.max(1.0, inputs.serviceFactor);
  const designPowerKw = powerKw * sf;
  const n1 = Math.max(100, inputs.motorRpm);
  const d1 = Math.max(40, inputs.d1Mm);
  const d2 = Math.max(40, inputs.d2Mm);
  const mu = Math.max(0.15, Math.min(0.6, inputs.frictionCoeff));
  const eff = Math.max(0.85, Math.min(0.995, inputs.beltEff));

  const dSmall = Math.min(d1, d2);
  const dLarge = Math.max(d1, d2);
  const minRecommendedC = Math.max(dLarge + 50, 0.55 * (d1 + d2) + spec.topWidthMm * 3);
  const targetC = Math.max(minRecommendedC * 0.7, inputs.targetCenterMm);

  const speedRatio = d2 / d1;
  const drivenRpmIdeal = n1 / speedRatio;
  // Typical V-belt creep/slip ~ 1.5%
  const drivenRpmEff = drivenRpmIdeal * 0.985;
  const beltSpeedMs = (Math.PI * d1 * n1) / 60000;

  let speedStatus: PulleyBeltResult['speedStatus'] = 'optimal';
  if (beltSpeedMs > spec.maxSpeedMs) {
    speedStatus = 'overspeed';
  } else if (beltSpeedMs > 30) {
    speedStatus = 'high';
  }

  const pulleySizeOk = dSmall >= spec.minPulleyMm;

  // Theoretical pitch length L (mm)
  const theoreticalLengthMm =
    2 * targetC +
    (Math.PI / 2) * (dLarge + dSmall) +
    Math.pow(dLarge - dSmall, 2) / (4 * targetC);

  // Pick nearest standard pitch length >= theoretical if close, else closest overall
  let standardLengthMm = spec.standardLengthsMm[0];
  let bestDiff = Infinity;
  for (const len of spec.standardLengthsMm) {
    const diff = Math.abs(len - theoreticalLengthMm);
    if (diff < bestDiff) {
      bestDiff = diff;
      standardLengthMm = len;
    }
  }
  const standardBeltCode = `${spec.id} ${standardLengthMm} Lw`;

  // Exact actual center distance C_act from standard length (Shigley Eq. 17-16b / ISO 5292)
  const bVal = 2 * standardLengthMm - Math.PI * (dLarge + dSmall);
  const disc = Math.max(0, bVal * bVal - 8 * Math.pow(dLarge - dSmall, 2));
  const actualCenterMm = Math.max(
    (dLarge + dSmall) / 2 + 12,
    (bVal + Math.sqrt(disc)) / 8
  );

  // Span length t (mm)
  const spanLengthMm = Math.sqrt(
    Math.max(100, actualCenterMm * actualCenterMm - Math.pow((dLarge - dSmall) / 2, 2))
  );

  // Wrap angles (deg)
  const sinArg = Math.min(0.995, (dLarge - dSmall) / (2 * actualCenterMm));
  const wrapAngleSmallDeg = 180 - (2 * Math.asin(sinArg) * 180) / Math.PI;
  const wrapAngleLargeDeg = 360 - wrapAngleSmallDeg;
  const wrapAngleDriverDeg = d1 <= d2 ? wrapAngleSmallDeg : wrapAngleLargeDeg;
  const wrapStatus: PulleyBeltResult['wrapStatus'] =
    wrapAngleSmallDeg < 120 ? 'rendah' : 'aman';

  // ISO 5292 arc-of-contact correction factor K_theta
  const kTheta = Math.min(
    1.05,
    Math.max(0.7, 1.25 * (1 - Math.pow(10, -wrapAngleSmallDeg / 350)))
  );

  // Length correction factor K_L relative to mid-length reference
  const refLen = spec.id === 'SPZ' ? 1400 : spec.id === 'SPA' ? 1800 : spec.id === 'SPB' ? 2500 : 3550;
  const kLength = Math.min(1.16, Math.max(0.82, Math.pow(standardLengthMm / refLen, 0.09)));

  // Rated power per belt (ISO 5292 empirical narrow V-belt curve)
  const dFactor = Math.min(1.35, Math.pow(dSmall / Math.max(63, spec.minPulleyMm * 1.15), 0.35));
  const ratioBonus = Math.min(0.18, (Math.max(1, speedRatio, 1 / speedRatio) - 1) * 0.09);
  const rawPower =
    (spec.kPower * dFactor * beltSpeedMs - spec.kCentrifugal * Math.pow(beltSpeedMs, 3)) *
    (1 + ratioBonus);
  const basePowerPerBeltKw = Math.max(0.4, rawPower);
  const ratedPowerPerBeltKw = Math.max(0.3, basePowerPerBeltKw * kTheta * kLength);

  const exactBelts = designPowerKw / ratedPowerPerBeltKw;
  const numBelts = Math.max(1, Math.ceil(exactBelts));

  // Euler–Eytelwein V-Groove tension mechanics (effective friction mu' = mu / sin(alpha/2))
  const halfAngleRad = ((spec.wedgeAngleDeg / 2) * Math.PI) / 180;
  const effectiveMu = mu / Math.sin(halfAngleRad);
  const thetaSmallRad = (wrapAngleSmallDeg * Math.PI) / 180;
  const expMuTheta = Math.exp(effectiveMu * thetaSmallRad);

  const effectivePullFtN = (1000 * designPowerKw) / Math.max(0.5, beltSpeedMs);
  const ftPerBeltN = effectivePullFtN / numBelts;
  const centrifugalTensionPerBeltN = spec.massKgPerM * beltSpeedMs * beltSpeedMs;

  // (T1 - Tc) / (T2 - Tc) = exp(mu' * theta) and (T1 - T2) = Ft_per_belt
  const slackMinusTc = ftPerBeltN / Math.max(0.2, expMuTheta - 1);
  const tightMinusTc = slackMinusTc + ftPerBeltN;
  const slackSidePerBeltN = slackMinusTc + centrifugalTensionPerBeltN;
  const tightSidePerBeltN = tightMinusTc + centrifugalTensionPerBeltN;
  const staticPreTensionPerBeltN = (tightSidePerBeltN + slackSidePerBeltN) / 2;

  const totalTightSideN = tightSidePerBeltN * numBelts;
  const totalSlackSideN = slackSidePerBeltN * numBelts;

  // Torques (N·m)
  const torqueDriverNm = (9550 * powerKw) / n1;
  const torqueDrivenNm = (9550 * powerKw * eff) / Math.max(1, drivenRpmEff);

  // Resultant shaft radial overhang load (vector sum of T1 & T2)
  const alphaBetweenRad = ((180 - wrapAngleSmallDeg) * Math.PI) / 180;
  const radialShaftLoadN = Math.sqrt(
    Math.max(
      0,
      totalTightSideN * totalTightSideN +
        totalSlackSideN * totalSlackSideN +
        2 * totalTightSideN * totalSlackSideN * Math.cos(alphaBetweenRad)
    )
  );

  // Standard deflection tension check (1.6 mm per 100 mm span length)
  const deflectionTargetMm = (spanLengthMm / 100) * 1.6;
  const deflectionForceMinN = staticPreTensionPerBeltN / 16 + (spec.massKgPerM * 8.5);
  const deflectionForceMaxN = deflectionForceMinN * 1.38;

  // Transverse span natural frequency & bending frequency
  const spanM = spanLengthMm / 1000;
  const netSpanTension = Math.max(15, staticPreTensionPerBeltN - centrifugalTensionPerBeltN);
  const beltNaturalFreqHz =
    (1 / (2 * spanM)) * Math.sqrt(netSpanTension / spec.massKgPerM);
  const beltFrequencyPerMin = (2 * beltSpeedMs) / (standardLengthMm / 1000); // 2 pulleys pass/s

  // Tight-side tension T1 evaluation against ISO 5292 / DIN 7753 limits
  const t1UtilizationPct = (tightSidePerBeltN / spec.t1LimitMaxN) * 100;
  let t1Status: PulleyBeltResult['t1Status'] = 'optimal';
  if (tightSidePerBeltN > spec.t1LimitMaxN) {
    t1Status = 'melebihi';
  } else if (tightSidePerBeltN > spec.t1IdealMaxN) {
    t1Status = 'tinggi';
  } else if (tightSidePerBeltN < spec.t1MinN) {
    t1Status = 'rendah';
  }

  // Engineering warnings
  const warnings: string[] = [];
  if (!pulleySizeOk) {
    warnings.push(
      `Diameter puli kecil (Ø${dSmall} mm) di bawah batas minimum ${spec.id} (Ø${spec.minPulleyMm} mm).`
    );
  }
  if (wrapAngleSmallDeg < 120) {
    warnings.push(
      `Sudut kontak puli kecil (${wrapAngleSmallDeg.toFixed(1)}°) < 120°. Perbesar jarak sumbu (C) atau kecilkan rasio.`
    );
  }
  if (beltSpeedMs > spec.maxSpeedMs) {
    warnings.push(
      `Kecepatan sabuk (${beltSpeedMs.toFixed(1)} m/s) melebihi batas maksimum ${spec.id} (${spec.maxSpeedMs} m/s).`
    );
  } else if (beltSpeedMs > 30) {
    warnings.push(
      `Kecepatan sabuk tinggi (${beltSpeedMs.toFixed(1)} m/s > 30 m/s): wajib balancing dinamis G2.5 pada puli.`
    );
  }
  if (numBelts > 8) {
    warnings.push(
      `Jumlah sabuk terlalu banyak (${numBelts} jalur). Pertimbangkan naik ke profil sabuk lebih besar.`
    );
  }
  if (t1Status === 'melebihi') {
    warnings.push(
      `Tegangan T₁ (${tightSidePerBeltN.toFixed(0)} N/bh) melebihi batas maksimum ${spec.id} (${spec.t1LimitMaxN} N/bh). Tambah jalur sabuk, perbesar d₁, atau naik profil.`
    );
  } else if (t1Status === 'tinggi') {
    warnings.push(
      `Tegangan T₁ (${tightSidePerBeltN.toFixed(0)} N/bh) berada di zona tinggi (${spec.t1IdealMaxN}–${spec.t1LimitMaxN} N/bh). Umur bearing & sabuk dapat berkurang.`
    );
  } else if (t1Status === 'rendah') {
    warnings.push(
      `Tegangan T₁ (${tightSidePerBeltN.toFixed(0)} N/bh) di bawah rentang normal ${spec.id} (${spec.t1MinN}–${spec.t1IdealMaxN} N/bh); risiko slip sabuk meningkat.`
    );
  }

  return {
    profileSpec: spec,
    designPowerKw,
    speedRatio,
    drivenRpmIdeal,
    drivenRpmEff,
    beltSpeedMs,
    speedStatus,
    pulleySizeOk,
    theoreticalLengthMm,
    standardLengthMm,
    standardBeltCode,
    actualCenterMm,
    spanLengthMm,
    wrapAngleSmallDeg,
    wrapAngleLargeDeg,
    wrapAngleDriverDeg,
    wrapStatus,
    kTheta,
    kLength,
    basePowerPerBeltKw,
    ratedPowerPerBeltKw,
    exactBelts,
    numBelts,
    effectiveMu,
    expMuTheta,
    effectivePullFtN,
    centrifugalTensionPerBeltN,
    tightSidePerBeltN,
    slackSidePerBeltN,
    staticPreTensionPerBeltN,
    totalTightSideN,
    totalSlackSideN,
    t1Status,
    t1UtilizationPct,
    torqueDriverNm,
    torqueDrivenNm,
    radialShaftLoadN,
    deflectionTargetMm,
    deflectionForceMinN,
    deflectionForceMaxN,
    beltNaturalFreqHz,
    beltFrequencyPerMin,
    warnings,
  };
}

/** Auto-sizes a practical, zero-warning pulley & V-belt preset from active blower power and target RPM. */
export function recommendPulleyPreset(
  shaftPowerKw: number,
  targetBlowerRpm: number
): PulleyBeltInputs {
  const motorRpm = targetBlowerRpm > 2050 ? 2900 : 1450;
  const profile: BeltProfileId =
    shaftPowerKw >= 50
      ? 'SPC'
      : shaftPowerKw >= 14
      ? 'SPB'
      : shaftPowerKw >= 4.5
      ? 'SPA'
      : 'SPZ';
  const spec = BELT_PROFILES[profile];

  // Pick a balanced driver pulley diameter above minimum while keeping belt speed <= 28 m/s
  const maxSafeD1 = (28 * 60000) / (Math.PI * motorRpm);
  const d1Candidates = STANDARD_PULLEY_DIAMS_MM.filter(
    (d) =>
      d >= spec.minPulleyMm * 1.15 &&
      d <= Math.min(maxSafeD1, spec.minPulleyMm * 1.8)
  );
  const d1Mm = d1Candidates[1] ?? d1Candidates[0] ?? spec.minPulleyMm;
  const idealD2 = d1Mm * (motorRpm / Math.max(400, targetBlowerRpm));

  // Snap to nearest standard pulley diameter
  let d2Mm = STANDARD_PULLEY_DIAMS_MM[0];
  let diff = Infinity;
  for (const d of STANDARD_PULLEY_DIAMS_MM) {
    if (d < spec.minPulleyMm) continue;
    const cur = Math.abs(d - idealD2);
    if (cur < diff) {
      diff = cur;
      d2Mm = d;
    }
  }

  const targetCenterMm = Math.round(
    Math.max(d1Mm + d2Mm + 40, (d1Mm + d2Mm) * 1.35)
  );

  return {
    profile,
    powerKw: Number(shaftPowerKw.toFixed(1)),
    serviceFactor: 1.3,
    motorRpm,
    d1Mm,
    d2Mm,
    targetCenterMm,
    frictionCoeff: 0.32,
    beltEff: 0.96,
  };
}
