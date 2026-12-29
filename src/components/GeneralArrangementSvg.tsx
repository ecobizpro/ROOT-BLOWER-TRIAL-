import type { RefObject } from 'react';
import { computeBlowerMetrics, type BlowerParams } from '../data/blowerPhysics';

export type GaPartId =
  | 'beltCover'
  | 'baseFrame'
  | 'outletFlange'
  | 'flexibleJoint'
  | 'outletSilencer'
  | 'checkValve'
  | 'pressureGauge'
  | 'safetyValve'
  | 'inletSilencer'
  | 'rootsBlower'
  | 'motor';

export interface GaPartMeta {
  id: GaPartId;
  label: string;
  spec: string;
  note: string;
}

export const GA_PART_CATALOG: Record<GaPartId, GaPartMeta> = {
  beltCover: {
    id: 'beltCover',
    label: 'belt cover',
    spec: 'Sheet Metal Guard 2.0 mm · Lebar sisi DE 375 mm',
    note: 'Pelindung puli dan sabuk V-belt pada sisi Drive End agar aman sesuai standar keselamatan mesin berputar.',
  },
  baseFrame: {
    id: 'baseFrame',
    label: 'base',
    spec: 'Channel Frame 934 × 450 mm (+2×33 mm gusset / 2×20 mm flange)',
    note: 'Rangka dudukan baja profil kanal (base skid) sebagai tumpuan bare-shaft blower dan rel geser elektromotor.',
  },
  outletFlange: {
    id: 'outletFlange',
    label: 'outlet -3" JIS-10K',
    spec: 'Flange DN80 (3") JIS 10K · Elevasi sumbu 175 mm',
    note: 'Flensa koneksi pipa tekan standar JIS-10K ukuran 3 inci (DN80) pada elevasi 175 mm dari dasar skid.',
  },
  flexibleJoint: {
    id: 'flexibleJoint',
    label: 'flexible joint',
    spec: 'EPDM Twin-Sphere / SS304 Bellows DN80 JIS-10K',
    note: 'Sambungan fleksibel untuk meredam getaran mekanis dan ekspansi termal sebelum masuk pipa proses.',
  },
  outletSilencer: {
    id: 'outletSilencer',
    label: 'outlet silencer',
    spec: 'Reactive Expansion Chamber DN80 · Steel Coated',
    note: 'Peredam suara sisi tekan (discharge) untuk menekan pulsa tekanan dan tingkat kebisingan pipa buang.',
  },
  checkValve: {
    id: 'checkValve',
    label: 'check valve',
    spec: 'Wafer / Swing Check Valve DN80 JIS-10K',
    note: 'Katup searah mencegah putaran balik rotor blower akibat tekanan balik dari sistem saat unit berhenti.',
  },
  pressureGauge: {
    id: 'pressureGauge',
    label: 'pressure gauge',
    spec: 'Glycerin-Filled Bourdon Gauge 0–1.0 kgf/cm² (0–100 kPa)',
    note: 'Indikator tekanan kerja kontinu pada manifold tekan dilengkapi siphon peredam pulsa.',
  },
  safetyValve: {
    id: 'safetyValve',
    label: 'safety valve',
    spec: 'Spring-Loaded Pressure Relief Valve (PRV) 1-1/2" / 2"',
    note: 'Katup pengaman berpegas yang otomatis membuka apabila tekanan sistem melebihi batas setting aman.',
  },
  inletSilencer: {
    id: 'inletSilencer',
    label: 'inlet silencer',
    spec: 'Vertical Filter-Silencer · Tinggi total unit 1233 mm',
    note: 'Saringan udara masuk terpadu dengan ruang peredam akustik pada flensa atas casing blower.',
  },
  rootsBlower: {
    id: 'rootsBlower',
    label: 'roots blower',
    spec: 'Bare-Shaft Positive Displacement DN80 (3-Lobe / Bi-Lobe)',
    note: 'Unit blower utama dengan casing bersirip pendingin, oil sight glass, dan penutup timing gear bersirip.',
  },
  motor: {
    id: 'motor',
    label: 'motor',
    spec: 'TEFC 3-Phase Induction Motor · Sisi kanan 315 mm',
    note: 'Elektromotor induksi dengan sirip pendingin stator radial dan terminal box samping di atas rel geser.',
  },
};

interface GeneralArrangementSvgProps {
  svgRef: RefObject<SVGSVGElement | null>;
  params: BlowerParams;
  showDimensions: boolean;
  selectedPart: GaPartId | null;
  onSelectPart: (id: GaPartId | null) => void;
}

export function GeneralArrangementSvg({
  svgRef,
  params,
  showDimensions,
  selectedPart,
  onSelectPart,
}: GeneralArrangementSvgProps) {
  const metrics = computeBlowerMetrics(
    params.lobeType,
    params.rpm,
    params.pressureKpa,
    params.vibrationMode
  );

  const isSel = (id: GaPartId) => selectedPart === id;
  const strokeOf = (id: GaPartId, baseColor = '#0f172a') =>
    isSel(id) ? '#d97706' : baseColor;
  const fillOf = (id: GaPartId, defaultFill = '#ffffff') =>
    isSel(id) ? '#fef3c7' : defaultFill;
  const swOf = (id: GaPartId, base = 1.3) => (isSel(id) ? base + 0.8 : base);

  // Isometric projection helper matching top-center view orientation:
  // +X = up-right (-30 deg, motor side), -X = down-left (+150 deg, outlet silencer side)
  // +Y = straight up (-90 deg)
  // +Z = down-right (+30 deg, front gear cover), -Z = up-left (-150 deg, belt cover)
  const isoOriginX = 682;
  const isoOriginY = 235;
  const isoScale = 0.145;
  const COS30 = 0.8660254;
  const SIN30 = 0.5;

  const isoPt = (x: number, y: number, z: number): [number, number] => [
    isoOriginX + (x * COS30 + z * COS30) * isoScale,
    isoOriginY + (-x * SIN30 + z * SIN30 - y) * isoScale,
  ];

  const isoPoly = (pts: [number, number, number][]) =>
    pts
      .map(([x, y, z], idx) => {
        const [sx, sy] = isoPt(x, y, z);
        return `${idx === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
      })
      .join(' ') + ' Z';

  // Helper for isometric cylinder along X axis (centered at y, z from x1 to x2, radius r)
  const isoCylX = (
    x1: number,
    x2: number,
    cy: number,
    cz: number,
    r: number,
    segments = 24
  ) => {
    const ring1: [number, number][] = [];
    const ring2: [number, number][] = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const dy = Math.cos(a) * r;
      const dz = Math.sin(a) * r;
      ring1.push(isoPt(x1, cy + dy, cz + dz));
      ring2.push(isoPt(x2, cy + dy, cz + dz));
    }
    const facePath =
      ring1
        .map(([sx, sy], i) => `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`)
        .join(' ') + ' Z';

    // Silhouette tangents along (-0.5, +0.866) direction in (Y,Z) projection
    // Approximate top/bottom extreme points on ring
    let topIdx1 = 0;
    let botIdx1 = 0;
    for (let i = 1; i < segments; i++) {
      if (ring1[i][1] < ring1[topIdx1][1]) topIdx1 = i;
      if (ring1[i][1] > ring1[botIdx1][1]) botIdx1 = i;
    }
    const bodyPath = [
      `M${ring1[topIdx1][0].toFixed(1)},${ring1[topIdx1][1].toFixed(1)}`,
      `L${ring2[topIdx1][0].toFixed(1)},${ring2[topIdx1][1].toFixed(1)}`,
      ...(() => {
        const arc: string[] = [];
        let cur = topIdx1;
        while (cur !== botIdx1) {
          cur = (cur + 1) % segments;
          arc.push(`L${ring2[cur][0].toFixed(1)},${ring2[cur][1].toFixed(1)}`);
        }
        return arc;
      })(),
      `L${ring1[botIdx1][0].toFixed(1)},${ring1[botIdx1][1].toFixed(1)}`,
      ...(() => {
        const arc: string[] = [];
        let cur = botIdx1;
        while (cur !== topIdx1) {
          cur = (cur - 1 + segments) % segments;
          arc.push(`L${ring1[cur][0].toFixed(1)},${ring1[cur][1].toFixed(1)}`);
        }
        return arc;
      })(),
      'Z',
    ].join(' ');

    return { facePath, bodyPath };
  };

  // Helper for isometric cylinder along Z axis (centered at x, y from z1 to z2, radius r)
  const isoCylZ = (
    cx: number,
    cy: number,
    z1: number,
    z2: number,
    r: number,
    segments = 24
  ) => {
    const ring1: [number, number][] = [];
    const ring2: [number, number][] = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r;
      ring1.push(isoPt(cx + dx, cy + dy, z1));
      ring2.push(isoPt(cx + dx, cy + dy, z2));
    }
    const frontFace =
      ring2
        .map(([sx, sy], i) => `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`)
        .join(' ') + ' Z';

    let topIdx = 0;
    let botIdx = 0;
    for (let i = 1; i < segments; i++) {
      if (ring2[i][1] < ring2[topIdx][1]) topIdx = i;
      if (ring2[i][1] > ring2[botIdx][1]) botIdx = i;
    }

    // Build outer body silhouette connecting z1 back ring to z2 front ring
    const bodyPath = [
      `M${ring2[topIdx][0].toFixed(1)},${ring2[topIdx][1].toFixed(1)}`,
      `L${ring1[topIdx][0].toFixed(1)},${ring1[topIdx][1].toFixed(1)}`,
      ...(() => {
        const arc: string[] = [];
        let cur = topIdx;
        while (cur !== botIdx) {
          cur = (cur - 1 + segments) % segments;
          arc.push(`L${ring1[cur][0].toFixed(1)},${ring1[cur][1].toFixed(1)}`);
        }
        return arc;
      })(),
      `L${ring2[botIdx][0].toFixed(1)},${ring2[botIdx][1].toFixed(1)}`,
      'Z',
    ].join(' ');

    return { frontFace, bodyPath, ring2 };
  };

  // Helper for vertical isometric cylinder along Y axis (centered at x, z from y1 to y2, radius r)
  const isoCylY = (
    cx: number,
    cz: number,
    y1: number,
    y2: number,
    r: number,
    segments = 28
  ) => {
    const bot: [number, number][] = [];
    const top: [number, number][] = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const dx = Math.cos(a) * r;
      const dz = Math.sin(a) * r;
      bot.push(isoPt(cx + dx, y1, cz + dz));
      top.push(isoPt(cx + dx, y2, cz + dz));
    }
    const topFace =
      top
        .map(([sx, sy], i) => `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`)
        .join(' ') + ' Z';
    let leftIdx = 0;
    let rightIdx = 0;
    for (let i = 1; i < segments; i++) {
      if (bot[i][0] < bot[leftIdx][0]) leftIdx = i;
      if (bot[i][0] > bot[rightIdx][0]) rightIdx = i;
    }
    const bodyPath = [
      `M${top[leftIdx][0].toFixed(1)},${top[leftIdx][1].toFixed(1)}`,
      `L${bot[leftIdx][0].toFixed(1)},${bot[leftIdx][1].toFixed(1)}`,
      ...(() => {
        const arc: string[] = [];
        let cur = leftIdx;
        while (cur !== rightIdx) {
          cur = (cur - 1 + segments) % segments;
          arc.push(`L${bot[cur][0].toFixed(1)},${bot[cur][1].toFixed(1)}`);
        }
        return arc;
      })(),
      `L${top[rightIdx][0].toFixed(1)},${top[rightIdx][1].toFixed(1)}`,
      'Z',
    ].join(' ');
    return { topFace, bodyPath };
  };

  // Precompute Isometric subassemblies
  const isoOutletSil = isoCylX(-1140, -560, 175, 0, 108, 28);
  const isoPipeToFlange = isoCylX(-1240, -1140, 175, 0, 52, 20);
  const isoFlexBellow = isoCylX(-1280, -1240, 175, 0, 68, 20);
  const isoOutFlange = isoCylX(-1325, -1295, 175, 0, 96, 24);
  const isoOutFlangeFace = isoCylX(-1325, -1320, 175, 0, 44, 18);
  const isoPipeToBlower = isoCylX(-560, -210, 175, 0, 56, 20);

  const isoMotorBody = isoCylZ(490, 235, -140, 245, 175, 28);
  const isoMotorCowl = isoCylZ(490, 235, 245, 285, 145, 24);
  const isoMotorRing = isoCylZ(490, 235, 285, 290, 65, 20);

  const isoBlowerBody = isoCylZ(-35, 235, -155, 145, 165, 24);
  const isoBlowerGearCover = isoCylZ(-35, 235, 145, 255, 150, 24);
  const isoBlowerNeck = isoCylY(-35, 0, 365, 470, 62, 20);
  const isoInletBody = isoCylY(-35, 0, 470, 1060, 128, 28);
  const isoInletCap = isoCylY(-35, 0, 1060, 1220, 150, 28);

  const isoBeltGuard = isoCylZ(225, 235, -345, -185, 160, 24);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1400 860"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto block select-none bg-white"
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelectPart(null);
      }}
    >
      <defs>
        <marker
          id="gaDimArrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="#0f172a" />
        </marker>
        <marker
          id="gaLeaderArrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M 0 1.5 L 9.5 5 L 0 8.5 z" fill="#0f172a" />
        </marker>
      </defs>

      <rect
        x="0"
        y="0"
        width="1400"
        height="860"
        fill="#ffffff"
        onClick={() => onSelectPart(null)}
      />

      {/* =================================================================== */}
      {/* VIEW 1: TOP-CENTER ISOMETRIC PACKAGE ASSEMBLY                       */}
      {/* =================================================================== */}
      <g id="ga-isometric-view">
        {/* Skid Base Frame in Isometric */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('baseFrame')}
        >
          {/* Main rectangular skid rails */}
          <path
            d={isoPoly([
              [-280, 0, -245],
              [700, 0, -245],
              [700, 0, 260],
              [-280, 0, 260],
            ])}
            fill={fillOf('baseFrame', '#f8fafc')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.2)}
          />
          <path
            d={isoPoly([
              [-280, 65, -245],
              [700, 65, -245],
              [700, 65, 260],
              [-280, 65, 260],
            ])}
            fill={fillOf('baseFrame', '#ffffff')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.25)}
          />
          {/* Front and Right skid skirts */}
          <path
            d={isoPoly([
              [-280, 65, 260],
              [700, 65, 260],
              [700, 0, 260],
              [-280, 0, 260],
            ])}
            fill={fillOf('baseFrame', '#e2e8f0')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.15)}
          />
          <path
            d={isoPoly([
              [-280, 65, -245],
              [-280, 65, 260],
              [-280, 0, 260],
              [-280, 0, -245],
            ])}
            fill={fillOf('baseFrame', '#f1f5f9')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.15)}
          />
          {/* Skid mounting lug tabs */}
          {[-215, 655].map((lx) => {
            const p = isoPt(lx, 0, 285);
            const p2 = isoPt(lx + 45, 0, 285);
            const p3 = isoPt(lx + 45, 0, 260);
            const p4 = isoPt(lx, 0, 260);
            return (
              <polygon
                key={lx}
                points={`${p[0]},${p[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}`}
                fill="#ffffff"
                stroke={strokeOf('baseFrame')}
                strokeWidth="1.0"
              />
            );
          })}
        </g>

        {/* Belt Cover behind Motor & Blower (-Z side) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('beltCover')}
        >
          <path
            d={isoPoly([
              [-145, 80, -345],
              [620, 80, -345],
              [645, 260, -345],
              [575, 410, -345],
              [-110, 405, -345],
              [-165, 240, -345],
            ])}
            fill={fillOf('beltCover', '#ffffff')}
            stroke={strokeOf('beltCover')}
            strokeWidth={swOf('beltCover', 1.3)}
          />
          <path
            d={isoPoly([
              [-110, 405, -345],
              [575, 410, -345],
              [575, 410, -185],
              [-110, 405, -185],
            ])}
            fill={fillOf('beltCover', '#f1f5f9')}
            stroke={strokeOf('beltCover')}
            strokeWidth={swOf('beltCover', 1.2)}
          />
          <path
            d={isoBeltGuard.bodyPath}
            fill="none"
            stroke={strokeOf('beltCover')}
            strokeWidth="0.7"
            opacity="0.35"
          />
        </g>

        {/* Electric Motor (+X side) */}
        <g className="cursor-pointer" onClick={() => onSelectPart('motor')}>
          {/* Motor slide rail base */}
          <path
            d={isoPoly([
              [315, 65, -120],
              [655, 65, -120],
              [655, 95, 210],
              [315, 95, 210],
            ])}
            fill={fillOf('motor', '#e2e8f0')}
            stroke={strokeOf('motor')}
            strokeWidth="1.0"
          />
          {/* Stator body */}
          <path
            d={isoMotorBody.bodyPath}
            fill={fillOf('motor', '#ffffff')}
            stroke={strokeOf('motor')}
            strokeWidth={swOf('motor', 1.35)}
          />
          {/* Cooling fins along stator */}
          {[-0.85, -0.55, -0.25, 0.05, 0.35, 0.65, 0.95].map((ang, i) => {
            const dx = Math.cos(ang) * 175;
            const dy = Math.sin(ang) * 175;
            const [x1, y1] = isoPt(490 + dx, 235 + dy, -135);
            const [x2, y2] = isoPt(490 + dx, 235 + dy, 240);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={strokeOf('motor')}
                strokeWidth="0.75"
              />
            );
          })}
          {/* Terminal box on top-right */}
          <path
            d={isoPoly([
              [570, 385, -15],
              [685, 385, -15],
              [685, 455, 110],
              [570, 455, 110],
            ])}
            fill={fillOf('motor', '#ffffff')}
            stroke={strokeOf('motor')}
            strokeWidth="1.15"
          />
          {/* Fan cowl front end */}
          <path
            d={isoMotorBody.frontFace}
            fill={fillOf('motor', '#f8fafc')}
            stroke={strokeOf('motor')}
            strokeWidth="1.2"
          />
          <path
            d={isoMotorCowl.bodyPath}
            fill={fillOf('motor', '#ffffff')}
            stroke={strokeOf('motor')}
            strokeWidth="1.2"
          />
          <path
            d={isoMotorCowl.frontFace}
            fill={fillOf('motor', '#ffffff')}
            stroke={strokeOf('motor')}
            strokeWidth="1.25"
          />
          <path
            d={isoMotorRing.frontFace}
            fill="#ffffff"
            stroke={strokeOf('motor')}
            strokeWidth="0.9"
          />
        </g>

        {/* Roots Blower Unit (Center) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('rootsBlower')}
        >
          {/* Mounting Pedestal */}
          <path
            d={isoPoly([
              [-180, 65, -155],
              [110, 65, -155],
              [110, 125, 155],
              [-180, 125, 155],
            ])}
            fill={fillOf('rootsBlower', '#e2e8f0')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.05"
          />
          {/* Main Casing Body */}
          <path
            d={isoBlowerBody.bodyPath}
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth={swOf('rootsBlower', 1.4)}
          />
          {/* Ribbed casing lines */}
          {[-105, -55, -5, 45, 95].map((rz) => {
            const p1 = isoPt(-175, 290, rz);
            const p2 = isoPt(-35, 395, rz);
            const p3 = isoPt(105, 290, rz);
            return (
              <path
                key={rz}
                d={`M${p1[0]},${p1[1]} Q${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
                fill="none"
                stroke={strokeOf('rootsBlower')}
                strokeWidth="0.85"
              />
            );
          })}
          {/* Finned Gear Cover (Front +Z) */}
          <path
            d={isoBlowerGearCover.bodyPath}
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.25"
          />
          <path
            d={isoBlowerGearCover.frontFace}
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.3"
          />
          {/* Gear cover cooling fins */}
          {[-95, -55, -15, 25, 65].map((fx) => {
            const [a, b] = isoPt(-35 + fx, 130, 255);
            const [c, d] = isoPt(-35 + fx, 330, 255);
            return (
              <line
                key={fx}
                x1={a}
                y1={b}
                x2={c}
                y2={d}
                stroke={strokeOf('rootsBlower')}
                strokeWidth="0.8"
              />
            );
          })}
        </g>

        {/* Vertical Inlet Silencer */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('inletSilencer')}
        >
          <path
            d={isoBlowerNeck.bodyPath}
            fill={fillOf('inletSilencer', '#f1f5f9')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth="1.15"
          />
          <path
            d={isoInletBody.bodyPath}
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth={swOf('inletSilencer', 1.35)}
          />
          <path
            d={isoInletCap.bodyPath}
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth={swOf('inletSilencer', 1.35)}
          />
          <path
            d={isoInletCap.topFace}
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth="1.25"
          />
          {/* Top center cap bolt */}
          {(() => {
            const [bx, by] = isoPt(-35, 1222, 0);
            return (
              <ellipse
                cx={bx}
                cy={by}
                rx="3.2"
                ry="1.8"
                fill="#ffffff"
                stroke={strokeOf('inletSilencer')}
                strokeWidth="1"
              />
            );
          })()}
        </g>

        {/* Discharge Line: Pipe, Safety Valve, Check Valve, Outlet Silencer, Flexible Joint, Flange */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('checkValve')}
        >
          <path
            d={isoPipeToBlower.bodyPath}
            fill={fillOf('checkValve', '#ffffff')}
            stroke={strokeOf('checkValve')}
            strokeWidth="1.25"
          />
          {/* Check valve wafer flange collar */}
          <path
            d={isoCylX(-540, -505, 175, 0, 86, 20).bodyPath}
            fill={fillOf('checkValve', '#f1f5f9')}
            stroke={strokeOf('checkValve')}
            strokeWidth="1.15"
          />
        </g>

        {/* Safety Valve + Pressure Gauge stack in isometric */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('safetyValve')}
        >
          <path
            d={isoCylY(-340, 20, 225, 390, 34, 16).bodyPath}
            fill={fillOf('safetyValve', '#ffffff')}
            stroke={strokeOf('safetyValve')}
            strokeWidth="1.15"
          />
          <path
            d={isoCylY(-340, 20, 390, 425, 42, 16).topFace}
            fill={fillOf('safetyValve', '#ffffff')}
            stroke={strokeOf('safetyValve')}
            strokeWidth="1.1"
          />
        </g>
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('pressureGauge')}
        >
          <path
            d={isoCylZ(-420, 295, 10, 45, 38, 18).frontFace}
            fill={fillOf('pressureGauge', '#ffffff')}
            stroke={strokeOf('pressureGauge')}
            strokeWidth="1.15"
          />
        </g>

        {/* Outlet Silencer Isometric */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('outletSilencer')}
        >
          <path
            d={isoOutletSil.bodyPath}
            fill={fillOf('outletSilencer', '#ffffff')}
            stroke={strokeOf('outletSilencer')}
            strokeWidth={swOf('outletSilencer', 1.4)}
          />
          <path
            d={isoOutletSil.facePath}
            fill={fillOf('outletSilencer', '#f8fafc')}
            stroke={strokeOf('outletSilencer')}
            strokeWidth="1.15"
          />
        </g>

        {/* Flexible Joint & JIS-10K Flange Isometric */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('flexibleJoint')}
        >
          <path
            d={isoPipeToFlange.bodyPath}
            fill={fillOf('flexibleJoint', '#ffffff')}
            stroke={strokeOf('flexibleJoint')}
            strokeWidth="1.2"
          />
          <path
            d={isoFlexBellow.bodyPath}
            fill={fillOf('flexibleJoint', '#f1f5f9')}
            stroke={strokeOf('flexibleJoint')}
            strokeWidth="1.25"
          />
        </g>
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('outletFlange')}
        >
          <path
            d={isoOutFlange.bodyPath}
            fill={fillOf('outletFlange', '#ffffff')}
            stroke={strokeOf('outletFlange')}
            strokeWidth={swOf('outletFlange', 1.35)}
          />
          <path
            d={isoOutFlange.facePath}
            fill={fillOf('outletFlange', '#ffffff')}
            stroke={strokeOf('outletFlange')}
            strokeWidth="1.25"
          />
          <path
            d={isoOutFlangeFace.facePath}
            fill="#ffffff"
            stroke={strokeOf('outletFlange')}
            strokeWidth="1.15"
          />
          {/* Flange bolt holes */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2;
            const [hx, hy] = isoPt(
              -1325,
              175 + Math.cos(a) * 72,
              Math.sin(a) * 72
            );
            return (
              <circle
                key={i}
                cx={hx}
                cy={hy}
                r="1.8"
                fill="#0f172a"
              />
            );
          })}
        </g>
      </g>

      {/* =================================================================== */}
      {/* VIEW 2: BOTTOM-LEFT FRONT END ELEVATION (Tampak Depan dari Outlet)  */}
      {/* Scale: 1 mm = 0.34 px; Centerline X = 258, Base Bottom Y = 716      */}
      {/* =================================================================== */}
      <g id="ga-front-view">
        {/* Centerlines */}
        <line
          x1="258"
          y1="305"
          x2="258"
          y2="788"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />
        <line
          x1="125"
          y1="628"
          x2="385"
          y2="628"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />

        {/* Base Frame C-Channel (450 mm width + 20 mm flange ears -> x = 188.3 ± 76.5) */}
        {/* Note: blower center x=258 is 205 mm from left rail inner web -> left rail outer = 181.5?
            Let's match exact dim callouts:
            Total base flange-to-flange: 20 + 450 + 20 = 490 mm.
            Blower center is 205 mm from left base outer edge!
            Scale 0.34 px/mm: 205*0.34 = 69.7 px -> left outer = 258 - 69.7 = 188.3
            Right inner = 188.3 + 450*0.34 = 341.3; left ear = 181.5..188.3, right ear = 341.3..348.1 */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('baseFrame')}
        >
          {/* Base channel main horizontal plate */}
          <rect
            x="181.5"
            y="698"
            width="166.6"
            height="7"
            fill={fillOf('baseFrame', '#e2e8f0')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.35)}
          />
          {/* Left & Right C-channel vertical legs (20 mm wide) */}
          <rect
            x="181.5"
            y="698"
            width="6.8"
            height="22"
            fill={fillOf('baseFrame', '#ffffff')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.3)}
          />
          <rect
            x="341.3"
            y="698"
            width="6.8"
            height="22"
            fill={fillOf('baseFrame', '#ffffff')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.3)}
          />
          {/* Bottom mounting feet */}
          <line
            x1="175"
            y1="720"
            x2="355"
            y2="720"
            stroke="#0f172a"
            strokeWidth="0.9"
          />
        </g>

        {/* Belt Cover on Left Side (-Z side: 375 mm from centerline -> 258 - 375*0.34 = 130.5) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('beltCover')}
        >
          <rect
            x="130.5"
            y="574"
            width="36"
            height="124"
            rx="4"
            fill={fillOf('beltCover', '#ffffff')}
            stroke={strokeOf('beltCover')}
            strokeWidth={swOf('beltCover', 1.4)}
          />
          <line
            x1="138"
            y1="574"
            x2="138"
            y2="698"
            stroke={strokeOf('beltCover')}
            strokeWidth="0.85"
          />
          <rect
            x="132"
            y="692"
            width="50"
            height="6"
            fill={fillOf('beltCover', '#f1f5f9')}
            stroke={strokeOf('beltCover')}
            strokeWidth="1.0"
          />
        </g>

        {/* Electric Motor on Right Side (+Z side: 315 mm from centerline -> 258 + 315*0.34 = 365.1) */}
        <g className="cursor-pointer" onClick={() => onSelectPart('motor')}>
          <rect
            x="300"
            y="590"
            width="65.1"
            height="92"
            rx="6"
            fill={fillOf('motor', '#ffffff')}
            stroke={strokeOf('motor')}
            strokeWidth={swOf('motor', 1.35)}
          />
          {/* Terminal box right overhang */}
          <rect
            x="352"
            y="618"
            width="13.1"
            height="28"
            fill={fillOf('motor', '#f1f5f9')}
            stroke={strokeOf('motor')}
            strokeWidth="1.15"
          />
          {/* Motor cooling fins */}
          {[600, 609, 618, 627, 636, 645, 654, 663, 672].map((fy) => (
            <line
              key={fy}
              x1="312"
              y1={fy}
              x2="352"
              y2={fy}
              stroke={strokeOf('motor')}
              strokeWidth="0.75"
            />
          ))}
          {/* Motor foot */}
          <rect
            x="318"
            y="682"
            width="28"
            height="16"
            fill={fillOf('motor', '#e2e8f0')}
            stroke={strokeOf('motor')}
            strokeWidth="1.0"
          />
        </g>

        {/* Roots Blower Body & Gear Cover in Front View */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('rootsBlower')}
        >
          {/* Side mounting pedestals */}
          <rect
            x="198"
            y="670"
            width="120"
            height="28"
            fill={fillOf('rootsBlower', '#e2e8f0')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.15"
          />
          {/* Main cast iron blower casing silhouette */}
          <rect
            x="192"
            y="578"
            width="132"
            height="92"
            rx="16"
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth={swOf('rootsBlower', 1.45)}
          />
          {/* Left DE bearing housing & right NDE gear housing shoulders */}
          <rect
            x="167"
            y="598"
            width="25"
            height="54"
            rx="3"
            fill={fillOf('rootsBlower', '#f8fafc')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.2"
          />
          <rect
            x="324"
            y="592"
            width="30"
            height="68"
            rx="6"
            fill={fillOf('rootsBlower', '#f8fafc')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.2"
          />
          {/* Upper horizontal casing ribs */}
          {[584, 591, 598].map((ry) => (
            <line
              key={ry}
              x1="205"
              y1={ry}
              x2="311"
              y2={ry}
              stroke={strokeOf('rootsBlower')}
              strokeWidth="0.9"
            />
          ))}
          {/* Top inlet neck flange */}
          <rect
            x="236"
            y="562"
            width="44"
            height="16"
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.2"
          />
          <rect
            x="228"
            y="555"
            width="60"
            height="7"
            fill={fillOf('rootsBlower', '#e2e8f0')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.2"
          />
        </g>

        {/* Vertical Inlet Silencer in Front View (Total height 1233 mm -> 720 - 1233*0.34 = 300.8) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('inletSilencer')}
        >
          {/* Neck */}
          <rect
            x="234"
            y="532"
            width="48"
            height="23"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth="1.2"
          />
          {/* Main silencer drum */}
          <rect
            x="217"
            y="372"
            width="82"
            height="160"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth={swOf('inletSilencer', 1.4)}
          />
          {/* Top overhanging weather cap */}
          <rect
            x="209"
            y="310"
            width="98"
            height="62"
            rx="6"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth={swOf('inletSilencer', 1.4)}
          />
          <path
            d="M 212 310 Q 258 296 304 310"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth="1.35"
          />
          <rect
            x="253"
            y="298"
            width="10"
            height="4"
            fill="#0f172a"
          />
        </g>

        {/* Concentric Outlet Silencer + Flexible Joint + JIS-10K Flange (End-On Circle centered at 258, 658) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('outletSilencer')}
        >
          <circle
            cx="258"
            cy="658"
            r="38"
            fill={fillOf('outletSilencer', '#ffffff')}
            stroke={strokeOf('outletSilencer')}
            strokeWidth={swOf('outletSilencer', 1.4)}
          />
        </g>
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('outletFlange')}
        >
          <circle
            cx="258"
            cy="658"
            r="31"
            fill={fillOf('outletFlange', '#ffffff')}
            stroke={strokeOf('outletFlange')}
            strokeWidth={swOf('outletFlange', 1.35)}
          />
          <circle
            cx="258"
            cy="658"
            r="24"
            fill="none"
            stroke={strokeOf('outletFlange')}
            strokeWidth="0.7"
            strokeDasharray="3 2"
          />
          <circle
            cx="258"
            cy="658"
            r="15"
            fill="#ffffff"
            stroke={strokeOf('outletFlange')}
            strokeWidth="1.35"
          />
          {/* 8 JIS-10K flange bolt holes */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
            return (
              <circle
                key={i}
                cx={258 + Math.cos(a) * 24}
                cy={658 + Math.sin(a) * 24}
                r="2.4"
                fill="#ffffff"
                stroke={strokeOf('outletFlange')}
                strokeWidth="1.1"
              />
            );
          })}
        </g>

        {/* Front View Callouts: belt cover & base */}
        <g fontFamily="monospace" fontSize="13.5" fill="#0f172a">
          <text
            x="24"
            y="642"
            className="cursor-pointer"
            fontWeight={isSel('beltCover') ? '700' : '500'}
            fill={strokeOf('beltCover')}
            onClick={() => onSelectPart('beltCover')}
          >
            belt cover
          </text>
          <line
            x1="24"
            y1="648"
            x2="130"
            y2="648"
            stroke={strokeOf('beltCover')}
            strokeWidth="1.1"
            markerEnd="url(#gaLeaderArrow)"
          />

          <text
            x="382"
            y="710"
            className="cursor-pointer"
            fontWeight={isSel('baseFrame') ? '700' : '500'}
            fill={strokeOf('baseFrame')}
            onClick={() => onSelectPart('baseFrame')}
          >
            base
          </text>
          <line
            x1="418"
            y1="715"
            x2="349"
            y2="715"
            stroke={strokeOf('baseFrame')}
            strokeWidth="1.1"
            markerEnd="url(#gaLeaderArrow)"
          />
        </g>

        {/* Front View Dimensions (mm) */}
        {showDimensions && (
          <g fontFamily="monospace" fontSize="12.5" fill="#0f172a">
            {/* Upper Widths: 375 (Left to CL) & 315 (CL to Right) */}
            <line x1="130.5" y1="574" x2="130.5" y2="498" stroke="#334155" strokeWidth="0.75" />
            <line x1="365.1" y1="590" x2="365.1" y2="498" stroke="#334155" strokeWidth="0.75" />
            <line
              x1="134"
              y1="506"
              x2="254"
              y2="506"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <line
              x1="262"
              y1="506"
              x2="361"
              y2="506"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <text x="194" y="499" textAnchor="middle" fontWeight="600">
              375
            </text>
            <text x="311" y="499" textAnchor="middle" fontWeight="600">
              315
            </text>

            {/* Offset 205 (CL to Left Rail Inner) */}
            <line
              x1="188.3"
              y1="720"
              x2="188.3"
              y2="825"
              stroke="#334155"
              strokeWidth="0.75"
            />
            <line
              x1="181.5"
              y1="720"
              x2="181.5"
              y2="825"
              stroke="#334155"
              strokeWidth="0.75"
            />
            <line
              x1="341.3"
              y1="720"
              x2="341.3"
              y2="825"
              stroke="#334155"
              strokeWidth="0.75"
            />
            <line
              x1="348.1"
              y1="720"
              x2="348.1"
              y2="825"
              stroke="#334155"
              strokeWidth="0.75"
            />

            <line
              x1="191.5"
              y1="772"
              x2="254.5"
              y2="772"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <text x="223" y="765" textAnchor="middle" fontWeight="600">
              205
            </text>

            {/* Bottom Rail Dimensions: 20 | 450 | 20 */}
            <line
              x1="152"
              y1="816"
              x2="178"
              y2="816"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerEnd="url(#gaDimArrow)"
            />
            <line
              x1="192"
              y1="816"
              x2="338"
              y2="816"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <line
              x1="378"
              y1="816"
              x2="352"
              y2="816"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerEnd="url(#gaDimArrow)"
            />
            <text x="160" y="809" textAnchor="middle" fontWeight="600">
              20
            </text>
            <text x="265" y="809" textAnchor="middle" fontWeight="600">
              450
            </text>
            <text x="374" y="809" textAnchor="middle" fontWeight="600">
              20
            </text>
          </g>
        )}
      </g>

      {/* =================================================================== */}
      {/* VIEW 3: BOTTOM-RIGHT LONGITUDINAL SIDE ELEVATION                    */}
      {/* Scale: 1 mm = 0.34 px; Package spans X = 590..1283 (2039 mm),       */}
      {/* Ground Base Y = 720, Top of Inlet Silencer Y = 300.8 (1233 mm)      */}
      {/* =================================================================== */}
      <g id="ga-side-view">
        {/* Base Skid Frame (33 + 934 + 33 = 1000 mm -> 340 px; starts at X = 943..1283) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('baseFrame')}
        >
          {/* Base mounting pads */}
          <rect
            x="943"
            y="698"
            width="340"
            height="14"
            fill={fillOf('baseFrame', '#e2e8f0')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.4)}
          />
          {/* Left & Right gusseted skid feet (33 mm overhang each side = 11.2 px) */}
          <rect
            x="954.2"
            y="712"
            width="317.6"
            height="8"
            fill={fillOf('baseFrame', '#ffffff')}
            stroke={strokeOf('baseFrame')}
            strokeWidth={swOf('baseFrame', 1.3)}
          />
          <rect
            x="954.2"
            y="690"
            width="10"
            height="8"
            fill={fillOf('baseFrame', '#cbd5e1')}
            stroke={strokeOf('baseFrame')}
            strokeWidth="1.0"
          />
          <rect
            x="1261.8"
            y="690"
            width="10"
            height="8"
            fill={fillOf('baseFrame', '#cbd5e1')}
            stroke={strokeOf('baseFrame')}
            strokeWidth="1.0"
          />
        </g>

        {/* Discharge Outlet Centerline (175 mm above base = 720 - 59.5 = 660.5) */}
        <line
          x1="572"
          y1="660.5"
          x2="965"
          y2="660.5"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />

        {/* Outlet Flange -3" JIS-10K (X = 590..602) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('outletFlange')}
        >
          <rect
            x="590"
            y="626.5"
            width="9"
            height="68"
            fill={fillOf('outletFlange', '#ffffff')}
            stroke={strokeOf('outletFlange')}
            strokeWidth={swOf('outletFlange', 1.4)}
          />
          <line
            x1="590"
            y1="636"
            x2="599"
            y2="636"
            stroke={strokeOf('outletFlange')}
            strokeWidth="0.8"
          />
          <line
            x1="590"
            y1="685"
            x2="599"
            y2="685"
            stroke={strokeOf('outletFlange')}
            strokeWidth="0.8"
          />
        </g>

        {/* Flexible Joint (X = 599..656) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('flexibleJoint')}
        >
          <rect
            x="599"
            y="642.5"
            width="10"
            height="36"
            fill={fillOf('flexibleJoint', '#f8fafc')}
            stroke={strokeOf('flexibleJoint')}
            strokeWidth="1.2"
          />
          <ellipse
            cx="620"
            cy="660.5"
            rx="14"
            ry="23"
            fill={fillOf('flexibleJoint', '#ffffff')}
            stroke={strokeOf('flexibleJoint')}
            strokeWidth={swOf('flexibleJoint', 1.35)}
          />
          <ellipse
            cx="634"
            cy="660.5"
            rx="11"
            ry="21"
            fill={fillOf('flexibleJoint', '#ffffff')}
            stroke={strokeOf('flexibleJoint')}
            strokeWidth="1.2"
          />
          <rect
            x="643"
            y="626.5"
            width="9"
            height="68"
            fill={fillOf('flexibleJoint', '#f8fafc')}
            stroke={strokeOf('flexibleJoint')}
            strokeWidth="1.25"
          />
          <rect
            x="652"
            y="644"
            width="16"
            height="33"
            fill={fillOf('flexibleJoint', '#ffffff')}
            stroke={strokeOf('flexibleJoint')}
            strokeWidth="1.25"
          />
        </g>

        {/* Outlet Silencer (Horizontal Drum X = 668..865) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('outletSilencer')}
        >
          <rect
            x="668"
            y="622.5"
            width="197"
            height="76"
            fill={fillOf('outletSilencer', '#ffffff')}
            stroke={strokeOf('outletSilencer')}
            strokeWidth={swOf('outletSilencer', 1.45)}
          />
          <line
            x1="674"
            y1="622.5"
            x2="674"
            y2="698.5"
            stroke={strokeOf('outletSilencer')}
            strokeWidth="0.75"
          />
          <line
            x1="859"
            y1="622.5"
            x2="859"
            y2="698.5"
            stroke={strokeOf('outletSilencer')}
            strokeWidth="0.75"
          />
          {/* Pipe stub + Check valve mating flange (X = 865..950) */}
          <rect
            x="865"
            y="644"
            width="24"
            height="33"
            fill={fillOf('outletSilencer', '#ffffff')}
            stroke={strokeOf('outletSilencer')}
            strokeWidth="1.25"
          />
        </g>

        {/* Check Valve (X = 889..912) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('checkValve')}
        >
          <rect
            x="889"
            y="626.5"
            width="8"
            height="68"
            fill={fillOf('checkValve', '#ffffff')}
            stroke={strokeOf('checkValve')}
            strokeWidth={swOf('checkValve', 1.35)}
          />
          <rect
            x="897"
            y="632.5"
            width="9"
            height="56"
            fill={fillOf('checkValve', '#e2e8f0')}
            stroke={strokeOf('checkValve')}
            strokeWidth={swOf('checkValve', 1.3)}
          />
          <rect
            x="906"
            y="626.5"
            width="8"
            height="68"
            fill={fillOf('checkValve', '#ffffff')}
            stroke={strokeOf('checkValve')}
            strokeWidth={swOf('checkValve', 1.35)}
          />
        </g>

        {/* Connecting Manifold + Safety Valve + Pressure Gauge (X = 914..955) */}
        <rect
          x="914"
          y="644"
          width="42"
          height="33"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.25"
        />

        {/* Pressure Gauge */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('pressureGauge')}
        >
          <line
            x1="922"
            y1="644"
            x2="922"
            y2="612"
            stroke={strokeOf('pressureGauge')}
            strokeWidth="1.4"
          />
          <circle
            cx="922"
            cy="600"
            r="12"
            fill={fillOf('pressureGauge', '#ffffff')}
            stroke={strokeOf('pressureGauge')}
            strokeWidth={swOf('pressureGauge', 1.35)}
          />
          <circle
            cx="922"
            cy="600"
            r="9"
            fill="none"
            stroke={strokeOf('pressureGauge')}
            strokeWidth="0.7"
          />
          <line
            x1="922"
            y1="600"
            x2="927"
            y2="594"
            stroke={strokeOf('pressureGauge')}
            strokeWidth="1.1"
          />
        </g>

        {/* Safety Valve */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('safetyValve')}
        >
          <rect
            x="928"
            y="624"
            width="14"
            height="20"
            fill={fillOf('safetyValve', '#f1f5f9')}
            stroke={strokeOf('safetyValve')}
            strokeWidth="1.15"
          />
          <rect
            x="926"
            y="598"
            width="18"
            height="26"
            rx="2"
            fill={fillOf('safetyValve', '#ffffff')}
            stroke={strokeOf('safetyValve')}
            strokeWidth={swOf('safetyValve', 1.35)}
          />
          <rect
            x="930"
            y="578"
            width="10"
            height="20"
            fill={fillOf('safetyValve', '#ffffff')}
            stroke={strokeOf('safetyValve')}
            strokeWidth="1.2"
          />
          <path
            d="M 929 578 L 935 568 L 941 578 Z"
            fill={fillOf('safetyValve', '#e2e8f0')}
            stroke={strokeOf('safetyValve')}
            strokeWidth="1.15"
          />
        </g>

        {/* Roots Blower Unit in Side View (X = 955..1072) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('rootsBlower')}
        >
          {/* Blower Pedestal Legs */}
          <rect
            x="965"
            y="670"
            width="95"
            height="28"
            fill={fillOf('rootsBlower', '#e2e8f0')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.15"
          />
          {/* Rear Belt Guard edge peeking behind blower */}
          <rect
            x="946"
            y="580"
            width="135"
            height="92"
            rx="6"
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth="1.0"
          />
          {/* Main Elliptical Casing + Finned Timing Gear Cover */}
          <rect
            x="956"
            y="582"
            width="112"
            height="88"
            rx="28"
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth={swOf('rootsBlower', 1.5)}
          />
          {/* Inner Gear Cover Flange & Cooling Ribs */}
          <rect
            x="966"
            y="594"
            width="92"
            height="64"
            rx="20"
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.2"
          />
          {[980, 992, 1004, 1016, 1028, 1040].map((fx) => (
            <line
              key={fx}
              x1={fx}
              y1="598"
              x2={fx}
              y2="624"
              stroke={strokeOf('rootsBlower')}
              strokeWidth="0.85"
            />
          ))}
          {/* Rectangular Brand Boss on Gear Cover */}
          <rect
            x="990"
            y="628"
            width="44"
            height="14"
            rx="2"
            fill={fillOf('rootsBlower', '#f8fafc')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.0"
          />
          <text
            x="1012"
            y="638"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="7.5"
            fontWeight="700"
            fill="#0f172a"
          >
            {params.lobeType === '3lobes' ? '3-LOBE' : 'BI-LOBE'}
          </text>
          {/* Sight glass + drain plug */}
          <circle
            cx="977"
            cy="642"
            r="4.5"
            fill="#ffffff"
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.0"
          />
          <circle
            cx="1044"
            cy="648"
            r="3"
            fill="#0f172a"
          />
          {/* Top Flange Neck */}
          <rect
            x="992"
            y="562"
            width="40"
            height="20"
            fill={fillOf('rootsBlower', '#ffffff')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.25"
          />
          <rect
            x="984"
            y="555"
            width="56"
            height="7"
            fill={fillOf('rootsBlower', '#e2e8f0')}
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.2"
          />
        </g>

        {/* Vertical Inlet Silencer in Side View (Height = 1233 mm -> y = 300.8..555) */}
        <g
          className="cursor-pointer"
          onClick={() => onSelectPart('inletSilencer')}
        >
          <rect
            x="990"
            y="532"
            width="44"
            height="23"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth="1.2"
          />
          <rect
            x="972"
            y="372"
            width="80"
            height="160"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth={swOf('inletSilencer', 1.45)}
          />
          <rect
            x="964"
            y="310"
            width="96"
            height="62"
            rx="6"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth={swOf('inletSilencer', 1.45)}
          />
          <path
            d="M 967 310 Q 1012 296 1057 310"
            fill={fillOf('inletSilencer', '#ffffff')}
            stroke={strokeOf('inletSilencer')}
            strokeWidth="1.35"
          />
          <rect x="1007" y="298" width="10" height="4" fill="#0f172a" />
        </g>

        {/* Electric Motor in Side View (End-On Circle centered at X = 1200, Y = 626) */}
        <g className="cursor-pointer" onClick={() => onSelectPart('motor')}>
          {/* Motor base rail / slide feet */}
          <rect
            x="1156"
            y="682"
            width="88"
            height="16"
            fill={fillOf('motor', '#e2e8f0')}
            stroke={strokeOf('motor')}
            strokeWidth="1.2"
          />
          {/* Terminal Box on Right Edge */}
          <rect
            x="1248"
            y="606"
            width="24"
            height="34"
            fill={fillOf('motor', '#f8fafc')}
            stroke={strokeOf('motor')}
            strokeWidth="1.2"
          />
          {/* Outer Motor Stator Circle */}
          <circle
            cx="1200"
            cy="626"
            r="56"
            fill={fillOf('motor', '#ffffff')}
            stroke={strokeOf('motor')}
            strokeWidth={swOf('motor', 1.45)}
          />
          {/* Fan Cowl Circle */}
          <circle
            cx="1200"
            cy="626"
            r="46"
            fill={fillOf('motor', '#ffffff')}
            stroke={strokeOf('motor')}
            strokeWidth="1.2"
          />
          {/* Center Bearing Cap Circle */}
          <circle
            cx="1200"
            cy="626"
            r="16"
            fill="#ffffff"
            stroke={strokeOf('motor')}
            strokeWidth="1.0"
          />
          {/* Lifting eyebolt on top */}
          <circle
            cx="1200"
            cy="565"
            r="5"
            fill="none"
            stroke={strokeOf('motor')}
            strokeWidth="1.2"
          />
        </g>

        {/* ================================================================= */}
        {/* SIDE VIEW CALLOUTS (Matching attached reference exact labels)     */}
        {/* ================================================================= */}
        <g fontFamily="monospace" fontSize="13.5" fill="#0f172a">
          {/* outlet -3" JIS-10K */}
          <text
            x="492"
            y="604"
            className="cursor-pointer"
            fontWeight={isSel('outletFlange') ? '700' : '500'}
            fill={strokeOf('outletFlange')}
            onClick={() => onSelectPart('outletFlange')}
          >
            outlet -3&quot;
          </text>
          <text
            x="492"
            y="621"
            className="cursor-pointer"
            fontWeight={isSel('outletFlange') ? '700' : '500'}
            fill={strokeOf('outletFlange')}
            onClick={() => onSelectPart('outletFlange')}
          >
            JIS-10K
          </text>
          <line
            x1="492"
            y1="627"
            x2="588"
            y2="627"
            stroke={strokeOf('outletFlange')}
            strokeWidth="1.05"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* flexible joint */}
          <text
            x="612"
            y="534"
            textAnchor="middle"
            className="cursor-pointer"
            fontWeight={isSel('flexibleJoint') ? '700' : '500'}
            fill={strokeOf('flexibleJoint')}
            onClick={() => onSelectPart('flexibleJoint')}
          >
            flexible joint
          </text>
          <line
            x1="612"
            y1="540"
            x2="612"
            y2="635"
            stroke={strokeOf('flexibleJoint')}
            strokeWidth="1.05"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* outlet silencer */}
          <text
            x="766"
            y="544"
            textAnchor="middle"
            className="cursor-pointer"
            fontWeight={isSel('outletSilencer') ? '700' : '500'}
            fill={strokeOf('outletSilencer')}
            onClick={() => onSelectPart('outletSilencer')}
          >
            outlet silencer
          </text>
          <line
            x1="766"
            y1="550"
            x2="766"
            y2="620"
            stroke={strokeOf('outletSilencer')}
            strokeWidth="1.05"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* check valve */}
          <text
            x="842"
            y="494"
            textAnchor="end"
            className="cursor-pointer"
            fontWeight={isSel('checkValve') ? '700' : '500'}
            fill={strokeOf('checkValve')}
            onClick={() => onSelectPart('checkValve')}
          >
            check valve
          </text>
          <line
            x1="846"
            y1="494"
            x2="895"
            y2="624"
            stroke={strokeOf('checkValve')}
            strokeWidth="1.0"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* safety valve */}
          <text
            x="885"
            y="458"
            textAnchor="end"
            className="cursor-pointer"
            fontWeight={isSel('safetyValve') ? '700' : '500'}
            fill={strokeOf('safetyValve')}
            onClick={() => onSelectPart('safetyValve')}
          >
            safety valve
          </text>
          <line
            x1="888"
            y1="458"
            x2="932"
            y2="572"
            stroke={strokeOf('safetyValve')}
            strokeWidth="1.0"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* pressure gauge */}
          <text
            x="772"
            y="775"
            textAnchor="middle"
            className="cursor-pointer"
            fontWeight={isSel('pressureGauge') ? '700' : '500'}
            fill={strokeOf('pressureGauge')}
            onClick={() => onSelectPart('pressureGauge')}
          >
            pressure gauge
          </text>
          <line
            x1="812"
            y1="762"
            x2="914"
            y2="611"
            stroke={strokeOf('pressureGauge')}
            strokeWidth="1.0"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* inlet silencer */}
          <text
            x="1080"
            y="404"
            className="cursor-pointer"
            fontWeight={isSel('inletSilencer') ? '700' : '500'}
            fill={strokeOf('inletSilencer')}
            onClick={() => onSelectPart('inletSilencer')}
          >
            inlet silencer
          </text>
          <line
            x1="1202"
            y1="410"
            x2="1055"
            y2="410"
            stroke={strokeOf('inletSilencer')}
            strokeWidth="1.05"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* roots blower */}
          <text
            x="1090"
            y="502"
            className="cursor-pointer"
            fontWeight={isSel('rootsBlower') ? '700' : '500'}
            fill={strokeOf('rootsBlower')}
            onClick={() => onSelectPart('rootsBlower')}
          >
            roots blower
          </text>
          <line
            x1="1088"
            y1="504"
            x2="1048"
            y2="582"
            stroke={strokeOf('rootsBlower')}
            strokeWidth="1.0"
            markerEnd="url(#gaLeaderArrow)"
          />

          {/* motor */}
          <text
            x="1248"
            y="502"
            className="cursor-pointer"
            fontWeight={isSel('motor') ? '700' : '500'}
            fill={strokeOf('motor')}
            onClick={() => onSelectPart('motor')}
          >
            motor
          </text>
          <line
            x1="1248"
            y1="508"
            x2="1220"
            y2="572"
            stroke={strokeOf('motor')}
            strokeWidth="1.0"
            markerEnd="url(#gaLeaderArrow)"
          />
        </g>

        {/* ================================================================= */}
        {/* SIDE VIEW DIMENSIONS (175, 33, 934, 33, 2039, 1233)                */}
        {/* ================================================================= */}
        {showDimensions && (
          <g fontFamily="monospace" fontSize="12.5" fill="#0f172a">
            {/* Outlet Height 175 mm */}
            <line x1="590" y1="660.5" x2="532" y2="660.5" stroke="#334155" strokeWidth="0.75" />
            <line x1="943" y1="720" x2="532" y2="720" stroke="#334155" strokeWidth="0.75" />
            <line
              x1="544"
              y1="664"
              x2="544"
              y2="716"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <text
              x="536"
              y="690"
              textAnchor="middle"
              transform="rotate(-90 536 690)"
              fontWeight="600"
            >
              175
            </text>

            {/* Skid sub-dimensions: 33 | 934 | 33 */}
            <line x1="943" y1="720" x2="943" y2="778" stroke="#334155" strokeWidth="0.75" />
            <line x1="954.2" y1="720" x2="954.2" y2="778" stroke="#334155" strokeWidth="0.75" />
            <line x1="1271.8" y1="720" x2="1271.8" y2="778" stroke="#334155" strokeWidth="0.75" />
            <line x1="1283" y1="720" x2="1283" y2="778" stroke="#334155" strokeWidth="0.75" />

            <line
              x1="916"
              y1="766"
              x2="940"
              y2="766"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerEnd="url(#gaDimArrow)"
            />
            <text x="920" y="759" textAnchor="middle" fontWeight="600">
              33
            </text>

            <line
              x1="958"
              y1="766"
              x2="1268"
              y2="766"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <text x="1113" y="759" textAnchor="middle" fontWeight="600">
              934
            </text>

            <line
              x1="1312"
              y1="766"
              x2="1286"
              y2="766"
              stroke="#0f172a"
              strokeWidth="1.0"
              markerEnd="url(#gaDimArrow)"
            />
            <text x="1306" y="759" textAnchor="middle" fontWeight="600">
              33
            </text>

            {/* Overall Package Length: 2039 mm */}
            <line x1="590" y1="694" x2="590" y2="835" stroke="#334155" strokeWidth="0.75" />
            <line x1="1283" y1="778" x2="1283" y2="835" stroke="#334155" strokeWidth="0.75" />
            <line
              x1="594"
              y1="824"
              x2="1279"
              y2="824"
              stroke="#0f172a"
              strokeWidth="1.05"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <rect x="912" y="810" width="48" height="16" fill="#ffffff" />
            <text x="936" y="819" textAnchor="middle" fontWeight="700">
              2039
            </text>

            {/* Overall Package Height: 1233 mm */}
            <line x1="1012" y1="298" x2="1364" y2="298" stroke="#334155" strokeWidth="0.75" />
            <line x1="1283" y1="720" x2="1364" y2="720" stroke="#334155" strokeWidth="0.75" />
            <line
              x1="1352"
              y1="302"
              x2="1352"
              y2="716"
              stroke="#0f172a"
              strokeWidth="1.05"
              markerStart="url(#gaDimArrow)"
              markerEnd="url(#gaDimArrow)"
            />
            <text
              x="1344"
              y="509"
              textAnchor="middle"
              transform="rotate(-90 1344 509)"
              fontWeight="700"
            >
              1233
            </text>
          </g>
        )}
      </g>

      {/* Subtle Bottom-Left Engineering Spec Block */}
      <g fontFamily="monospace" fontSize="10.5" fill="#475569">
        <text x="24" y="42" fontWeight="700" fill="#0f172a">
          GENERAL ARRANGEMENT — ROOTS BLOWER SKID PACKAGE (3-VIEW ORTHOGRAPHIC + ISOMETRIC)
        </text>
        <text x="24" y="58">
          Konfigurasi: {params.lobeType === '3lobes' ? '3-Lobe Tri-Rotor' : 'Bi-Lobe 2-Rotor'} ·{' '}
          {params.rpm} RPM · ΔP {params.pressureKpa} kPa · Motor {metrics.motorRecommendedKw} kW · Q ={' '}
          {metrics.effectiveFlowM3Min.toFixed(2)} m³/min
        </text>
      </g>
    </svg>
  );
}
