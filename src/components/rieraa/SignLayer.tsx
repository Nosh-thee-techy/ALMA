import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { SignAvatar } from "@/components/rieraa/SignAvatar";
import { engineBaseUrl } from "@/lib/alma-engine";
import {
  matchSignQuery,
  useSignCatalog,
  type SignIntent,
  type SignJoints,
  type SignPayload,
} from "@/lib/sign-catalog";
import { cn } from "@/lib/utils";

export type SignPhase = "alert" | "prep" | "sos" | "policy" | "recover" | "shelter" | "help";

const PHASE_CHIPS: Record<string, string[]> = {
  alert: [
    "alert.watch",
    "alert.dual_trigger",
    "alert.water_rise_livelihood",
    "alert.herd_corridor",
    "shelter.go_named",
    "sos.need_help",
  ],
  prep: [
    "prep.this_week",
    "prep.name_high_ground",
    "prep.save_ussd",
    "prep.where_help",
    "alert.rain_not_arrived",
    "sos.need_help",
  ],
  sos: ["sos.need_help", "sos.stay_put", "sos.responders_notified"],
  policy: [
    "policy.paper_vs_field",
    "policy.unknown_budget",
    "policy.flag_site",
    "policy.go_home",
    "recover.this_week",
    "recover.where_help",
    "sos.need_help",
  ],
  recover: [
    "recover.this_week",
    "recover.plan",
    "recover.replant",
    "recover.where_help",
    "recover.eligibility_not_pay",
    "recover.prove",
    "policy.go_home",
    "sos.need_help",
  ],
  shelter: ["shelter.go_named", "shelter.full_next", "sos.need_help"],
  help: ["prep.where_help", "recover.where_help", "sos.need_help"],
};

export function SignLayer({
  tier,
  visible,
  phase = "alert",
  compact = false,
}: {
  tier: string;
  visible: boolean;
  phase?: SignPhase;
  compact?: boolean;
}) {
  const { catalog, byId, poseMap } = useSignCatalog();
  const [sign, setSign] = useState<SignPayload | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [almaNote, setAlmaNote] = useState<string | null>(null);

  const joints = useMemo(() => {
    const out: Record<string, SignJoints> = {};
    for (const [key, val] of Object.entries(poseMap || {})) {
      if (val?.joints) out[key] = val.joints;
    }
    return out;
  }, [poseMap]);

  useEffect(() => {
    if (!visible) return;
    const url = `${engineBaseUrl()}/api/accessibility/sign?tier=${encodeURIComponent(tier)}&phase=${encodeURIComponent(phase)}`;
    fetch(url)
      .then((r) => r.json())
      .then((j) => setSign(j as SignPayload))
      .catch(() => {
        const fallback = byId.get(PHASE_CHIPS[phase]?.[0] || "alert.watch");
        setSign({
          gloss: fallback?.gloss || "ALERT. MOVE HIGH GROUND IF WATER RISE.",
          caption: fallback?.caption || "Engine offline. Captions remain the source of truth.",
          pose: fallback?.pose,
          honesty: catalog.honesty,
        });
      });
  }, [tier, visible, phase, byId, catalog.honesty]);

  function playIntent(row: SignIntent | SignPayload) {
    setAlmaNote(null);
    setSign({
      ok: true,
      matched: true,
      refused: false,
      caption: row.caption,
      gloss: row.gloss,
      pose: row.pose,
      phase: row.phase,
      intent_id: (row as SignIntent).id || (row as SignPayload).intent_id,
    });
  }

  async function matchQuery(query: string, almaReply?: string) {
    const q = query.trim();
    if (!q || busy) return;
    setBusy(true);
    setAlmaNote(null);
    try {
      const json = await matchSignQuery(almaReply || q);
      if (json.matched && json.gloss) {
        setSign(json);
        if (almaReply) setAlmaNote("Alma reply mapped to a catalog sign — not invented.");
        return;
      }
      if (!almaReply) {
        const ask = await fetch(`${engineBaseUrl()}/api/rieraa/ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: q, mode: "phone", include_audio: false }),
        });
        const alma = (await ask.json()) as { reply?: string };
        const reply = (alma.reply || "").trim();
        if (reply) {
          const mappedJson = await matchSignQuery(reply);
          if (mappedJson.matched && mappedJson.gloss) {
            setSign({ ...mappedJson, caption: reply });
            setAlmaNote("Alma text shown as caption; sign is the nearest catalog match.");
            return;
          }
          setSign({
            gloss: "NO CATALOG SIGN.",
            caption: reply,
            pose: [],
            refused: true,
            note: mappedJson.note || json.note,
          });
          setAlmaNote("No catalog sign for Alma’s reply — caption only. We do not invent ASL.");
          return;
        }
      }
      setSign({
        gloss: "NO CATALOG SIGN.",
        caption: almaReply || q,
        pose: [],
        refused: true,
        note: json.note,
      });
      setAlmaNote(json.note || "No catalog sign for this wording. We do not invent ASL.");
    } catch {
      setAlmaNote("Engine offline — cannot match signs.");
    } finally {
      setBusy(false);
      setDraft("");
    }
  }

  if (!visible) return null;

  const preferred = new Set(PHASE_CHIPS[phase] || PHASE_CHIPS.alert);
  const chips = catalog.intents.filter((i) => preferred.has(i.id)).slice(0, compact ? 4 : 99);
  const gloss = sign?.gloss || "WATCH ALERT.";
  const caption = sign?.caption || "";
  const spec = catalog.spectrum;
  const cites = (sign?.citations || catalog.citations || []).map((c) => c.id).filter(Boolean);

  return (
    <section className="overflow-hidden rounded-3xl border border-foreground/15 bg-foreground text-background shadow-sm">
      <div className="grid gap-0 md:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-end bg-gradient-to-b from-primary/35 to-primary/5 px-4 pt-8">
          <SignAvatar gloss={gloss} pose={sign?.pose} poseMap={joints} />
          <p className="mb-4 mt-2 px-2 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-background/55">
            Keyed illustration · not neural ASL
          </p>
        </div>
        <div className={cn("space-y-4", compact ? "p-4" : "p-6 sm:p-8")}>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-background/65">
            Sign layer · captions are the source of truth · {phase}
          </p>
          <p className="font-mono text-lg font-bold leading-snug tracking-wide md:text-2xl">{gloss}</p>
          {caption ? <p className="max-w-xl text-sm leading-relaxed text-background/80">{caption}</p> : null}
          {almaNote ? <p className="text-xs text-background/60">{almaNote}</p> : null}

          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => playIntent(c)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-bold",
                  (sign?.intent_id || sign?.id) === c.id
                    ? "border-background bg-background text-foreground"
                    : "border-background/25 text-background/85 hover:border-background/60",
                )}
              >
                {c.id.split(".")[1]?.replaceAll("_", " ")}
              </button>
            ))}
            <Link
              to="/sos"
              className="rounded-full bg-risk-severe px-3 py-1.5 text-xs font-bold text-risk-severe-foreground"
            >
              SOS
            </Link>
          </div>

          {compact ? null : (
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void matchQuery(draft);
            }}
          >
            <label className="sr-only" htmlFor="sign-ask">
              Type what you want signed
            </label>
            <input
              id="sign-ask"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Pick a chip, or type a catalog intent…"
              className="min-h-11 flex-1 rounded-full border border-background/20 bg-background/10 px-4 text-sm text-background placeholder:text-background/45"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-full bg-background px-5 text-sm font-bold text-foreground disabled:opacity-60"
            >
              {busy ? "…" : "Sign it"}
            </button>
          </form>
          )}

          {spec && !compact ? (
            <p className="text-[11px] text-background/55">
              Catalog covers Before {spec.before?.count ?? 0} · During {spec.during?.count ?? 0} · After{" "}
              {spec.after?.count ?? 0} intents. Unknown wording is refused.
            </p>
          ) : null}

          <p className="text-[11px] leading-relaxed text-background/55">
            {sign?.honesty ||
              catalog.honesty ||
              "Not a certified interpreter. Avatar plays catalog pose keys. SOS still goes to the ungated /sos form."}
            {sign?.data_quality || catalog.data_quality
              ? ` · ${(sign?.data_quality || catalog.data_quality).replaceAll("_", " ")}`
              : ""}
            {cites.length ? ` · Cited: ${cites.join(", ")}` : ""}
          </p>
        </div>
      </div>
    </section>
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
