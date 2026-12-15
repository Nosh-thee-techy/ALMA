import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { SignAvatar } from "@/components/rieraa/SignAvatar";
import { engineBaseUrl } from "@/lib/alma-engine";
import { cn } from "@/lib/utils";

type SignPayload = {
  ok?: boolean;
  caption?: string;
  gloss?: string;
  pose?: string[];
  phase?: string;
  intent_id?: string;
  id?: string;
  honesty?: string;
  data_quality?: string;
  matched?: boolean;
  note?: string;
  avatar?: { kind?: string; not_neural_asl?: boolean; claim?: string };
};

type Intent = {
  id: string;
  phase: string;
  caption: string;
  gloss: string;
  pose?: string[];
};

const PHASE_CHIPS: Record<string, string[]> = {
  alert: ["alert.watch", "alert.water_rise_livelihood", "alert.herd_corridor", "shelter.go_named", "sos.need_help"],
  prep: ["prep.this_week", "prep.name_high_ground", "prep.save_ussd", "alert.rain_not_arrived", "sos.need_help"],
  sos: ["sos.need_help", "sos.stay_put", "sos.responders_notified"],
  policy: ["policy.paper_vs_field", "policy.unknown_budget", "policy.flag_site", "policy.go_home", "sos.need_help"],
};

export function SignLayer({
  tier,
  visible,
  phase = "alert",
}: {
  tier: string;
  visible: boolean;
  phase?: "alert" | "prep" | "sos" | "policy";
}) {
  const [sign, setSign] = useState<SignPayload | null>(null);
  const [intents, setIntents] = useState<Intent[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [almaNote, setAlmaNote] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const url = `${engineBaseUrl()}/api/accessibility/sign?tier=${encodeURIComponent(tier)}`;
    fetch(url)
      .then((r) => r.json())
      .then((j) => setSign(j as SignPayload))
      .catch(() => {
        setSign({
          gloss: "ALERT. MOVE HIGH GROUND IF WATER RISE.",
          caption: "Engine offline. Captions remain the source of truth.",
        });
      });
    fetch(`${engineBaseUrl()}/api/accessibility/sign/catalog`)
      .then((r) => r.json())
      .then((j) => setIntents((j.intents || []) as Intent[]))
      .catch(() => setIntents([]));
  }, [tier, visible]);

  function playIntent(row: Intent | SignPayload) {
    setAlmaNote(null);
    setSign({
      ok: true,
      caption: row.caption,
      gloss: row.gloss,
      pose: row.pose,
      phase: row.phase,
      intent_id: (row as Intent).id || (row as SignPayload).intent_id,
    });
  }

  async function matchQuery(query: string, almaReply?: string) {
    const q = query.trim();
    if (!q || busy) return;
    setBusy(true);
    setAlmaNote(null);
    try {
      const res = await fetch(`${engineBaseUrl()}/api/accessibility/sign/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: almaReply || q }),
      });
      const json = (await res.json()) as SignPayload;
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
          const mapped = await fetch(`${engineBaseUrl()}/api/accessibility/sign/match`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: reply }),
          });
          const mappedJson = (await mapped.json()) as SignPayload;
          if (mappedJson.matched && mappedJson.gloss) {
            setSign({ ...mappedJson, caption: reply });
            setAlmaNote("Alma text shown as caption; sign is the nearest catalog match.");
            return;
          }
          setSign({
            gloss: sign?.gloss || "NO CATALOG SIGN.",
            caption: reply,
            pose: [],
            note: json.note,
          });
          setAlmaNote("No catalog sign for Alma’s reply — caption only. We do not invent ASL.");
          return;
        }
      }
      setAlmaNote(json.note || "No catalog sign for this wording.");
    } catch {
      setAlmaNote("Engine offline — cannot match signs.");
    } finally {
      setBusy(false);
      setDraft("");
    }
  }

  if (!visible) return null;

  const preferred = new Set(PHASE_CHIPS[phase] || PHASE_CHIPS.alert);
  const chips = intents.filter((i) => preferred.has(i.id));
  const gloss = sign?.gloss || "WATCH ALERT.";
  const caption = sign?.caption || "";

  return (
    <section className="overflow-hidden rounded-3xl border border-foreground/15 bg-foreground text-background shadow-sm">
      <div className="grid gap-0 md:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-end bg-gradient-to-b from-primary/35 to-primary/5 px-4 pt-8">
          <SignAvatar gloss={gloss} pose={sign?.pose} />
          <p className="mb-4 mt-2 px-2 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-background/55">
            Keyed illustration · not neural ASL
          </p>
        </div>
        <div className="space-y-4 p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-background/65">
            Sign layer · captions are the source of truth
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
              placeholder="Type an intent, or ask Alma in words…"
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

          <p className="text-[11px] leading-relaxed text-background/55">
            {sign?.honesty ||
              "Not a certified interpreter. Avatar plays catalog pose keys. SOS still goes to the ungated /sos form."}
            {sign?.data_quality ? ` · ${sign.data_quality}` : ""}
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
