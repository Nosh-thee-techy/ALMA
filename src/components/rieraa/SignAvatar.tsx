/**
 * Full-body concept signer. Joints are keyed illustrations, not neural ASL.
 * Motion exists to sell a live-avatar demo; reduced-motion freezes on pose 0.
 */
import { useEffect, useMemo, useState } from "react";
import { SignOpenPose } from "@/components/rieraa/SignOpenPose";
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
  lShoulder: 14,
  lElbow: 10,
  rShoulder: -14,
  rElbow: -10,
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

const EASE = "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)";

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
    return <ellipse cx={x} cy={y} rx={8} ry={9} fill="#c47a4a" />;
  }
  if (kind === "point") {
    return (
      <g>
        <ellipse cx={x} cy={y} rx={7} ry={8} fill="#c47a4a" />
        <rect x={x - 1.6 * dir} y={y - 20} width={3.2} height={16} rx={1.6} fill="#c47a4a" />
      </g>
    );
  }
  if (kind === "flat") {
    return (
      <g transform={`rotate(${flip ? -18 : 18} ${x} ${y})`}>
        <rect x={x - 6} y={y - 5} width={18} height={10} rx={5} fill="#c47a4a" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={x} cy={y} rx={7} ry={8} fill="#c47a4a" />
      {[-7, -2.4, 2.4, 7].map((dx, i) => (
        <rect
          key={i}
          x={x + dx * dir - 1.3}
          y={y - 17}
          width={2.6}
          height={12}
          rx={1.3}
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
  size?: "full" | "inline" | "stage" | "pane" | "sos" | "page";
  className?: string;
}) {
  const sequence = useMemo(() => {
    const keys = tokenPoses(gloss, pose);
    return keys.length ? keys : ["rest", "watch", "now"];
  }, [gloss, pose]);
  const [idx, setIdx] = useState(0);
  const photoreal =
    size === "stage" || size === "full" || size === "pane" || size === "sos" || size === "page";
  const key = sequence[idx % sequence.length] || "rest";
  const joints = { ...mergePose(key), ...(poseMap?.[key] || {}) };
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = 520;

  useEffect(() => {
    setIdx(0);
    if (reduced || sequence.length <= 1) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % sequence.length), tick);
    return () => window.clearInterval(t);
  }, [sequence, reduced, tick]);

  if (photoreal) {
    const poseSize = size === "sos" || size === "pane" ? size : "page";
    return <SignOpenPose gloss={gloss} pose={pose} size={poseSize} className={className} />;
  }

  const mouthPath =
    joints.mouth === "smile"
      ? "M98 102 Q110 114 122 102"
      : joints.mouth === "concern"
        ? "M100 106 Q110 100 120 106"
        : joints.mouth === "speak"
          ? "M102 100 Q110 112 118 100"
          : "M100 104 Q110 106 120 104";

  const svgClass = size === "inline" ? "h-28 w-24" : "h-64 w-52";

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox="0 0 220 400"
        className={svgClass}
        role="img"
        aria-hidden
      >
        <defs>
          <radialGradient id="sign-floor" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7ec8c4" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#7ec8c4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="384" rx="78" ry="14" fill="url(#sign-floor)" />
        {/* shoes */}
        <ellipse cx="92" cy="372" rx="16" ry="7" fill="#1a1410" />
        <ellipse cx="128" cy="372" rx="16" ry="7" fill="#1a1410" />
        {/* legs */}
        <rect x="82" y="248" width="20" height="122" rx="10" fill="#241c16" />
        <rect x="118" y="248" width="20" height="122" rx="10" fill="#241c16" />
        {/* hips / skirt of shirt */}
        <path
          d="M72 232 C72 248 86 258 110 258 C134 258 148 248 148 232 L148 248 C148 262 134 272 110 272 C86 272 72 262 72 248 Z"
          fill="#1e4f56"
        />
        {/* torso */}
        <path
          d="M74 132 C74 114 88 106 110 106 C132 106 146 114 146 132 L152 236 C152 248 136 256 110 256 C84 256 68 248 68 236 Z"
          fill="#2a6a73"
        />
        <path d="M96 106 L110 132 L124 106" fill="#163d43" />
        {/* neck */}
        <rect x="100" y="96" width="20" height="18" rx="6" fill="#c47a4a" />
        {/* head */}
        <g
          style={{ transition: EASE }}
          transform={`rotate(${joints.headTilt} 110 78)`}
        >
          <ellipse cx="110" cy="62" rx="34" ry="32" fill="#2c1e18" />
          <ellipse cx="110" cy="72" rx="28" ry="30" fill="#c47a4a" />
          <ellipse cx="94" cy="70" rx="6" ry="7" fill="#3a2a22" opacity="0.28" />
          <ellipse cx="126" cy="70" rx="6" ry="7" fill="#3a2a22" opacity="0.28" />
          <ellipse cx="100" cy="76" rx="3.8" ry="4.2" fill="#1a120e" />
          <ellipse cx="120" cy="76" rx="3.8" ry="4.2" fill="#1a120e" />
          <circle cx="101.2" cy="75" r="1.1" fill="#f4e8dc" />
          <circle cx="121.2" cy="75" r="1.1" fill="#f4e8dc" />
          <path
            d={`M94 ${70 - joints.brow * 3} Q100 68 106 ${70 - joints.brow * 3}`}
            stroke="#2a1c16"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={`M114 ${70 - joints.brow * 3} Q120 68 126 ${70 - joints.brow * 3}`}
            stroke="#2a1c16"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M108 84 Q110 90 112 84" stroke="#8a5a3a" strokeWidth="1.5" fill="none" />
          <path d={mouthPath} stroke="#6b3a32" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
        {/* left arm */}
        <g
          style={{ transition: EASE }}
          transform={`rotate(${joints.lShoulder} 84 132)`}
        >
          <rect x="70" y="126" width="16" height="58" rx="8" fill="#c47a4a" />
          <g
            style={{ transition: EASE }}
            transform={`rotate(${joints.lElbow} 78 182)`}
          >
            <rect x="70" y="176" width="15" height="52" rx="7.5" fill="#c47a4a" />
            <Hand x={78} y={232} kind={joints.lHand} flip />
          </g>
        </g>
        {/* right arm */}
        <g
          style={{ transition: EASE }}
          transform={`rotate(${joints.rShoulder} 136 132)`}
        >
          <rect x="134" y="126" width="16" height="58" rx="8" fill="#c47a4a" />
          <g
            style={{ transition: EASE }}
            transform={`rotate(${joints.rElbow} 142 182)`}
          >
            <rect x="135" y="176" width="15" height="52" rx="7.5" fill="#c47a4a" />
            <Hand x={142} y={232} kind={joints.rHand} />
          </g>
        </g>
      </svg>
      <p className="sr-only">Concept signer playing illustrated poses. Not a live interpreter.</p>
    </div>
  );
}
