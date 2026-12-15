import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import { cn } from "@/lib/utils";

export type WhyNoRainsData = {
  kind?: string;
  headline?: string;
  body?: string;
  outlook?: string;
  rain_24h_mm?: number;
  rain_3d_forecast_mm?: number;
  does_not_override_tier?: boolean;
  engine?: string;
  drought_label?: string | null;
  drought?: {
    intro?: string;
    whatThisMeans?: string[];
    label?: string;
  } | null;
  stamp?: {
    status?: string;
    note?: string;
    actor?: string | null;
    at?: number | null;
    honesty?: string;
  };
  prep_help?: {
    situation_label?: string;
    you_should_be?: string;
    next_moves?: string[];
    how_to_get_better?: string;
    where_to_get_help?: { name?: string; full?: string; line?: string };
    honesty?: string;
    data_quality?: string;
    location_label?: string;
    hazard_mode?: string;
  } | null;
};

const KIND_NOTE: Record<string, string> = {
  non_occurrence: "Dry catchment — not a flood all-clear",
  watch_shift: "Timing watch — not a siren",
  in_season: "Rain is in the signal — flood still needs the dam overlap",
  offline: "Engine offline — not an all-clear",
};

export function WhyNoRains({ why }: { why: WhyNoRainsData | null }) {
  const kind = why?.kind || "offline";
  const dry = kind === "non_occurrence";
  const means = why?.drought?.whatThisMeans?.slice(0, 2) || [];
  const signIntent =
    kind === "non_occurrence"
      ? "alert.rain_not_arrived"
      : why?.prep_help?.where_to_get_help
        ? "prep.where_help"
        : "prep.this_week";
  const signCaption =
    why?.prep_help?.situation_label || why?.headline || why?.body || why?.prep_help?.next_moves?.[0];

  return (
    <section
      className={cn(
        "overflow-hidden rounded-[2rem] border shadow-[0_18px_40px_oklch(0.28_0.04_50_/_0.08)]",
        dry ? "border-border bg-dust/70" : "border-border/80 bg-card/90",
      )}
    >
      <div className="grid gap-0 lg:grid-cols-[1.4fr_0.9fr]">
        <div className="p-6 sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">ALMA outlook</p>
          <h2 className="mt-4 max-w-[18ch] text-3xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            {why?.prep_help?.situation_label || why?.headline || "Reading the catchment…"}
          </h2>
          <SignSpeak intentId={signIntent} caption={signCaption} className="mt-5" />
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {why?.body}
          </p>
          <p className="mt-6 inline-block rounded-full bg-background/80 px-3 py-1 text-xs font-bold">
            {KIND_NOTE[kind] || KIND_NOTE.offline}
          </p>
          {dry && why?.drought?.intro ? (
            <p className="mt-5 max-w-xl text-sm leading-relaxed">{why.drought.intro}</p>
          ) : null}
          {means.length ? (
            <ul className="mt-4 max-w-xl space-y-2 text-sm leading-relaxed">
              {means.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
          {why?.prep_help?.next_moves?.length ? (
            <div className="mt-6 max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Next for {why.prep_help.location_label || "this place"}
              </p>
              <p className="mt-2 text-sm leading-relaxed">{why.prep_help.next_moves[0]}</p>
              {why.prep_help.how_to_get_better ? (
                <p className="mt-2 text-sm leading-relaxed">{why.prep_help.how_to_get_better}</p>
              ) : null}
              {why.prep_help.where_to_get_help ? (
                <p className="mt-2 text-sm leading-relaxed">
                  <span className="font-bold">
                    {why.prep_help.where_to_get_help.name || "Help"} ·{" "}
                  </span>
                  {why.prep_help.where_to_get_help.line}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <aside className="border-t border-border/70 bg-background/40 p-6 sm:p-10 lg:border-l lg:border-t-0">
          <dl className="space-y-6">
            <Measure label="Engine input · last 24h" value={`${fmtMm(why?.rain_24h_mm)} mm`} />
            <Measure label="Engine input · 3-day" value={`${fmtMm(why?.rain_3d_forecast_mm)} mm`} />
            <Measure label="Outlook trend" value={why?.outlook || "—"} />
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Organizer stamp
              </dt>
              <dd className="mt-1 text-2xl font-bold tracking-tight">
                {(why?.stamp?.status || "unconfirmed") === "confirmed" ? "Confirmed" : "Unconfirmed"}
              </dd>
              {why?.stamp?.note ? (
                <p className="mt-1 text-xs text-muted-foreground">{why.stamp.note}</p>
              ) : null}
            </div>
          </dl>
          <HonestyNote className="mt-8">
            {`${why?.engine || "ALMA outlook (rules, not ML)"} — never overrides the flood tier. mm is input, not the headline. ${why?.prep_help?.honesty || why?.stamp?.honesty || "Open-Meteo is live; help copy is seeded, not a KALRO API."}`}
          </HonestyNote>
        </aside>
      </div>
    </section>
  );
}

function Measure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums tracking-tight">{value}</dd>
    </div>
  );
}

function fmtMm(n: number | undefined) {
  if (n == null || Number.isNaN(n)) return "—";
  return Number(n).toFixed(1);
}
