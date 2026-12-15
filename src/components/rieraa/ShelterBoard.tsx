import { useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import { engineBaseUrl } from "@/lib/alma-engine";
import type { RieraaRole } from "@/lib/rieraa";
import { cn } from "@/lib/utils";

export type Shelter = {
  id: string;
  name: string;
  occupancy: number;
  capacity: number;
  status: string;
  ward: string;
  ward_id?: string;
  note?: string | null;
};

export function ShelterBoard({
  shelters,
  honesty,
  role,
  wardId,
  onChanged,
}: {
  shelters: Shelter[];
  honesty: string;
  role: RieraaRole | null;
  wardId: string;
  onChanged?: () => void;
}) {
  const here = shelters.filter((s) => s.ward_id === wardId);
  const elsewhere = shelters.filter((s) => s.ward_id !== wardId);
  const ordered = [...here, ...elsewhere];
  const staff = role === "county";

  return (
    <section>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Where people can go</h2>
      <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
        Seeded occupancy for this demo. Not a live Red Cross feed. If this ward is full, use the next
        open hall — not a guessed GPS pin.
      </p>
      <SignSpeak
        intentId={
          ordered.some((s) => String(s.status).toUpperCase() === "FULL")
            ? "shelter.full_next"
            : "shelter.go_named"
        }
        className="mt-5"
      />
      {ordered.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          No seeded shelter loaded. Engine may be offline.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/90">
          {ordered.map((s) => {
            const local = s.ward_id === wardId;
            const pct = Math.min(100, Math.round((s.occupancy / Math.max(s.capacity, 1)) * 100));
            const full = String(s.status).toUpperCase() === "FULL" || pct >= 100;
            return (
              <li key={s.id} className={cn("p-5 sm:p-6", !local && "opacity-80")}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                      {s.ward}
                      {local ? " · this ward" : ""}
                    </p>
                    <p className="mt-1 text-xl font-bold tracking-tight">{s.name}</p>
                    {s.note ? (
                      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{s.note}</p>
                    ) : null}
                  </div>
                  <p className="text-sm font-bold tabular-nums">
                    {s.occupancy}/{s.capacity} · {String(s.status).replaceAll("_", " ")}
                  </p>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-dust">
                  <div
                    className={cn("h-full rounded-full", full ? "bg-risk-severe" : "bg-primary")}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {staff ? (
                  <StaffOccupancy shelter={s} onChanged={onChanged} />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <HonestyNote className="mt-4">{honesty}</HonestyNote>
    </section>
  );
}

function StaffOccupancy({ shelter, onChanged }: { shelter: Shelter; onChanged?: () => void }) {
  const [busy, setBusy] = useState(false);
  function bump(delta: number) {
    setBusy(true);
    fetch(`${engineBaseUrl()}/api/shelters/${encodeURIComponent(shelter.id)}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        occupancy: Math.max(0, shelter.occupancy + delta),
        actor: "county_demo",
      }),
    })
      .then(() => onChanged?.())
      .finally(() => setBusy(false));
  }
  return (
    <div className="mt-4 flex gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => bump(-5)}
        className="rounded-full border border-border px-3 py-1 text-xs font-bold hover:border-foreground/40 disabled:opacity-50"
      >
        −5
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => bump(5)}
        className="rounded-full border border-border px-3 py-1 text-xs font-bold hover:border-foreground/40 disabled:opacity-50"
      >
        +5 occupancy
      </button>
    </div>
  );
}
