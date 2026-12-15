import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type Joints = {
  lShoulder: number;
  lElbow: number;
  rShoulder: number;
  rElbow: number;
  headTilt: number;
  brow: number;
  mouth: "rest" | "speak" | "concern" | "smile";
  lHand: "open" | "flat" | "point" | "fist";
  rHand: "open" | "flat" | "point" | "fist";
};

const REST: Joints = {
  lShoulder: 18,
  lElbow: 12,
  rShoulder: -18,
  rElbow: -12,
  headTilt: 0,
  brow: 0,
  mouth: "rest",
  lHand: "open",
  rHand: "open",
};

const POSES: Record<string, Partial<Joints>> = {
  rest: REST,
  help: { lShoulder: -55, lElbow: 20, rShoulder: 55, rElbow: -20, mouth: "concern", lHand: "open", rHand: "open" },
  now: { rShoulder: 40, rElbow: -55, rHand: "point", mouth: "speak", brow: 0.4 },
  stay: { lShoulder: 8, rShoulder: -8, lHand: "flat", rHand: "flat", mouth: "rest" },
  safe: { lShoulder: -20, rShoulder: 20, lHand: "flat", rHand: "flat", mouth: "smile" },
  water: { rShoulder: 70, rElbow: 35, rHand: "flat", mouth: "speak" },
  river: { rShoulder: 70, rElbow: 35, rHand: "flat" },
  rise: { lShoulder: -70, rShoulder: 70, lElbow: -10, rElbow: 10, mouth: "concern" },
  "high-ground": { rShoulder: 95, rElbow: -25, rHand: "point", headTilt: -8 },
  high: { rShoulder: 95, rElbow: -25, rHand: "point", headTilt: -8 },
  move: { rShoulder: 80, rElbow: 10, rHand: "point", lShoulder: 25 },
  flood: { lShoulder: -80, rShoulder: 80, mouth: "concern", brow: 0.6 },
  no: { rShoulder: 20, rElbow: -40, rHand: "flat", headTilt: 10, mouth: "concern" },
  cross: { lShoulder: -40, rShoulder: 40, lHand: "point", rHand: "point" },
  prepare: { lShoulder: -30, rShoulder: 45, rHand: "fist", mouth: "speak" },
  watch: { rShoulder: 55, rElbow: -70, rHand: "point", headTilt: -4 },
  dial: { rShoulder: 30, rElbow: -80, rHand: "fist", headTilt: 6 },
  shelter: { lShoulder: -15, rShoulder: 50, rHand: "flat", lHand: "flat" },
  paper: { lShoulder: -25, lElbow: 40, lHand: "flat", rShoulder: 20 },
  field: { rShoulder: 60, rElbow: 20, rHand: "open", headTilt: 6 },
  home: { lShoulder: -10, rShoulder: 10, mouth: "smile" },
  rain: { lShoulder: -50, rShoulder: 50, lHand: "open", rHand: "open", brow: 0.3 },
  dry: { rShoulder: 15, rHand: "flat", mouth: "rest" },
  fodder: { lShoulder: -40, lElbow: 30, lHand: "flat" },
  seed: { rShoulder: 35, rElbow: -20, rHand: "fist" },
  animals: { lShoulder: 20, rShoulder: 75, rHand: "point" },
  goods: { lShoulder: -45, rShoulder: 45, lHand: "fist", rHand: "fist" },
  soon: { rShoulder: 40, rHand: "point", mouth: "speak" },
  normal: { ...REST, mouth: "smile" },
  unknown: { rShoulder: 25, rElbow: -30, rHand: "open", headTilt: 8, mouth: "concern" },
  recover: { lShoulder: -25, rShoulder: 35, lHand: "flat", rHand: "open", mouth: "speak" },
  prove: { lShoulder: -20, lHand: "flat", rShoulder: 30, rHand: "point", mouth: "speak" },
  dam: { lShoulder: -10, rShoulder: 50, lHand: "flat", rHand: "flat" },
  radar: { rShoulder: 70, rElbow: -40, rHand: "open", headTilt: -6 },
  pay: { rShoulder: 20, rHand: "flat", lHand: "fist", mouth: "concern" },
  flag: { rShoulder: 85, rElbow: -15, rHand: "fist", mouth: "speak" },
  hall: { lShoulder: -20, rShoulder: 20, lHand: "flat", rHand: "flat" },
  next: { rShoulder: 55, rHand: "point", mouth: "speak" },
  full: { lShoulder: -15, rShoulder: 15, lHand: "flat", rHand: "flat", mouth: "concern" },
  go: { rShoulder: 75, rElbow: 5, rHand: "point" },
  need: { rShoulder: 35, rHand: "fist", mouth: "concern" },
  wait: { lShoulder: 5, rShoulder: 5, lHand: "flat", rHand: "flat" },
  after: { rShoulder: 45, rHand: "point", headTilt: 4 },
  government: { rShoulder: 50, rElbow: -25, rHand: "fist", mouth: "speak" },
  where: { rShoulder: 45, rElbow: -50, rHand: "open", headTilt: 10, mouth: "speak" },
};

function tokenPoses(gloss: string, pose?: string[]): string[] {
  if (pose && pose.length) return pose;
  const tokens = gloss
    .toUpperCase()
    .replace(/[.—,]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  return tokens.map((t) => t.toLowerCase()).filter((t) => t in POSES);
}

function mergePose(name: string): Joints {
  return { ...REST, ...POSES[name] };
}

function Hand({
  x,
  y,
  kind,
  flip,
}: {
  x: number;
  y: number;
  kind: Joints["lHand"];
  flip?: boolean;
}) {
  const dir = flip ? -1 : 1;
  if (kind === "fist") {
    return <ellipse cx={x} cy={y} rx={7} ry={8} fill="#c47a4a" />;
  }
  if (kind === "point") {
    return (
      <g>
        <ellipse cx={x} cy={y} rx={6} ry={7} fill="#c47a4a" />
        <rect x={x - 1.5 * dir} y={y - 18} width={3} height={14} rx={1.5} fill="#c47a4a" />
      </g>
    );
  }
  if (kind === "flat") {
    return (
      <g transform={`rotate(${flip ? -20 : 20} ${x} ${y})`}>
        <rect x={x - 5} y={y - 4} width={16} height={9} rx={4} fill="#c47a4a" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={x} cy={y} rx={6.5} ry={7.5} fill="#c47a4a" />
      {[ -6, -2, 2, 6 ].map((dx, i) => (
        <rect
          key={i}
          x={x + dx * dir - 1.2}
          y={y - 16}
          width={2.4}
          height={11}
          rx={1.2}
          fill="#c47a4a"
        />
      ))}
    </g>
  );
}

export function SignAvatar({
  gloss,
  pose,
  poseMap,
  size = "full",
  className,
}: {
  gloss: string;
  pose?: string[];
  poseMap?: Record<string, Partial<Joints> | undefined>;
  size?: "full" | "inline";
  className?: string;
}) {
  const sequence = useMemo(() => {
    const keys = tokenPoses(gloss, pose);
    return keys.length ? keys : ["rest"];
  }, [gloss, pose]);
  const [idx, setIdx] = useState(0);
  const key = sequence[idx % sequence.length] || "rest";
  const joints = { ...mergePose(key), ...(poseMap?.[key] || {}) };
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    setIdx(0);
    if (reduced || sequence.length <= 1) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % sequence.length), 900);
    return () => window.clearInterval(t);
  }, [sequence, reduced]);

  const mouthPath =
    joints.mouth === "smile"
      ? "M88 86 Q100 96 112 86"
      : joints.mouth === "concern"
        ? "M90 90 Q100 86 110 90"
        : joints.mouth === "speak"
          ? "M94 86 Q100 94 106 86"
          : "M90 88 Q100 90 110 88";

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox="0 0 200 280"
        className={size === "inline" ? "h-28 w-24" : "h-56 w-44"}
        role="img"
        aria-hidden
      >
        <ellipse cx="100" cy="268" rx="52" ry="8" fill="currentColor" opacity="0.15" />
        {/* legs */}
        <rect x="78" y="188" width="16" height="62" rx="8" fill="#2c241c" />
        <rect x="106" y="188" width="16" height="62" rx="8" fill="#2c241c" />
        {/* torso / shirt */}
        <path
          d="M68 118 C68 102 80 96 100 96 C120 96 132 102 132 118 L138 188 C138 198 128 206 100 206 C72 206 62 198 62 188 Z"
          fill="#2a6a73"
        />
        <path d="M88 96 L100 118 L112 96" fill="#1e4f56" />
        {/* neck */}
        <rect x="92" y="88" width="16" height="14" rx="4" fill="#c47a4a" />
        {/* head */}
        <g transform={`rotate(${joints.headTilt} 100 70)`}>
          <ellipse cx="100" cy="58" rx="28" ry="26" fill="#3a2a22" />
          <ellipse cx="100" cy="64" rx="24" ry="26" fill="#c47a4a" />
          <ellipse cx="86" cy="62" rx="5" ry="6" fill="#3a2a22" opacity="0.25" />
          <ellipse cx="114" cy="62" rx="5" ry="6" fill="#3a2a22" opacity="0.25" />
          <ellipse cx="91" cy="68" rx="3.2" ry="3.6" fill="#1a120e" />
          <ellipse cx="109" cy="68" rx="3.2" ry="3.6" fill="#1a120e" />
          <circle cx="92" cy="67" r="1" fill="#f4e8dc" />
          <circle cx="110" cy="67" r="1" fill="#f4e8dc" />
          <path
            d={`M86 ${64 - joints.brow * 3} Q91 62 96 ${64 - joints.brow * 3}`}
            stroke="#2a1c16"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={`M104 ${64 - joints.brow * 3} Q109 62 114 ${64 - joints.brow * 3}`}
            stroke="#2a1c16"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M98 74 Q100 78 102 74" stroke="#8a5a3a" strokeWidth="1.4" fill="none" />
          <path d={mouthPath} stroke="#6b3a32" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
        {/* left arm */}
        <g transform={`rotate(${joints.lShoulder} 78 118)`}>
          <rect x="66" y="114" width="14" height="46" rx="7" fill="#c47a4a" />
          <g transform={`rotate(${joints.lElbow} 73 158)`}>
            <rect x="66" y="154" width="13" height="40" rx="6.5" fill="#c47a4a" />
            <Hand x={73} y={198} kind={joints.lHand} flip />
          </g>
        </g>
        {/* right arm */}
        <g transform={`rotate(${joints.rShoulder} 122 118)`}>
          <rect x="120" y="114" width="14" height="46" rx="7" fill="#c47a4a" />
          <g transform={`rotate(${joints.rElbow} 127 158)`}>
            <rect x="121" y="154" width="13" height="40" rx="6.5" fill="#c47a4a" />
            <Hand x={127} y={198} kind={joints.rHand} />
          </g>
        </g>
      </svg>
      <p className="sr-only">Illustrated signer playing keyed poses for: {gloss}</p>
    </div>
  );
}
