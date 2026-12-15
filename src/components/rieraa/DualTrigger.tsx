import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import type { LiveBasin } from "@/lib/alma-engine";

export function DualTrigger({
  data,
  isLive,
  damCoupled = true,
}: {
  data: LiveBasin;
  isLive: boolean;
  damCoupled?: boolean;
}) {
  const rain = data.rainfallTrigger;
  const dam = data.damTrigger;
  if (!damCoupled) {
    return (
      <section className="overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/90">
        <div className="p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Rain / local flood
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{rain.label}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{rain.detail}</p>
          <SignSpeak intentId="alert.rain_only" caption={rain.detail} className="mt-4" />
        </div>
        <div className="border-t border-border/70 px-6 py-4 sm:px-8">
          <HonestyNote>
            This area has no dam in the operating picture. Responders see rainfall and drainage — not
            Gibe III.
          </HonestyNote>
        </div>
      </section>
    );
  }
  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/90 shadow-[0_16px_36px_oklch(0.28_0.04_50_/_0.08)]">
      <div className="grid md:grid-cols-2">
        <div className="p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Rain arrival
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{rain.label}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{rain.detail}</p>
        </div>
        <div className="border-t border-border/70 p-6 sm:p-8 md:border-l md:border-t-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Dam release pressure
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{dam.label}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{dam.detail}</p>
        </div>
      </div>
      <div className="border-t border-border/70 px-6 py-4 sm:px-8">
        <SignSpeak
          intentId="alert.dual_trigger"
          caption={`${rain.label}. ${dam.label}.`}
          className="mb-4"
        />
        <HonestyNote>
          {isLive
            ? "Same compound-risk number as the county desk. Open-Meteo rain is live; dam is estimated unless a partner feed is wired."
            : "Engine fallback — mock rain + estimated dam. Not live Gibe III SCADA."}
        </HonestyNote>
      </div>
    </section>
  );
}
