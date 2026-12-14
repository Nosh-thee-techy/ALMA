import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FarmerAfterApp } from "@/components/turkana/FarmerAfterApp";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { isFarmerAppHost } from "@/lib/farmer-app";
import { RIERAA_STAGES, useRieraa } from "@/lib/rieraa";
import { ENGINE_ATTRIBUTIONS } from "@/lib/rieraa-copy";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rieraa — Before, During, After" },
      {
        name: "description",
        content:
          "One climate-resilience platform for the Omo–Turkana basin. SOS without sign-up. Before, during, and after a climatic event.",
      },
    ],
  }),
  component: LandingOrFarmer,
});

function LandingOrFarmer() {
  const [farmer, setFarmer] = useState(false);

  useEffect(() => {
    setFarmer(isFarmerAppHost());
  }, []);

  if (farmer) return <FarmerAfterApp />;
  return (
    <RieraaShell engines={["alma", "elma", "aetheris", "sign"]}>
      <HomeBody />
    </RieraaShell>
  );
}

function HomeBody() {
  const { role, wardName, skipRole } = useRieraa();

  return (
    <div className="space-y-16">
      <section className="rieraa-basin pb-6">
        <p className="text-xs font-bold uppercase tracking-[0.32em] text-primary">Omo River · Lake Turkana</p>
        <h1 className="mt-5 max-w-4xl text-5xl font-bold leading-[0.92] tracking-tight sm:text-7xl lg:text-8xl">
          Before the water.
          <span className="mt-2 block text-primary">During the collision.</span>
          <span className="mt-2 block">After you go home.</span>
        </h1>
        <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
          One platform for the basin. ALMA watches rain against the dam. ELMA shows shelters and county
          paper versus field. Aetheris says whether radar and rainfall agree — sandbox, never a payout.
          Sign rides along as a channel, not a separate app.
        </p>
        <p className="mt-5 text-sm font-medium">
          You are in <strong>{wardName}</strong>
          {role ? `. Role: ${role}.` : ". Role skipped — tap a pill anytime."}{" "}
          {!role ? (
            <button type="button" onClick={skipRole} className="font-bold text-primary underline underline-offset-4">
              Stay skipped
            </button>
          ) : null}
        </p>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        {RIERAA_STAGES.map((s, i) => (
          <Link
            key={s.id}
            to={`/${s.id}` as "/before" | "/during" | "/after"}
            className="rieraa-card group rounded-3xl border border-border/80 bg-card/90 p-6 sm:p-7"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-muted-foreground">
              {String(i + 1).padStart(2, "0")} · {s.label}
            </p>
            <h2 className="mt-4 text-2xl font-bold tracking-tight group-hover:text-primary sm:text-3xl">{s.beat}</h2>
            <p className="mt-6 text-sm font-bold text-primary">Open this stage →</p>
          </Link>
        ))}
      </section>

      <section className="relative overflow-hidden rounded-[2rem] bg-foreground px-6 py-10 text-background sm:px-12 sm:py-14">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-risk-severe/50 blur-2xl"
          aria-hidden
        />
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-background/55">Zero-friction SOS</p>
        <h2 className="mt-4 max-w-xl text-3xl font-bold tracking-tight sm:text-5xl">
          Emergency help is never behind an account.
        </h2>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-background/75 sm:text-lg">
          The red SOS control is on every public screen. Dedicated USSD *384*96429# and voice still work
          when the website does not.
        </p>
        <Link
          to="/sos"
          className="rieraa-sos-pulse mt-8 inline-flex rounded-full bg-risk-severe px-7 py-3.5 text-sm font-bold text-risk-severe-foreground"
        >
          Open SOS now
        </Link>
      </section>

      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Attributions</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ENGINE_ATTRIBUTIONS.map((e) => (
            <li key={e.id} className="rounded-2xl border border-border/80 bg-card/70 px-5 py-5">
              <p className="text-xs font-bold uppercase tracking-widest text-primary">{e.name}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{e.job}</p>
            </li>
          ))}
        </ul>
        <div className="mt-5">
          <HonestyNote>Seeds and sandbox — not live government or satellite feeds until those are wired.</HonestyNote>
        </div>
      </section>
    </div>
  );
}
