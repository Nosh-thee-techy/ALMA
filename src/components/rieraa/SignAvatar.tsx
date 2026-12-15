/**
 * Illustrated cartoon concept signer — catalog poses, not neural ASL.
 * Framed waist-up (head, shoulders, arms, chest). Not a live interpreter.
 */
import { useEffect, useMemo, useState } from "react";
import { CartoonSigner } from "@/components/rieraa/CartoonSigner";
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

const FRAME: Record<string, string> = {
  page: "absolute inset-0 overflow-hidden",
  full: "absolute inset-0 overflow-hidden",
  stage: "absolute inset-0 overflow-hidden",
  sos: "relative h-56 w-full overflow-hidden",
  pane: "relative h-[11.5rem] w-[8.6rem] shrink-0 overflow-hidden rounded-lg",
  inline: "relative h-28 w-24 overflow-hidden rounded-md",
  guide: "relative h-48 w-full overflow-hidden sm:h-56",
};

function tokenPoses(gloss: string, pose?: string[]): string[] {
  if (pose && pose.length) return pose;
  const tokens = gloss
    .toUpperCase()
    .replace(/[.—,?]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  return tokens.length ? tokens.map((t) => t.toLowerCase()) : ["rest"];
}

export function SignAvatar({
  gloss,
  pose,
  poseMap: _poseMap,
  size = "full",
  className,
  scene = "dark",
  paused = false,
  tickMs = 900,
  replay = 0,
}: {
  gloss: string;
  pose?: string[];
  poseMap?: Record<string, Partial<Joints> | undefined>;
  size?: "full" | "inline" | "stage" | "pane" | "sos" | "page" | "guide";
  className?: string;
  scene?: "dark" | "light";
  paused?: boolean;
  tickMs?: number;
  replay?: number;
}) {
  const sequence = useMemo(() => {
    const keys = tokenPoses(gloss, pose);
    return keys.length ? keys : ["rest"];
  }, [gloss, pose]);
  const [idx, setIdx] = useState(0);
  const key = sequence[idx % sequence.length] || "rest";
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    setIdx(0);
  }, [sequence, replay]);

  useEffect(() => {
    if (paused || reduced || sequence.length <= 1) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % sequence.length), tickMs);
    return () => window.clearInterval(t);
  }, [sequence, reduced, tickMs, paused]);

  return (
    <div
      className={cn(
        FRAME[size] || FRAME.full,
        scene === "light" ? "bg-[#e8f4ee]" : "bg-[#1a1612]",
        className,
      )}
    >
      <CartoonSigner pose={key} scene={scene} />
      <p className="sr-only">
        Cartoon concept signer. Not a live interpreter. Captions are the source of truth.
      </p>
    </div>
  );
}
