import type { RefObject } from 'react';
import {
  MODEL_DIMENSION_CATALOG,
  type BlowerModelCode,
  type DimLetter,
} from '../data/dimensionalCatalog';
import type { LobeType } from '../data/blowerPhysics';

export type DimLabelMode = 'letters' | 'both' | 'values';

interface DimensionalSheetSvgProps {
  svgRef: RefObject<SVGSVGElement | null>;
  modelCode: BlowerModelCode;
  lobeType: LobeType;
  labelMode: DimLabelMode;
  selectedDim: DimLetter | null;
  onSelectDim: (dim: DimLetter | null) => void;
}

export function DimensionalSheetSvg({
  svgRef,
  modelCode,
  lobeType,
  labelMode,
  selectedDim,
  onSelectDim,
}: DimensionalSheetSvgProps) {
  const model = MODEL_DIMENSION_CATALOG[modelCode];

  const fmt = (letter: DimLetter, suffix = '') => {
    const val = model.values[letter];
    if (labelMode === 'letters') return `${letter}${suffix}`;
    if (labelMode === 'values') return val;
    return `${letter}=${val}`;
  };

  const dimStroke = (letter: DimLetter) =>
    selectedDim === letter ? '#d97706' : '#0f172a';
  const dimTextColor = (letter: DimLetter) =>
    selectedDim === letter ? '#b45309' : '#0f172a';
  const dimWeight = (letter: DimLetter) =>
    selectedDim === letter ? '700' : '600';

  const DimText = ({
    letter,
    x,
    y,
    suffix = '',
    anchor = 'middle',
    rotate,
    bgWidth,
  }: {
    letter: DimLetter;
    x: number;
    y: number;
    suffix?: string;
    anchor?: 'start' | 'middle' | 'end';
    rotate?: number;
    bgWidth?: number;
  }) => {
    const text = fmt(letter, suffix);
    const w = bgWidth ?? Math.max(18, text.length * 7.2 + 6);
    const bx = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    return (
      <g
        className="cursor-pointer"
        transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
        onClick={() => onSelectDim(selectedDim === letter ? null : letter)}
      >
        <rect
          x={bx}
          y={y - 10}
          width={w}
          height="13"
          rx="2"
          fill={selectedDim === letter ? '#fef3c7' : '#ffffff'}
        />
        <text
          x={x}
          y={y}
          textAnchor={anchor}
          fontFamily="monospace"
          fontSize="11"
          fontWeight={dimWeight(letter)}
          fill={dimTextColor(letter)}
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1400 710"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto block select-none bg-white"
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelectDim(null);
      }}
    >
      <defs>
        <pattern
          id="shaftHatch"
          width="6"
          height="6"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#64748b" strokeWidth="0.9" />
        </pattern>
        <marker
          id="catDimArrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="#0f172a" />
        </marker>
        <marker
          id="catLeaderArrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto"
        >
          <path d="M 0 1.5 L 9.5 5 L 0 8.5 z" fill="#0f172a" />
        </marker>
      </defs>

      <rect
        x="0"
        y="0"
        width="1400"
        height="710"
        fill="#ffffff"
        onClick={() => onSelectDim(null)}
      />

      {/* Top Caption Line */}
      <text
        x="22"
        y="22"
        fontFamily="monospace"
        fontSize="11"
        fontWeight="700"
        fill="#0f172a"
      >
        KATALOG DIMENSI BARE-SHAFT &amp; UNIT SKID ({model.model} · {model.boreLabel} · {lobeType === '3lobes' ? '3-LOBE' : 'BI-LOBE'} · {model.flangeStd})
      </text>

      {/* =================================================================== */}
      {/* 1. TOP-LEFT: HORIZONTAL-FLOW BARE-SHAFT BLOWER (SIDE VIEW)          */}
      {/* =================================================================== */}
      <g id="cat-horiz-side">
        {/* Centerline */}
        <line
          x1="14"
          y1="170"
          x2="386"
          y2="170"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />

        {/* Drive Shaft + Keyway (Left) */}
        <rect
          x="22"
          y="163"
          width="42"
          height="14"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="24"
          y="165"
          width="32"
          height="4"
          fill="#cbd5e1"
          stroke="#0f172a"
          strokeWidth="0.85"
        />

        {/* DE End Cover (Left Housing Shoulder) */}
        <rect
          x="64"
          y="124"
          width="24"
          height="92"
          rx="4"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="88"
          y="96"
          width="32"
          height="148"
          rx="6"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.4"
        />

        {/* Eyebolts on top */}
        <circle cx="108" cy="87" r="5" fill="none" stroke="#0f172a" strokeWidth="1.3" />
        <circle cx="268" cy="87" r="5" fill="none" stroke="#0f172a" strokeWidth="1.3" />

        {/* Main Ribbed Casing Barrel */}
        <rect
          x="120"
          y="94"
          width="160"
          height="152"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {/* Cooling Ribs */}
        {[134, 150, 166, 182, 198, 214, 230, 246, 262].map((rx) => (
          <line
            key={rx}
            x1={rx}
            y1="94"
            x2={rx}
            y2="246"
            stroke="#0f172a"
            strokeWidth="1.15"
          />
        ))}

        {/* Mounting Feet */}
        <rect
          x="128"
          y="246"
          width="24"
          height="14"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="228"
          y="246"
          width="24"
          height="14"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <line x1="118" y1="260" x2="262" y2="260" stroke="#0f172a" strokeWidth="1.4" />

        {/* Center Side Port Flange (Horizontal Flow) */}
        <circle
          cx="190"
          cy="170"
          r="52"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        <circle
          cx="190"
          cy="170"
          r="41"
          fill="none"
          stroke="#0f172a"
          strokeWidth="0.75"
          strokeDasharray="3 2"
        />
        <circle
          cx="190"
          cy="170"
          r="26"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.35"
        />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={190 + Math.cos(a) * 41}
              cy={170 + Math.sin(a) * 41}
              r="2.4"
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth="1.1"
            />
          );
        })}

        {/* NDE Finned Timing Gear Cover / Oil Tank (Right) */}
        <path
          d="M 280 96 L 352 108 Q 368 112 368 134 L 368 206 Q 368 228 352 232 L 280 244 Z"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {[120, 145, 170, 195, 220].map((ry) => (
          <line
            key={ry}
            x1="286"
            y1={ry}
            x2="362"
            y2={ry}
            stroke="#0f172a"
            strokeWidth="0.85"
          />
        ))}
        {/* Oil Sight Glass + Drain Plug */}
        <circle cx="305" cy="222" r="5" fill="#fef3c7" stroke="#0f172a" strokeWidth="1.1" />
        <rect x="336" y="220" width="8" height="8" fill="#0f172a" />

        {/* OIL GLASS Callout */}
        <line
          x1="312"
          y1="276"
          x2="306"
          y2="229"
          stroke="#0f172a"
          strokeWidth="1.0"
          markerEnd="url(#catLeaderArrow)"
        />
        <text x="315" y="286" fontFamily="monospace" fontSize="10.5" fontWeight="700" fill="#0f172a">
          OIL GLASS
        </text>

        {/* Dimensions: D (Top Overall), H (Shaft Overhang), G (Foot Span) */}
        <line x1="22" y1="163" x2="22" y2="42" stroke="#334155" strokeWidth="0.7" />
        <line x1="368" y1="115" x2="368" y2="42" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="26"
          y1="50"
          x2="364"
          y2="50"
          stroke={dimStroke('D')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="D" x={195} y={53} />

        {/* H Dimension (Shaft overhang) */}
        <line x1="22" y1="177" x2="22" y2="230" stroke="#334155" strokeWidth="0.7" />
        <line x1="64" y1="216" x2="64" y2="230" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="26"
          y1="222"
          x2="60"
          y2="222"
          stroke={dimStroke('H')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="H" x={43} y={235} />

        {/* G Dimension (Foot Bolt Span) */}
        <line x1="140" y1="260" x2="140" y2="305" stroke="#334155" strokeWidth="0.7" />
        <line x1="240" y1="260" x2="240" y2="305" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="144"
          y1="296"
          x2="236"
          y2="296"
          stroke={dimStroke('G')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="G" x={190} y={299} />
      </g>

      {/* =================================================================== */}
      {/* 2. TOP-CENTER: HORIZONTAL-FLOW BARE-SHAFT BLOWER (END VIEW)         */}
      {/* =================================================================== */}
      <g id="cat-horiz-end">
        {/* Centerlines */}
        <line
          x1="548"
          y1="72"
          x2="548"
          y2="275"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />
        <line
          x1="468"
          y1="170"
          x2="626"
          y2="170"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />

        {/* Flow arrows (Horizontal) */}
        <line
          x1="472"
          y1="170"
          x2="446"
          y2="170"
          stroke="#0f172a"
          strokeWidth="1.15"
          markerEnd="url(#catLeaderArrow)"
        />
        <line
          x1="646"
          y1="170"
          x2="618"
          y2="170"
          stroke="#0f172a"
          strokeWidth="1.15"
          markerEnd="url(#catLeaderArrow)"
        />

        {/* Left & Right Side Flanges */}
        <rect
          x="472"
          y="134"
          width="14"
          height="72"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="610"
          y="134"
          width="14"
          height="72"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />

        {/* Vertical Oval Ribbed Body */}
        <rect
          x="486"
          y="94"
          width="124"
          height="152"
          rx="48"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {/* Vertical Ribs */}
        {[508, 522, 536, 560, 574, 588].map((rx) => (
          <line
            key={rx}
            x1={rx}
            y1="100"
            x2={rx}
            y2="240"
            stroke="#0f172a"
            strokeWidth="0.9"
          />
        ))}
        {/* Top Mounting Boss */}
        <rect
          x="528"
          y="88"
          width="40"
          height="8"
          fill="#e2e8f0"
          stroke="#0f172a"
          strokeWidth="1.1"
        />

        {/* Bearing Cover + Input Shaft End Circle (lower center offset) */}
        <circle
          cx="548"
          cy="192"
          r="26"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <circle
          cx="548"
          cy="192"
          r="11"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />

        {/* Mounting Feet */}
        <path
          d="M 498 240 L 498 256 L 478 256 L 478 260 L 618 260 L 618 256 L 598 256 L 598 240 Z"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />

        {/* Dimensions: A (Top width), B (Total Height), F (Shaft Height), R (Foot/Port Offset), E & C (Foot width), S (Bolt hole) */}
        <line x1="472" y1="134" x2="472" y2="42" stroke="#334155" strokeWidth="0.7" />
        <line x1="624" y1="134" x2="624" y2="42" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="476"
          y1="50"
          x2="620"
          y2="50"
          stroke={dimStroke('A')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="A" x={548} y={53} />

        {/* B (Overall Height) */}
        <line x1="568" y1="88" x2="698" y2="88" stroke="#334155" strokeWidth="0.7" />
        <line x1="618" y1="260" x2="698" y2="260" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="690"
          y1="92"
          x2="690"
          y2="256"
          stroke={dimStroke('B')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="B" x={690} y={176} />

        {/* F (Shaft Height) */}
        <line x1="560" y1="170" x2="664" y2="170" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="656"
          y1="174"
          x2="656"
          y2="256"
          stroke={dimStroke('F')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="F" x={656} y={218} />

        {/* R (Lower center height on left) */}
        <line x1="410" y1="192" x2="537" y2="192" stroke="#334155" strokeWidth="0.7" />
        <line x1="410" y1="260" x2="478" y2="260" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="418"
          y1="196"
          x2="418"
          y2="256"
          stroke={dimStroke('R')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="R" x={418} y={230} />

        {/* S (Anchor Bolt callout left & right) */}
        <line
          x1="468"
          y1="242"
          x2="486"
          y2="256"
          stroke={dimStroke('S')}
          strokeWidth="0.95"
          markerEnd="url(#catLeaderArrow)"
        />
        <DimText letter="S" x={456} y={244} />

        {/* E & C (Foot Bolt Span & Overall Foot Width) */}
        <line x1="490" y1="260" x2="490" y2="294" stroke="#334155" strokeWidth="0.7" />
        <line x1="606" y1="260" x2="606" y2="294" stroke="#334155" strokeWidth="0.7" />
        <line x1="478" y1="260" x2="478" y2="315" stroke="#334155" strokeWidth="0.7" />
        <line x1="618" y1="260" x2="618" y2="315" stroke="#334155" strokeWidth="0.7" />

        <line
          x1="494"
          y1="286"
          x2="602"
          y2="286"
          stroke={dimStroke('E')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="E" x={548} y={289} />

        <line
          x1="482"
          y1="306"
          x2="614"
          y2="306"
          stroke={dimStroke('C')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="C" x={548} y={309} />
      </g>

      {/* =================================================================== */}
      {/* 3. TOP-RIGHT: FULL PACKAGED SKID ELEVATION (HORIZONTAL INTAKE &     */}
      {/*    UNDER-SKID DISCHARGE SILENCER + BELT DRIVE + RELIEF VALVE)       */}
      {/* =================================================================== */}
      <g id="cat-skid-package-side">
        {/* Horizontal Intake Silencer (Top horizontal drum + square intake filter on right) */}
        <rect
          x="772"
          y="30"
          width="284"
          height="42"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        {/* Vertical riser neck from blower to horizontal intake silencer */}
        <rect
          x="795"
          y="72"
          width="26"
          height="32"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        {/* Support bracket from skid right edge up to intake silencer */}
        <line x1="1080" y1="72" x2="1080" y2="215" stroke="#0f172a" strokeWidth="1.35" />
        {/* Intake Filter Box (Right end of upper silencer) */}
        <rect
          x="1056"
          y="22"
          width="54"
          height="58"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <rect
          x="1064"
          y="30"
          width="38"
          height="42"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.0"
        />
        {[1072, 1080, 1088, 1096].map((fx) => (
          <line key={fx} x1={fx} y1="30" x2={fx} y2="72" stroke="#475569" strokeWidth="0.7" />
        ))}
        {[38, 46, 54, 62].map((fy) => (
          <line key={fy} x1="1064" y1={fy} x2="1102" y2={fy} stroke="#475569" strokeWidth="0.7" />
        ))}
        {/* Intake airflow ticks */}
        <line x1="1072" y1="12" x2="1072" y2="22" stroke="#0f172a" strokeWidth="1.1" />
        <line x1="1094" y1="12" x2="1094" y2="22" stroke="#0f172a" strokeWidth="1.1" />

        {/* Bare-Shaft Blower (Left on Skid) */}
        <rect
          x="768"
          y="108"
          width="74"
          height="78"
          rx="18"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <circle cx="805" cy="147" r="24" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.2" />
        <circle cx="805" cy="147" r="14" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />
        <rect x="782" y="186" width="46" height="28" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />

        {/* Electric Motor (Center-Right on Skid) */}
        <rect
          x="930"
          y="114"
          width="88"
          height="76"
          rx="6"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <rect x="954" y="102" width="40" height="12" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.1" />
        <rect x="938" y="190" width="72" height="24" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
        <circle cx="974" cy="152" r="14" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.15" />

        {/* V-Belt Drive & Pulley Guard Envelope linking Blower to Motor */}
        <polygon
          points="805,127 974,136 974,168 805,167"
          fill="rgba(226,232,240,0.65)"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        <circle cx="805" cy="147" r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />
        <circle cx="974" cy="152" r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="1.1" />

        {/* Structural Skid Base Frame */}
        <rect
          x="742"
          y="214"
          width="348"
          height="20"
          fill="#e2e8f0"
          stroke="#0f172a"
          strokeWidth="1.45"
        />
        <line x1="742" y1="220" x2="1090" y2="220" stroke="#0f172a" strokeWidth="0.8" />

        {/* Long Horizontal Discharge Silencer Underneath Skid Frame */}
        <rect
          x="764"
          y="234"
          width="284"
          height="52"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.45"
        />
        <line x1="772" y1="234" x2="772" y2="286" stroke="#0f172a" strokeWidth="0.85" />
        <line x1="1040" y1="234" x2="1040" y2="286" stroke="#0f172a" strokeWidth="0.85" />
        {/* Under-skid support saddles */}
        <rect x="752" y="234" width="12" height="58" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.1" />
        <rect x="1048" y="234" width="12" height="58" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.1" />

        {/* Discharge Outlet Pipe + Vertical Safety Valve + Tee + Flexible Joint (Right) */}
        <rect
          x="1060"
          y="249"
          width="110"
          height="22"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        {/* Safety Relief Valve mounted vertically */}
        <rect x="1094" y="220" width="14" height="29" fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.15" />
        <rect x="1092" y="182" width="18" height="38" fill="#ffffff" stroke="#0f172a" strokeWidth="1.25" />
        <rect x="1088" y="176" width="26" height="6" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.1" />
        {/* Flexible Joint & Outlet Pipe Cutaway */}
        <rect
          x="1138"
          y="236"
          width="32"
          height="48"
          rx="4"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.35"
        />
        <path
          d="M 1170 250 L 1228 250 L 1224 256 L 1230 262 L 1225 270 L 1170 270 Z"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
      </g>

      {/* =================================================================== */}
      {/* 4. TOP-RIGHT CORNER DETAIL: SHAFT & KEYWAY SECTION (J h9, K, L m6)  */}
      {/* =================================================================== */}
      <g id="cat-shaft-keyway">
        {/* Crosshair */}
        <line
          x1="1256"
          y1="108"
          x2="1364"
          y2="108"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="8 3 2 3"
        />
        <line
          x1="1310"
          y1="56"
          x2="1310"
          y2="152"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="8 3 2 3"
        />

        {/* Shaft Circle + Keyway Slot */}
        <circle
          cx="1310"
          cy="108"
          r="25"
          fill="url(#shaftHatch)"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        <rect
          x="1303"
          y="78"
          width="14"
          height="12"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.3"
        />

        {/* J h9 (Keyway width at top) */}
        <line x1="1303" y1="78" x2="1303" y2="54" stroke="#334155" strokeWidth="0.7" />
        <line x1="1317" y1="78" x2="1317" y2="54" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="1282"
          y1="60"
          x2="1300"
          y2="60"
          stroke={dimStroke('J')}
          strokeWidth="1.0"
          markerEnd="url(#catDimArrow)"
        />
        <line
          x1="1338"
          y1="60"
          x2="1320"
          y2="60"
          stroke={dimStroke('J')}
          strokeWidth="1.0"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="J" suffix=" h9" x={1310} y={48} bgWidth={42} />

        {/* K (Shaft Diameter on right) */}
        <line x1="1317" y1="78" x2="1370" y2="78" stroke="#334155" strokeWidth="0.7" />
        <line x1="1310" y1="133" x2="1370" y2="133" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="1362"
          y1="82"
          x2="1362"
          y2="129"
          stroke={dimStroke('K')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="K" x={1376} y={110} />

        {/* L m6 (Diameter / Bottom Width) */}
        <line x1="1285" y1="108" x2="1285" y2="162" stroke="#334155" strokeWidth="0.7" />
        <line x1="1335" y1="108" x2="1335" y2="162" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="1289"
          y1="154"
          x2="1331"
          y2="154"
          stroke={dimStroke('L')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="L" suffix=" m6" x={1310} y={170} bgWidth={44} />
      </g>

      {/* =================================================================== */}
      {/* 5. BOTTOM-LEFT: VERTICAL-FLOW BARE-SHAFT BLOWER (SIDE VIEW)         */}
      {/* =================================================================== */}
      <g id="cat-vert-side">
        {/* Centerline */}
        <line
          x1="36"
          y1="478"
          x2="392"
          y2="478"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />

        {/* Drive Shaft + Keyway (Left) */}
        <rect
          x="46"
          y="471"
          width="42"
          height="14"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="48"
          y="473"
          width="32"
          height="4"
          fill="#cbd5e1"
          stroke="#0f172a"
          strokeWidth="0.85"
        />

        {/* DE Bearing Housing (Left) */}
        <rect
          x="88"
          y="444"
          width="24"
          height="68"
          rx="4"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="112"
          y="420"
          width="34"
          height="116"
          rx="5"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.4"
        />

        {/* Main Ribbed Barrel + Top & Bottom Flanges */}
        <rect
          x="184"
          y="404"
          width="68"
          height="14"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="146"
          y="418"
          width="156"
          height="120"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {[164, 182, 200, 218, 236, 254, 272, 290].map((rx) => (
          <line
            key={rx}
            x1={rx}
            y1="418"
            x2={rx}
            y2="538"
            stroke="#0f172a"
            strokeWidth="1.05"
          />
        ))}
        {/* Eyebolts */}
        <circle cx="144" cy="409" r="5" fill="none" stroke="#0f172a" strokeWidth="1.2" />
        <circle cx="294" cy="409" r="5" fill="none" stroke="#0f172a" strokeWidth="1.2" />

        {/* Tapered Finned Gear Cover (Right) */}
        <path
          d="M 302 422 L 372 442 Q 382 446 382 458 L 382 498 Q 382 510 372 514 L 302 534 Z"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.45"
        />
        {[448, 463, 478, 493, 508].map((ry) => (
          <line
            key={ry}
            x1="308"
            y1={ry}
            x2="376"
            y2={ry}
            stroke="#0f172a"
            strokeWidth="0.85"
          />
        ))}

        {/* Bottom Mounting Feet */}
        <rect
          x="154"
          y="538"
          width="28"
          height="14"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="266"
          y="538"
          width="28"
          height="14"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <line x1="148" y1="552" x2="300" y2="552" stroke="#0f172a" strokeWidth="1.4" />

        {/* Dimensions: A (Overall Length), V & W (Foot Spans) */}
        <line x1="46" y1="471" x2="46" y2="372" stroke="#334155" strokeWidth="0.7" />
        <line x1="382" y1="448" x2="382" y2="372" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="50"
          y1="380"
          x2="378"
          y2="380"
          stroke={dimStroke('A')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="A" x={214} y={383} />

        {/* V & W Bottom Dimensions */}
        <line x1="168" y1="552" x2="168" y2="592" stroke="#334155" strokeWidth="0.7" />
        <line x1="280" y1="552" x2="280" y2="592" stroke="#334155" strokeWidth="0.7" />
        <line x1="154" y1="552" x2="154" y2="615" stroke="#334155" strokeWidth="0.7" />
        <line x1="294" y1="552" x2="294" y2="615" stroke="#334155" strokeWidth="0.7" />

        <line
          x1="172"
          y1="584"
          x2="276"
          y2="584"
          stroke={dimStroke('V')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="V" x={224} y={587} />

        <line
          x1="158"
          y1="607"
          x2="290"
          y2="607"
          stroke={dimStroke('W')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="W" x={224} y={610} />
      </g>

      {/* =================================================================== */}
      {/* 6. BOTTOM-CENTER: VERTICAL-FLOW BARE-SHAFT BLOWER (END VIEW)        */}
      {/* =================================================================== */}
      <g id="cat-vert-end">
        {/* Vertical & Horizontal Centerlines */}
        <line
          x1="628"
          y1="382"
          x2="628"
          y2="565"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />
        <line
          x1="534"
          y1="478"
          x2="720"
          y2="478"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />

        {/* Flow arrows (Top down & Bottom down) */}
        <line
          x1="628"
          y1="376"
          x2="628"
          y2="402"
          stroke="#0f172a"
          strokeWidth="1.15"
          markerEnd="url(#catLeaderArrow)"
        />
        <line
          x1="628"
          y1="548"
          x2="628"
          y2="574"
          stroke="#0f172a"
          strokeWidth="1.15"
          markerEnd="url(#catLeaderArrow)"
        />

        {/* Top Inlet Flange & Bottom Discharge Flange */}
        <rect
          x="592"
          y="404"
          width="72"
          height="14"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <rect
          x="592"
          y="538"
          width="72"
          height="14"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />

        {/* Horizontal Oval Ribbed Casing */}
        <rect
          x="552"
          y="418"
          width="152"
          height="120"
          rx="48"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {[438, 452, 466, 490, 504, 518].map((ry) => (
          <line
            key={ry}
            x1="558"
            y1={ry}
            x2="698"
            y2={ry}
            stroke="#0f172a"
            strokeWidth="0.9"
          />
        ))}

        {/* Offset Drive Shaft Circle (+X to the right of centerline) */}
        <circle
          cx="656"
          cy="478"
          r="24"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        <circle
          cx="656"
          cy="478"
          r="11"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />

        {/* Bottom Mounting Feet */}
        <path
          d="M 558 532 L 558 548 L 538 548 L 538 552 L 718 552 L 718 548 L 698 548 L 698 532 Z"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.3"
        />

        {/* X (Shaft Offset at top) */}
        <line x1="656" y1="454" x2="656" y2="352" stroke="#334155" strokeWidth="0.7" />
        <line x1="628" y1="382" x2="628" y2="352" stroke="#334155" strokeWidth="0.7" />
        <line
          x1="604"
          y1="360"
          x2="624"
          y2="360"
          stroke={dimStroke('X')}
          strokeWidth="1.0"
          markerEnd="url(#catDimArrow)"
        />
        <line
          x1="680"
          y1="360"
          x2="660"
          y2="360"
          stroke={dimStroke('X')}
          strokeWidth="1.0"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="X" x={642} y={352} />

        {/* E (Upper & Lower halves) & D (Total Height) on Right */}
        <line x1="664" y1="404" x2="778" y2="404" stroke="#334155" strokeWidth="0.7" />
        <line x1="720" y1="478" x2="752" y2="478" stroke="#334155" strokeWidth="0.7" />
        <line x1="718" y1="552" x2="778" y2="552" stroke="#334155" strokeWidth="0.7" />

        <line
          x1="744"
          y1="408"
          x2="744"
          y2="474"
          stroke={dimStroke('E')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="E" x={744} y={445} />

        <line
          x1="744"
          y1="482"
          x2="744"
          y2="548"
          stroke={dimStroke('E')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="E" x={744} y={518} />

        <line
          x1="770"
          y1="408"
          x2="770"
          y2="548"
          stroke={dimStroke('D')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="D" x={770} y={482} />

        {/* K & L Foot Callouts on Left */}
        <line
          x1="528"
          y1="526"
          x2="548"
          y2="547"
          stroke={dimStroke('K')}
          strokeWidth="0.95"
          markerEnd="url(#catLeaderArrow)"
        />
        <DimText letter="K" x={516} y={528} />
        <DimText letter="L" x={516} y={554} />

        {/* S, T, U Bottom Widths */}
        <line x1="558" y1="552" x2="558" y2="594" stroke="#334155" strokeWidth="0.7" />
        <line x1="698" y1="552" x2="698" y2="594" stroke="#334155" strokeWidth="0.7" />
        <line x1="548" y1="552" x2="548" y2="616" stroke="#334155" strokeWidth="0.7" />
        <line x1="708" y1="552" x2="708" y2="616" stroke="#334155" strokeWidth="0.7" />
        <line x1="538" y1="552" x2="538" y2="638" stroke="#334155" strokeWidth="0.7" />
        <line x1="718" y1="552" x2="718" y2="638" stroke="#334155" strokeWidth="0.7" />

        <line
          x1="562"
          y1="586"
          x2="694"
          y2="586"
          stroke={dimStroke('S')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="S" x={628} y={589} />

        <line
          x1="552"
          y1="608"
          x2="704"
          y2="608"
          stroke={dimStroke('T')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="T" x={628} y={611} />

        <line
          x1="542"
          y1="630"
          x2="714"
          y2="630"
          stroke={dimStroke('U')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="U" x={628} y={633} />
      </g>

      {/* =================================================================== */}
      {/* 7. BOTTOM-RIGHT-CENTER: FULL SKID PACKAGE END VIEW                  */}
      {/*    (Top Intake Silencer Circle, Blower + Belt Cover, Under Silencer)*/}
      {/* =================================================================== */}
      <g id="cat-skid-package-end">
        {/* Vertical Axis */}
        <line
          x1="974"
          y1="334"
          x2="974"
          y2="682"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="10 3 2 3"
        />

        {/* Top Horizontal Intake Silencer End-On Circle */}
        <circle
          cx="974"
          cy="382"
          r="28"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <line x1="940" y1="382" x2="1008" y2="382" stroke="#475569" strokeWidth="0.7" />
        {/* Riser neck connecting to blower */}
        <rect
          x="960"
          y="410"
          width="28"
          height="32"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.25"
        />

        {/* Bare-Shaft Blower in End Elevation */}
        <rect
          x="924"
          y="442"
          width="100"
          height="66"
          rx="16"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.45"
        />
        {/* Left tapered finned gear cover */}
        <path
          d="M 924 448 L 882 460 L 882 490 L 924 502 Z"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
        {/* Center end housing */}
        <circle cx="974" cy="475" r="21" fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="872" y1="475" x2="1080" y2="475" stroke="#475569" strokeWidth="0.65" strokeDasharray="8 3 2 3" />

        {/* Belt Guard Box on Right Side */}
        <rect
          x="1044"
          y="436"
          width="32"
          height="104"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.35"
        />
        <rect
          x="1024"
          y="466"
          width="20"
          height="18"
          fill="#e2e8f0"
          stroke="#0f172a"
          strokeWidth="1.1"
        />

        {/* Skid Base Channels */}
        <rect
          x="906"
          y="534"
          width="136"
          height="14"
          fill="#e2e8f0"
          stroke="#0f172a"
          strokeWidth="1.35"
        />
        <rect
          x="906"
          y="548"
          width="10"
          height="140"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.15"
        />
        <rect
          x="1032"
          y="548"
          width="10"
          height="140"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.15"
        />

        {/* Under-Skid Discharge Silencer End-On Circle */}
        <circle
          cx="974"
          cy="622"
          r="28"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <line x1="860" y1="622" x2="1020" y2="622" stroke="#475569" strokeWidth="0.7" />
      </g>

      {/* =================================================================== */}
      {/* 8. BOTTOM-RIGHT CORNER DETAIL: FLANGE BOLT PATTERN (M, N, O, P)     */}
      {/* =================================================================== */}
      <g id="cat-flange-detail">
        <line
          x1="1248"
          y1="478"
          x2="1368"
          y2="478"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="8 3 2 3"
        />
        <line
          x1="1308"
          y1="418"
          x2="1308"
          y2="538"
          stroke="#475569"
          strokeWidth="0.65"
          strokeDasharray="8 3 2 3"
        />

        {/* Flange OD (P) */}
        <circle
          cx="1308"
          cy="478"
          r="46"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {/* Pitch Circle Diameter PCD (O) */}
        <circle
          cx="1308"
          cy="478"
          r="35"
          fill="none"
          stroke="#334155"
          strokeWidth="0.9"
          strokeDasharray="5 2 1.5 2"
        />
        {/* Bore ID (M) */}
        <circle
          cx="1308"
          cy="478"
          r="22"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        {/* 8 Bolt Holes (N) */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          return (
            <circle
              key={i}
              cx={1308 + Math.cos(a) * 35}
              cy={478 + Math.sin(a) * 35}
              r="3.2"
              fill="#ffffff"
              stroke="#0f172a"
              strokeWidth="1.15"
            />
          );
        })}

        {/* N Bolt Hole Callout */}
        <line
          x1="1352"
          y1="422"
          x2="1334"
          y2="449"
          stroke={dimStroke('N')}
          strokeWidth="0.95"
          markerEnd="url(#catLeaderArrow)"
        />
        <DimText letter="N" x={1358} y={422} />

        {/* M Inner Bore Diagonal Arrow */}
        <line
          x1="1293"
          y1="490"
          x2="1323"
          y2="466"
          stroke={dimStroke('M')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="M" x={1308} y={482} bgWidth={22} />

        {/* O (PCD) & P (Flange OD) Bottom Dimensions */}
        <line x1="1273" y1="478" x2="1273" y2="556" stroke="#334155" strokeWidth="0.7" />
        <line x1="1343" y1="478" x2="1343" y2="556" stroke="#334155" strokeWidth="0.7" />
        <line x1="1262" y1="478" x2="1262" y2="578" stroke="#334155" strokeWidth="0.7" />
        <line x1="1354" y1="478" x2="1354" y2="578" stroke="#334155" strokeWidth="0.7" />

        <line
          x1="1277"
          y1="548"
          x2="1339"
          y2="548"
          stroke={dimStroke('O')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="O" x={1308} y={551} />

        <line
          x1="1266"
          y1="570"
          x2="1350"
          y2="570"
          stroke={dimStroke('P')}
          strokeWidth="1.0"
          markerStart="url(#catDimArrow)"
          markerEnd="url(#catDimArrow)"
        />
        <DimText letter="P" x={1308} y={573} />
      </g>
    </svg>
  );
}
