/**
 * County desk only: fire the maize flood trigger and verify recovery steps.
 * Farmers recover on /after (phone UI), not here.
 */
import { useCallback, useEffect, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { Button } from "@/components/ui/button";
import { engineBaseUrl } from "@/lib/alma-engine";

type QueueFarmer = {
  id: string;
  name: string;
  phone_masked: string;
  done?: number;
  verified?: number;
  total?: number;
  todo: { id: number; code: string; title: string; state: string; lenderOnly?: boolean }[];
};

export function AfterPhaseDesk() {
  const [queue, setQueue] = useState<{
    farmers: QueueFarmer[];
    alert?: Record<string, unknown>;
    honesty?: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [role, setRole] = useState<"field_officer" | "coop_officer" | "lender">("field_officer");

  const load = useCallback(() => {
    fetch(`${engineBaseUrl()}/api/after/queue`)
      .then((r) => r.json())
      .then(setQueue)
      .catch(() => setQueue(null));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function fire() {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch(`${engineBaseUrl()}/api/after/fire`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zone_id: "juja", actor: "desk" }),
      });
      const json = await res.json();
      setNote(
        json.ok
          ? `Trigger fired for ${json.farmers} Juja farmers. Prototype payout ${json.payout_kes} KES pending.`
          : "Could not fire the trigger.",
      );
      load();
    } catch {
      setNote("Engine offline.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(farmerId: string, actionId: number) {
    setBusy(true);
    try {
      await fetch(`${engineBaseUrl()}/api/after/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmer_id: farmerId,
          action_id: actionId,
          verifier_role: role,
          verifier_id: `demo-${role}`,
          notes: "Desk demo verification",
        }),
      });
      load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border-2 border-border bg-card p-5" aria-labelledby="after-desk">
      <h2 id="after-desk" className="text-xl font-bold tracking-tight">
        Maize recovery queue
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Fire the Juja rain-flood trigger, then verify steps. Farmers see the plan on After — not on this desk.
        Demo PIN 1234: Amina +254700001101 (Juja farm).
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          type="button"
          disabled={busy}
          className="h-12 bg-act font-bold text-act-foreground"
          onClick={() => void fire()}
        >
          Fire flood trigger
        </Button>
        <label className="flex items-center gap-2 text-sm font-medium">
          Verify as
          <select
            className="h-11 rounded-lg border border-border bg-background px-2"
            value={role}
            onChange={(e) => setRole(e.target.value as typeof role)}
          >
            <option value="field_officer">Field officer</option>
            <option value="coop_officer">Cooperative</option>
            <option value="lender">Lender</option>
          </select>
        </label>
      </div>
      {note ? <p className="mt-3 text-sm font-medium">{note}</p> : null}
      {queue?.honesty ? <HonestyNote className="mt-3">{queue.honesty}</HonestyNote> : null}
      <ul className="mt-6 space-y-5">
        {(queue?.farmers || []).map((f) => (
          <li key={f.id}>
            <p className="font-bold">
              {f.name} · {f.phone_masked} · {f.done}/{f.total} ({f.verified} verified)
            </p>
            <ul className="mt-2 space-y-2">
              {f.todo.map((step) => (
                <li key={step.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>
                    {step.title} · {step.state}
                    {step.lenderOnly ? " (lender)" : ""}
                  </span>
                  {step.state !== "verified" ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy || (Boolean(step.lenderOnly) && role !== "lender")}
                      className="h-10"
                      onClick={() => void verify(f.id, step.id)}
                    >
                      Verify
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
