import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MarketingLanding } from "@/components/marketing/MarketingLanding";
import { FarmerAfterApp } from "@/components/turkana/FarmerAfterApp";
import { isFarmerAppHost } from "@/lib/farmer-app";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rieraa — first-line responders, agricultural organizations, and farmers" },
      {
        name: "description",
        content:
          "We help first-line responders and agricultural organizations. We help the farmer. Sign in to the desk. SOS never needs an account.",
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
  return <MarketingLanding />;
}
