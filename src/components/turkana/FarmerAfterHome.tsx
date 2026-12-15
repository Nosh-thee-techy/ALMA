import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { AfterPhaseCard, type AfterPayload } from "@/components/turkana/AfterPhaseCard";
import { Button } from "@/components/ui/button";
import { farmerCopy, type FarmerLang } from "@/lib/farmer-locale";
import { cn } from "@/lib/utils";

type Asset = { kind: string; name: string; howTheyAre: string };
type Gap = {
  youAre?: string;
  youShouldBe?: string;
  howToGetBetter?: string[];
  whereToGetHelp?: string;
  helpSource?: string;
  done?: number;
  total?: number;
};
type Climate = {
  place?: string;
  summary?: string;
  prediction?: string;
  phasePlain?: string;
  climateState?: string;
  situationLabel?: string;
  locationLabel?: string;
  hazardMode?: string;
  howToGetBetter?: string;
  whereToGetHelp?: string;
  helpSource?: string;
  honesty?: string;
  dataQuality?: string;
};

function PlayAlma({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="mt-3 text-sm font-bold text-primary disabled:opacity-60"
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function FarmerSection({
  title,
  titleId,
  children,
  className,
  titleClassName,
}: {
  title: string;
  titleId: string;
  children: ReactNode;
  className?: string;
  titleClassName?: string;
}) {
  return (
    <section className={className} aria-labelledby={titleId}>
      <h2 id={titleId} className={cn("text-base font-bold leading-snug", titleClassName)}>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function FarmerAfterHome({
  lang,
  hazard,
  bannerClass,
  onRed,
  climate,
  gap,
  assets,
  smsTip,
  eligible,
  interestLogged,
  almaBusy,
  onSpeak,
  onRecovery,
  onSignOut,
  afterPhase,
  afterBusyId,
  onAfterComplete,
}: {
  lang: FarmerLang;
  hazard: string;
  bannerClass: string;
  onRed: boolean;
  climate: Climate;
  gap: Gap;
  assets: Asset[];
  smsTip?: string;
  eligible: boolean;
  interestLogged: boolean;
  almaBusy: boolean;
  onSpeak: (topic: string) => void;
  onRecovery: () => void;
  onSignOut: () => void;
  afterPhase?: AfterPayload | null;
  afterBusyId?: number | null;
  onAfterComplete?: (actionId: number) => void;
}) {
  const copy = farmerCopy(lang);
  const ink = onRed ? "text-risk-severe-foreground" : "text-foreground";
  const muted = onRed ? "opacity-95" : "text-muted-foreground";
  const situationLine =
    climate.situationLabel || climate.prediction || climate.summary || climate.phasePlain;
  const tips = gap.howToGetBetter || [];
  const helpText = gap.whereToGetHelp || climate.whereToGetHelp;
  const helpSource = gap.helpSource || climate.helpSource;
  const hazardNote =
    climate.hazardMode === "rain_drainage"
      ? "Rain and blocked drains, not a dam."
      : climate.hazardMode === "rain_dam"
        ? "Rain can meet a dam pulse."
        : null;

  return (
    <div className="flex flex-col gap-8">
      <FarmerSection
        title={copy.situation}
        titleId="farmer-situation"
        className={cn("rounded-xl border-2 p-4", bannerClass)}
        titleClassName={ink}
      >
        <p className={cn("text-2xl font-bold leading-none", ink)}>Hazard {hazard}</p>
        {situationLine ? (
          <p className={cn("mt-2 text-sm font-medium leading-snug", muted)}>{situationLine}</p>
        ) : null}
        <PlayAlma
          label={`${copy.playVoice} — ${copy.situation}`}
          disabled={almaBusy}
          onClick={() => onSpeak("home")}
        />
      </FarmerSection>

      <FarmerSection
        title={copy.gapTitle}
        titleId="farmer-gap"
        className="rounded-xl border border-border bg-card px-4 py-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-bold text-muted-foreground">{copy.youAre}</p>
            <p className="mt-1 text-sm font-bold leading-snug">{gap.youAre}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-muted-foreground">{copy.youShould}</p>
            <p className="mt-1 text-sm font-bold leading-snug">{gap.youShouldBe}</p>
          </div>
        </div>
        <PlayAlma
          label={`${copy.playVoice} — ${copy.gapTitle}`}
          disabled={almaBusy}
          onClick={() => onSpeak("gap")}
        />
      </FarmerSection>

      <FarmerSection
        title={copy.climateHere}
        titleId="farmer-climate"
        titleClassName="border-b border-border pb-2"
      >
        <p className="text-sm leading-relaxed">
          {[climate.place, climate.locationLabel].filter(Boolean).join(" · ")}
          {hazardNote ? ` — ${hazardNote}` : ""}
        </p>
        {climate.summary && climate.summary !== situationLine ? (
          <p className="mt-2 text-sm leading-relaxed">{climate.summary}</p>
        ) : null}
        {climate.phasePlain && climate.phasePlain !== situationLine ? (
          <p className="mt-2 text-sm leading-relaxed">{climate.phasePlain}</p>
        ) : null}
        {climate.dataQuality ? (
          <p className="mt-2 text-[11px] font-medium text-muted-foreground">
            Help copy is {climate.dataQuality}
            {climate.dataQuality === "seeded" ? " — not a live KALRO API." : "."}
          </p>
        ) : null}
        <PlayAlma
          label={`${copy.playVoice} — ${copy.climateHere}`}
          disabled={almaBusy}
          onClick={() => onSpeak("climate")}
        />
      </FarmerSection>

      <FarmerSection
        title={copy.myCrops}
        titleId="farmer-assets"
        className="rounded-xl bg-dust px-4 py-4"
      >
        {assets.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Register crops, animals, or fishing gear so Alma can speak to them by name.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {assets.map((asset) => (
              <li key={`${asset.kind}-${asset.name}`} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-bold capitalize">
                  {asset.kind === "crop" ? "Crop" : asset.kind === "animal" ? "Animal" : "Gear"} ·{" "}
                  {asset.name}
                </p>
                <p className="mt-1 text-sm leading-relaxed">{asset.howTheyAre}</p>
              </li>
            ))}
          </ul>
        )}
        <PlayAlma
          label={`${copy.playVoice} — ${copy.myCrops}`}
          disabled={almaBusy}
          onClick={() => onSpeak("assets")}
        />
      </FarmerSection>

      {(tips.length > 0 || helpText) && (
        <section aria-labelledby="farmer-next">
          {tips.length > 0 ? (
            <>
              <h2 id="farmer-next" className="border-b border-border pb-2 text-base font-bold leading-snug">
                {copy.getBetter}
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
                {tips.map((tip) => (
                  <li key={tip.slice(0, 48)}>{tip}</li>
                ))}
              </ol>
              <PlayAlma
                label={`${copy.playVoice} — ${copy.getBetter}`}
                disabled={almaBusy}
                onClick={() => onSpeak("gap")}
              />
            </>
          ) : (
            <h2 id="farmer-next" className="sr-only">
              {copy.getHelp}
            </h2>
          )}
          {helpText ? (
            <div className={cn(tips.length > 0 && "mt-6")}>
              <h3 className="border-b border-border pb-2 text-base font-bold leading-snug">{copy.getHelp}</h3>
              <p className="mt-3 text-sm leading-relaxed">
                {helpSource ? <span className="font-bold">{helpSource} · </span> : null}
                {helpText}
              </p>
              {climate.honesty ? (
                <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{climate.honesty}</p>
              ) : null}
              <PlayAlma
                label={`${copy.playVoice} — ${copy.getHelp}`}
                disabled={almaBusy}
                onClick={() => onSpeak("help")}
              />
            </div>
          ) : null}
        </section>
      )}

      {smsTip ? (
        <p className="rounded-xl bg-dust px-4 py-3 text-sm leading-relaxed">
          <span className="font-bold">SMS · </span>
          {smsTip}
        </p>
      ) : null}

      {afterPhase?.ok && onAfterComplete ? (
        <AfterPhaseCard
          payload={afterPhase}
          lang={lang}
          busyId={afterBusyId}
          onComplete={onAfterComplete}
        />
      ) : null}

      {eligible && (
        <div className="rounded-xl border border-border bg-card px-4 py-4">
          <p className="text-sm font-bold">Recovery follow-up</p>
          <p className="mt-1 text-sm leading-relaxed">
            Parametric flag — you were in the hazard zone with a pre-event log. Not a payment.
          </p>
          <Button
            type="button"
            className="mt-3 h-12 w-full bg-act font-bold text-act-foreground hover:bg-act/90"
            disabled={interestLogged}
            onClick={onRecovery}
          >
            {interestLogged ? "Interest logged" : "Log my interest"}
          </Button>
        </div>
      )}

      <button
        type="button"
        onClick={onSignOut}
        className="inline-flex items-center gap-1 text-sm font-bold text-primary"
      >
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );
}
