import { useEffect, useState } from "react";
import { DeskCard, DeskCardHeader } from "@/components/turkana/DeskCard";
import { Button } from "@/components/ui/button";
import { engineBaseUrl } from "@/lib/alma-engine";
import { cn } from "@/lib/utils";

type Stamp = {
  status?: string;
  note?: string;
  actor?: string | null;
  created_at?: number;
  honesty?: string;
};

export function RainTrustStamp({ wardId }: { wardId?: string }) {
  const [stamp, setStamp] = useState<Stamp | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    const q = wardId ? `?ward_id=${encodeURIComponent(wardId)}` : "";
    fetch(`${engineBaseUrl()}/api/rieraa/rain-stamp${q}`)
      .then((r) => r.json())
      .then((j) => setStamp(j.stamp || { status: j.status || "unconfirmed", honesty: j.honesty }))
      .catch(() => setStamp({ status: "unconfirmed" }));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wardId]);

  async function stampAs(status: "confirmed" | "unconfirmed") {
    setBusy(true);
    try {
      const res = await fetch(`${engineBaseUrl()}/api/rieraa/rain-stamp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ward_id: wardId,
          note,
          actor: "desk_officer",
        }),
      });
      const json = (await res.json()) as { stamp?: Stamp };
      setStamp(json.stamp || { status });
      setNote("");
    } finally {
      setBusy(false);
    }
  }

  const confirmed = (stamp?.status || "unconfirmed") === "confirmed";

  return (
    <DeskCard>
      <DeskCardHeader
        title="Rainfall trust"
        description="Open-Meteo stays the live outlook. An organizer can stamp what people see — Unconfirmed or Confirmed. Ground observers remain the ‘what’s best here’ input."
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-bold",
            confirmed
              ? "bg-act/15 text-act"
              : "border border-border bg-muted/40 text-muted-foreground",
          )}
        >
          {confirmed ? "Confirmed" : "Unconfirmed"}
        </span>
        {stamp?.note ? <p className="text-sm text-muted-foreground">{stamp.note}</p> : null}
      </div>
      <label className="mt-4 block text-sm">
        <span className="text-xs font-bold text-muted-foreground">Stamp note (optional)</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          placeholder="Field walk agrees with Open-Meteo / drain is blocked…"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={() => void stampAs("confirmed")}>
          Confirm outlook
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => void stampAs("unconfirmed")}
        >
          Mark unconfirmed
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Not a new ML forecast. Not a comment social network.
      </p>
    </DeskCard>
  );
}
