import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";

export type AetherisZone = {
  id: string;
  name: string;
  radar: string;
  rainfall: string;
  agreement: string;
  quorum: boolean;
  challenge_window: string;
  escrow: string;
};

export function CorroborationCard({
  zone,
  note,
  rule,
}: {
  zone: AetherisZone | null;
  note: string;
  rule?: string;
}) {
  return (
    <section>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Radar vs rain</h2>
      <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
        {rule || "Rainfall alone cannot open a corroboration trigger. Sandbox / testnet — not Sentinel-1."}
      </p>
      <SignSpeak intentId="aetheris.sandbox" caption={rule || note} className="mt-5" />
      {zone ? (
        <div className="mt-6 overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/90">
          <div className="grid sm:grid-cols-2">
            <div className="p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Radar</p>
              <p className="mt-2 text-2xl font-bold capitalize">{zone.radar.replaceAll("_", " ")}</p>
            </div>
            <div className="border-t border-border/70 p-6 sm:border-l sm:border-t-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Rainfall</p>
              <p className="mt-2 text-2xl font-bold capitalize">{zone.rainfall.replaceAll("_", " ")}</p>
            </div>
          </div>
          <div className="border-t border-border/70 px-6 py-5 text-sm leading-relaxed">
            <p className="font-bold">{zone.name}</p>
            <p className="mt-1 text-muted-foreground">
              {zone.agreement.replaceAll("_", " ")} · quorum {zone.quorum ? "yes" : "no"} · challenge{" "}
              {zone.challenge_window.replaceAll("_", " ")} · escrow {zone.escrow.replaceAll("_", " ")}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          No sandbox snapshot for this ward. The frozen rule still applies: rainfall alone cannot open.
        </p>
      )}
      <HonestyNote className="mt-4">{note}</HonestyNote>
    </section>
  );
}
