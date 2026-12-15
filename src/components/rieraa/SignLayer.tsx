/**
 * Concept Sign stage — How2Sign-style OpenPose avatar on the farmer phone,
 * stronger band on SOS, bottom sheet on the desk. Not How2Sign video,
 * not neural ASL, not a certified interpreter.
 */
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { SignAvatar } from "@/components/rieraa/SignAvatar";
import {
  demoScriptsFor,
  nextDemoScript,
  stageLabel,
  type SignDemoScript,
} from "@/lib/sign-demo-scripts";
import { useRieraa } from "@/lib/rieraa";
import { cn } from "@/lib/utils";

export type SignPhase = "alert" | "prep" | "sos" | "policy" | "recover" | "shelter" | "help";
export type SignVariant = "overlay" | "pane" | "sos";

export function SignLayer({
  visible,
  phase = "alert",
  compact = false,
  variant,
  onStage,
}: {
  tier?: string;
  visible: boolean;
  phase?: SignPhase;
  compact?: boolean;
  variant?: SignVariant;
  onStage?: (phase: "prep" | "recover") => void;
}) {
  const { setChannel } = useRieraa();
  const mode: SignVariant = variant || (compact ? "pane" : "overlay");
  const pool = useMemo(() => demoScriptsFor(phase), [phase]);
  const [script, setScript] = useState<SignDemoScript>(pool[0]!);
  const [mounted, setMounted] = useState(false);
  const label = stageLabel(phase);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    setScript(pool[0]!);
  }, [visible, pool]);

  useEffect(() => {
    if (!visible) return;
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const t = window.setInterval(() => {
      setScript((cur) => nextDemoScript(phase, cur.id));
    }, mode === "sos" ? 8000 : 10000);
    return () => window.clearInterval(t);
  }, [visible, phase, mode]);

  useEffect(() => {
    if (!visible || mode !== "overlay") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChannel("text");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, mode, setChannel]);

  if (!visible || !mounted) return null;

  const honesty =
    "Captions are the source of truth. How2Sign-style OpenPose avatar — not How2Sign video, not a certified interpreter. Seeking a Kenyan Sign partner.";

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      {onStage ? (
        <div className="flex gap-1" role="group" aria-label="Sign stage">
          <button
            type="button"
            className={cn(
              "min-h-10 rounded-full px-3 text-xs font-bold",
              phase === "prep" ? "bg-[#2a6a73] text-[#f3ead8]" : "bg-white/10 text-[#f3ead8]/80",
            )}
            aria-pressed={phase === "prep"}
            onClick={() => onStage("prep")}
          >
            Before
          </button>
          <button
            type="button"
            className={cn(
              "min-h-10 rounded-full px-3 text-xs font-bold",
              phase === "recover" ? "bg-[#2a6a73] text-[#f3ead8]" : "bg-white/10 text-[#f3ead8]/80",
            )}
            aria-pressed={phase === "recover"}
            onClick={() => onStage("recover")}
          >
            After
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setScript(nextDemoScript(phase, script.id))}
        className="min-h-10 rounded-full bg-[#2a6a73] px-3 text-xs font-bold text-[#f3ead8]"
      >
        Next phrase
      </button>
      {mode !== "sos" ? (
        <Link
          to="/sos"
          className="inline-flex min-h-10 items-center rounded-full bg-risk-severe px-3 text-xs font-bold text-risk-severe-foreground"
        >
          SOS
        </Link>
      ) : null}
    </div>
  );

  if (mode === "pane") {
    return (
      <aside
        className="relative h-full min-h-0 overflow-hidden bg-[#0c1214] text-[#f3ead8]"
        aria-label="Concept signing avatar"
      >
        <SignAvatar size="page" gloss={script.phrase} pose={script.pose} />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/25"
          aria-hidden
        />
        <div className="absolute inset-x-0 bottom-0 z-10 space-y-3 px-4 pb-4 pt-16">
          <p className="text-sm font-bold leading-snug">{script.phrase}</p>
          <div className="pointer-events-auto">{controls}</div>
          <p className="text-[10px] leading-relaxed text-[#f3ead8]/65">{honesty}</p>
        </div>
      </aside>
    );
  }

  if (mode === "sos") {
    return (
      <aside
        className="mb-6 overflow-hidden rounded-2xl border border-white/25 bg-black/35 text-white"
        aria-label="SOS concept signing avatar"
      >
        <SignAvatar size="sos" gloss={script.phrase} pose={script.pose} />
        <div className="space-y-3 px-4 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">SOS</p>
          <p className="text-xl font-bold leading-snug">{script.phrase}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setScript(nextDemoScript(phase, script.id))}
              className="min-h-11 rounded-full bg-white px-4 text-sm font-bold text-risk-severe"
            >
              Next phrase
            </button>
            <button
              type="button"
              className="min-h-11 rounded-full bg-white/15 px-4 text-sm font-bold text-white ring-1 ring-white/30"
              onClick={() => setChannel("text")}
            >
              Sign off
            </button>
          </div>
          <p className="text-xs leading-relaxed text-white/70">{honesty}</p>
        </div>
      </aside>
    );
  }

  const sheet = (
    <section
      className="fixed inset-x-0 bottom-0 z-[90] max-h-[46vh] overflow-hidden rounded-t-2xl bg-[#0c1214] text-[#f3ead8] shadow-[0_-16px_40px_rgba(0,0,0,0.45)] md:inset-x-auto md:bottom-5 md:right-5 md:w-[22.5rem] md:rounded-2xl"
      aria-label="Concept signing avatar"
      role="dialog"
    >
      <div className="flex items-start gap-3 p-3">
        <SignAvatar size="pane" gloss={script.phrase} pose={script.pose} />
        <div className="min-w-0 flex-1 space-y-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f3ead8]/70">{label}</p>
            <button
              type="button"
              className="min-h-9 rounded-full bg-white/10 px-3 text-xs font-bold text-[#f3ead8]"
              onClick={() => setChannel("text")}
            >
              Sign off
            </button>
          </div>
          <p className="text-sm font-bold leading-snug">{script.phrase}</p>
          {controls}
          <p className="text-[10px] leading-relaxed text-[#f3ead8]/60">{honesty}</p>
        </div>
      </div>
    </section>
  );

  return createPortal(sheet, document.body);
}

export function SignCaptionBar({ text, className }: { text: string; className?: string }) {
  return (
    <p
      className={cn(
        "rounded-xl bg-foreground px-4 py-3 text-center text-sm font-bold tracking-wide text-background",
        className,
      )}
    >
      {text}
    </p>
  );
}
