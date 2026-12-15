/**
 * How2Sign-style OpenPose BODY_25 signer.
 * Keyframes are catalog-authored in the How2Sign pose schema — not extracted
 * How2Sign video, not a certified interpreter, not neural ASL.
 */
import { useEffect, useMemo, useState } from "react";
import { useSignCatalog } from "@/lib/sign-catalog";
import fallbackKpts from "@/lib/sign-openpose-kpts.json";
import { cn } from "@/lib/utils";

type Kpt = [number, number, number];

const REST: Kpt[] = [
  [50, 20, 1],
  [50, 32, 1],
  [64, 38, 1],
  [70, 56, 1],
  [68, 74, 1],
  [36, 38, 1],
  [30, 56, 1],
  [32, 74, 1],
];

const BONES: { a: number; b: number; color: string }[] = [
  { a: 0, b: 1, color: "#ff3b30" },
  { a: 1, b: 2, color: "#ff9500" },
  { a: 2, b: 3, color: "#ffcc00" },
  { a: 3, b: 4, color: "#34c759" },
  { a: 1, b: 5, color: "#30d158" },
  { a: 5, b: 6, color: "#00c7be" },
  { a: 6, b: 7, color: "#64d2ff" },
  { a: 1, b: 8, color: "#007aff" },
  { a: 8, b: 9, color: "#5e5ce6" },
  { a: 9, b: 10, color: "#af52de" },
  { a: 10, b: 11, color: "#ff2d55" },
  { a: 8, b: 12, color: "#5856d6" },
  { a: 12, b: 13, color: "#bf5af2" },
  { a: 13, b: 14, color: "#ff375f" },
];

function asKpts(raw: unknown): Kpt[] | null {
  if (!Array.isArray(raw) || raw.length < 8) return null;
  const out: Kpt[] = [];
  for (const row of raw) {
    if (!Array.isArray(row) || row.length < 2) return null;
    out.push([Number(row[0]), Number(row[1]), Number(row[2] ?? 1)]);
  }
  return out;
}

function lerpKpts(a: Kpt[], b: Kpt[], t: number): Kpt[] {
  const n = Math.min(a.length, b.length);
  const out: Kpt[] = [];
  for (let i = 0; i < n; i++) {
    const p = a[i]!;
    const q = b[i]!;
    out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 1]);
  }
  return out;
}

function expandBody(upper: Kpt[]): Kpt[] {
  const nose = upper[0] || REST[0]!;
  const neck = upper[1] || REST[1]!;
  const rw = upper[4] || REST[4]!;
  const lw = upper[7] || REST[7]!;
  const sway = ((rw[0] + lw[0]) / 2 - 50) * 0.12;
  const midHip: Kpt = [neck[0] + sway * 0.2, neck[1] + 44, 1];
  const rHip: Kpt = [midHip[0] + 8, midHip[1] + 2, 1];
  const lHip: Kpt = [midHip[0] - 8, midHip[1] + 2, 1];
  const rKnee: Kpt = [rHip[0] + sway, rHip[1] + 28, 1];
  const lKnee: Kpt = [lHip[0] + sway, lHip[1] + 28, 1];
  const rAnkle: Kpt = [rKnee[0] + sway * 0.4, rKnee[1] + 26, 1];
  const lAnkle: Kpt = [lKnee[0] + sway * 0.4, lKnee[1] + 26, 1];
  const rEye: Kpt = [nose[0] + 4.2, nose[1] - 2.2, 1];
  const lEye: Kpt = [nose[0] - 4.2, nose[1] - 2.2, 1];
  return [
    ...upper.slice(0, 8),
    midHip,
    rHip,
    rKnee,
    rAnkle,
    lHip,
    lKnee,
    lAnkle,
    rEye,
    lEye,
  ];
}

function easeOut(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function tokenPoses(gloss: string, pose?: string[], known?: Set<string>): string[] {
  if (pose && pose.length) return pose;
  const tokens = gloss
    .toUpperCase()
    .replace(/[.—,]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => t.toLowerCase());
  const keys = tokens.filter((t) => known?.has(t));
  return keys.length ? keys : ["rest", "watch", "now"];
}

export function SignOpenPose({
  gloss,
  pose,
  size = "page",
  className,
}: {
  gloss: string;
  pose?: string[];
  size?: "page" | "pane" | "sos";
  className?: string;
}) {
  const { poseMap } = useSignCatalog();
  const frames = useMemo(() => {
    const map: Record<string, Kpt[]> = {};
    for (const [key, raw] of Object.entries(fallbackKpts as Record<string, unknown>)) {
      const kpts = asKpts(raw);
      if (kpts) map[key] = kpts;
    }
    for (const [key, entry] of Object.entries(poseMap)) {
      const kpts = asKpts(entry.frames?.[0]?.kpts);
      if (kpts) map[key] = kpts;
    }
    return map;
  }, [poseMap]);
  const known = useMemo(() => new Set(Object.keys(frames)), [frames]);
  const sequence = useMemo(
    () => tokenPoses(gloss, pose, known).filter((k) => frames[k]),
    [gloss, pose, known, frames],
  );
  const keys = useMemo(() => (sequence.length ? sequence : ["rest"]), [sequence]);
  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [kpts, setKpts] = useState<Kpt[]>(() => REST);

  useEffect(() => {
    const fromKey = keys[0] || "rest";
    setKpts(frames[fromKey] || REST);
    if (reduced || keys.length < 2) return;
    let i = 0;
    let start = performance.now();
    let raf = 0;
    const duration = size === "sos" ? 640 : 520;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const from = frames[keys[i]!] || REST;
      const to = frames[keys[(i + 1) % keys.length]!] || REST;
      setKpts(lerpKpts(from, to, easeOut(t)));
      if (t >= 1) {
        i = (i + 1) % keys.length;
        start = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frames, keys, reduced, size]);

  const body = expandBody(kpts);
  const nose = body[0]!;
  const neck = body[1]!;
  const rw = body[4]!;
  const lw = body[7]!;
  const midHip = body[8]!;
  const frame =
    size === "page"
      ? "absolute inset-0 overflow-hidden"
      : size === "sos"
        ? "relative h-64 w-full overflow-hidden"
        : "relative h-[9.75rem] w-[7.4rem] shrink-0 overflow-hidden rounded-lg";

  return (
    <div className={cn(frame, "bg-[#16351c]", className)}>
      <svg viewBox="0 0 100 148" className="h-full w-full" role="img" aria-hidden preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="sign-studio" cx="50%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#3fa85a" />
            <stop offset="70%" stopColor="#1d5a2e" />
            <stop offset="100%" stopColor="#0d2414" />
          </radialGradient>
          <filter id="sign-joint-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="0.9" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="100" height="148" fill="url(#sign-studio)" />
        <ellipse cx="50" cy="140" rx="28" ry="5" fill="#0a1a0e" opacity="0.55" />
        <path
          d={`M${neck[0]} ${neck[1]} L${body[2]![0]} ${body[2]![1]} L${midHip[0] + 8} ${midHip[1]} L${midHip[0] - 8} ${midHip[1]} L${body[5]![0]} ${body[5]![1]} Z`}
          fill="#0c1c10"
          opacity="0.45"
        />
        <circle cx={nose[0]} cy={nose[1]} r="7.2" fill="#0c1c10" opacity="0.5" />
        {BONES.map((bone) => {
          const a = body[bone.a];
          const b = body[bone.b];
          if (!a || !b) return null;
          return (
            <line
              key={`${bone.a}-${bone.b}`}
              x1={a[0]}
              y1={a[1]}
              x2={b[0]}
              y2={b[1]}
              stroke={bone.color}
              strokeWidth={size === "pane" ? 2.4 : 3.1}
              strokeLinecap="round"
              filter="url(#sign-joint-glow)"
            />
          );
        })}
        {body.map((p, i) => (
          <circle
            key={i}
            cx={p[0]}
            cy={p[1]}
            r={i === 0 ? 3.4 : i === 4 || i === 7 ? 2.8 : 2.1}
            fill={i === 0 ? "#ff3b30" : "#f4f7fb"}
            stroke="#0c1c10"
            strokeWidth="0.4"
          />
        ))}
        <circle cx={rw[0]} cy={rw[1]} r="4.4" fill="none" stroke="#34c759" strokeWidth="0.8" opacity="0.9" />
        <circle cx={lw[0]} cy={lw[1]} r="4.4" fill="none" stroke="#64d2ff" strokeWidth="0.8" opacity="0.9" />
      </svg>
      <p className="sr-only">How2Sign-style pose avatar. Not a live interpreter. Captions are the source of truth.</p>
    </div>
  );
}
