/**
 * Farmer After app on its own host (after.localhost / after.*).
 * Not part of the operator desk.
 */
import { createFileRoute } from "@tanstack/react-router";
import { FarmerAfterApp } from "@/components/turkana/FarmerAfterApp";

export const Route = createFileRoute("/readiness")({
  head: () => ({
    meta: [
      { title: "Readiness — farmer dashboard" },
      {
        name: "description",
        content: "Farmer readiness for a Juja farm: this week’s actions, Alma, and the feature phone. Same SMS tips as USSD 7.",
      },
    ],
  }),
  component: FarmerAfterApp,
});
