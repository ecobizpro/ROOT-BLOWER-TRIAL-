import { useMemo, useRef, useState } from 'react';
import { Box, Download, FileCode2, Search, Wrench } from 'lucide-react';
import {
  EXPLODED_PARTS_1_TO_22,
  type ExplodedPartItem,
} from '../data/explodedPartsCatalog';
import type { LobeType } from '../data/blowerPhysics';
import {
  createFigure8BorePoints,
  generateRootsLobePoints,
  type Point2D,
} from '../three/rootsProfiles';

interface ExplodedDiagramPanelProps {
  lobeType: LobeType;
  onChangeLobe: (lobe: LobeType) => void;
  onOpen3DExploded: () => void;
  onOpenPartDetail?: (partNo: number) => void;
}

type Pt2 = [number, number];

// Orthogonal 3/4 isometric CAD projection matching industrial exploded manuals:
// ax: along twin shaft axes (+ax goes down-right ~17 deg)
// x: transverse twin-shaft separation axis (+x goes back-right-up)
// y: vertical height (+y goes straight up)
const AX_U: Pt2 = [0.955, 0.296];
const X_U: Pt2 = [0.68, -0.68];

function isoPt(ox: number, oy: number, ax: number, x: number, y: number): Pt2 {
  return [
    ox + ax * AX_U[0] + x * X_U[0],
    oy + ax * AX_U[1] + x * X_U[1] - y,
  ];
}

function ptsToPath(pts: Pt2[], closed = true): string {
  if (pts.length === 0) return '';
  return (
    pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(' ') + (closed ? ' Z' : '')
  );
}

function circle2D(cx: number, cy: number, r: number, segs = 28): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  return out;
}

function figure8Outer2D(pitch: number, outerR: number, segs = 32): Point2D[] {
  const cosA = Math.min(0.95, (pitch * 0.55) / outerR);
  const alpha = Math.acos(cosA);
  const pts: Point2D[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = alpha + (i / segs) * (2 * Math.PI - 2 * alpha);
    pts.push({ x: -pitch + Math.cos(a) * outerR, y: Math.sin(a) * outerR });
  }
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI + alpha + (i / segs) * (2 * Math.PI - 2 * alpha);
    pts.push({ x: pitch + Math.cos(a) * outerR, y: Math.sin(a) * outerR });
  }
  return pts;
}

function gearProfile2D(pitchR: number, teeth = 22): Point2D[] {
  const outerR = pitchR + 2.4;
  const rootR = pitchR - 2.3;
  const step = (Math.PI * 2) / teeth;
  const pts: Point2D[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    pts.push({ x: Math.cos(a0) * rootR, y: Math.sin(a0) * rootR });
    pts.push({ x: Math.cos(a0 + step * 0.22) * outerR, y: Math.sin(a0 + step * 0.22) * outerR });
    pts.push({ x: Math.cos(a0 + step * 0.52) * outerR, y: Math.sin(a0 + step * 0.52) * outerR });
    pts.push({ x: Math.cos(a0 + step * 0.74) * rootR, y: Math.sin(a0 + step * 0.74) * rootR });
  }
  return pts;
}

interface ExtrudedIsoGeometry {
  frontPath: string;
  backPath: string;
  sideQuads: { d: string; fill: string }[];
  silhouetteLines: [Pt2, Pt2][];
  backVisiblePath: string;
}

function buildExtrudedIso(
  profile: Point2D[],
  ox: number,
  oy: number,
  axFront: number,
  axBack: number,
  lightPalette = ['#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8']
): ExtrudedIsoGeometry {
  const frontPts = profile.map((p) => isoPt(ox, oy, axFront, p.x, p.y));
  const backPts = profile.map((p) => isoPt(ox, oy, axBack, p.x, p.y));
  const n = frontPts.length;
  if (n < 3) {
    return {
      frontPath: '',
      backPath: '',
      sideQuads: [],
      silhouetteLines: [],
      backVisiblePath: '',
    };
  }

  // Signed area in screen coordinates to determine outward normal sign
  let area = 0;
  for (let i = 0; i < n; i++) {
    const p1 = frontPts[i];
    const p2 = frontPts[(i + 1) % n];
    area += p1[0] * p2[1] - p2[0] * p1[1];
  }
  const sign = area >= 0 ? 1 : -1;
  const dirAxX = (axBack - axFront) * AX_U[0];
  const dirAxY = (axBack - axFront) * AX_U[1];

  const visibleEdge: boolean[] = [];
  const sideQuads: { d: string; fill: string }[] = [];

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const dx = frontPts[j][0] - frontPts[i][0];
    const dy = frontPts[j][1] - frontPts[i][1];
    // Outward normal in screen space
    const nx = sign * dy;
    const ny = -sign * dx;
    const dot = nx * dirAxX + ny * dirAxY;
    const isVis = dot > 0;
    visibleEdge.push(isVis);
    if (isVis) {
      const len = Math.hypot(nx, ny) || 1;
      const shadeT = (ny / len + 1) * 0.5; // 0 = top-facing (bright), 1 = bottom-facing (darker)
      const fillIdx = Math.min(
        lightPalette.length - 1,
        Math.max(0, Math.floor(shadeT * lightPalette.length))
      );
      sideQuads.push({
        d: ptsToPath([frontPts[i], frontPts[j], backPts[j], backPts[i]]),
        fill: lightPalette[fillIdx],
      });
    }
  }

  const silhouetteLines: [Pt2, Pt2][] = [];
  const backVisibleSegs: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = (i - 1 + n) % n;
    if (visibleEdge[i] !== visibleEdge[prev]) {
      silhouetteLines.push([frontPts[i], backPts[i]]);
    }
    if (visibleEdge[i]) {
      const j = (i + 1) % n;
      backVisibleSegs.push(
        `M${backPts[i][0].toFixed(1)},${backPts[i][1].toFixed(1)} L${backPts[j][0].toFixed(1)},${backPts[j][1].toFixed(1)}`
      );
    }
  }

  return {
    frontPath: ptsToPath(frontPts),
    backPath: ptsToPath(backPts),
    sideQuads,
    silhouetteLines,
    backVisiblePath: backVisibleSegs.join(' '),
  };
}

export function ExplodedDiagramPanel({
  lobeType,
  onChangeLobe,
  onOpen3DExploded,
  onOpenPartDetail,
}: ExplodedDiagramPanelProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedNo, setSelectedNo] = useState<number | null>(12);
  const [groupFilter, setGroupFilter] = useState<
    'all' | 'Drive End (DE)' | 'Core & Rotors' | 'Gear End (NDE)'
  >('all');
  const [query, setQuery] = useState('');

  const filteredParts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXPLODED_PARTS_1_TO_22.filter((p) => {
      if (groupFilter !== 'all' && p.group !== groupFilter) return false;
      if (!q) return true;
      return (
        String(p.no).includes(q) ||
        p.nameId.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
      );
    });
  }, [groupFilter, query]);

  const selectedPart: ExplodedPartItem | null = useMemo(
    () => EXPLODED_PARTS_1_TO_22.find((p) => p.no === selectedNo) ?? null,
    [selectedNo]
  );

  const exportSvg = () => {
    if (!svgRef.current) return;
    const raw = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Roots_Blower_${lobeType}_Exploded_1_22.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPng = () => {
    if (!svgRef.current) return;
    const raw = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 2400;
      canvas.height = 1480;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `Roots_Blower_${lobeType}_Exploded_1_22.png`;
      a.click();
    };
    img.src = url;
  };

  const strokeFor = (no: number) =>
    selectedNo === no ? '#b45309' : '#0f172a';
  const fillFor = (no: number, defaultFill = 'url(#casingFaceGrad)') =>
    selectedNo === no ? '#fef3c7' : defaultFill;
  const swFor = (no: number, base = 1.35) =>
    selectedNo === no ? base + 0.75 : base;

  const isTri = lobeType === '3lobes';

  // Upper & Lower Isometric Axis Origins
  const UOX = 195;
  const UOY = 118;
  const LOX = 128;
  const LOY = 358;
  const PITCH = 18; // Twin-shaft half-spacing in CAD units

  // Precompute high-precision 3D isometric CAD geometries
  const cadGeo = useMemo(() => {
    const fig8CoverProfile = figure8Outer2D(PITCH, 31, 24);
    const fig8PlateProfile = figure8Outer2D(PITCH, 36, 26);
    const fig8CasingProfile = figure8Outer2D(PITCH, 42, 28);
    const fig8BoreProfile = createFigure8BorePoints(lobeType, PITCH, 24);

    // #1 DE Oil Tank Cover (body + front input seal boss)
    const part1Body = buildExtrudedIso(fig8CoverProfile, UOX, UOY, 24, 42, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const part1Boss = buildExtrudedIso(circle2D(PITCH, 0, 16, 24), UOX, UOY, 13, 24, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #2 DE Oil Seals (2x lipped radial seals)
    const part2SealA = buildExtrudedIso(circle2D(PITCH, 0, 13, 24), UOX, UOY, 114, 123, ['#475569', '#334155', '#1e293b', '#0f172a']);
    const part2SealB = buildExtrudedIso(circle2D(-PITCH, 0, 13, 24), UOX, UOY, 138, 147, ['#475569', '#334155', '#1e293b', '#0f172a']);

    // #3 KM Slotted Lock Nut + MB Tab Washer
    const part3Nut = buildExtrudedIso(circle2D(-PITCH, 0, 11, 16), UOX, UOY, 166, 174, ['#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b']);
    const part3Washer = buildExtrudedIso(circle2D(-PITCH, 0, 12.5, 16), UOX, UOY, 198, 201, ['#f1f5f9', '#cbd5e1', '#94a3b8']);

    // #4 DE Oil Slinger Disc
    const part4Slinger = buildExtrudedIso(circle2D(-PITCH, 0, 22, 28), UOX, UOY, 236, 240, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #5 Bearing Spacer Sleeve
    const part5Spacer = buildExtrudedIso(circle2D(-PITCH, 0, 11.5, 22), UOX, UOY, 286, 302, ['#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b']);

    // #7 DE Rolling Bearings (2x)
    const part7BrgA = buildExtrudedIso(circle2D(PITCH, 0, 17, 26), UOX, UOY, 368, 381, ['#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const part7BrgB = buildExtrudedIso(circle2D(-PITCH, 0, 17, 26), UOX, UOY, 348, 361, ['#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #8 DE Side Plate (figure-8 twin-bore machined plate + inner flange collar)
    const part8Plate = buildExtrudedIso(fig8PlateProfile, UOX, UOY, 434, 452, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const part8BoreRingA = ptsToPath(circle2D(PITCH, 0, 16, 22).map((p) => isoPt(UOX, UOY, 434, p.x, p.y)));
    const part8BoreRingB = ptsToPath(circle2D(-PITCH, 0, 16, 22).map((p) => isoPt(UOX, UOY, 434, p.x, p.y)));

    // #9 Labyrinth Seals (2x 3-groove sleeves)
    const part9SleeveA = buildExtrudedIso(circle2D(PITCH, 0, 11.5, 22), UOX, UOY, 560, 586, ['#334155', '#475569', '#1e293b', '#0f172a']);
    const part9SleeveB = buildExtrudedIso(circle2D(-PITCH, 0, 11.5, 22), UOX, UOY, 540, 566, ['#334155', '#475569', '#1e293b', '#0f172a']);

    // #11 Ribbed Cast-Iron Rotor Casing Housing
    const part11FrontFlange = buildExtrudedIso(fig8PlateProfile, UOX, UOY, 686, 694, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const part11Body = buildExtrudedIso(fig8CasingProfile, UOX, UOY, 694, 756, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const part11RearFlange = buildExtrudedIso(fig8PlateProfile, UOX, UOY, 756, 764, ['#f1f5f9', '#cbd5e1', '#94a3b8', '#64748b']);
    const part11BoreFront = ptsToPath(fig8BoreProfile.map((p) => isoPt(UOX, UOY, 686, p.x, p.y)));
    const part11BoreBack = ptsToPath(fig8BoreProfile.map((p) => isoPt(UOX, UOY, 742, p.x, p.y)));
    const part11Ribs = [704, 718, 732, 746].map((ax) => {
      const rRib = 44.5;
      const cosA = Math.min(0.95, (PITCH * 0.55) / rRib);
      const alpha = Math.acos(cosA);
      const topPts: Point2D[] = [];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * 2 + (i / 12) * (Math.PI - alpha);
        topPts.push({ x: PITCH + Math.cos(a) * rRib, y: Math.sin(a) * rRib });
      }
      for (let i = 0; i <= 12; i++) {
        const a = alpha + (i / 12) * (Math.PI - alpha);
        topPts.push({ x: -PITCH + Math.cos(a) * rRib, y: Math.sin(a) * rRib });
      }
      return ptsToPath(topPts.map((p) => isoPt(UOX, UOY, ax, p.x, p.y)), false);
    });
    // Top Suction Flange Neck + Rim on Part 11
    const part11NeckBase = circle2D(0, 0, 17, 24).map((p) => isoPt(UOX, UOY, 725 + p.x, p.y, 44));
    const part11NeckRimBot = circle2D(0, 0, 25, 24).map((p) => isoPt(UOX, UOY, 725 + p.x, p.y, 55));
    const part11NeckTop = circle2D(0, 0, 25, 24).map((p) => isoPt(UOX, UOY, 725 + p.x, p.y, 59));
    const part11NeckInner = circle2D(0, 0, 14, 22).map((p) => isoPt(UOX, UOY, 725 + p.x, p.y, 59));
    // Find leftmost and rightmost screen-X indices for crisp cylindrical walls
    let neckMinI = 0;
    let neckMaxI = 0;
    for (let i = 1; i < part11NeckBase.length; i++) {
      if (part11NeckBase[i][0] < part11NeckBase[neckMinI][0]) neckMinI = i;
      if (part11NeckBase[i][0] > part11NeckBase[neckMaxI][0]) neckMaxI = i;
    }
    const part11NeckWalls: [Pt2, Pt2][] = [
      [part11NeckBase[neckMinI], part11NeckRimBot[neckMinI]],
      [part11NeckBase[neckMaxI], part11NeckRimBot[neckMaxI]],
    ];
    const part11NeckBodyQuad = ptsToPath([
      part11NeckBase[neckMinI],
      part11NeckBase[neckMaxI],
      part11NeckRimBot[neckMaxI],
      part11NeckRimBot[neckMinI],
    ]);

    // #12 Conjugate 3-Lobe / Bi-Lobe Twin Rotors (real mathematical epicycloid/hypocycloid lobes!)
    const rawLobePts = generateRootsLobePoints(lobeType, PITCH, 14, 0.965);
    const rotPts = (pts: Point2D[], ang: number, cx: number): Point2D[] => {
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      return pts.map((p) => ({ x: cx + p.x * c - p.y * s, y: p.x * s + p.y * c }));
    };
    const r1Pts = rotPts(rawLobePts, 0.28, PITCH);
    const r2Pts = rotPts(rawLobePts, -0.28 + (lobeType === 'bilobes' ? Math.PI / 2 : 0), -PITCH);
    const rotor1Iso = buildExtrudedIso(r1Pts, LOX, LOY, 0, 62, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const rotor2Iso = buildExtrudedIso(r2Pts, LOX, LOY, 0, 62, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #13 Drive Shaft (upper-back axis x = +PITCH) & #14 Driven Shaft (lower-front axis x = -PITCH)
    const shaft1Front = buildExtrudedIso(circle2D(PITCH, 0, 6.2, 18), LOX, LOY, -54, 0, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const shaft1Rear = buildExtrudedIso(circle2D(PITCH, 0, 6.0, 18), LOX, LOY, 62, 108, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const shaft2Front = buildExtrudedIso(circle2D(-PITCH, 0, 6.0, 18), LOX, LOY, -34, 0, ['#f1f5f9', '#cbd5e1', '#94a3b8', '#64748b']);
    const shaft2Rear = buildExtrudedIso(circle2D(-PITCH, 0, 6.0, 18), LOX, LOY, 62, 108, ['#f1f5f9', '#cbd5e1', '#94a3b8', '#64748b']);

    // #15 NDE Piston Ring Labyrinth Sleeves (2x)
    const part15SleeveA = buildExtrudedIso(circle2D(PITCH, 0, 11.5, 22), LOX, LOY, 152, 178, ['#334155', '#475569', '#1e293b', '#0f172a']);
    const part15SleeveB = buildExtrudedIso(circle2D(-PITCH, 0, 11.5, 22), LOX, LOY, 134, 160, ['#334155', '#475569', '#1e293b', '#0f172a']);

    // NDE Side Plate + Rear Bearings (structural bridge)
    const ndePlate = buildExtrudedIso(fig8PlateProfile, LOX, LOY, 240, 258, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const ndeBrgA = buildExtrudedIso(circle2D(PITCH, 0, 16.5, 24), LOX, LOY, 315, 327, ['#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const ndeBrgB = buildExtrudedIso(circle2D(-PITCH, 0, 16.5, 24), LOX, LOY, 296, 308, ['#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #16 Timing Gear Pair (real 3D extruded toothed gears)
    const g1Pts = gearProfile2D(22, 20).map((p) => ({ x: PITCH + p.x, y: p.y }));
    const g2Pts = gearProfile2D(22, 20).map((p) => ({ x: -PITCH + p.x, y: p.y }));
    const part16GearA = buildExtrudedIso(g1Pts, LOX, LOY, 390, 403, ['#f1f5f9', '#cbd5e1', '#94a3b8', '#64748b']);
    const part16GearB = buildExtrudedIso(g2Pts, LOX, LOY, 372, 385, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #17 Thrust Washer
    const part17Washer = buildExtrudedIso(circle2D(-PITCH, 0, 12.5, 20), LOX, LOY, 442, 447, ['#f1f5f9', '#cbd5e1', '#94a3b8']);

    // #18 Rear Oil Slinger Disc
    const part18Slinger = buildExtrudedIso(circle2D(-PITCH, 0, 22, 28), LOX, LOY, 492, 496, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #19 Gear Lock Nuts & Washers
    const part19NutA = buildExtrudedIso(circle2D(PITCH, 0, 10.5, 16), LOX, LOY, 558, 566, ['#e2e8f0', '#cbd5e1', '#94a3b8']);
    const part19NutB = buildExtrudedIso(circle2D(-PITCH, 0, 10.5, 16), LOX, LOY, 540, 548, ['#e2e8f0', '#cbd5e1', '#94a3b8']);

    // #20 Finned Timing Gear Cover (Flange + Domed Shell + Cooling Fins)
    const part20Flange = buildExtrudedIso(fig8PlateProfile, LOX, LOY, 636, 646, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);
    const part20Dome = buildExtrudedIso(fig8CoverProfile, LOX, LOY, 646, 676, ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8']);

    return {
      part1Body,
      part1Boss,
      part2SealA,
      part2SealB,
      part3Nut,
      part3Washer,
      part4Slinger,
      part5Spacer,
      part7BrgA,
      part7BrgB,
      part8Plate,
      part8BoreRingA,
      part8BoreRingB,
      part9SleeveA,
      part9SleeveB,
      part11FrontFlange,
      part11Body,
      part11RearFlange,
      part11BoreFront,
      part11BoreBack,
      part11Ribs,
      part11NeckBase,
      part11NeckRimBot,
      part11NeckBodyQuad,
      part11NeckWalls,
      part11NeckTop,
      part11NeckInner,
      rotor1Iso,
      rotor2Iso,
      shaft1Front,
      shaft1Rear,
      shaft2Front,
      shaft2Rear,
      part15SleeveA,
      part15SleeveB,
      ndePlate,
      ndeBrgA,
      ndeBrgB,
      part16GearA,
      part16GearB,
      part17Washer,
      part18Slinger,
      part19NutA,
      part19NutB,
      part20Flange,
      part20Dome,
    };
  }, [lobeType]);

  // Helper renderer for any extruded CAD component
  const renderExtruded = (
    geom: ExtrudedIsoGeometry,
    partNo: number,
    frontFill = '#f8fafc',
    strokeW = 1.35
  ) => {
    const active = selectedNo === partNo;
    const stroke = strokeFor(partNo);
    const sw = swFor(partNo, strokeW);
    return (
      <>
        <path d={geom.backPath} fill={active ? '#fde68a' : '#cbd5e1'} stroke={stroke} strokeWidth={sw * 0.85} />
        {geom.sideQuads.map((q, idx) => (
          <path key={idx} d={q.d} fill={active ? '#fcd34d' : q.fill} />
        ))}
        {geom.backVisiblePath && (
          <path d={geom.backVisiblePath} fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        )}
        {geom.silhouetteLines.map(([p1, p2], idx) => (
          <line
            key={idx}
            x1={p1[0]}
            y1={p1[1]}
            x2={p2[0]}
            y2={p2[1]}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
          />
        ))}
        <path d={geom.frontPath} fill={fillFor(partNo, frontFill)} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      </>
    );
  };

  // Helper renderer for bearing balls & races
  const renderBearingDetail = (
    ox: number,
    oy: number,
    ax: number,
    cx: number,
    partNo: number | null
  ) => {
    const stroke = partNo ? strokeFor(partNo) : '#334155';
    const outerRace = ptsToPath(circle2D(cx, 0, 13.5, 22).map((p) => isoPt(ox, oy, ax, p.x, p.y)));
    const innerRace = ptsToPath(circle2D(cx, 0, 9.5, 20).map((p) => isoPt(ox, oy, ax, p.x, p.y)));
    const bore = ptsToPath(circle2D(cx, 0, 6.2, 18).map((p) => isoPt(ox, oy, ax, p.x, p.y)));
    const balls = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return isoPt(ox, oy, ax, cx + Math.cos(a) * 11.5, Math.sin(a) * 11.5);
    });
    return (
      <>
        <path d={outerRace} fill="#e2e8f0" stroke={stroke} strokeWidth="0.9" />
        {balls.map(([bx, by], idx) => (
          <circle key={idx} cx={bx} cy={by} r="2.2" fill="#94a3b8" stroke={stroke} strokeWidth="0.7" />
        ))}
        <path d={innerRace} fill="#f8fafc" stroke={stroke} strokeWidth="0.9" />
        <path d={bore} fill="#ffffff" stroke={stroke} strokeWidth="1.05" />
      </>
    );
  };

  // Helper renderer for O-ring + 3-groove Piston Ring Labyrinth Sleeve
  const renderLabyrinthPair = (
    ox: number,
    oy: number,
    axRing: number,
    axSleeve: number,
    cx: number,
    sleeveGeom: ExtrudedIsoGeometry,
    partNo: number
  ) => {
    const stroke = strokeFor(partNo);
    const oRingPts = circle2D(cx, 0, 11, 22).map((p) => isoPt(ox, oy, axRing, p.x, p.y));
    const sleeveBore = ptsToPath(circle2D(cx, 0, 6.4, 18).map((p) => isoPt(ox, oy, axSleeve, p.x, p.y)));
    const grooves = [axSleeve + 6, axSleeve + 13, axSleeve + 20].map((gAx) =>
      ptsToPath(
        circle2D(cx, 0, 11.7, 20)
          .filter((p) => p.x * X_U[0] + (p.x * X_U[1] - p.y) * 0.3 > -4)
          .map((p) => isoPt(ox, oy, gAx, p.x, p.y)),
        false
      )
    );
    return (
      <>
        <path d={ptsToPath(oRingPts)} fill="none" stroke={stroke} strokeWidth={swFor(partNo, 2.8)} />
        <path d={ptsToPath(oRingPts)} fill="none" stroke="#475569" strokeWidth="1.1" />
        {renderExtruded(sleeveGeom, partNo, '#334155', 1.2)}
        <path d={sleeveBore} fill="#ffffff" stroke={stroke} strokeWidth="0.95" />
        {grooves.map((gd, idx) => (
          <path key={idx} d={gd} fill="none" stroke="#cbd5e1" strokeWidth="1.05" />
        ))}
      </>
    );
  };

  return (
    <div className="w-full h-full overflow-y-auto xl:overflow-hidden flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 sm:gap-4 shrink-0">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div>
            <h1 className="text-sm font-bold text-slate-900">
              Diagram Isometrik Exploded & Tabel Material Bare-Shaft Roots Blower (Parts 1–22)
            </h1>
            <p className="text-xs text-slate-500">
              Klik nomor komponen (1–22) atau baris tabel untuk memeriksa material & fungsi setiap suku cadang
            </p>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-[#F8FAFC] border border-slate-200 rounded-md">
            <button
              type="button"
              onClick={() => onChangeLobe('3lobes')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                isTri
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3-Lobe (Part #12)
            </button>
            <button
              type="button"
              onClick={() => onChangeLobe('bilobes')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                !isTri
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bi-Lobe (Part #12)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpen3DExploded}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Box className="w-3.5 h-3.5" />
            Buka Explode 3D
          </button>
          <button
            type="button"
            onClick={exportSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Unduh SVG
          </button>
          <button
            type="button"
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh PNG
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left Isometric Exploded Diagram | Right Material Table 1-22 */}
      <div className="flex-none xl:flex-1 xl:min-h-0 grid grid-cols-1 xl:grid-cols-12 xl:overflow-hidden">
        {/* Left: Isometric Exploded Technical Drawing */}
        <div className="xl:col-span-7 bg-white border-b xl:border-b-0 xl:border-r border-slate-200 flex flex-col xl:min-h-0 xl:overflow-auto p-3 sm:p-4">
          <div className="relative flex-1 min-h-[260px] sm:min-h-[420px] bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/Logo_MST_pastinempel_a9ae50c6.webp`}
              alt="MST Pasti Nempel"
              className="pointer-events-none select-none absolute bottom-2 sm:bottom-3 right-2 sm:right-4 z-10 w-24 sm:w-36 h-auto opacity-45"
            />
            <div className="flex-1 flex items-center justify-start sm:justify-center p-2 overflow-x-auto">
              <svg
                ref={svgRef}
                viewBox="0 0 1100 680"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full min-w-[680px] sm:min-w-0 h-auto max-h-full select-none"
              >
              <defs>
                <marker
                  id="leaderArrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f172a" />
                </marker>
                <marker
                  id="leaderArrowActive"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                </marker>
                <linearGradient id="casingFaceGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="55%" stopColor="#f1f5f9" />
                  <stop offset="100%" stopColor="#cbd5e1" />
                </linearGradient>
                <linearGradient id="shaftCylGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="45%" stopColor="#e2e8f0" />
                  <stop offset="100%" stopColor="#94a3b8" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" width="1100" height="680" fill="#ffffff" />

              {/* Center Exploded Alignment Axes (True Isometric Twin-Shaft Centerlines) */}
              <g stroke="#64748b" strokeWidth="0.9" strokeDasharray="12 4 2 4">
                {/* Upper Row Twin Shaft Axes (DE Cover #1 -> Casing #11) */}
                {(() => {
                  const u1a = isoPt(UOX, UOY, -5, PITCH, 0);
                  const u1b = isoPt(UOX, UOY, 795, PITCH, 0);
                  const u2a = isoPt(UOX, UOY, -5, -PITCH, 0);
                  const u2b = isoPt(UOX, UOY, 795, -PITCH, 0);
                  const l1a = isoPt(LOX, LOY, -75, PITCH, 0);
                  const l1b = isoPt(LOX, LOY, 710, PITCH, 0);
                  const l2a = isoPt(LOX, LOY, -55, -PITCH, 0);
                  const l2b = isoPt(LOX, LOY, 710, -PITCH, 0);
                  return (
                    <>
                      <line x1={u1a[0]} y1={u1a[1]} x2={u1b[0]} y2={u1b[1]} />
                      <line x1={u2a[0]} y1={u2a[1]} x2={u2b[0]} y2={u2b[1]} />
                      <line x1={l1a[0]} y1={l1a[1]} x2={l1b[0]} y2={l1b[1]} />
                      <line x1={l2a[0]} y1={l2a[1]} x2={l2b[0]} y2={l2b[1]} />
                    </>
                  );
                })()}
              </g>

              {/* ============================================================ */}
              {/* UPPER AXIS: PARTS 1 TO 11 (Drive End -> Rotor Casing)        */}
              {/* ============================================================ */}

              {/* Part 1: DE Oil Tank Cover (Flanged Figure-8 Casting + Input Boss + Bolt Holes) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(1)}>
                {renderExtruded(cadGeo.part1Body, 1, '#f8fafc', 1.5)}
                {/* Recessed inner pocket & lower blind boss */}
                <path
                  d={ptsToPath(figure8Outer2D(PITCH, 23, 20).map((p) => isoPt(UOX, UOY, 24, p.x, p.y)))}
                  fill={fillFor(1, '#f1f5f9')}
                  stroke={strokeFor(1)}
                  strokeWidth="1.0"
                />
                {renderExtruded(cadGeo.part1Boss, 1, '#f8fafc', 1.3)}
                {/* Input Seal Bore & Lower Blind Boss */}
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 9.5, 20).map((p) => isoPt(UOX, UOY, 13, p.x, p.y)))}
                  fill="#cbd5e1"
                  stroke={strokeFor(1)}
                  strokeWidth="1.1"
                />
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 10, 18).map((p) => isoPt(UOX, UOY, 24, p.x, p.y)))}
                  fill="#e2e8f0"
                  stroke={strokeFor(1)}
                  strokeWidth="1.0"
                />
                {/* Perimeter Flange Bolt Holes */}
                {[-22, -8, 8, 22].map((bx, i) =>
                  [-1, 1].map((side) => {
                    const [hx, hy] = isoPt(UOX, UOY, 24, bx, side * 26);
                    return <circle key={`${i}-${side}`} cx={hx} cy={hy} r="1.8" fill="#475569" />;
                  })
                )}
              </g>

              {/* Part 2: DE Oil Seals (2x Double-Lipped Viton Seals) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(2)}>
                {renderExtruded(cadGeo.part2SealA, 2, '#334155', 1.2)}
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 7.5, 18).map((p) => isoPt(UOX, UOY, 114, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(2)}
                  strokeWidth="1.05"
                />
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 10.2, 18).map((p) => isoPt(UOX, UOY, 114, p.x, p.y)))}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="0.85"
                />
                {renderExtruded(cadGeo.part2SealB, 2, '#334155', 1.2)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 7.5, 18).map((p) => isoPt(UOX, UOY, 138, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(2)}
                  strokeWidth="1.05"
                />
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 10.2, 18).map((p) => isoPt(UOX, UOY, 138, p.x, p.y)))}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="0.85"
                />
              </g>

              {/* Part 3: Slotted Lock Nut (KM) & Tab Washer (MB) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(3)}>
                {renderExtruded(cadGeo.part3Nut, 3, '#e2e8f0', 1.2)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 5.8, 16).map((p) => isoPt(UOX, UOY, 166, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(3)}
                  strokeWidth="1.0"
                />
                {renderExtruded(cadGeo.part3Washer, 3, '#f1f5f9', 1.1)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 6.2, 16).map((p) => isoPt(UOX, UOY, 198, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(3)}
                  strokeWidth="0.9"
                />
              </g>

              {/* Part 4: DE Oil Slinger Disc (with radial oil notch + keyway bore) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(4)}>
                {renderExtruded(cadGeo.part4Slinger, 4, '#f8fafc', 1.35)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 6.8, 18).map((p) => isoPt(UOX, UOY, 236, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(4)}
                  strokeWidth="1.1"
                />
                {/* Radial Oil Notch */}
                {(() => {
                  const pA = isoPt(UOX, UOY, 236, -PITCH, 6.8);
                  const pB = isoPt(UOX, UOY, 236, -PITCH - 2.5, 21);
                  const pC = isoPt(UOX, UOY, 236, -PITCH + 2.5, 21);
                  return (
                    <polygon
                      points={`${pA[0]},${pA[1]} ${pB[0]},${pB[1]} ${pC[0]},${pC[1]}`}
                      fill="#ffffff"
                      stroke={strokeFor(4)}
                      strokeWidth="1.0"
                    />
                  );
                })()}
              </g>

              {/* Part 5: Bearing Spacer Sleeve */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(5)}>
                {renderExtruded(cadGeo.part5Spacer, 5, '#e2e8f0', 1.3)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 6.5, 18).map((p) => isoPt(UOX, UOY, 286, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(5)}
                  strokeWidth="1.0"
                />
              </g>

              {/* Part 6: Bearing Retainer Plate */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(6)}>
                {(() => {
                  const platePts = [
                    isoPt(UOX, UOY, 326, -7, 22),
                    isoPt(UOX, UOY, 326, 7, 22),
                    isoPt(UOX, UOY, 326, 7, -14),
                    isoPt(UOX, UOY, 326, -7, -14),
                  ];
                  const backPts = [
                    isoPt(UOX, UOY, 331, -7, 22),
                    isoPt(UOX, UOY, 331, 7, 22),
                    isoPt(UOX, UOY, 331, 7, -14),
                  ];
                  const h1 = isoPt(UOX, UOY, 326, 0, 13);
                  const h2 = isoPt(UOX, UOY, 326, 0, -5);
                  return (
                    <>
                      <polygon
                        points={`${platePts[0][0]},${platePts[0][1]} ${platePts[1][0]},${platePts[1][1]} ${backPts[1][0]},${backPts[1][1]} ${backPts[0][0]},${backPts[0][1]}`}
                        fill="#cbd5e1"
                        stroke={strokeFor(6)}
                        strokeWidth="1.1"
                      />
                      <polygon
                        points={`${platePts[1][0]},${platePts[1][1]} ${platePts[2][0]},${platePts[2][1]} ${isoPt(UOX, UOY, 331, 7, -14)[0]},${isoPt(UOX, UOY, 331, 7, -14)[1]} ${backPts[1][0]},${backPts[1][1]}`}
                        fill="#94a3b8"
                        stroke={strokeFor(6)}
                        strokeWidth="1.1"
                      />
                      <path d={ptsToPath(platePts)} fill={fillFor(6, '#f1f5f9')} stroke={strokeFor(6)} strokeWidth={swFor(6, 1.35)} />
                      <circle cx={h1[0]} cy={h1[1]} r="2.6" fill="#ffffff" stroke={strokeFor(6)} strokeWidth="1.0" />
                      <circle cx={h2[0]} cy={h2[1]} r="2.6" fill="#ffffff" stroke={strokeFor(6)} strokeWidth="1.0" />
                    </>
                  );
                })()}
              </g>

              {/* Part 7: DE Bearings (2x Isometric Ball/Roller Bearings with Raceways) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(7)}>
                {renderExtruded(cadGeo.part7BrgA, 7, '#f8fafc', 1.35)}
                {renderBearingDetail(UOX, UOY, 368, PITCH, 7)}
                {renderExtruded(cadGeo.part7BrgB, 7, '#f8fafc', 1.35)}
                {renderBearingDetail(UOX, UOY, 348, -PITCH, 7)}
              </g>

              {/* Part 8: Drive-End Side Plate (Machined Figure-8 Twin-Bore Housing Plate) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(8)}>
                {renderExtruded(cadGeo.part8Plate, 8, '#f8fafc', 1.5)}
                <path d={cadGeo.part8BoreRingA} fill="#e2e8f0" stroke={strokeFor(8)} strokeWidth="1.0" />
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 10, 20).map((p) => isoPt(UOX, UOY, 434, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(8)}
                  strokeWidth="1.2"
                />
                <path d={cadGeo.part8BoreRingB} fill="#e2e8f0" stroke={strokeFor(8)} strokeWidth="1.0" />
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 10, 20).map((p) => isoPt(UOX, UOY, 434, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(8)}
                  strokeWidth="1.2"
                />
                {/* Machined flange bolt holes */}
                {[-26, -12, 12, 26].map((bx, i) =>
                  [-1, 1].map((side) => {
                    const [hx, hy] = isoPt(UOX, UOY, 434, bx, side * 30);
                    return <circle key={`${i}-${side}`} cx={hx} cy={hy} r="1.9" fill="#475569" />;
                  })
                )}
              </g>

              {/* Part 9: O-Rings & Piston Ring Labyrinth Seal Bushings (2x) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(9)}>
                {renderLabyrinthPair(UOX, UOY, 514, 560, PITCH, cadGeo.part9SleeveA, 9)}
                {renderLabyrinthPair(UOX, UOY, 496, 540, -PITCH, cadGeo.part9SleeveB, 9)}
              </g>

              {/* Part 10: Alignment Dowel Pins (4x Chamfered Steel Pins) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(10)}>
                {[
                  [636, 20, 24],
                  [622, -20, -24],
                  [782, 20, 24],
                  [770, -20, -24],
                ].map(([ax, px, py], idx) => {
                  const p0 = isoPt(UOX, UOY, ax, px, py);
                  const p1 = isoPt(UOX, UOY, ax + 18, px, py);
                  return (
                    <g key={idx}>
                      <line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={strokeFor(10)} strokeWidth={swFor(10, 5.2)} strokeLinecap="round" />
                      <line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={fillFor(10, '#e2e8f0')} strokeWidth="2.8" strokeLinecap="round" />
                      <circle cx={p0[0]} cy={p0[1]} r="2.2" fill={fillFor(10, '#f8fafc')} stroke={strokeFor(10)} strokeWidth="1.0" />
                    </g>
                  );
                })}
              </g>

              {/* Part 11: Ribbed Cast-Iron Rotor Casing Housing (Waisted Figure-8 Barrel + Feet + Suction Port) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(11)}>
                {/* Twin L-shaped Cast Mounting Feet under Casing */}
                {[-30, 30].map((fx, idx) => {
                  const fPts = [
                    isoPt(UOX, UOY, 696, fx - 10, -40),
                    isoPt(UOX, UOY, 696, fx + 10, -40),
                    isoPt(UOX, UOY, 696, fx + 10, -52),
                    isoPt(UOX, UOY, 696, fx - 10, -52),
                  ];
                  const fBack = [
                    isoPt(UOX, UOY, 756, fx + 10, -40),
                    isoPt(UOX, UOY, 756, fx + 10, -52),
                    isoPt(UOX, UOY, 756, fx - 10, -52),
                  ];
                  return (
                    <g key={idx}>
                      <polygon
                        points={`${fPts[1][0]},${fPts[1][1]} ${fBack[0][0]},${fBack[0][1]} ${fBack[1][0]},${fBack[1][1]} ${fPts[2][0]},${fPts[2][1]}`}
                        fill={fillFor(11, '#cbd5e1')}
                        stroke={strokeFor(11)}
                        strokeWidth={swFor(11, 1.25)}
                      />
                      <polygon
                        points={`${fPts[2][0]},${fPts[2][1]} ${fBack[1][0]},${fBack[1][1]} ${fBack[2][0]},${fBack[2][1]} ${fPts[3][0]},${fPts[3][1]}`}
                        fill={fillFor(11, '#94a3b8')}
                        stroke={strokeFor(11)}
                        strokeWidth={swFor(11, 1.25)}
                      />
                      <path d={ptsToPath(fPts)} fill={fillFor(11, '#e2e8f0')} stroke={strokeFor(11)} strokeWidth={swFor(11, 1.35)} />
                    </g>
                  );
                })}

                {/* Rear Flange + Ribbed Figure-8 Barrel + Front Flange */}
                {renderExtruded(cadGeo.part11RearFlange, 11, '#e2e8f0', 1.35)}
                {renderExtruded(cadGeo.part11Body, 11, '#f1f5f9', 1.45)}
                {/* Circumferential Cooling Ribs */}
                {cadGeo.part11Ribs.map((rd, idx) => (
                  <path key={idx} d={rd} fill="none" stroke={strokeFor(11)} strokeWidth="1.6" />
                ))}
                {renderExtruded(cadGeo.part11FrontFlange, 11, '#f8fafc', 1.5)}

                {/* Interior Twin-Bore Figure-8 Cavity (Front edge + Back bore depth) */}
                <path d={cadGeo.part11BoreFront} fill="#e2e8f0" stroke={strokeFor(11)} strokeWidth="1.35" />
                <path d={cadGeo.part11BoreBack} fill="#ffffff" stroke={strokeFor(11)} strokeWidth="1.05" />

                {/* Front Flange Bolt Hole Ring */}
                {[-32, -16, 0, 16, 32].map((bx, i) =>
                  [-1, 1].map((side) => {
                    const [hx, hy] = isoPt(UOX, UOY, 686, bx, side * 32);
                    return <circle key={`${i}-${side}`} cx={hx} cy={hy} r="1.8" fill="#475569" />;
                  })
                )}

                {/* Top Flanged Suction Port Neck */}
                <path
                  d={ptsToPath(cadGeo.part11NeckBase)}
                  fill={fillFor(11, '#cbd5e1')}
                  stroke={strokeFor(11)}
                  strokeWidth="1.25"
                />
                <path
                  d={cadGeo.part11NeckBodyQuad}
                  fill={fillFor(11, '#e2e8f0')}
                  stroke="none"
                />
                {cadGeo.part11NeckWalls.map(([p1, p2], idx) => (
                  <line
                    key={idx}
                    x1={p1[0]}
                    y1={p1[1]}
                    x2={p2[0]}
                    y2={p2[1]}
                    stroke={strokeFor(11)}
                    strokeWidth={swFor(11, 1.35)}
                  />
                ))}
                <path
                  d={ptsToPath(cadGeo.part11NeckRimBot)}
                  fill={fillFor(11, '#cbd5e1')}
                  stroke={strokeFor(11)}
                  strokeWidth="1.25"
                />
                <path
                  d={ptsToPath(cadGeo.part11NeckTop)}
                  fill={fillFor(11, 'url(#casingFaceGrad)')}
                  stroke={strokeFor(11)}
                  strokeWidth={swFor(11, 1.4)}
                />
                <path
                  d={ptsToPath(cadGeo.part11NeckInner)}
                  fill="#cbd5e1"
                  stroke={strokeFor(11)}
                  strokeWidth="1.15"
                />
              </g>

              {/* ============================================================ */}
              {/* LOWER AXIS: PARTS 12 TO 22 (Rotors -> Gears -> NDE Cover)    */}
              {/* ============================================================ */}

              {/* Part 13 & 14 Rear Shafts (behind Rotors in isometric depth) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(13)}>
                {renderExtruded(cadGeo.shaft1Rear, 13, '#e2e8f0', 1.25)}
              </g>
              <g className="cursor-pointer" onClick={() => setSelectedNo(14)}>
                {renderExtruded(cadGeo.shaft2Rear, 14, '#e2e8f0', 1.25)}
              </g>

              {/* Part 12: Twin Synchronized Conjugate 3-Lobe / Bi-Lobe Rotors */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(12)}>
                {/* Back/Upper Rotor (#1) drawn first for proper occlusion */}
                {renderExtruded(cadGeo.rotor1Iso, 12, '#f8fafc', 1.35)}
                {/* Front/Lower Rotor (#2) drawn in foreground */}
                {renderExtruded(cadGeo.rotor2Iso, 12, '#f8fafc', 1.4)}
                {/* Rotor End-Face Hub Bosses */}
                {[PITCH, -PITCH].map((rx, idx) => (
                  <path
                    key={idx}
                    d={ptsToPath(circle2D(rx, 0, 8.2, 18).map((p) => isoPt(LOX, LOY, 0, p.x, p.y)))}
                    fill="#cbd5e1"
                    stroke={strokeFor(12)}
                    strokeWidth="1.05"
                  />
                ))}
              </g>

              {/* Part 13 & 14 Front Input/Driven Stepped Shafts (with Keyway) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(13)}>
                {renderExtruded(cadGeo.shaft1Front, 13, '#f8fafc', 1.35)}
                {/* Machined Keyway Slot on Drive Input Shaft */}
                {(() => {
                  const k0 = isoPt(LOX, LOY, -46, PITCH, 4.5);
                  const k1 = isoPt(LOX, LOY, -22, PITCH, 4.5);
                  return (
                    <line
                      x1={k0[0]}
                      y1={k0[1]}
                      x2={k1[0]}
                      y2={k1[1]}
                      stroke="#334155"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  );
                })()}
              </g>
              <g className="cursor-pointer" onClick={() => setSelectedNo(14)}>
                {renderExtruded(cadGeo.shaft2Front, 14, '#e2e8f0', 1.3)}
              </g>

              {/* Part 15: NDE Piston Ring Labyrinth Seals & O-Rings (2x) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(15)}>
                {renderLabyrinthPair(LOX, LOY, 128, 152, PITCH, cadGeo.part15SleeveA, 15)}
                {renderLabyrinthPair(LOX, LOY, 112, 134, -PITCH, cadGeo.part15SleeveB, 15)}
              </g>

              {/* NDE Side Plate + Rear Bearings (Visual structural transition between #15 and #16) */}
              <g>
                {renderExtruded(cadGeo.ndePlate, 999, '#f1f5f9', 1.3)}
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 11.5, 18).map((p) => isoPt(LOX, LOY, 240, p.x, p.y)))}
                  fill="#ffffff"
                  stroke="#334155"
                  strokeWidth="1.1"
                />
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 11.5, 18).map((p) => isoPt(LOX, LOY, 240, p.x, p.y)))}
                  fill="#ffffff"
                  stroke="#334155"
                  strokeWidth="1.1"
                />
                {renderExtruded(cadGeo.ndeBrgA, 999, '#f8fafc', 1.2)}
                {renderBearingDetail(LOX, LOY, 315, PITCH, null)}
                {renderExtruded(cadGeo.ndeBrgB, 999, '#f8fafc', 1.2)}
                {renderBearingDetail(LOX, LOY, 296, -PITCH, null)}
              </g>

              {/* Part 16: Precision Helical Timing Gear Pair (2x Meshed Extruded Gears) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(16)}>
                {renderExtruded(cadGeo.part16GearA, 16, '#e2e8f0', 1.2)}
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 13, 20).map((p) => isoPt(LOX, LOY, 390, p.x, p.y)))}
                  fill="#f8fafc"
                  stroke={strokeFor(16)}
                  strokeWidth="0.95"
                />
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 7, 16).map((p) => isoPt(LOX, LOY, 390, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(16)}
                  strokeWidth="1.1"
                />
                {renderExtruded(cadGeo.part16GearB, 16, '#f8fafc', 1.25)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 13, 20).map((p) => isoPt(LOX, LOY, 372, p.x, p.y)))}
                  fill="#f1f5f9"
                  stroke={strokeFor(16)}
                  strokeWidth="0.95"
                />
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 7, 16).map((p) => isoPt(LOX, LOY, 372, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(16)}
                  strokeWidth="1.1"
                />
              </g>

              {/* Part 17: Gear Thrust Washer / Spacer */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(17)}>
                {renderExtruded(cadGeo.part17Washer, 17, '#f8fafc', 1.3)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 6.2, 18).map((p) => isoPt(LOX, LOY, 442, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(17)}
                  strokeWidth="1.0"
                />
              </g>

              {/* Part 18: Rear Oil Slinger Disc */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(18)}>
                {renderExtruded(cadGeo.part18Slinger, 18, '#f8fafc', 1.35)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 6.8, 18).map((p) => isoPt(LOX, LOY, 492, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(18)}
                  strokeWidth="1.1"
                />
                {(() => {
                  const pA = isoPt(LOX, LOY, 492, -PITCH, 6.8);
                  const pB = isoPt(LOX, LOY, 492, -PITCH - 2.5, 21);
                  const pC = isoPt(LOX, LOY, 492, -PITCH + 2.5, 21);
                  return (
                    <polygon
                      points={`${pA[0]},${pA[1]} ${pB[0]},${pB[1]} ${pC[0]},${pC[1]}`}
                      fill="#ffffff"
                      stroke={strokeFor(18)}
                      strokeWidth="1.0"
                    />
                  );
                })()}
              </g>

              {/* Part 19: Gear Lock Nuts & Washers (2x) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(19)}>
                {renderExtruded(cadGeo.part19NutA, 19, '#f1f5f9', 1.25)}
                <path
                  d={ptsToPath(circle2D(PITCH, 0, 5.5, 16).map((p) => isoPt(LOX, LOY, 558, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(19)}
                  strokeWidth="0.95"
                />
                {renderExtruded(cadGeo.part19NutB, 19, '#f1f5f9', 1.25)}
                <path
                  d={ptsToPath(circle2D(-PITCH, 0, 5.5, 16).map((p) => isoPt(LOX, LOY, 540, p.x, p.y)))}
                  fill="#ffffff"
                  stroke={strokeFor(19)}
                  strokeWidth="0.95"
                />
              </g>

              {/* Part 20: Finned Domed Timing Gear Cover (Flange + Cast Dome + Vertical Cooling Fins) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(20)}>
                {renderExtruded(cadGeo.part20Flange, 20, '#e2e8f0', 1.4)}
                {renderExtruded(cadGeo.part20Dome, 20, '#f8fafc', 1.5)}
                {/* Sculpted Vertical Cooling Fins on Outer Dome Face */}
                {[-26, -16, -6, 4, 14, 24].map((fx, idx) => {
                  const topY = 25 - Math.abs(fx) * 0.35;
                  const botY = -12 + Math.abs(fx) * 0.25;
                  const pTop = isoPt(LOX, LOY, 646, fx, topY);
                  const pBot = isoPt(LOX, LOY, 646, fx, botY);
                  return (
                    <line
                      key={idx}
                      x1={pTop[0]}
                      y1={pTop[1]}
                      x2={pBot[0]}
                      y2={pBot[1]}
                      stroke={strokeFor(20)}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  );
                })}
                {/* Cast Embossed ROOTS Nameplate */}
                {(() => {
                  const [tx, ty] = isoPt(LOX, LOY, 646, -2, -23);
                  return (
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize="10"
                      fontWeight="700"
                      fill={strokeFor(20)}
                    >
                      ROOTS
                    </text>
                  );
                })()}
              </g>

              {/* Part 21: Oil Level Sight Glass (Hex Brass Bezel + Amber Meniscus Window) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(21)}>
                {(() => {
                  const [sx, sy] = isoPt(LOX, LOY, 668, -28, -22);
                  return (
                    <>
                      <circle cx={sx} cy={sy} r="9" fill={fillFor(21, '#cbd5e1')} stroke={strokeFor(21)} strokeWidth={swFor(21, 1.4)} />
                      <circle cx={sx} cy={sy} r="5.8" fill="#fef08a" stroke={strokeFor(21)} strokeWidth="1.0" />
                      <path d={`M ${sx - 5.2},${sy} A 5.2,5.2 0 0,0 ${sx + 5.2},${sy} Z`} fill="#f59e0b" />
                    </>
                  );
                })()}
              </g>

              {/* Part 22: Magnetic Oil Drain Plug (Hex Flange Plug) */}
              <g className="cursor-pointer" onClick={() => setSelectedNo(22)}>
                {(() => {
                  const [dx, dy] = isoPt(LOX, LOY, 662, 0, -40);
                  return (
                    <>
                      <rect x={dx - 5} y={dy - 6} width="10" height="5" rx="1" fill="#94a3b8" stroke={strokeFor(22)} strokeWidth="1.0" />
                      <rect x={dx - 7} y={dy - 1} width="14" height="8" rx="1.5" fill={fillFor(22, '#e2e8f0')} stroke={strokeFor(22)} strokeWidth={swFor(22, 1.4)} />
                      <line x1={dx - 2.5} y1={dy - 1} x2={dx - 2.5} y2={dy + 7} stroke={strokeFor(22)} strokeWidth="0.9" />
                      <line x1={dx + 2.5} y1={dy - 1} x2={dx + 2.5} y2={dy + 7} stroke={strokeFor(22)} strokeWidth="0.9" />
                    </>
                  );
                })()}
              </g>

              {/* ============================================================ */}
              {/* NUMBERED LEADER CALLOUTS (1 through 22)                      */}
              {/* ============================================================ */}
              {[
                { no: 1, lx: 292, ly: 48, tx: 248, ty: 94 },
                { no: 2, lx: 374, ly: 82, tx: 332, ty: 132 },
                { no: 3, lx: 298, ly: 236, tx: 334, ty: 194 },
                { no: 4, lx: 372, ly: 266, tx: 404, ty: 220 },
                { no: 5, lx: 448, ly: 274, tx: 458, ty: 226 },
                { no: 6, lx: 506, ly: 134, tx: 506, ty: 192 },
                { no: 7, lx: 570, ly: 150, tx: 556, ty: 204 },
                { no: 8, lx: 672, ly: 184, tx: 638, ty: 224 },
                { no: 9, lx: 762, ly: 222, tx: 734, ty: 268 },
                { no: 10, lx: 856, ly: 228, tx: 816, ty: 276 },
                { no: 11, lx: 996, ly: 256, tx: 936, ty: 304 },
                { no: 12, lx: 186, ly: 272, tx: 158, ty: 326 },
                { no: 13, lx: 104, ly: 278, tx: 108, ty: 326 },
                { no: 14, lx: 118, ly: 444, tx: 96, ty: 374 },
                { no: 15, lx: 296, ly: 356, tx: 272, ty: 382 },
                { no: 16, lx: 528, ly: 396, tx: 512, ty: 444 },
                { no: 17, lx: 502, ly: 556, tx: 534, ty: 516 },
                { no: 18, lx: 562, ly: 584, tx: 582, ty: 538 },
                { no: 19, lx: 682, ly: 442, tx: 668, ty: 498 },
                { no: 20, lx: 836, ly: 468, tx: 792, ty: 514 },
                { no: 21, lx: 690, ly: 636, tx: 734, ty: 590 },
                { no: 22, lx: 816, ly: 646, tx: 768, ty: 604 },
              ].map((c) => {
                const active = selectedNo === c.no;
                return (
                  <g
                    key={c.no}
                    className="cursor-pointer"
                    onClick={() => setSelectedNo(c.no)}
                  >
                    <line
                      x1={c.lx}
                      y1={c.ly}
                      x2={c.tx}
                      y2={c.ty}
                      stroke={active ? '#d97706' : '#0f172a'}
                      strokeWidth={active ? '1.8' : '1.1'}
                      markerEnd={
                        active ? 'url(#leaderArrowActive)' : 'url(#leaderArrow)'
                      }
                    />
                    <circle
                      cx={c.lx}
                      cy={c.ly}
                      r="12"
                      fill={active ? '#0f172a' : '#ffffff'}
                      stroke={active ? '#f59e0b' : '#cbd5e1'}
                      strokeWidth={active ? '2' : '1.1'}
                    />
                    <text
                      x={c.lx}
                      y={c.ly + 4}
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize="11"
                      fontWeight="700"
                      fill={active ? '#ffffff' : '#0f172a'}
                    >
                      {c.no}
                    </text>
                  </g>
                );
              })}
              </svg>
            </div>
          </div>

          {/* Selected Part Specification Banner */}
          {selectedPart && (
            <div className="mt-3 bg-[#F8FAFC] border border-amber-300 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-mono text-amber-700 font-semibold">
                  Part #{selectedPart.no} · {selectedPart.code} · {selectedPart.material} · Qty {selectedPart.qty}
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {selectedPart.nameId} ({selectedPart.nameEn})
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {selectedPart.specNote}
                </p>
              </div>
              {onOpenPartDetail && (
                <button
                  type="button"
                  onClick={() => onOpenPartDetail(selectedPart.no)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  Detail 3D &amp; 2D
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Interactive Material & Spare-Parts Table (Parts 1-22) */}
        <div className="xl:col-span-5 bg-white flex flex-col xl:min-h-0 xl:overflow-hidden">
          <div className="p-3 sm:p-3.5 border-b border-slate-200 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Material Table & Daftar Suku Cadang (1–22)
              </h2>
              <span className="text-xs font-mono text-slate-500">
                {filteredParts.length} / 22 item
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari no, nama komponen, atau material..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar bg-[#F8FAFC] border border-slate-200 rounded-md p-0.5">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'Drive End (DE)', label: 'DE (1–8)' },
                    { id: 'Core & Rotors', label: 'Core (9–15)' },
                    { id: 'Gear End (NDE)', label: 'NDE (16–22)' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGroupFilter(g.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      groupFilter === g.id
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto xl:overflow-y-auto">
            <table className="w-full min-w-[440px] text-left border-collapse">
              <thead className="sticky top-0 bg-[#F8FAFC] border-b border-slate-200 text-[11px] font-semibold text-slate-600 z-10">
                <tr>
                  <th className="py-2.5 px-3 w-10">No</th>
                  <th className="py-2.5 px-3">Komponen</th>
                  <th className="py-2.5 px-3">Material</th>
                  <th className="py-2.5 px-3 text-right w-12">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredParts.map((item) => {
                  const active = selectedNo === item.no;
                  return (
                    <tr
                      key={item.no}
                      onClick={() => setSelectedNo(item.no)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-amber-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {item.no}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">
                          {item.nameId}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {item.code} · {item.nameEn}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700">
                        {item.material}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-right font-semibold text-slate-900">
                        {item.qty}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
