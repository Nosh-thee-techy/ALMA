import { Link } from "@tanstack/react-router";
import { ussdDialCode } from "@/lib/ussd-dial";

/** Farmer product is readiness — not a toggle on the county stages. */
export function FarmerReadinessOffer({ compact = false }: { compact?: boolean }) {
  return (
    <aside className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-6">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Farmer readiness</h2>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
        {compact
          ? `Your crops, animals, and this week’s actions. Same tips as SMS and USSD ${ussdDialCode}.`
          : "This is the farmer dashboard: what the climate is doing to your plots, what to do this week, talk to Alma, or dial the feature phone. It is not the county desk, and it is not a Before/After toggle."}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          to="/readiness"
          className="inline-flex h-11 items-center bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90"
        >
          Open readiness
        </Link>
        {!compact ? (
          <Link
            to="/phone"
            className="inline-flex h-11 items-center border border-border px-5 text-sm font-semibold hover:border-foreground/40"
          >
            Feature phone
          </Link>
        ) : null}
      </div>
    </aside>
  );
}
