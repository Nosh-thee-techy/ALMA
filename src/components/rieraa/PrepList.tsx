import { useEffect, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import { engineBaseUrl } from "@/lib/alma-engine";
import type { RieraaRole } from "@/lib/rieraa";
import { roleLine } from "@/lib/rieraa-copy";
import { cn } from "@/lib/utils";

type Task = {
  id: string;
  title: string;
  how?: string;
  afterEffect?: string;
  completed?: boolean;
};

type PrepPayload = {
  ok?: boolean;
  role?: string | null;
  phase?: string;
  phase_label?: string;
  profile_kind?: string;
  tasks?: Task[];
  playbook_line?: string;
  honesty?: string;
  done?: number;
  total?: number;
  how_to_get_better?: string;
  situation_label?: string;
  where_to_get_help?: { name?: string; line?: string };
  data_quality?: string;
};

const SESSION_KEY = "rieraa.prep.session.v1";
const FARMER_PHONE_KEY = "alma_farmer_phone";

function sessionId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `anon-${Date.now()}`;
    localStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return "anon-local";
  }
}

function farmerPhone(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(FARMER_PHONE_KEY);
  } catch {
    return null;
  }
}

export function PrepList({
  role,
  phase = "prep",
  wardId,
}: {
  role: RieraaRole | null;
  phase?: "prep" | "recover";
  wardId?: string;
}) {
  const [prep, setPrep] = useState<PrepPayload | null>(null);
  const [failed, setFailed] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [sid, setSid] = useState("");

  useEffect(() => {
    setSid(sessionId());
    setHasProfile(Boolean(farmerPhone()));
    const params = new URLSearchParams();
    params.set("phase", phase);
    params.set("role", role || "farmer");
    if (sid) params.set("session_id", sid);
    if (wardId) params.set("ward_id", wardId);
    const phone = farmerPhone();
    if (phone) params.set("phone", phone);
    if (!sid && typeof window !== "undefined") return;
    fetch(`${engineBaseUrl()}/api/rieraa/prep?${params.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        setPrep(j);
        setFailed(false);
      })
      .catch(() => {
        setFailed(true);
        setPrep(null);
      });
  }, [role, phase, wardId, sid]);

  const tasks = prep?.tasks || [];
  const done = tasks.filter((t) => t.completed).length;
  const heading = phase === "recover" ? "Recover this week" : "Prepare this week";
  const stage = phase === "recover" ? "after" : "before";

  function toggle(id: string, completed: boolean) {
    setPrep((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tasks: (prev.tasks || []).map((t) => (t.id === id ? { ...t, completed } : t)),
      };
    });
    fetch(`${engineBaseUrl()}/api/rieraa/prep/tick`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sid, item_id: id, completed }),
    }).catch(() => {
      /* ticks stay on screen; engine may be offline */
    });
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{heading}</h2>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
            {roleLine(role, stage)} Farmer is first livelihood. Same engine as After — labels follow
            the phase.
          </p>
        </div>
        {tasks.length ? (
          <p className="text-sm font-bold tabular-nums text-muted-foreground">
            {done} of {tasks.length} ticked
          </p>
        ) : null}
      </div>

      {hasProfile ? (
        <p className="mt-4 text-sm">
          You have a PIN farmer profile.{" "}
          <a href="/readiness" className="font-bold text-primary underline underline-offset-4">
            Open My readiness
          </a>{" "}
          — this public list does not log you in.
        </p>
      ) : null}

      <SignSpeak
        intentId={phase === "recover" ? "recover.this_week" : "prep.this_week"}
        caption={prep?.playbook_line || heading}
        className="mt-6"
      />
      {prep?.where_to_get_help?.line ? (
        <SignSpeak
          intentId={phase === "recover" ? "recover.where_help" : "prep.where_help"}
          caption={prep.where_to_get_help.line}
          className="mt-3"
        />
      ) : null}

      {prep?.playbook_line ? (
        <p className="mt-6 max-w-2xl text-lg font-medium leading-snug">{prep.playbook_line}</p>
      ) : null}
      {prep?.situation_label ? (
        <p className="mt-3 max-w-2xl text-sm font-bold">{prep.situation_label}</p>
      ) : null}
      {prep?.how_to_get_better ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed">{prep.how_to_get_better}</p>
      ) : null}
      {prep?.where_to_get_help?.line ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed">
          <span className="font-bold">{prep.where_to_get_help.name || "Help"} · </span>
          {prep.where_to_get_help.line}
        </p>
      ) : null}

      {failed ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          Checklist unavailable — engine offline. Save USSD *384*96428# option 7 on paper anyway.
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {tasks.map((task) => {
            const on = Boolean(task.completed);
            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => toggle(task.id, !on)}
                  aria-pressed={on}
                  className={cn(
                    "flex w-full items-start gap-4 rounded-2xl border px-4 py-4 text-left transition-colors sm:px-5",
                    on
                      ? "border-act/40 bg-act/10"
                      : "border-border/80 bg-card/90 hover:border-foreground/35",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 text-sm font-bold",
                      on
                        ? "border-act bg-act text-act-foreground"
                        : "border-foreground/35 bg-background",
                    )}
                    aria-hidden
                  >
                    {on ? "✓" : ""}
                  </span>
                  <span>
                    <span className={cn("block text-base font-medium leading-snug", on && "text-muted-foreground")}>
                      {task.title}
                    </span>
                    {task.how ? (
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{task.how}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {prep?.honesty ? <HonestyNote className="mt-5">{prep.honesty}</HonestyNote> : null}
    </section>
  );
}
