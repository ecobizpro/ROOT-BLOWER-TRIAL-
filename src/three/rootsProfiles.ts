import * as THREE from 'three';
import type { LobeType } from '../data/blowerPhysics';

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Generates mathematically conjugate Roots lobe cross-section points
 * using exact epicycloid (addendum) + hypocycloid (dedendum) arcs.
 *
 * Pitch radius = Rp, rolling circle radius r = Rp / (2 * N).
 * For N = 3 (3-Lobe): peaks at 0, 120, 240 deg; valleys at 60, 180, 300 deg.
 * For N = 2 (Bi-Lobe): peaks at 0, 180 deg; valleys at 90, 270 deg.
 */
export function generateRootsLobePoints(
  lobeType: LobeType,
  pitchRadius = 1.0,
  stepsPerHalfLobe = 24,
  clearanceScale = 0.985
): Point2D[] {
  const N = lobeType === '3lobes' ? 3 : 2;
  const r = pitchRadius / (2 * N);
  const halfAngle = Math.PI / N;
  const phaseShift = -Math.PI / (2 * N); // Put first peak at angle 0 (+X)
  const points: Point2D[] = [];

  for (let k = 0; k < N; k++) {
    const sectorStart = k * 2 * halfAngle;

    // 1. Epicycloid lobe (outer arc)
    for (let i = 0; i < stepsPerHalfLobe; i++) {
      const psi = (i / stepsPerHalfLobe) * 2 * Math.PI;
      const thetaC = sectorStart + psi / (2 * N);
      const rollAngle = sectorStart + ((2 * N + 1) / (2 * N)) * psi;

      const xRaw = (pitchRadius + r) * Math.cos(thetaC) - r * Math.cos(rollAngle);
      const yRaw = (pitchRadius + r) * Math.sin(thetaC) - r * Math.sin(rollAngle);

      // Rotate by phaseShift so peak sits on +X axis
      const cosS = Math.cos(phaseShift);
      const sinS = Math.sin(phaseShift);
      points.push({
        x: (xRaw * cosS - yRaw * sinS) * clearanceScale,
        y: (xRaw * sinS + yRaw * cosS) * clearanceScale,
      });
    }

    // 2. Hypocycloid valley (inner arc)
    const valleyStart = sectorStart + halfAngle;
    for (let i = 0; i < stepsPerHalfLobe; i++) {
      const psi = (i / stepsPerHalfLobe) * 2 * Math.PI;
      const thetaC = valleyStart + psi / (2 * N);
      const rollAngle = valleyStart - ((2 * N - 1) / (2 * N)) * psi;

      const xRaw = (pitchRadius - r) * Math.cos(thetaC) + r * Math.cos(rollAngle);
      const yRaw = (pitchRadius - r) * Math.sin(thetaC) + r * Math.sin(rollAngle);

      const cosS = Math.cos(phaseShift);
      const sinS = Math.sin(phaseShift);
      points.push({
        x: (xRaw * cosS - yRaw * sinS) * clearanceScale,
        y: (xRaw * sinS + yRaw * cosS) * clearanceScale,
      });
    }
  }

  return points;
}

/**
 * Builds a Three.js Shape for ExtrudeGeometry from the conjugate Roots profile.
 */
export function createRootsLobeShape(
  lobeType: LobeType,
  pitchRadius = 0.21,
  stepsPerHalfLobe = 22
): THREE.Shape {
  const pts = generateRootsLobePoints(lobeType, pitchRadius, stepsPerHalfLobe, 0.982);
  const shape = new THREE.Shape();
  if (pts.length === 0) return shape;

  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i].x, pts[i].y);
  }
  shape.closePath();

  // Bore hole for shaft
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, pitchRadius * 0.27, 0, Math.PI * 2, true);
  shape.holes.push(boreHole);

  return shape;
}

/**
 * Builds the figure-8 dual-bore interior cavity outline (for casing and 2D section).
 */
export function createFigure8BorePoints(
  lobeType: LobeType,
  pitchRadius = 0.21,
  segments = 64
): Point2D[] {
  const N = lobeType === '3lobes' ? 3 : 2;
  const tipRadius = pitchRadius * (1 + 1 / N) * 1.03;
  const centerDist = pitchRadius; // Centers at (-pitchRadius, 0) and (+pitchRadius, 0)

  // Intersection angle where |x| = 0 -> cos(alpha) = pitchRadius / tipRadius
  const cosAlpha = Math.min(0.99, pitchRadius / tipRadius);
  const alpha = Math.acos(cosAlpha);

  const pts: Point2D[] = [];

  // Left bore arc: from +alpha to (2*PI - alpha) around (-centerDist, 0)
  for (let i = 0; i <= segments; i++) {
    const a = alpha + (i / segments) * (2 * Math.PI - 2 * alpha);
    pts.push({
      x: -centerDist + tipRadius * Math.cos(a),
      y: tipRadius * Math.sin(a),
    });
  }

  // Right bore arc: from (PI + alpha) to (3*PI - alpha) around (+centerDist, 0)
  for (let i = 0; i <= segments; i++) {
    const a = Math.PI + alpha + (i / segments) * (2 * Math.PI - 2 * alpha);
    pts.push({
      x: centerDist + tipRadius * Math.cos(a),
      y: tipRadius * Math.sin(a),
    });
  }

  return pts;
}

/**
 * Standard ANSYS scientific jet/rainbow colormap (0.0 = cool blue, 1.0 = peak red).
 */
export function sampleAnsysColormap(t: number, target = new THREE.Color()): THREE.Color {
  const v = Math.max(0, Math.min(1, t));
  let r = 0;
  let g = 0;
  let b = 0;

  if (v < 0.25) {
    const u = v / 0.25;
    r = 0.04;
    g = 0.18 + 0.72 * u;
    b = 0.92;
  } else if (v < 0.5) {
    const u = (v - 0.25) / 0.25;
    r = 0.04 + 0.12 * u;
    g = 0.90 + 0.05 * u;
    b = 0.92 - 0.78 * u;
  } else if (v < 0.75) {
    const u = (v - 0.5) / 0.25;
    r = 0.16 + 0.82 * u;
    g = 0.95 - 0.15 * u;
    b = 0.14 - 0.10 * u;
  } else {
    const u = (v - 0.75) / 0.25;
    r = 0.98;
    g = 0.80 - 0.68 * u;
    b = 0.04;
  }

  target.setRGB(r, g, b);
  return target;
}
