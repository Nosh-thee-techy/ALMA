import { useEffect, useMemo, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { engineBaseUrl } from "@/lib/alma-engine";
import type { RieraaRole } from "@/lib/rieraa";
import { roleLine } from "@/lib/rieraa-copy";
import { cn } from "@/lib/utils";

type Task = { id: string; title: string };

type PrepPayload = {
  ok?: boolean;
  role?: string | null;
  tasks?: Task[];
  playbook_line?: string;
  honesty?: string;
};

const STORAGE = "rieraa.prep.ticks.v1";

function loadTicks(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(STORAGE) || "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
}

export function PrepList({ role }: { role: RieraaRole | null }) {
  const [prep, setPrep] = useState<PrepPayload | null>(null);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setTicks(loadTicks());
    const q = role ? `?role=${encodeURIComponent(role)}` : "";
    fetch(`${engineBaseUrl()}/api/rieraa/prep${q}`)
      .then((r) => r.json())
      .then((j) => {
        setPrep(j);
        setFailed(false);
      })
      .catch(() => {
        setFailed(true);
        setPrep(null);
      });
  }, [role]);

  const tasks = prep?.tasks || [];
  const done = useMemo(() => tasks.filter((t) => ticks[t.id]).length, [tasks, ticks]);

  function toggle(id: string) {
    setTicks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem(STORAGE, JSON.stringify(next));
      return next;
    });
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Prepare this week</h2>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
            {roleLine(role, "before")}
          </p>
        </div>
        {tasks.length ? (
          <p className="text-sm font-bold tabular-nums text-muted-foreground">
            {done} of {tasks.length} ticked
          </p>
        ) : null}
      </div>

      {prep?.playbook_line ? (
        <p className="mt-6 max-w-2xl text-lg font-medium leading-snug">{prep.playbook_line}</p>
      ) : null}

      {failed ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          Prep list unavailable — engine offline. Save USSD *384*96428# on paper anyway.
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {tasks.map((task) => {
            const on = Boolean(ticks[task.id]);
            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => toggle(task.id)}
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
                  <span className={cn("text-base font-medium leading-snug", on && "text-muted-foreground")}>
                    {task.title}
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
