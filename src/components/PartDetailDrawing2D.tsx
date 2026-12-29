import { useMemo, useRef } from 'react';
import { Download, FileCode2 } from 'lucide-react';
import type { ExplodedPartItem } from '../data/explodedPartsCatalog';
import type { LobeType } from '../data/blowerPhysics';
import {
  BORE_CLASS_CATALOG,
  computeBorePoint,
  computePackageDimensions,
} from '../data/boreCatalog';
import {
  createFigure8BorePoints,
  generateRootsLobePoints,
} from '../three/rootsProfiles';

interface PartDetailDrawing2DProps {
  part: ExplodedPartItem;
  lobeType: LobeType;
  selectedBoreMm: number;
}

function ptsToPath(
  pts: { x: number; y: number }[],
  cx: number,
  cy: number,
  scale: number,
  rot = 0
): string {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return (
    pts
      .map((p, i) => {
        const xr = p.x * c - p.y * s;
        const yr = p.x * s + p.y * c;
        return `${i === 0 ? 'M' : 'L'}${(cx + xr * scale).toFixed(1)},${(
          cy -
          yr * scale
        ).toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

function makeGearSvgPath(cx: number, cy: number, pitchR: number, teeth = 22): string {
  const outerR = pitchR * 1.09;
  const rootR = pitchR * 0.9;
  const step = (Math.PI * 2) / teeth;
  const parts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const coords = [
      [Math.cos(a) * rootR, Math.sin(a) * rootR],
      [Math.cos(a + step * 0.2) * outerR, Math.sin(a + step * 0.2) * outerR],
      [Math.cos(a + step * 0.5) * outerR, Math.sin(a + step * 0.5) * outerR],
      [Math.cos(a + step * 0.7) * rootR, Math.sin(a + step * 0.7) * rootR],
    ];
    coords.forEach(([dx, dy], k) => {
      parts.push(
        `${i === 0 && k === 0 ? 'M' : 'L'}${(cx + dx).toFixed(1)},${(cy + dy).toFixed(1)}`
      );
    });
  }
  return parts.join(' ') + ' Z';
}

function DimLine({
  x1,
  y1,
  x2,
  y2,
  label,
  vertical = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  vertical?: boolean;
}) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g stroke="#0f172a" strokeWidth="0.95" fill="#0f172a">
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        markerStart="url(#pdArrow)"
        markerEnd="url(#pdArrow)"
      />
      <rect
        x={vertical ? mx - 26 : mx - 28}
        y={vertical ? my - 8 : my - 13}
        width={vertical ? 52 : 56}
        height="13"
        fill="#ffffff"
        stroke="none"
      />
      <text
        x={mx}
        y={vertical ? my + 2 : my - 3}
        textAnchor="middle"
        fontFamily="monospace"
        fontSize="10"
        fontWeight="600"
        stroke="none"
      >
        {label}
      </text>
    </g>
  );
}

export function PartDetailDrawing2D({
  part,
  lobeType,
  selectedBoreMm,
}: PartDetailDrawing2DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const boreSpec = useMemo(
    () =>
      BORE_CLASS_CATALOG.find((s) => s.boreMm === selectedBoreMm) ??
      BORE_CLASS_CATALOG[5],
    [selectedBoreMm]
  );

  const pkg = useMemo(() => {
    const nominalRpm = Math.round((boreSpec.rpmMin + boreSpec.rpmMax) / 2);
    const pt = computeBorePoint(boreSpec, lobeType, nominalRpm, Math.min(50, boreSpec.maxPressureKpa));
    return computePackageDimensions(boreSpec, pt.motorKw);
  }, [boreSpec, lobeType]);

  // Derived realistic millimeter dimensions for the selected part & bore size
  const dims = useMemo(() => {
    const m = boreSpec.mech;
    const shaft = m.shaftDiamMm;
    const impOd = m.impellerOdMm;
    const impLen = m.impellerLengthMm;
    const cDist = m.centerDistMm;
    const motorPulleyOd = Math.round(Math.max(100, pkg.motor.shaftDiamMm * 3.8));
    const blowerPulleyOd = Math.round(motorPulleyOd * 1.48);
    const beltGrooves = m.beltProfile.startsWith('2') ? 2 : m.beltProfile.startsWith('3') ? 3 : m.beltProfile.startsWith('4') ? 4 : m.beltProfile.startsWith('5') ? 5 : m.beltProfile.startsWith('6') ? 6 : 8;
    const pulleyFaceMm = beltGrooves * 19 + 18;
    const guardLenMm = Math.round(pkg.blowerWidthMm * 0.55 + pkg.motor.widthMm * 0.5 + (motorPulleyOd + blowerPulleyOd) * 0.65);

    switch (part.no) {
      case 1:
        return { d1: `L ${m.blowerLengthMm - 18}`, d2: `T ${Math.round(impOd * 1.32)}`, d3: `t ${Math.round(shaft * 1.6)}`, note: 'Seal bore H8 · 10×M10 baut' };
      case 2:
        return { d1: `Ø${Math.round(shaft * 1.48)} OD`, d2: `Ø${shaft} ID`, d3: `B ${Math.max(8, Math.round(shaft * 0.24))}`, note: 'Viton FKM · Temp maks 180 °C' };
      case 3:
      case 19:
        return { d1: `M${shaft}×1.5`, d2: `Ø${Math.round(shaft * 1.38)} OD`, d3: `B ${Math.max(10, Math.round(shaft * 0.3))}`, note: 'ISO 2982 KM/MB Lock Nut' };
      case 4:
      case 18:
        return { d1: `Ø${Math.round(shaft * 2.25)}`, d2: `Ø${shaft} H7`, d3: `t 4.0`, note: 'Alur oli radial 120°' };
      case 5:
        return { d1: `Ø${Math.round(shaft * 1.32)}`, d2: `Ø${shaft} H7`, d3: `L ${Math.max(18, Math.round(shaft * 0.65))}`, note: 'Ra 0.8 · Alur pelumas' };
      case 6:
        return { d1: `${Math.round(shaft * 1.5)}`, d2: `${Math.round(shaft * 3.1)}`, d3: `t 10`, note: '2×Ø11 countersunk M10' };
      case 7:
        return { d1: `Ø${Math.round(shaft * 2.1)} OD`, d2: `Ø${shaft} ID`, d3: `B ${Math.round(shaft * 0.62)}`, note: 'Clearance C3 · Grease/Oil Bath' };
      case 8:
        return { d1: `${m.blowerLengthMm}`, d2: `${Math.round(m.blowerHeightMm * 0.92)}`, d3: `t ${Math.round(shaft * 0.72)}`, note: `C-C ${cDist} mm ±0.02` };
      case 9:
      case 15:
        return { d1: `Ø${Math.round(shaft * 1.42)}`, d2: `Ø${shaft} H7`, d3: `L ${Math.round(shaft * 0.8)}`, note: '3× Piston Ring + FKM O-Ring' };
      case 10:
        return { d1: `Ø${Math.max(10, Math.round(shaft * 0.28))} m6`, d2: `L ${Math.max(36, Math.round(shaft * 1.15))}`, d3: `C 1.5×45°`, note: 'Hardened HRC 58–62 · Ground' };
      case 11:
        return { d1: `${m.blowerLengthMm}`, d2: `${m.blowerHeightMm}`, d3: `W ${m.blowerWidthMm}`, note: `Flensa ${boreSpec.flangeStd}` };
      case 12:
        return { d1: `Ø${impOd}`, d2: `C-C ${cDist}`, d3: `L ${impLen}`, note: `Celah 0.12 mm · ${lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'}` };
      case 13:
        return { d1: `Ø${shaft} m6`, d2: `L ${Math.round(m.blowerWidthMm * 1.52)}`, d3: `Key ${Math.max(8, Math.round(shaft * 0.28))} h9`, note: '42CrMo4 · Straightness 0.02' };
      case 14:
        return { d1: `Ø${shaft} m6`, d2: `L ${Math.round(m.blowerWidthMm * 1.28)}`, d3: `Ra 0.4`, note: '42CrMo4 · Quenched & Tempered' };
      case 16:
        return { d1: `PD Ø${cDist}`, d2: `Ø${shaft} H7`, d3: `B ${Math.max(22, Math.round(shaft * 0.65))}`, note: 'Modulus m=3–5 · HRC 58–62' };
      case 17:
        return { d1: `Ø${Math.round(shaft * 1.65)}`, d2: `Ø${shaft} H7`, d3: `t ${Math.max(6, Math.round(shaft * 0.2))}`, note: 'Lapped Parallel 0.01 mm' };
      case 20:
        return { d1: `${m.blowerLengthMm - 12}`, d2: `${Math.round(impOd * 1.35)}`, d3: `D ${Math.round(shaft * 2.4)}`, note: '7 Sirip Pendingin · Emboss ROOTS' };
      case 21:
        return { d1: `G1" BSP`, d2: `HEX 36`, d3: `L 26`, note: 'Kaca Tempered + Seal FKM' };
      case 22:
        return { d1: `G3/4" NPT`, d2: `HEX 27`, d3: `L 42`, note: 'Tip Magnet Ferrite Ø12' };
      case 23:
        return { d1: `Ø${motorPulleyOd}`, d2: `Bore Ø${pkg.motor.shaftDiamMm}`, d3: `W ${pulleyFaceMm}`, note: `${m.beltProfile} · Taper Lock · G6.3` };
      case 24:
        return { d1: `Ø${blowerPulleyOd}`, d2: `Bore Ø${shaft}`, d3: `W ${pulleyFaceMm}`, note: `6-Spoke · ${m.beltProfile} · Taper Bush` };
      case 25:
        return { d1: `L ${pkg.motor.lengthMm}`, d2: `H ${pkg.motor.heightMm}`, d3: `W ${pkg.motor.widthMm}`, note: `${pkg.motor.frameSize} · ${pkg.motor.powerKw} kW · Shaft Ø${pkg.motor.shaftDiamMm}` };
      case 26:
        return { d1: `L ${guardLenMm}`, d2: `H ${Math.round(blowerPulleyOd * 1.18)}`, d3: `D ${pulleyFaceMm + 60}`, note: 'SPCC 2.0 mm · RAL 1023 + Kisi Ventilasi' };
      case 27:
        return { d1: `Ø${m.intakeSilencerOdMm}`, d2: `H ${m.intakeSilencerHeightMm}`, d3: `Flange ${boreSpec.dnLabel}`, note: `Filter Kertas 10 µm · ${boreSpec.flangeStd}` };
      case 28:
        return { d1: `L ${m.dischargeSilencerLenMm}`, d2: `Ø${m.dischargeSilencerOdMm}`, d3: `Saddle ${m.dischargeSilencerOdMm + 40}`, note: `Mineral Wool · Drain G½" · ${boreSpec.flangeStd}` };
      case 29:
        return { d1: `L ${m.flexibleJointLenMm}`, d2: `Ø${boreSpec.boreMm + 115}`, d3: `Bore ${boreSpec.dnLabel}`, note: `EPDM Single-Arch · Tie-Rod · ${boreSpec.flangeStd}` };
      case 30:
        return { d1: `Check F-F ${m.checkValveFaceMm}`, d2: `${m.safetyValveSize}`, d3: `${m.gaugeSpec}`, note: 'Wafer Check + Brass Relief + Glycerine Gauge' };
      case 31:
        return { d1: `L ${pkg.skidLengthMm}`, d2: `W ${pkg.skidWidthMm}`, d3: `H ${pkg.skidHeightMm}`, note: `${pkg.skidProfile} · Rel Geser + 4× Pad Elastomer` };
      default:
        return { d1: '—', d2: '—', d3: '—', note: 'ISO 2768-mK' };
    }
  }, [part.no, boreSpec, lobeType, pkg]);

  const rotorPaths = useMemo(() => {
    const pitch = 1.0;
    const lobePts = generateRootsLobePoints(lobeType, pitch, 20, 0.96);
    const borePts = createFigure8BorePoints(lobeType, pitch, 36);
    const rightOffset = lobeType === 'bilobes' ? Math.PI / 2 : 0;
    return {
      leftLobe: ptsToPath(lobePts, 175, 225, 42, 0.22),
      rightLobe: ptsToPath(lobePts, 259, 225, 42, -0.22 + rightOffset),
      boreOutline: ptsToPath(borePts, 217, 225, 58, 0),
    };
  }, [lobeType]);

  const exportSvg = () => {
    if (!svgRef.current) return;
    const raw = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Detail_2D_Part${part.no}_${part.code}_${boreSpec.dnLabel}.svg`;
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
      canvas.width = 1800;
      canvas.height = 1120;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `Detail_2D_Part${part.no}_${part.code}_${boreSpec.dnLabel}.png`;
      a.click();
    };
    img.src = url;
  };

  // Render Front View (centered around x=217, y=225)
  const renderFrontView = () => {
    switch (part.no) {
      case 1:
      case 20:
        return (
          <g>
            <rect x="115" y="155" width="204" height="140" rx="70" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <rect x="128" y="168" width="178" height="114" rx="57" fill="none" stroke="#334155" strokeWidth="1.2" strokeDasharray="4 3" />
            {part.no === 20 ? (
              [-60, -40, -20, 0, 20, 40, 60].map((dx) => (
                <line key={dx} x1={217 + dx} y1="176" x2={217 + dx} y2="274" stroke="#0f172a" strokeWidth="2.2" />
              ))
            ) : (
              <>
                <circle cx="177" cy="225" r="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
                <circle cx="257" cy="225" r="24" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
              </>
            )}
            <DimLine x1={115} y1={320} x2={319} y2={320} label={dims.d1} />
            <DimLine x1={340} y1={155} x2={340} y2={295} label={dims.d2} vertical />
          </g>
        );
      case 2:
      case 3:
      case 4:
      case 5:
      case 7:
      case 9:
      case 15:
      case 17:
      case 18:
      case 19:
        return (
          <g>
            <circle cx="217" cy="225" r="76" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <circle cx="217" cy="225" r={part.no === 7 ? 56 : 58} fill="none" stroke="#334155" strokeWidth="1.2" />
            <circle cx="217" cy="225" r="36" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            {part.no === 7 &&
              Array.from({ length: 12 }).map((_, i) => {
                const a = (i / 12) * Math.PI * 2;
                return (
                  <circle
                    key={i}
                    cx={217 + Math.cos(a) * 56}
                    cy={225 + Math.sin(a) * 56}
                    r="11"
                    fill="#e2e8f0"
                    stroke="#0f172a"
                    strokeWidth="1.1"
                  />
                );
              })}
            {(part.no === 3 || part.no === 19) &&
              [0, 60, 120, 180, 240, 300].map((deg) => {
                const a = (deg * Math.PI) / 180;
                return (
                  <rect
                    key={deg}
                    x={217 + Math.cos(a) * 70 - 6}
                    y={225 + Math.sin(a) * 70 - 6}
                    width="12"
                    height="12"
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth="1.2"
                    transform={`rotate(${deg} ${217 + Math.cos(a) * 70} ${225 + Math.sin(a) * 70})`}
                  />
                );
              })}
            <DimLine x1={141} y1={322} x2={293} y2={322} label={dims.d1} />
            <DimLine x1={181} y1={132} x2={253} y2={132} label={dims.d2} />
          </g>
        );
      case 6:
        return (
          <g>
            <rect x="177" y="142" width="80" height="166" rx="4" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <circle cx="217" cy="176" r="14" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="217" cy="274" r="14" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            <DimLine x1={177} y1={330} x2={257} y2={330} label={dims.d1} />
            <DimLine x1={290} y1={142} x2={290} y2={308} label={dims.d2} vertical />
          </g>
        );
      case 8:
        return (
          <g>
            <rect x="108" y="148" width="218" height="154" rx="77" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <circle cx="177" cy="225" r="28" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <circle cx="257" cy="225" r="28" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <circle cx="177" cy="225" r="40" fill="none" stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx="257" cy="225" r="40" fill="none" stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
            <DimLine x1={108} y1={326} x2={326} y2={326} label={dims.d1} />
            <DimLine x1={177} y1={126} x2={257} y2={126} label={`C-C ${boreSpec.mech.centerDistMm}`} />
          </g>
        );
      case 10:
      case 13:
      case 14:
        return (
          <g>
            <rect x="92" y="206" width="250" height="38" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
            {part.no !== 10 && (
              <>
                <rect x="148" y="192" width="138" height="66" fill="#f1f5f9" stroke="#0f172a" strokeWidth="2" />
                <rect x="116" y="199" width="32" height="52" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
                <rect x="286" y="199" width="32" height="52" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
              </>
            )}
            {part.no === 13 && (
              <rect x="96" y="206" width="32" height="10" fill="#fef3c7" stroke="#0f172a" strokeWidth="1.2" />
            )}
            <DimLine x1={92} y1={305} x2={342} y2={305} label={dims.d2} />
            <DimLine x1={356} y1={192} x2={356} y2={258} label={dims.d1} vertical />
          </g>
        );
      case 11:
        return (
          <g>
            <rect x="112" y="148" width="210" height="154" rx="74" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <path d={rotorPaths.boreOutline} fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            {/* Side flanges */}
            <rect x="88" y="192" width="24" height="66" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
            <rect x="322" y="192" width="24" height="66" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
            {/* Feet */}
            <rect x="132" y="294" width="46" height="16" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <rect x="256" y="294" width="46" height="16" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />
            <DimLine x1={88} y1={334} x2={346} y2={334} label={dims.d1} />
            <DimLine x1={358} y1={148} x2={358} y2={310} label={dims.d2} vertical />
          </g>
        );
      case 12:
        return (
          <g>
            <path d={rotorPaths.leftLobe} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.9" />
            <path d={rotorPaths.rightLobe} fill="#f8fafc" stroke="#0f172a" strokeWidth="1.9" />
            <circle cx="175" cy="225" r="14" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="259" cy="225" r="14" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
            <DimLine x1={175} y1={128} x2={259} y2={128} label={dims.d2} />
            <DimLine x1={115} y1={326} x2={235} y2={326} label={dims.d1} />
          </g>
        );
      case 16:
        return (
          <g>
            <path d={makeGearSvgPath(170, 225, 48, 22)} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
            <path d={makeGearSvgPath(266, 225, 48, 22)} fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="170" cy="225" r="16" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="266" cy="225" r="16" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
            <DimLine x1={170} y1={142} x2={266} y2={142} label={dims.d1} />
            <DimLine x1={122} y1={315} x2={218} y2={315} label={dims.d2} />
          </g>
        );
      case 21:
      case 22:
        return (
          <g>
            <polygon
              points="217,155 278,190 278,260 217,295 156,260 156,190"
              fill="#fef3c7"
              stroke="#0f172a"
              strokeWidth="2"
            />
            <circle cx="217" cy="225" r={part.no === 21 ? 42 : 28} fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            {part.no === 21 && (
              <path d="M 176,225 A 41,41 0 0,0 258,225 Z" fill="#f59e0b" fillOpacity="0.65" />
            )}
            <DimLine x1={156} y1={322} x2={278} y2={322} label={dims.d2} />
          </g>
        );
      case 23:
        // Pulley Motor (Driver Sheave)
        return (
          <g>
            <circle cx="217" cy="225" r="76" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.2" />
            <circle cx="217" cy="225" r="60" fill="#f8fafc" stroke="#334155" strokeWidth="1.2" />
            <circle cx="217" cy="225" r="34" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.6" />
            <circle cx="217" cy="225" r="16" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            {/* Keyway */}
            <rect x="213" y="205" width="8" height="8" fill="#0f172a" />
            {/* 6 lightening holes */}
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const a = (deg * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  cx={217 + Math.cos(a) * 47}
                  cy={225 + Math.sin(a) * 47}
                  r="8"
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth="1.2"
                />
              );
            })}
            <DimLine x1={141} y1={322} x2={293} y2={322} label={dims.d1} />
            <DimLine x1={177} y1={132} x2={257} y2={132} label={dims.d2} />
          </g>
        );
      case 24:
        // Pulley Blower (Driven Spoked Sheave)
        return (
          <g>
            <circle cx="217" cy="225" r="88" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.2" />
            <circle cx="217" cy="225" r="74" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <rect
                key={deg}
                x="209"
                y="151"
                width="16"
                height="148"
                rx="3"
                fill="#cbd5e1"
                stroke="#0f172a"
                strokeWidth="1.2"
                transform={`rotate(${deg} 217 225)`}
              />
            ))}
            <circle cx="217" cy="225" r="30" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.8" />
            <circle cx="217" cy="225" r="15" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <rect x="213" y="206" width="8" height="7" fill="#0f172a" />
            <DimLine x1={129} y1={334} x2={305} y2={334} label={dims.d1} />
            <DimLine x1={172} y1={120} x2={262} y2={120} label={dims.d2} />
          </g>
        );
      case 25:
        // Electric Motor IEC TEFC (Side Elevation)
        return (
          <g>
            {/* Stator barrel + cooling fins */}
            <rect x="148" y="168" width="128" height="106" rx="4" fill="#dbeafe" stroke="#0f172a" strokeWidth="2" />
            {[182, 198, 214, 230, 246, 260].map((y) => (
              <line key={y} x1="154" y1={y} x2="270" y2={y} stroke="#1e3a8a" strokeWidth="1.2" />
            ))}
            {/* Fan cowl */}
            <rect x="108" y="168" width="40" height="106" rx="10" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.8" />
            {/* DE bell + shaft */}
            <rect x="276" y="176" width="22" height="90" rx="6" fill="#bfdbfe" stroke="#0f172a" strokeWidth="1.8" />
            <rect x="298" y="211" width="48" height="22" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
            <rect x="308" y="211" width="32" height="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="0.9" />
            {/* Terminal box */}
            <rect x="206" y="136" width="48" height="32" fill="#93c5fd" stroke="#0f172a" strokeWidth="1.8" />
            {/* B3 Feet */}
            <rect x="160" y="274" width="104" height="18" fill="#64748b" stroke="#0f172a" strokeWidth="1.8" />
            <DimLine x1={108} y1={322} x2={346} y2={322} label={dims.d1} />
            <DimLine x1={362} y1={136} x2={362} y2={292} label={dims.d2} vertical />
          </g>
        );
      case 26:
        // Belt Guard (Stadium Enclosure)
        return (
          <g>
            <rect x="92" y="156" width="250" height="138" rx="69" fill="#fef08a" stroke="#0f172a" strokeWidth="2.2" />
            <rect x="114" y="176" width="206" height="98" rx="49" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.4" strokeDasharray="4 2" />
            {/* Vent lines */}
            {[196, 212, 228, 244, 258].map((y) => (
              <line key={y} x1="136" y1={y} x2="298" y2={y} stroke="#64748b" strokeWidth="1" strokeDasharray="3 4" />
            ))}
            {/* Brackets */}
            <rect x="130" y="294" width="24" height="20" fill="#475569" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="280" y="294" width="24" height="20" fill="#475569" stroke="#0f172a" strokeWidth="1.4" />
            <DimLine x1={92} y1={336} x2={342} y2={336} label={dims.d1} />
            <DimLine x1={358} y1={156} x2={358} y2={294} label={dims.d2} vertical />
          </g>
        );
      case 27:
        // Intake Silencer & Air Filter
        return (
          <g>
            <path d="M 140 162 Q 217 118 294 162 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
            <rect x="164" y="162" width="106" height="46" fill="#fde68a" stroke="#0f172a" strokeWidth="1.6" />
            {[178, 190, 202, 214, 226, 238, 250].map((x) => (
              <line key={x} x1={x} y1="162" x2={x} y2="208" stroke="#b45309" strokeWidth="1.1" />
            ))}
            <rect x="150" y="208" width="134" height="72" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
            <rect x="190" y="280" width="54" height="32" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="172" y="312" width="90" height="10" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.6" />
            <DimLine x1={150} y1={340} x2={284} y2={340} label={dims.d1} />
            <DimLine x1={322} y1={134} x2={322} y2={322} label={dims.d2} vertical />
          </g>
        );
      case 28:
        // Discharge Silencer (Horizontal Vessel)
        return (
          <g>
            <rect x="116" y="168" width="202" height="108" rx="28" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
            {[164, 217, 270].map((x) => (
              <line key={x} x1={x} y1="168" x2={x} y2="276" stroke="#334155" strokeWidth="2" />
            ))}
            <rect x="82" y="206" width="34" height="34" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="74" y="186" width="10" height="74" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="318" y="206" width="34" height="34" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="350" y="186" width="10" height="74" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.6" />
            {/* Saddles */}
            <rect x="148" y="276" width="28" height="28" fill="#64748b" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="258" y="276" width="28" height="28" fill="#64748b" stroke="#0f172a" strokeWidth="1.6" />
            <DimLine x1={74} y1={328} x2={360} y2={328} label={dims.d1} />
            <DimLine x1={374} y1={168} x2={374} y2={276} label={dims.d2} vertical />
          </g>
        );
      case 29:
        // EPDM Flexible Joint
        return (
          <g>
            <rect x="132" y="148" width="24" height="154" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
            <rect x="278" y="148" width="24" height="154" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
            <path d="M 156 172 Q 217 128 278 172 L 278 278 Q 217 322 156 278 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
            {/* Tie rods */}
            <line x1="112" y1="160" x2="322" y2="160" stroke="#475569" strokeWidth="4" />
            <line x1="112" y1="290" x2="322" y2="290" stroke="#475569" strokeWidth="4" />
            <DimLine x1={132} y1={336} x2={302} y2={336} label={dims.d1} />
            <DimLine x1={340} y1={148} x2={340} y2={302} label={dims.d2} vertical />
          </g>
        );
      case 30:
        // Check Valve + Safety Relief Valve + Pressure Gauge
        return (
          <g>
            {/* Base manifold line */}
            <rect x="86" y="274" width="262" height="14" fill="#475569" stroke="#0f172a" strokeWidth="1.5" />
            {/* Check Valve */}
            <circle cx="136" cy="222" r="42" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
            <line x1="136" y1="180" x2="136" y2="264" stroke="#0f172a" strokeWidth="2" />
            {/* Safety Valve */}
            <rect x="200" y="218" width="42" height="56" fill="#fde68a" stroke="#0f172a" strokeWidth="1.8" />
            <rect x="208" y="168" width="26" height="50" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="242" y="226" width="22" height="22" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.4" />
            {/* Pressure Gauge */}
            <rect x="304" y="232" width="12" height="42" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
            <circle cx="310" cy="196" r="36" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.2" />
            <line x1="310" y1="196" x2="328" y2="174" stroke="#dc2626" strokeWidth="2.5" />
            <DimLine x1={94} y1={320} x2={178} y2={320} label={dims.d1} />
            <DimLine x1={274} y1={144} x2={346} y2={144} label="Ø100 Gauge" />
          </g>
        );
      case 31:
        // Base Frame / Skid (Top Plan View)
        return (
          <g>
            <rect x="92" y="148" width="250" height="154" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2.2" />
            <rect x="108" y="164" width="218" height="122" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
            {/* Cross channels */}
            <line x1="176" y1="148" x2="176" y2="302" stroke="#0f172a" strokeWidth="8" />
            <line x1="238" y1="148" x2="238" y2="302" stroke="#0f172a" strokeWidth="8" />
            {/* Motor slide rails */}
            <rect x="248" y="176" width="66" height="16" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="248" y="258" width="66" height="16" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.4" />
            {/* Blower mounting pad */}
            <rect x="114" y="168" width="56" height="114" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />
            {/* 4 Corner isolators */}
            {[[104, 160], [330, 160], [104, 290], [330, 290]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="7" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
            ))}
            <DimLine x1={92} y1={328} x2={342} y2={328} label={dims.d1} />
            <DimLine x1={358} y1={148} x2={358} y2={302} label={dims.d2} vertical />
          </g>
        );
      default:
        return <circle cx="217" cy="225" r="64" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />;
    }
  };

  // Render Section A–A Side View (centered around x=585, y=225)
  const renderSectionView = () => {
    if (part.no === 23 || part.no === 24) {
      // Grooved V-Belt pulley section A-A
      return (
        <g>
          <path
            d="M 548 152 L 622 152 L 622 162 L 606 168 L 606 174 L 622 180 L 622 188 L 606 194 L 606 200 L 622 206 L 622 298 L 548 298 L 548 206 L 564 200 L 564 194 L 548 188 L 548 180 L 564 174 L 564 168 L 548 162 Z"
            fill="url(#pdHatch)"
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          <rect x="548" y="206" width="74" height="38" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="520" y1="225" x2="650" y2="225" stroke="#dc2626" strokeWidth="1" strokeDasharray="10 3 2 3" />
          <DimLine x1={548} y1={324} x2={622} y2={324} label={dims.d3} />
          <DimLine x1={652} y1={152} x2={652} y2={298} label={dims.d1} vertical />
        </g>
      );
    }
    if (part.no === 25) {
      // Motor Front End View
      return (
        <g>
          <circle cx="585" cy="218" r="68" fill="#dbeafe" stroke="#0f172a" strokeWidth="2" />
          <rect x="562" y="128" width="46" height="24" fill="#93c5fd" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="585" cy="218" r="22" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="585" cy="218" r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="525" y="274" width="120" height="18" fill="#64748b" stroke="#0f172a" strokeWidth="1.8" />
          <DimLine x1={517} y1={322} x2={653} y2={322} label={dims.d3} />
          <DimLine x1={674} y1={128} x2={674} y2={292} label={dims.d2} vertical />
        </g>
      );
    }
    if (part.no === 26) {
      // Belt Guard Side Cross-Section
      return (
        <g>
          <path d="M 556 156 L 614 156 L 614 294 L 556 294 Z" fill="#fef08a" stroke="#0f172a" strokeWidth="2" />
          <rect x="562" y="162" width="46" height="126" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="4 3" />
          <rect x="614" y="176" width="8" height="98" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          <rect x="562" y="294" width="48" height="20" fill="#475569" stroke="#0f172a" strokeWidth="1.4" />
          <DimLine x1={556} y1={336} x2={614} y2={336} label={dims.d3} />
          <DimLine x1={642} y1={156} x2={642} y2={294} label={dims.d2} vertical />
        </g>
      );
    }
    if (part.no === 27) {
      // Intake Silencer & Filter Bottom/Top Plan View
      return (
        <g>
          <circle cx="585" cy="225" r="76" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          <circle cx="585" cy="225" r="56" fill="#fde68a" stroke="#b45309" strokeWidth="1.5" strokeDasharray="5 3" />
          <circle cx="585" cy="225" r="32" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const a = (deg * Math.PI) / 180;
            return (
              <circle key={deg} cx={585 + Math.cos(a) * 66} cy={225 + Math.sin(a) * 66} r="4" fill="#475569" />
            );
          })}
          <DimLine x1={509} y1={324} x2={661} y2={324} label={dims.d1} />
          <DimLine x1={553} y1={134} x2={617} y2={134} label={dims.d3} />
        </g>
      );
    }
    if (part.no === 28) {
      // Discharge Silencer End View with Saddle
      return (
        <g>
          <circle cx="585" cy="218" r="60" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          <circle cx="585" cy="218" r="36" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="585" cy="218" r="20" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M 526 266 L 542 298 L 628 298 L 644 266 Z" fill="#64748b" stroke="#0f172a" strokeWidth="1.6" />
          <DimLine x1={525} y1={326} x2={645} y2={326} label={dims.d2} />
        </g>
      );
    }
    if (part.no === 29) {
      // Flexible Joint Bolt-Circle Flange End View
      return (
        <g>
          <circle cx="585" cy="225" r="76" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
          <circle cx="585" cy="225" r="46" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="585" cy="225" r="34" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const a = (deg * Math.PI) / 180;
            return (
              <circle key={deg} cx={585 + Math.cos(a) * 61} cy={225 + Math.sin(a) * 61} r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
            );
          })}
          <DimLine x1={509} y1={326} x2={661} y2={326} label={dims.d2} />
        </g>
      );
    }
    if (part.no === 30) {
      // Check Valve & Relief Valve Side Section
      return (
        <g>
          <rect x="556" y="176" width="58" height="98" fill="url(#pdHatch)" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="568" y="196" width="34" height="58" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="585" y1="168" x2="585" y2="282" stroke="#dc2626" strokeWidth="1" strokeDasharray="8 3 2 3" />
          <DimLine x1={556} y1={318} x2={614} y2={318} label={dims.d1} />
          <DimLine x1={636} y1={176} x2={636} y2={274} label={dims.d2} vertical />
        </g>
      );
    }
    if (part.no === 31) {
      // UNP Skid C-Channel Side Profile
      return (
        <g>
          <path d="M 540 185 L 630 185 L 630 202 L 560 202 L 560 258 L 630 258 L 630 275 L 540 275 Z" fill="url(#pdHatch)" stroke="#0f172a" strokeWidth="2" />
          <rect x="556" y="275" width="42" height="18" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          <DimLine x1={540} y1={324} x2={630} y2={324} label={pkg.skidProfile} />
          <DimLine x1={658} y1={185} x2={658} y2={275} label={dims.d3} vertical />
        </g>
      );
    }

    const thick = part.no === 11 ? 120 : part.no === 12 ? 112 : part.no === 20 ? 84 : part.no === 1 ? 60 : 48;
    const xL = 585 - thick / 2;
    const xR = 585 + thick / 2;
    return (
      <g>
        {/* Hatched upper and lower section walls */}
        <rect x={xL} y="152" width={thick} height="48" fill="url(#pdHatch)" stroke="#0f172a" strokeWidth="1.8" />
        <rect x={xL} y="250" width={thick} height="48" fill="url(#pdHatch)" stroke="#0f172a" strokeWidth="1.8" />
        {/* Hollow interior bore */}
        <rect x={xL} y="200" width={thick} height="50" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
        {/* Section centerline */}
        <line x1={xL - 22} y1="225" x2={xR + 22} y2="225" stroke="#dc2626" strokeWidth="1" strokeDasharray="10 3 2 3" />
        <DimLine x1={xL} y1={324} x2={xR} y2={324} label={dims.d3} />
        <DimLine x1={xR + 22} y1={152} x2={xR + 22} y2={298} label={dims.d2} vertical />
      </g>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 bg-[#F8FAFC] shrink-0">
        <div className="text-[11px] font-mono text-slate-600 truncate">
          Proyeksi ISO 2D · Skala {boreSpec.dnLabel} (Ø{boreSpec.boreMm} mm)
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={exportSvg}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded hover:bg-slate-50 text-slate-800"
          >
            <FileCode2 className="w-3 h-3" />
            SVG
          </button>
          <button
            type="button"
            onClick={exportPng}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-[#0F172A] rounded hover:bg-slate-800 text-white"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2.5 flex items-center justify-start sm:justify-center bg-[#EEF2F6]">
        <svg
          ref={svgRef}
          viewBox="0 0 900 560"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full min-w-[600px] sm:min-w-0 h-auto max-h-full bg-white border border-slate-300 shadow-sm select-none"
        >
          <defs>
            <pattern
              id="pdHatch"
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="#475569" strokeWidth="1" />
            </pattern>
            <marker
              id="pdArrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f172a" />
            </marker>
          </defs>

          {/* Outer Drawing Frame */}
          <rect x="0" y="0" width="900" height="560" fill="#ffffff" />
          <rect x="14" y="14" width="872" height="532" fill="none" stroke="#0f172a" strokeWidth="2" />

          {/* Header Bar */}
          <text x="30" y="42" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#475569">
            TAMPAK DEPAN (FRONT VIEW)
          </text>
          <text x="490" y="42" fontFamily="monospace" fontSize="11" fontWeight="700" fill="#475569">
            POTONGAN A–A (SECTION VIEW)
          </text>
          <line x1="435" y1="14" x2="435" y2="412" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />

          {/* Centerlines */}
          <line x1="65" y1="225" x2="380" y2="225" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="12 3 2 3" />
          <line x1="217" y1="90" x2="217" y2="355" stroke="#dc2626" strokeWidth="0.9" strokeDasharray="12 3 2 3" />

          {/* Front & Section Projections */}
          {renderFrontView()}
          {renderSectionView()}

          {/* Technical Notes Strip */}
          <text x="30" y="392" fontFamily="monospace" fontSize="10.5" fill="#334155">
            Catatan Manufaktur: {dims.note} · Toleransi Umum ISO 2768-mK · Semua dimensi dalam milimeter (mm)
          </text>

          {/* MST Watermark inside Blueprint */}
          <image
            href={`${import.meta.env.BASE_URL}assets/aistudio/Logo_MST_pastinempel_a9ae50c6.webp`}
            x="725"
            y="340"
            width="145"
            height="58"
            opacity="0.45"
          />

          {/* Formal Title Block (Kop Gambar Part) */}
          <line x1="14" y1="412" x2="886" y2="412" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="460" y1="412" x2="460" y2="546" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="680" y1="412" x2="680" y2="546" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="460" y1="478" x2="886" y2="478" stroke="#0f172a" strokeWidth="1.2" />

          {/* Title Left */}
          <text x="30" y="438" fontFamily="monospace" fontSize="10" fill="#64748b">
            NAMA KOMPONEN (ITEM #{part.no} · {part.code})
          </text>
          <text x="30" y="464" fontFamily="sans-serif" fontSize="17" fontWeight="700" fill="#0f172a">
            {part.nameId}
          </text>
          <text x="30" y="486" fontFamily="monospace" fontSize="11.5" fill="#475569">
            {part.nameEn}
          </text>
          <text x="30" y="518" fontFamily="sans-serif" fontSize="11" fill="#334155">
            {part.specNote.slice(0, 74)}
            {part.specNote.length > 74 ? '…' : ''}
          </text>

          {/* Title Center */}
          <text x="476" y="434" fontFamily="monospace" fontSize="9.5" fill="#64748b">
            MATERIAL
          </text>
          <text x="476" y="458" fontFamily="monospace" fontSize="13" fontWeight="700" fill="#0f172a">
            {part.material}
          </text>
          <text x="476" y="502" fontFamily="monospace" fontSize="9.5" fill="#64748b">
            KELAS BORE / PROFIL
          </text>
          <text x="476" y="526" fontFamily="monospace" fontSize="13" fontWeight="700" fill="#b45309">
            {boreSpec.dnLabel} · {lobeType === '3lobes' ? '3-Lobe' : 'Bi-Lobe'}
          </text>

          {/* Title Right */}
          <text x="696" y="434" fontFamily="monospace" fontSize="9.5" fill="#64748b">
            QTY / UNIT
          </text>
          <text x="696" y="458" fontFamily="monospace" fontSize="14" fontWeight="700" fill="#0f172a">
            {part.qty} pcs
          </text>
          <text x="696" y="502" fontFamily="monospace" fontSize="9.5" fill="#64748b">
            GRUP RAKITAN
          </text>
          <text x="696" y="526" fontFamily="monospace" fontSize="12" fontWeight="700" fill="#0f172a">
            {part.group}
          </text>
        </svg>
      </div>
    </div>
  );
}
