/**
 * Agricultural extension officer desk — crops on each Juja farm,
 * and a log of what the farmer actually did. Not a flood heat map.
 */
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { DeskCard, DeskCardHeader, DeskList, DeskListItem } from "@/components/turkana/DeskCard";
import { Button } from "@/components/ui/button";
import { engineBaseUrl } from "@/lib/alma-engine";
import { cn } from "@/lib/utils";

type LogRow = {
  at?: number;
  code: string;
  title: string;
  kind: string;
  who: string;
  notes?: string;
};

type Step = {
  id: number;
  code: string;
  title: string;
  state: string;
  lenderOnly?: boolean;
};

type Farm = {
  id: string;
  name: string;
  phone_masked: string;
  place?: string;
  crops: string[];
  done?: number;
  verified?: number;
  total?: number;
  next?: string | null;
  steps: Step[];
  log: LogRow[];
};

function when(at?: number) {
  if (!at) return "";
  const ms = at > 1e12 ? at : at * 1000;
  return new Date(ms).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

/** Home-desk preview: same card body as SOS / alerts, not a header-only strip. */
export function ExtensionHomeCard() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    fetch(`${engineBaseUrl()}/api/after/extension`)
      .then((r) => r.json())
      .then((data) => {
        setFarms(Array.isArray(data.farmers) ? data.farmers : []);
        setOffline(false);
      })
      .catch(() => {
        setFarms([]);
        setOffline(true);
      });
  }, []);

  return (
    <DeskCard>
      <DeskCardHeader
        title="Extension log"
        description="Crops and what each Juja farmer logged — not a flood map. Ward extension verifies on a visit."
        action={
          <Link
            to="/extension"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-primary"
          >
            Open extension <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />
      <DeskList>
        {offline ? (
          <DeskListItem>
            <p className="text-sm text-muted-foreground">
              Engine offline. Open extension when it is back.
            </p>
          </DeskListItem>
        ) : farms.length === 0 ? (
          <DeskListItem>
            <p className="text-sm text-muted-foreground">
              No Juja farms in the log yet. Start a recovery event on Extension.
            </p>
          </DeskListItem>
        ) : (
          farms.slice(0, 5).map((farm) => (
            <DeskListItem key={farm.id}>
              <p className="font-bold leading-snug text-foreground">{farm.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {(farm.crops || []).join(", ") || "crops"} · {farm.done}/{farm.total} logged
                {farm.next ? ` · Next: ${farm.next}` : " · Plot work done"}
              </p>
            </DeskListItem>
          ))
        )}
      </DeskList>
    </DeskCard>
  );
}

export function ExtensionDesk() {
  const [roster, setRoster] = useState<{
    farmers: Farm[];
    honesty?: string;
    alert?: Record<string, unknown> | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch(`${engineBaseUrl()}/api/after/extension`)
      .then((r) => r.json())
      .then(setRoster)
      .catch(() => setRoster(null));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function startEvent() {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch(`${engineBaseUrl()}/api/after/fire`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zone_id: "juja", actor: "extension" }),
      });
      const json = await res.json();
      setNote(
        json.ok
          ? `Juja recovery is on for ${json.farmers} farms. Prototype payout is labelled prototype.`
          : "Could not start the recovery event.",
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
          verifier_role: "field_officer",
          verifier_id: "demo-extension",
          notes: "Juja ward extension visit",
        }),
      });
      load();
    } finally {
      setBusy(false);
    }
  }

  const farms = roster?.farmers || [];

  return (
    <div className="space-y-5">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Extension</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Kiambu agriculture / Juja ward. This is not “who is wet.” It is which farm, which crop,
          and what the farmer logged. When they tick a step on the phone, it shows here. You verify
          on a visit.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          disabled={busy}
          className="h-12 bg-act font-bold text-act-foreground"
          onClick={() => void startEvent()}
        >
          Start Juja recovery event
        </Button>
        <p className="text-sm text-muted-foreground">
          Demo: Amina +254700001101 · PIN 1234. Farmers log; you verify.
        </p>
      </div>
      {note ? <p className="text-sm font-medium">{note}</p> : null}
      {roster?.honesty ? <HonestyNote>{roster.honesty}</HonestyNote> : null}

      <ul className="space-y-4">
        {farms.map((farm) => {
          const open = openId === farm.id;
          return (
            <li key={farm.id}>
              <DeskCard>
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-3 text-left"
                  onClick={() => setOpenId(open ? null : farm.id)}
                  aria-expanded={open}
                >
                  <span>
                    <span className="block text-lg font-bold">{farm.name}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {farm.place || "Juja"} · {farm.phone_masked} ·{" "}
                      {(farm.crops || []).join(", ") || "crops"}
                    </span>
                    <span className="mt-2 block text-sm">
                      {farm.done}/{farm.total} logged
                      {farm.next ? ` · Next: ${farm.next}` : " · Plot work done"}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-primary">
                    {open ? "Hide log" : "Open log"}
                  </span>
                </button>

                {open ? (
                  <div className="mt-5 space-y-5 border-t border-border pt-5">
                    <div>
                      <h3 className="text-sm font-bold">What they logged</h3>
                      {farm.log.length ? (
                        <ol className="mt-2 space-y-2">
                          {farm.log.map((row, i) => (
                            <li key={`${row.code}-${i}`} className="text-sm leading-snug">
                              <span className="font-bold">{row.title}</span>
                              <span className="text-muted-foreground">
                                {" "}
                                · {row.who === "farmer" ? "farmer self-report" : "extension visit"} ·{" "}
                                {when(row.at)}
                              </span>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="mt-2 text-sm text-muted-foreground">
                          Nothing logged yet. When the farmer completes a step on After, it appears
                          here.
                        </p>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">Still on the plot</h3>
                      <ul className="mt-2 space-y-2">
                        {farm.steps.map((step) => (
                          <li
                            key={step.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-sm"
                          >
                            <span>
                              {step.title}
                              <span
                                className={cn(
                                  "ml-2 text-xs font-bold",
                                  step.state === "verified"
                                    ? "text-act"
                                    : step.state === "self"
                                      ? "text-primary"
                                      : "text-muted-foreground",
                                )}
                              >
                                {step.state === "todo"
                                  ? "not done"
                                  : step.state === "self"
                                    ? "farmer logged"
                                    : "verified"}
                              </span>
                            </span>
                            {step.state !== "verified" && !step.lenderOnly ? (
                              <Button
                                type="button"
                                variant="outline"
                                disabled={busy}
                                className="h-10"
                                onClick={() => void verify(farm.id, step.id)}
                              >
                                Verify visit
                              </Button>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : null}
              </DeskCard>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
