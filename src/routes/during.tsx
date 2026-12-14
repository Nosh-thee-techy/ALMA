import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { SignLayer } from "@/components/rieraa/SignLayer";
import { SosFab } from "@/components/rieraa/SosFab";
import { engineBaseUrl } from "@/lib/alma-engine";
import { useLiveBasin } from "@/hooks/use-live-basin";
import { useRieraa } from "@/lib/rieraa";
import { roleLine, stageBlurb } from "@/lib/rieraa-copy";
import { lightMeta, tierToLight } from "@/lib/status-light";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/during")({
  head: () => ({
    meta: [{ title: "During — Rieraa" }],
  }),
  component: () => (
    <RieraaShell engines={["alma", "elma", "aetheris", "sign"]}>
      <DuringBody />
    </RieraaShell>
  ),
});

type Shelter = { id: string; name: string; occupancy: number; capacity: number; status: string; ward: string };
type Zone = {
  id: string;
  name: string;
  radar: string;
  rainfall: string;
  agreement: string;
  quorum: boolean;
  challenge_window: string;
  escrow: string;
};

function DuringBody() {
  const { role, wardId, signOn } = useRieraa();
  const { data, isLive } = useLiveBasin();
  const tier = data.compoundTrigger?.tier || data.risk?.tier || "watch";
  const light = tierToLight(tier);
  const meta = lightMeta[light];
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [zone, setZone] = useState<Zone | null>(null);
  const [aetherisNote, setAetherisNote] = useState("Sandbox corroboration — not live Sentinel-1.");

  useEffect(() => {
    fetch(`${engineBaseUrl()}/api/shelters?ward_id=${encodeURIComponent(wardId)}`)
      .then((r) => r.json())
      .then((j) => setShelters(j.shelters || []))
      .catch(() => setShelters([]));
    fetch(`${engineBaseUrl()}/api/aetheris/status?ward_id=${encodeURIComponent(wardId)}`)
      .then((r) => r.json())
      .then((j) => {
        setZone((j.zones || [])[0] || null);
        if (j.honesty) setAetherisNote(j.honesty);
      })
      .catch(() => setZone(null));
  }, [wardId]);

  return (
    <div className="space-y-12">
      <header className={cn("rounded-[2rem] border-2 p-6 shadow-sm sm:p-10", meta.panel)}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.28em]">During · ALMA compound risk</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-6xl">{meta.label}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed opacity-90 sm:text-lg">
              {data.compoundTrigger?.detail || stageBlurb("during")}
            </p>
            <p className="mt-3 text-sm font-medium">{roleLine(role, "during")}</p>
          </div>
          <SosFab className="rieraa-sos-pulse shrink-0" />
        </div>
        <p className="mt-6 text-xs font-bold opacity-80">
          {isLive ? "Live Open-Meteo rain" : "Engine fallback"} · dam is estimated unless a partner feed is wired
        </p>
      </header>

      <SignLayer tier={tier} visible={signOn} />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-[1.75rem] border border-border/80 bg-card/90 p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">ELMA · shelters</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Where people can go</h2>
          <ul className="mt-5 space-y-3">
            {shelters.map((s) => (
              <li key={s.id} className="rounded-2xl bg-dust/80 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.occupancy}/{s.capacity} · {s.ward}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wide">{s.status.replaceAll("_", " ")}</span>
                </div>
                <OccupancyBar occupancy={s.occupancy} capacity={s.capacity} />
              </li>
            ))}
            {shelters.length === 0 ? (
              <li className="text-sm text-muted-foreground">No seeded shelter for this ward.</li>
            ) : null}
          </ul>
        </section>

        <section className="rounded-[1.75rem] border border-border/80 bg-card/90 p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">Aetheris · sandbox</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Radar vs rain</h2>
          {zone ? (
            <div className="mt-5 space-y-4">
              <p className="text-lg font-bold">{zone.name}</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-dust/80 px-4 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Radar</p>
                  <p className="mt-1 text-xl font-bold">{zone.radar.replaceAll("_", " ")}</p>
                </div>
                <div className="rounded-2xl bg-dust/80 px-4 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Rainfall</p>
                  <p className="mt-1 text-xl font-bold">{zone.rainfall.replaceAll("_", " ")}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {zone.agreement.replaceAll("_", " ")} · quorum {zone.quorum ? "yes" : "no"} ·{" "}
                {zone.challenge_window.replaceAll("_", " ")}
              </p>
              <HonestyNote>{aetherisNote}</HonestyNote>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">Sandbox snapshot unavailable.</p>
          )}
        </section>
      </div>

      <p className="text-sm text-muted-foreground">
        Operators: open the{" "}
        <Link to="/home" className="font-bold text-primary underline underline-offset-4">
          county desk
        </Link>{" "}
        for SOS queue and dam/rain charts. Optional sign-in — not required for SOS.
      </p>
    </div>
  );
}

function OccupancyBar({ occupancy, capacity }: { occupancy: number; capacity: number }) {
  const pct = Math.min(100, Math.round((occupancy / Math.max(capacity, 1)) * 100));
  const hot = pct >= 90;
  return (
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-background/70">
      <div
        className={cn("h-full rounded-full", hot ? "bg-risk-severe" : "bg-primary")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
