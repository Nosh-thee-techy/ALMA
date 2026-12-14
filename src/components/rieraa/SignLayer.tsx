import { useEffect, useState } from "react";
import { engineBaseUrl } from "@/lib/alma-engine";
import { cn } from "@/lib/utils";

export function SignLayer({
  tier,
  visible,
}: {
  tier: string;
  visible: boolean;
}) {
  const [gloss, setGloss] = useState("WATCH ALERT.");
  const [caption, setCaption] = useState("");

  useEffect(() => {
    if (!visible) return;
    const url = `${engineBaseUrl()}/api/accessibility/sign?tier=${encodeURIComponent(tier)}`;
    fetch(url)
      .then((r) => r.json())
      .then((j) => {
        if (j?.gloss) setGloss(j.gloss);
        if (j?.caption) setCaption(j.caption);
      })
      .catch(() => {
        setGloss("ALERT. MOVE HIGH GROUND IF WATER RISE.");
      });
  }, [tier, visible]);

  if (!visible) return null;

  return (
    <section className="overflow-hidden rounded-3xl border border-foreground/15 bg-foreground text-background shadow-sm">
      <div className="grid gap-0 md:grid-cols-[210px_1fr]">
        <div className="flex items-end justify-center bg-gradient-to-b from-primary/30 to-primary/5 px-6 pt-8">
          <SignAvatar />
        </div>
        <div className="space-y-3 p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-background/65">
            Sign layer · captions are the source of truth
          </p>
          <p className="font-mono text-lg font-bold leading-snug tracking-wide md:text-2xl">{gloss}</p>
          {caption ? <p className="max-w-xl text-sm leading-relaxed text-background/80">{caption}</p> : null}
        </div>
      </div>
    </section>
  );
}

function SignAvatar() {
  return (
    <svg viewBox="0 0 160 200" className="h-44 w-36" aria-hidden>
      <ellipse cx="80" cy="188" rx="48" ry="8" className="fill-background/20" />
      <circle cx="80" cy="42" r="22" className="fill-background" />
      <rect x="58" y="66" width="44" height="70" rx="18" className="fill-background" />
      <g className="origin-center animate-[alma-bar_1.4s_ease-in-out_infinite]">
        <rect x="18" y="78" width="40" height="12" rx="6" className="fill-act" />
      </g>
      <rect x="102" y="78" width="36" height="12" rx="6" className="fill-background/80" />
    </svg>
  );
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
