import { createFileRoute } from "@tanstack/react-router";
import { PhoneSimulator } from "@/components/turkana/PhoneSimulator";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { smsShortcode } from "@/lib/sms-shortcode";
import { sosDialCode } from "@/lib/sos-dial";
import { ussdDialCode } from "@/lib/ussd-dial";

export const Route = createFileRoute("/phone")({
  head: () => ({
    meta: [
      { title: "Feature phone — Rieraa" },
      {
        name: "description",
        content: `SMS ${smsShortcode}, USSD ${ussdDialCode}, SOS ${sosDialCode}, and voice. No login.`,
      },
    ],
  }),
  component: () => (
    <RieraaShell engines={["alma", "elma", "sign"]} slim>
      <PhoneSimulator />
    </RieraaShell>
  ),
});
