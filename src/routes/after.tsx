import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { SignLayer } from "@/components/rieraa/SignLayer";
import { engineBaseUrl } from "@/lib/alma-engine";
import { useRieraa } from "@/lib/rieraa";
import { roleLine, stageBlurb } from "@/lib/rieraa-copy";

export const Route = createFileRoute("/after")({
  head: () => ({
    meta: [{ title: "After — Rieraa" }],
  }),
  component: () => (
    <RieraaShell engines={["alma", "elma", "aetheris"]}>
      <AfterBody />
    </RieraaShell>
  ),
});

type Service = { id: string; title: string; body: string };
type Zone = { name: string; challenge_window: string; escrow: string; agreement: string };

function AfterBody() {
  const { role, wardId, signOn } = useRieraa();
  const [services, setServices] = useState<Service[]>([]);
  const [zone, setZone] = useState<Zone | null>(null);
  const [honesty, setHonesty] = useState("");

  useEffect(() => {
    const q = role ? `?role=${encodeURIComponent(role)}` : "";
    fetch(`${engineBaseUrl()}/api/rieraa/recovery-services${q}`)
      .then((r) => r.json())
      .then((j) => {
        setServices(j.services || []);
        if (j.honesty) setHonesty(j.honesty);
      })
      .catch(() => setServices([]));
    fetch(`${engineBaseUrl()}/api/aetheris/status?ward_id=${encodeURIComponent(wardId)}`)
      .then((r) => r.json())
      .then((j) => setZone((j.zones || [])[0] || null))
      .catch(() => setZone(null));
  }, [role, wardId]);

  return (
    <div className="space-y-12">
      <header className="rieraa-basin max-w-3xl pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-act">After the event</p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
          Go home. Then prove what happened.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{stageBlurb("after")}</p>
        <p className="mt-4 text-base font-medium">{roleLine(role, "after")}</p>
      </header>

      <SignLayer tier="watch" visible={signOn} />

      <section className="grid gap-4 md:grid-cols-2">
        {services.map((s, i) => (
          <article key={s.id} className="rieraa-card rounded-[1.75rem] border border-border/80 bg-card/90 p-6 sm:p-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-act">
              {String(i + 1).padStart(2, "0")}
            </p>
            <h2 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">{s.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
          </article>
        ))}
      </section>
      {honesty ? <HonestyNote>{honesty}</HonestyNote> : null}

      <section className="rounded-[2rem] border border-border/80 bg-card/90 p-6 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">
          ALMA verification · Aetheris sandbox
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight">Audit, not a payout</h2>
        <ul className="mt-5 space-y-3 text-sm leading-relaxed text-muted-foreground">
          <li>Alerts stay Unconfirmed / Confirmed / False alarm on the county desk.</li>
          <li>Readiness scores are operational (40 / 35 / 25) — never credit.</li>
          <li>Parametric eligibility is a Boolean flag for dispatch. Not money. Not insurance.</li>
          {zone ? (
            <li>
              {zone.name}: {zone.agreement.replaceAll("_", " ")} · challenge {zone.challenge_window.replaceAll("_", " ")}{" "}
              · escrow {zone.escrow.replaceAll("_", " ")} (testnet / sandbox).
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
