import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";

type Flag = { id?: number; project_id?: string; reason?: string; description?: string; ward_id?: string };
type Eligibility = {
  recovery_eligibility_flag?: boolean;
  not_payment?: boolean;
  deny_reasons?: string[];
  criteria?: {
    verified_presence_in_hazard_zone?: boolean;
    region_trigger_met?: boolean;
    active_pre_event_readiness_log?: boolean;
    region_trigger_hours?: number;
    min_hours?: number;
  };
  honesty?: string;
  note?: string;
};

export function VerificationAudit({
  flags,
  eligibility,
  aetherisNote,
  alertsNote,
}: {
  flags: Flag[];
  eligibility: Eligibility | null;
  aetherisNote: string;
  alertsNote: string;
}) {
  const flagOn = Boolean(eligibility?.recovery_eligibility_flag);
  const criteria = eligibility?.criteria;

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Audit, not a payout</h2>
        <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
          Parametric eligibility is a Boolean for county/NGO dispatch. Readiness weights stay 40 / 35 / 25
          — operational, never credit.
        </p>
        <SignSpeak
          intentId="recover.eligibility_not_pay"
          caption={eligibility?.note || eligibility?.honesty}
          className="mt-5"
        />
        <SignSpeak intentId="recover.prove" className="mt-3" />
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/90 p-6 sm:p-8">
        <p className="text-lg font-bold">{flagOn ? "Dispatch flag: yes" : "Dispatch flag: no"}</p>
        <p className="mt-2 text-sm text-muted-foreground">{eligibility?.note}</p>
        {criteria ? (
          <ul className="mt-5 space-y-2 text-sm">
            <li>
              Presence in hazard zone: {criteria.verified_presence_in_hazard_zone ? "verified" : "not verified"}
            </li>
            <li>
              Region hours {criteria.region_trigger_hours ?? 0} / {criteria.min_hours ?? 6} —{" "}
              {criteria.region_trigger_met ? "met" : "below threshold"}
            </li>
            <li>
              Pre-event readiness log: {criteria.active_pre_event_readiness_log ? "active" : "none on this public page"}
            </li>
          </ul>
        ) : null}
        {eligibility?.deny_reasons?.length ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Deny: {eligibility.deny_reasons.join(", ").replaceAll("_", " ")}
          </p>
        ) : null}
        <HonestyNote className="mt-5">
          {eligibility?.honesty || "Not a payment, voucher, or credit score."}
        </HonestyNote>
      </div>

      <div>
        <h3 className="text-xl font-bold tracking-tight">Citizen flags (demo)</h3>
        {flags.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No discrepancy flags yet. Raise them on Before.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {flags.slice(0, 8).map((f, i) => (
              <li key={String(f.id ?? i)}>
                {f.ward_id || "ward"} · {String(f.reason || "").replaceAll("_", " ")} · {f.project_id}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">{alertsNote}</p>
      <HonestyNote>{aetherisNote}</HonestyNote>
    </section>
  );
}
