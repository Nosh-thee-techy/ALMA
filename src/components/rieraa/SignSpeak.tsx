import { SignAvatar } from "@/components/rieraa/SignAvatar";
import { useSignCatalog, type SignIntent, type SignJoints } from "@/lib/sign-catalog";
import { useRieraa } from "@/lib/rieraa";
import { cn } from "@/lib/utils";

export function SignSpeak({
  intentId,
  caption,
  className,
  tone = "ink",
}: {
  intentId?: string;
  caption?: string;
  className?: string;
  tone?: "ink" | "on-sos";
}) {
  const { signOn } = useRieraa();
  const { byId, poseMap, catalog } = useSignCatalog();
  if (!signOn) return null;

  const row: SignIntent | undefined = intentId ? byId.get(intentId) : undefined;
  const joints: Record<string, SignJoints> = {};
  for (const [key, val] of Object.entries(poseMap || {})) {
    if (val?.joints) joints[key] = val.joints;
  }
  const ink = tone === "ink";

  if (!row) {
    return (
      <aside
        className={cn(
          "space-y-1 rounded-2xl border px-4 py-3",
          ink
            ? "border-foreground/15 bg-foreground text-background"
            : "border-white/25 bg-black/25 text-white",
          className,
        )}
        aria-label="Sign caption only — no catalog sign"
      >
        <p className="font-mono text-sm font-bold tracking-wide">NO CATALOG SIGN.</p>
        {caption ? <p className="text-sm leading-relaxed opacity-80">{caption}</p> : null}
        <p className="text-[11px] opacity-60">We do not invent ASL. Caption is the source of truth.</p>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        "flex items-end gap-3 overflow-hidden rounded-2xl border",
        ink
          ? "border-foreground/15 bg-foreground text-background"
          : "border-white/25 bg-black/20 text-white",
        className,
      )}
      aria-label={`Signed: ${row.gloss}`}
    >
      <div className={cn("flex shrink-0 items-end px-2 pt-3", ink ? "bg-primary/25" : "bg-white/10")}>
        <SignAvatar gloss={row.gloss} pose={row.pose} poseMap={joints} size="inline" />
      </div>
      <div className="min-w-0 flex-1 py-3 pr-4">
        <p className="font-mono text-sm font-bold leading-snug tracking-wide sm:text-base">{row.gloss}</p>
        <p className="mt-1 text-sm leading-relaxed opacity-80">{caption || row.caption}</p>
        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] opacity-50">
          WLASL gloss · cartoon poses · not a certified interpreter
          {catalog.data_quality ? ` · ${catalog.data_quality.replaceAll("_", " ")}` : ""}
        </p>
      </div>
    </aside>
  );
}
