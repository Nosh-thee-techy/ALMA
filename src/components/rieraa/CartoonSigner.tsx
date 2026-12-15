/**
 * One illustrated cartoon signer — same character, waist-up.
 * Arms and hands change per WLASL gloss. Not photoreal, not OpenPose.
 */
import type { ReactNode } from "react";

type HandShape = "open" | "flat" | "point" | "fist" | "w" | "y" | "v";
type Mouth = "rest" | "speak" | "concern" | "smile";

type Limb = {
  s: [number, number];
  e: [number, number];
  w: [number, number];
  rot: number;
  hand: HandShape;
};

type PoseRig = {
  l: Limb;
  r: Limb;
  headTilt: number;
  brow: number;
  mouth: Mouth;
};

const SKIN = "#c17a4a";
const SKIN_SH = "#a86238";
const HAIR = "#1b130e";
const SHIRT = "#2a6a73";
const SHIRT_SH = "#1d5158";
const SCARF = "#ead7b8";
const LINE = "#2c2118";
const GOLD = "#d4a24a";

const REST_L: Limb = { s: [78, 162], e: [68, 204], w: [62, 242], rot: 18, hand: "open" };
const REST_R: Limb = { s: [162, 162], e: [172, 204], w: [178, 242], rot: -18, hand: "open" };

const POSES: Record<string, PoseRig> = {
  rest: { l: REST_L, r: REST_R, headTilt: 0, brow: 0, mouth: "smile" },
  water: {
    l: REST_L,
    r: { s: [162, 160], e: [160, 136], w: [146, 124], rot: -12, hand: "w" },
    headTilt: 6,
    brow: 0.35,
    mouth: "speak",
  },
  rain: {
    l: { s: [78, 160], e: [64, 118], w: [56, 78], rot: 180, hand: "open" },
    r: { s: [162, 160], e: [176, 118], w: [184, 78], rot: 180, hand: "open" },
    headTilt: 0,
    brow: 0.25,
    mouth: "speak",
  },
  flood: {
    l: { s: [78, 162], e: [44, 168], w: [14, 172], rot: 95, hand: "flat" },
    r: { s: [162, 162], e: [196, 168], w: [226, 172], rot: -95, hand: "flat" },
    headTilt: 0,
    brow: 0.55,
    mouth: "concern",
  },
  river: {
    l: REST_L,
    r: { s: [162, 160], e: [188, 148], w: [216, 142], rot: 80, hand: "flat" },
    headTilt: -4,
    brow: 0.2,
    mouth: "speak",
  },
  help: {
    l: { s: [78, 162], e: [98, 178], w: [114, 192], rot: -85, hand: "flat" },
    r: { s: [162, 162], e: [142, 172], w: [120, 182], rot: 8, hand: "fist" },
    headTilt: 0,
    brow: 0.3,
    mouth: "concern",
  },
  hurt: {
    l: { s: [78, 162], e: [102, 176], w: [114, 168], rot: 78, hand: "point" },
    r: { s: [162, 162], e: [138, 176], w: [126, 168], rot: -78, hand: "point" },
    headTilt: 0,
    brow: 0.5,
    mouth: "concern",
  },
  now: {
    l: { s: [78, 162], e: [66, 188], w: [52, 204], rot: 170, hand: "y" },
    r: { s: [162, 162], e: [174, 188], w: [188, 204], rot: -170, hand: "y" },
    headTilt: 0,
    brow: 0.2,
    mouth: "speak",
  },
  point: {
    l: REST_L,
    r: { s: [162, 160], e: [192, 152], w: [222, 142], rot: 72, hand: "point" },
    headTilt: -6,
    brow: 0.15,
    mouth: "speak",
  },
  go: {
    l: REST_L,
    r: { s: [162, 160], e: [196, 148], w: [226, 136], rot: 68, hand: "point" },
    headTilt: -8,
    brow: 0.1,
    mouth: "speak",
  },
  high: {
    l: REST_L,
    r: { s: [162, 158], e: [176, 108], w: [184, 58], rot: 8, hand: "point" },
    headTilt: -10,
    brow: 0.2,
    mouth: "speak",
  },
  stay: {
    l: { s: [78, 162], e: [86, 188], w: [80, 210], rot: 180, hand: "flat" },
    r: { s: [162, 162], e: [154, 188], w: [160, 210], rot: 180, hand: "flat" },
    headTilt: 0,
    brow: 0,
    mouth: "rest",
  },
  home: {
    l: REST_L,
    r: { s: [162, 160], e: [152, 128], w: [144, 102], rot: -28, hand: "flat" },
    headTilt: 6,
    brow: 0,
    mouth: "smile",
  },
  paper: {
    l: { s: [78, 162], e: [102, 182], w: [114, 190], rot: 18, hand: "flat" },
    r: { s: [162, 162], e: [138, 182], w: [126, 190], rot: -18, hand: "flat" },
    headTilt: 0,
    brow: 0,
    mouth: "rest",
  },
  after: {
    l: { s: [78, 162], e: [102, 186], w: [120, 194], rot: 12, hand: "flat" },
    r: { s: [162, 162], e: [146, 172], w: [128, 176], rot: -22, hand: "flat" },
    headTilt: 0,
    brow: 0,
    mouth: "smile",
  },
  dry: {
    l: REST_L,
    r: { s: [162, 160], e: [158, 122], w: [136, 108], rot: -42, hand: "point" },
    headTilt: 4,
    brow: 0.2,
    mouth: "speak",
  },
  where: {
    l: { s: [78, 160], e: [52, 146], w: [32, 128], rot: -100, hand: "open" },
    r: { s: [162, 160], e: [188, 146], w: [208, 128], rot: 100, hand: "open" },
    headTilt: 8,
    brow: 0.4,
    mouth: "speak",
  },
  watch: {
    l: REST_L,
    r: { s: [162, 160], e: [152, 122], w: [140, 96], rot: -18, hand: "v" },
    headTilt: -4,
    brow: 0.15,
    mouth: "rest",
  },
  need: {
    l: REST_L,
    r: { s: [162, 162], e: [154, 186], w: [146, 210], rot: 175, hand: "point" },
    headTilt: 0,
    brow: 0.35,
    mouth: "concern",
  },
  no: {
    l: REST_L,
    r: { s: [162, 160], e: [178, 150], w: [158, 140], rot: -12, hand: "flat" },
    headTilt: 12,
    brow: 0.4,
    mouth: "concern",
  },
  safe: {
    l: { s: [78, 162], e: [102, 172], w: [114, 162], rot: 28, hand: "flat" },
    r: { s: [162, 162], e: [138, 172], w: [126, 162], rot: -28, hand: "flat" },
    headTilt: 0,
    brow: 0,
    mouth: "smile",
  },
  speak: {
    l: REST_L,
    r: { s: [162, 160], e: [176, 138], w: [168, 116], rot: -18, hand: "open" },
    headTilt: 3,
    brow: 0,
    mouth: "speak",
  },
  listen: {
    l: REST_L,
    r: { s: [162, 160], e: [178, 122], w: [156, 96], rot: 24, hand: "open" },
    headTilt: -8,
    brow: 0.2,
    mouth: "rest",
  },
};

const ALIAS: Record<string, keyof typeof POSES> = {
  rest: "rest",
  home: "home",
  normal: "rest",
  after: "after",
  paper: "paper",
  seed: "rest",
  prepare: "rest",
  field: "rest",
  goods: "rest",
  recover: "after",
  dam: "water",
  radar: "watch",
  pay: "paper",
  hall: "home",
  full: "rest",
  government: "rest",
  unknown: "rest",
  wait: "stay",
  stay: "stay",
  safe: "safe",
  help: "help",
  hurt: "hurt",
  need: "need",
  no: "no",
  shelter: "home",
  water: "water",
  rain: "rain",
  flood: "flood",
  rise: "flood",
  river: "river",
  dry: "dry",
  fodder: "water",
  now: "now",
  watch: "watch",
  where: "where",
  dial: "now",
  prove: "paper",
  soon: "now",
  next: "now",
  point: "point",
  go: "go",
  move: "go",
  high: "high",
  "high-ground": "high",
  flag: "point",
  animals: "go",
  cross: "point",
  speak: "speak",
  listen: "listen",
};

function rigFor(name: string): PoseRig {
  const key = ALIAS[name] || "rest";
  return POSES[key] || POSES.rest;
}

function CartoonHand({
  shape,
  x,
  y,
  rotate,
  flip,
}: {
  shape: HandShape;
  x: number;
  y: number;
  rotate: number;
  flip?: boolean;
}) {
  const palm = (
    <ellipse cx="0" cy="7" rx="8.5" ry="10.5" fill={SKIN} stroke={LINE} strokeWidth="1.7" />
  );
  const finger = (cx: number, cy: number, rx: number, ry: number, rot = 0) => (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      transform={`rotate(${rot} ${cx} ${cy})`}
      fill={SKIN}
      stroke={LINE}
      strokeWidth="1.5"
    />
  );
  const thumb = (side: number) => (
    <ellipse
      cx={side * 9}
      cy="6"
      rx="4.2"
      ry="6.2"
      transform={`rotate(${side * -35} ${side * 9} 6)`}
      fill={SKIN}
      stroke={LINE}
      strokeWidth="1.5"
    />
  );

  let digits: ReactNode = null;
  if (shape === "open") {
    digits = (
      <>
        {finger(-7.5, -6, 3.1, 8, -18)}
        {finger(-2.4, -9, 3.2, 9.2, -4)}
        {finger(2.6, -9, 3.2, 9, 6)}
        {finger(7.4, -6, 3, 7.6, 18)}
        {thumb(-1)}
      </>
    );
  } else if (shape === "flat") {
    digits = (
      <>
        {finger(-6, -7, 3.2, 8.4, -6)}
        {finger(-2, -9, 3.3, 9.4, 0)}
        {finger(2.2, -9, 3.3, 9.2, 4)}
        {finger(6.2, -7, 3.1, 8, 8)}
        {thumb(-1)}
      </>
    );
  } else if (shape === "point") {
    digits = (
      <>
        {finger(0, -12, 3.3, 10.5, 0)}
        <ellipse cx="-5" cy="4" rx="3.4" ry="5" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
        <ellipse cx="5" cy="4" rx="3.4" ry="5" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
        {thumb(-1)}
      </>
    );
  } else if (shape === "fist") {
    digits = (
      <>
        <rect x="-8" y="-2" width="16" height="10" rx="4" fill={SKIN} stroke={LINE} strokeWidth="1.6" />
        {thumb(-1)}
      </>
    );
  } else if (shape === "w") {
    digits = (
      <>
        {finger(-6.2, -13, 2.8, 11.2, -16)}
        {finger(0, -15, 2.9, 12.2, 0)}
        {finger(6.2, -13, 2.8, 11, 16)}
        <ellipse cx="-8" cy="8" rx="3" ry="4" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
        <ellipse cx="8" cy="8" rx="3" ry="4" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
      </>
    );
  } else if (shape === "y") {
    digits = (
      <>
        {finger(-8, -2, 3.2, 8.2, -48)}
        {finger(8, -2, 3.2, 8.2, 48)}
        <ellipse cx="-2" cy="4" rx="3.2" ry="4.6" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
        <ellipse cx="3" cy="4" rx="3.2" ry="4.6" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
      </>
    );
  } else {
    digits = (
      <>
        {finger(-3.4, -11, 3.2, 10, -8)}
        {finger(3.4, -11, 3.2, 10, 8)}
        <ellipse cx="-6" cy="5" rx="3.2" ry="4.6" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
        <ellipse cx="6" cy="5" rx="3.2" ry="4.6" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
      </>
    );
  }

  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${flip ? -1 : 1} 1)`}>
      {digits}
      {palm}
    </g>
  );
}

function Arm({ limb, flip }: { limb: Limb; flip?: boolean }) {
  const [sx, sy] = limb.s;
  const [ex, ey] = limb.e;
  const [wx, wy] = limb.w;
  const sleeveX = ex + (wx - ex) * 0.28;
  const sleeveY = ey + (wy - ey) * 0.28;
  const skinX = ex + (wx - ex) * 0.08;
  const skinY = ey + (wy - ey) * 0.08;
  return (
    <g>
      <path
        d={`M ${sx} ${sy} L ${ex} ${ey} L ${sleeveX} ${sleeveY}`}
        fill="none"
        stroke={SHIRT_SH}
        strokeWidth="24"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${sx} ${sy} L ${ex} ${ey} L ${sleeveX} ${sleeveY}`}
        fill="none"
        stroke={SHIRT}
        strokeWidth="20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${skinX} ${skinY} L ${wx} ${wy}`}
        fill="none"
        stroke={SKIN_SH}
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d={`M ${skinX} ${skinY} L ${wx} ${wy}`}
        fill="none"
        stroke={SKIN}
        strokeWidth="13.5"
        strokeLinecap="round"
      />
      <CartoonHand shape={limb.hand} x={wx} y={wy} rotate={limb.rot} flip={flip} />
    </g>
  );
}

function MouthShape({ kind }: { kind: Mouth }) {
  if (kind === "speak") {
    return <ellipse cx="120" cy="112" rx="6.5" ry="4.2" fill="#6b2e2e" stroke={LINE} strokeWidth="1.2" />;
  }
  if (kind === "concern") {
    return (
      <path
        d="M 110 114 Q 120 110 130 114"
        fill="none"
        stroke={LINE}
        strokeWidth="2"
        strokeLinecap="round"
      />
    );
  }
  if (kind === "smile") {
    return (
      <path
        d="M 108 110 Q 120 120 132 110"
        fill="none"
        stroke={LINE}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    );
  }
  return (
    <path d="M 112 112 Q 120 114 128 112" fill="none" stroke={LINE} strokeWidth="1.8" strokeLinecap="round" />
  );
}

export function CartoonSigner({
  pose = "rest",
  scene = "dark",
}: {
  pose?: string;
  scene?: "dark" | "light";
}) {
  const rig = rigFor(pose);
  const light = scene === "light";
  return (
    <svg
      viewBox="0 0 240 300"
      className="h-full w-full"
      role="img"
      aria-hidden
      preserveAspectRatio="xMidYMin meet"
    >
      <rect width="240" height="300" fill={light ? "#e8f4ee" : "#1a1612"} />
      <ellipse
        cx="120"
        cy="210"
        rx="78"
        ry="22"
        fill={light ? "#c5ddd2" : "#0e0c0a"}
        opacity={light ? 0.7 : 0.45}
      />

      <path
        d="M 78 158 C 74 210 82 268 92 300 L 148 300 C 158 268 166 210 162 158 Z"
        fill={SHIRT_SH}
      />
      <path
        d="M 82 156 C 80 208 88 262 98 300 L 142 300 C 154 262 160 208 158 156 Z"
        fill={SHIRT}
      />
      <ellipse cx="82" cy="160" rx="18" ry="13" fill={SHIRT} />
      <ellipse cx="158" cy="160" rx="18" ry="13" fill={SHIRT} />
      <path d="M 108 156 L 100 300 L 112 300 L 118 168 Z" fill="#246068" opacity="0.45" />
      <path d="M 92 156 L 120 172 L 148 156 L 142 164 L 120 178 L 98 164 Z" fill={SHIRT_SH} />

      <path
        d="M 118 148 C 96 168 88 210 94 248 C 108 220 118 200 128 188 C 142 210 150 236 154 256 C 158 220 150 172 128 150 Z"
        fill={SCARF}
        stroke={LINE}
        strokeWidth="1.4"
      />
      <path
        d="M 104 156 C 116 164 128 164 138 156 C 132 176 122 186 120 188 C 116 184 108 172 104 156 Z"
        fill="#f3e6cc"
        stroke={LINE}
        strokeWidth="1.2"
      />

      <path d="M 108 148 C 114 168 118 176 120 186 C 122 176 126 168 132 148 Z" fill={SKIN} />
      <path
        d="M 108 148 C 114 168 118 176 120 186 C 122 176 126 168 132 148 Z"
        fill="none"
        stroke={LINE}
        strokeWidth="1.5"
      />

      <g transform={`rotate(${rig.headTilt} 120 92)`}>
        <ellipse cx="82" cy="94" rx="7" ry="10" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
        <ellipse cx="158" cy="94" rx="7" ry="10" fill={SKIN} stroke={LINE} strokeWidth="1.5" />
        <circle cx="80" cy="104" r="3.4" fill="none" stroke={GOLD} strokeWidth="1.8" />
        <circle cx="160" cy="104" r="3.4" fill="none" stroke={GOLD} strokeWidth="1.8" />

        <ellipse cx="120" cy="92" rx="36" ry="40" fill={SKIN} stroke={LINE} strokeWidth="1.8" />
        <path
          d="M 88 88 Q 86 54 120 50 Q 154 54 152 88 Q 140 70 120 68 Q 100 70 88 88 Z"
          fill={HAIR}
        />
        <circle cx="102" cy="56" r="6.5" fill={HAIR} />
        <circle cx="120" cy="52" r="7.5" fill={HAIR} />
        <circle cx="138" cy="56" r="6.5" fill={HAIR} />
        <circle cx="112" cy="54" r="5.5" fill={HAIR} />
        <circle cx="128" cy="54" r="5.5" fill={HAIR} />
        <ellipse cx="90" cy="72" rx="10" ry="14" fill={HAIR} />
        <ellipse cx="150" cy="72" rx="10" ry="14" fill={HAIR} />

        <path
          d={`M 100 ${82 - rig.brow * 4} Q 108 ${78 - rig.brow * 6} 116 ${82 - rig.brow * 2}`}
          fill="none"
          stroke={LINE}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d={`M 124 ${82 - rig.brow * 2} Q 132 ${78 - rig.brow * 6} 140 ${82 - rig.brow * 4}`}
          fill="none"
          stroke={LINE}
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        <ellipse cx="108" cy="92" rx="5.6" ry="6.4" fill={HAIR} />
        <ellipse cx="132" cy="92" rx="5.6" ry="6.4" fill={HAIR} />
        <circle cx="110" cy="90" r="1.7" fill="#f6eadc" />
        <circle cx="134" cy="90" r="1.7" fill="#f6eadc" />

        <path d="M 120 96 Q 122 104 118 106" fill="none" stroke={SKIN_SH} strokeWidth="2" strokeLinecap="round" />
        <MouthShape kind={rig.mouth} />
      </g>

      <Arm limb={rig.l} flip />
      <Arm limb={rig.r} />
    </svg>
  );
}
