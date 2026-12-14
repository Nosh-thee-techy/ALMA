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
  const { wardName } = useRieraa();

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
