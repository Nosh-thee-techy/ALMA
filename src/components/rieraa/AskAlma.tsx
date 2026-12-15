import { useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import { engineBaseUrl } from "@/lib/alma-engine";
import { matchSignQuery } from "@/lib/sign-catalog";
import { useRieraa } from "@/lib/rieraa";
import { cn } from "@/lib/utils";

type Mode = "readiness" | "phone" | "explain";

type Msg = { role: "you" | "alma"; text: string; source?: string; signIntent?: string | null };

const PROMPTS: { label: string; text: string; mode: Mode }[] = [
  {
    label: "What should I do",
    text: "What should I do this week?",
    mode: "readiness",
  },
  {
    label: "Where to get help",
    text: "Where do I get help?",
    mode: "readiness",
  },
  {
    label: "Prepare this week",
    text: "How do I prepare this week as a farmer?",
    mode: "readiness",
  },
  {
    label: "My ward",
    text: "What is government doing in my ward?",
    mode: "phone",
  },
];

export function AskAlma({
  wardName,
  wardId,
  areaId,
  role,
  defaultMode = "phone",
}: {
  wardName: string;
  wardId?: string;
  areaId?: string;
  role?: string;
  defaultMode?: Mode;
}) {
  const { signOn } = useRieraa();
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "alma",
      text: `Ask about ${wardName}: what you should do, where to get help (KALRO / county / NDMA — seeded, not a live API), or what the seeded ELMA cards say. I will say unknown instead of inventing IFMIS.`,
      signIntent: "prep.ask_week",
    },
  ]);

  async function send(text: string, nextMode: Mode = mode) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setMessages((m) => [...m, { role: "you", text: trimmed }]);
    setInput("");
    try {
      const res = await fetch(`${engineBaseUrl()}/api/rieraa/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          mode: nextMode,
          include_audio: false,
          ward_id: wardId,
          area_id: areaId,
          role: role,
        }),
      });
      const json = (await res.json()) as { reply?: string; source?: string };
      const text = json.reply || "Engine offline — I cannot read seeded cards right now.";
      let signIntent: string | null = null;
      if (signOn) {
        const mapped = await matchSignQuery(text);
        signIntent = mapped.matched ? mapped.intent_id || mapped.id || null : null;
      }
      setMessages((m) => [
        ...m,
        {
          role: "alma",
          text,
          source: json.source,
          signIntent,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "alma", text: "Engine offline. Start npm run engine, then ask again." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Ask</h2>
      <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
        Same Alma path as the desk and Telegram. Seeded ELMA paper-vs-field — not a live government
        feed.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {PROMPTS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setMode(p.mode);
              void send(p.text, p.mode);
            }}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold hover:border-foreground/40"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3 rounded-[1.75rem] border border-border/80 bg-card/90 p-4 sm:p-6">
        <div className="max-h-80 space-y-3 overflow-y-auto">
          {messages.map((m, i) => (
            <p
              key={`${m.role}-${i}`}
              className={cn(
                "max-w-prose text-sm leading-relaxed",
                m.role === "you" ? "ml-auto text-right font-medium" : "text-muted-foreground",
              )}
            >
              {m.text}
              {m.source ? (
                <span className="mt-1 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  {m.source}
                </span>
              ) : null}
              {m.role === "alma" ? (
                <SignSpeak
                  intentId={m.signIntent || undefined}
                  caption={m.text}
                  className="mt-2"
                />
              ) : null}
            </p>
          ))}
        </div>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <label className="sr-only" htmlFor="rieraa-ask">
            Ask Alma
          </label>
          <input
            id="rieraa-ask"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in your words…"
            className="min-h-11 flex-1 rounded-full border border-border bg-background px-4 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-full bg-foreground px-5 text-sm font-bold text-background disabled:opacity-60"
          >
            {busy ? "…" : "Ask"}
          </button>
        </form>
      </div>
      <HonestyNote className="mt-4">
        Unknown means unknown. No IFMIS scrape. Telegram uses this same handler when a bot token is
        set.
      </HonestyNote>
    </section>
  );
}
