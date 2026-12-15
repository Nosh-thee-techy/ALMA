import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { FarmerReadinessOffer } from "@/components/rieraa/FarmerReadinessOffer";
import { StageGate } from "@/components/rieraa/StageGate";
import { SignLayer } from "@/components/rieraa/SignLayer";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import { VerificationAudit } from "@/components/rieraa/VerificationAudit";
import { engineBaseUrl } from "@/lib/alma-engine";
import { useAuth } from "@/lib/auth";
import { useRieraa } from "@/lib/rieraa";
import { roleLine, stageBlurb } from "@/lib/rieraa-copy";

export const Route = createFileRoute("/after")({
  head: () => ({
    meta: [{ title: "After — Rieraa" }],
  }),
  component: () => (
    <StageGate engines={["alma", "elma", "aetheris", "sign"]}>
      <AfterBody />
    </StageGate>
  ),
});

type Service = { id: string; title: string; body: string };

function AfterBody() {
  const { session } = useAuth();
  const desk = Boolean(session);
  const { role, signOn } = useRieraa();
  const [services, setServices] = useState<Service[]>([]);
  const [honesty, setHonesty] = useState("");
  const [flags, setFlags] = useState<Array<Record<string, string>>>([]);
  const [alertsNote, setAlertsNote] = useState(
    "Alert verification (Unconfirmed / Confirmed / False alarm) lives on the county desk.",
  );
  const [aetherisNote, setAetherisNote] = useState("Aetheris challenge/escrow is sandbox / testnet.");
  const [eligibility, setEligibility] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const q = role ? `?role=${encodeURIComponent(role)}` : "";
    fetch(`${engineBaseUrl()}/api/rieraa/recovery-services${q}`)
      .then((r) => r.json())
      .then((j) => {
        setServices(j.services || []);
        if (j.honesty) setHonesty(j.honesty);
      })
      .catch(() => setServices([]));
    fetch(`${engineBaseUrl()}/api/rieraa/audit`)
      .then((r) => r.json())
      .then((j) => {
        setFlags(j.flags || []);
        if (j.alerts_note) setAlertsNote(j.alerts_note);
        if (j.aetheris?.honesty) setAetherisNote(j.aetheris.honesty);
      })
      .catch(() => setFlags([]));
    fetch(`${engineBaseUrl()}/api/rieraa/eligibility-preview`)
      .then((r) => r.json())
      .then(setEligibility)
      .catch(() => setEligibility(null));
  }, [role]);

  return (
    <div className="space-y-16">
      <header className="rieraa-basin max-w-3xl pb-4">
        <h1 className="text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
          Recover — go home, then prove what happened.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{stageBlurb("after")}</p>
        {desk ? <p className="mt-4 text-base font-medium">{roleLine(role, "after")}</p> : null}
      </header>

      <SignLayer tier="watch" visible={signOn} phase="recover" />

      <section>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Local recovery, not a second checklist</h2>
        <SignSpeak intentId="recover.where_help" className="mt-5" />
        {services.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No recovery pointers yet — county lines appear when the engine is up. Farmer tasks live in
            Readiness.
          </p>
        ) : (
          <ul className="mt-6 space-y-6">
            {services.map((s) => (
              <li key={s.id} className="max-w-2xl">
                <h3 className="text-xl font-bold tracking-tight">{s.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ul>
        )}
        {honesty ? <HonestyNote className="mt-6">{honesty}</HonestyNote> : null}
      </section>

      {desk ? (
        <VerificationAudit
          flags={flags}
          eligibility={eligibility}
          aetherisNote={aetherisNote}
          alertsNote={alertsNote}
        />
      ) : (
        <FarmerReadinessOffer />
      )}
    </div>
  );
}
