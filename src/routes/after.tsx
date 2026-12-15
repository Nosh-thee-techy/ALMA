/**
 * Farmer After — phone UI. Not the county desk.
 * Organizers fire the trigger from Home.
 */
import { createFileRoute } from "@tanstack/react-router";
import { FarmerAfterApp } from "@/components/turkana/FarmerAfterApp";

export const Route = createFileRoute("/after")({
  head: () => ({
    meta: [
      { title: "After — farmer recovery" },
      {
        name: "description",
        content: "Farmer After in Juja: rain-flood recovery, prototype payout, Sign. Same app as Readiness.",
      },
    ],
  }),
  component: FarmerAfterApp,
});
