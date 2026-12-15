import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BasinStageMap } from "@/components/rieraa/BasinStageMap";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { FarmerAfterApp } from "@/components/turkana/FarmerAfterApp";
import { isFarmerAppHost } from "@/lib/farmer-app";
import { useRieraa } from "@/lib/rieraa";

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
    <RieraaShell landing engines={["alma", "elma", "aetheris", "sign"]}>
      <HomeBody />
    </RieraaShell>
  );
}

function HomeBody() {
  const { wardName, damCoupled, setStage } = useRieraa();

  if (!damCoupled) {
    return (
      <div>
        <div className="rounded-[1.75rem] border border-border/80 bg-card/90 p-6 sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
            Nairobi · urban rain
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            Rain and drains. No dam in this picture.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            First responders here watch flash flood and blocked drainage — not Gibe III. Switch the
            area to Omo–Turkana when you need rain + dam.
          </p>
          <nav className="mt-8 grid gap-3 sm:grid-cols-3" aria-label="Stages">
            {(
              [
                ["/before", "before", "Before", "Prepare while the sky is still deciding."],
                ["/during", "during", "During", "Rain is in the city. Act."],
                ["/after", "after", "After", "Go home. Then prove what happened."],
              ] as const
            ).map(([href, id, label, beat]) => (
              <Link
                key={id}
                to={href}
                onClick={() => setStage(id)}
                className="rounded-2xl border border-border/80 bg-background px-4 py-4 hover:border-foreground/40"
              >
                <p className="text-lg font-bold">{label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{beat}</p>
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          You are in <strong className="text-foreground">{wardName}</strong>. Emergency?{" "}
          <Link to="/sos" className="font-bold text-risk-severe underline underline-offset-4">
            Open SOS
          </Link>{" "}
          — never behind an account.
        </p>
      </div>
    );
  }

  return (
    <div>
      <BasinStageMap />
      <p className="mt-5 text-sm text-muted-foreground">
        You are in <strong className="text-foreground">{wardName}</strong>. Emergency?{" "}
        <Link to="/sos" className="font-bold text-risk-severe underline underline-offset-4">
          Open SOS
        </Link>{" "}
        — never behind an account.
      </p>
    </div>
  );
}
