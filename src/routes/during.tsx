import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { CorroborationCard, type AetherisZone } from "@/components/rieraa/CorroborationCard";
import { DualTrigger } from "@/components/rieraa/DualTrigger";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { ShelterBoard, type Shelter } from "@/components/rieraa/ShelterBoard";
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

function DuringBody() {
  const { role, wardId, signOn, damCoupled } = useRieraa();
  const { data, isLive } = useLiveBasin();
  const tier = damCoupled
    ? data.compoundTrigger?.tier || data.risk?.tier || "watch"
    : data.rainfallTrigger?.tier || data.risk?.tier || "watch";
  const light = tierToLight(tier);
  const meta = lightMeta[light];
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [shelterNote, setShelterNote] = useState("Seeded ELMA occupancy — not a live Red Cross feed.");
  const [zone, setZone] = useState<AetherisZone | null>(null);
  const [aetherisNote, setAetherisNote] = useState("Sandbox corroboration — not live Sentinel-1.");
  const [rule, setRule] = useState("");

  const loadShelters = useCallback(() => {
    fetch(`${engineBaseUrl()}/api/shelters`)
      .then((r) => r.json())
      .then((j) => {
        setShelters(j.shelters || []);
        if (j.honesty) setShelterNote(j.honesty);
      })
      .catch(() => setShelters([]));
  }, []);

  useEffect(() => {
    loadShelters();
    fetch(`${engineBaseUrl()}/api/aetheris/status?ward_id=${encodeURIComponent(wardId)}`)
      .then((r) => r.json())
      .then((j) => {
        setZone((j.zones || [])[0] || null);
        if (j.honesty) setAetherisNote(j.honesty);
        if (j.rule?.note) setRule(j.rule.note);
        else if (j.pre_season?.label) setRule(j.pre_season.label);
      })
      .catch(() => setZone(null));
  }, [wardId, loadShelters]);

  const alerts = (data.alerts || []).slice(0, 3);

  return (
    <div className="space-y-16">
      <header className={cn("rounded-[2rem] border-2 p-6 shadow-sm sm:p-10", meta.panel)}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{meta.label}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed opacity-90 sm:text-lg">
              {damCoupled
                ? data.compoundTrigger?.detail || stageBlurb("during")
                : data.rainfallTrigger?.detail ||
                  "Urban rain and drainage — this area has no dam trigger."}
            </p>
            <p className="mt-3 text-sm font-medium">{roleLine(role, "during")}</p>
          </div>
          <SosFab className="rieraa-sos-pulse shrink-0" />
        </div>
      </header>

      <SignLayer tier={tier} visible={signOn} phase="alert" />
      <DualTrigger data={data} isLive={isLive} damCoupled={damCoupled} />
      <ShelterBoard
        shelters={damCoupled ? shelters : shelters.filter((s) => s.ward_id === wardId)}
        honesty={
          damCoupled
            ? shelterNote
            : "No dam-corridor shelters in this area. County drainage halls would be seeded here."
        }
        role={role}
        wardId={wardId}
        onChanged={loadShelters}
      />
      <CorroborationCard zone={zone} note={aetherisNote} rule={rule} />

      {alerts.length ? (
        <section>
          <h2 className="text-3xl font-bold tracking-tight">What the desk last logged</h2>
          <ul className="mt-5 space-y-3">
            {alerts.map((a) => (
              <li key={a.id} className="text-sm leading-relaxed">
                <span className="font-bold capitalize">{a.verification.replaceAll("-", " ")}</span>
                {" · "}
                {a.message}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Confirm or kill rumours on the{" "}
            <Link to="/home" className="font-bold text-primary underline underline-offset-4">
              county desk
            </Link>
            . Optional sign-in — not required for SOS.
          </p>
        </section>
      ) : null}
    </div>
  );
}
