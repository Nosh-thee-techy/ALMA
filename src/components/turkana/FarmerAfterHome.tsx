import type { ReactNode } from "react";
import {
  AudioLines,
  ClipboardCheck,
  CloudRain,
  Hand,
  LogOut,
  MessageSquare,
  Mic,
} from "lucide-react";
import { AfterPhaseCard, type AfterPayload } from "@/components/turkana/AfterPhaseCard";
import { FarmerElmaCards, type FarmerElmaPayload } from "@/components/turkana/FarmerElmaCards";
import { FarmerLangChips } from "@/components/turkana/FarmerPhoneShell";
import { CartoonSigner } from "@/components/rieraa/CartoonSigner";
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
type MonthMark = {
  month: number;
  short: string;
  name: string;
  mark: string;
  now?: boolean;
};
type LifeStage = { id: string; label: string; now?: boolean };
export type PlotCrop = {
  name: string;
  line: string;
  ok?: boolean;
  stage?: string;
  stageLabel?: string;
  nowLine?: string;
  days?: string;
  waterNeed?: string;
  months?: MonthMark[];
  stages?: LifeStage[];
};
export type PlotAdvice = {
  soilFeel?: string;
  soilLine?: string;
  rainLine?: string;
  rainNext48Mm?: number;
  nextMove?: string;
  statusLine?: string;
  crops?: PlotCrop[];
  lifecycle?: PlotCrop[];
  irrigation?: {
    action?: string;
    title?: string;
    line?: string;
    when?: string;
    honesty?: string;
    crops?: { name?: string; stage?: string; turn?: string }[];
  };
  calendarHonesty?: string;
  alsoPlant?: { name: string; line: string; ok?: boolean }[];
  hoeHint?: string;
  honesty?: string;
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
  rainSource?: string;
  rain7dMm?: number;
  rain24hMm?: number;
};

function MonthStrip({ months }: { months: MonthMark[] }) {
  if (!months.length) return null;
  return (
    <ol className="mt-3 grid grid-cols-12 gap-0.5" aria-label="Season months">
      {months.map((m) => (
        <li key={m.month}>
          <span
            className={cn(
              "flex h-8 items-center justify-center rounded-md text-[11px] font-bold",
              m.now
                ? "bg-white text-[#111]"
                : m.mark === "plant" || m.mark === "both"
                  ? "bg-white/15 text-foreground"
                  : m.mark === "harvest"
                    ? "ring-1 ring-border"
                    : "text-muted-foreground",
            )}
            title={m.name}
          >
            {m.short}
          </span>
        </li>
      ))}
    </ol>
  );
}

function StageRow({ stages }: { stages: LifeStage[] }) {
  if (!stages.length) return null;
  return (
    <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Plant stages">
      {stages.map((s) => (
        <li
          key={s.id}
          className={cn(
            "rounded-md px-2 py-1 text-[11px] font-bold",
            s.now ? "bg-white text-[#111]" : "bg-secondary text-secondary-foreground",
          )}
        >
          {s.label}
        </li>
      ))}
    </ol>
  );
}

function FarmerSection({
  title,
  titleId,
  children,
  className,
}: {
  title: string;
  titleId: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className} aria-labelledby={titleId}>
      <h2 id={titleId} className="text-base font-bold leading-snug">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function QuickTile({
  icon: Icon,
  label,
  badge,
  accent,
  onClick,
}: {
  icon: typeof Mic;
  label: string;
  badge?: string;
  accent?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex min-h-[5.25rem] flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition active:scale-[0.98]",
        accent
          ? "border-[#ff7a3d]/35 bg-[#ff7a3d]/12 hover:bg-[#ff7a3d]/18"
          : "border-white/10 bg-white/5 hover:bg-white/8",
      )}
    >
      {badge ? (
        <span className="absolute right-3 top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c2410c] px-1.5 text-[10px] font-bold text-[#fff7ed]">
          {badge}
        </span>
      ) : null}
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl",
          accent ? "bg-[#c2410c]/30 text-[#ffb38a]" : "bg-white/10 text-white",
        )}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="text-xs font-semibold leading-tight">{label}</span>
    </button>
  );
}

export function FarmerAfterHome({
  lang,
  climate,
  gap,
  assets,
  plot,
  smsTip,
  eligible,
  interestLogged,
  onRecovery,
  onSignOut,
  afterPhase,
  afterBusyId,
  onAfterComplete,
  onLang,
  onSpeakAlma,
  onAskAlma,
  onDidThis,
  onPlotTip,
  onSignOn,
  speaking = false,
  todoCount = 0,
  elma,
}: {
  lang: FarmerLang;
  hazard?: string;
  bannerClass?: string;
  onRed?: boolean;
  climate: Climate;
  gap: Gap;
  assets: Asset[];
  plot?: PlotAdvice | null;
  smsTip?: string;
  eligible: boolean;
  interestLogged: boolean;
  almaBusy?: boolean;
  onSpeak?: (topic: string) => void;
  onRecovery: () => void;
  onSignOut: () => void;
  afterPhase?: AfterPayload | null;
  afterBusyId?: number | null;
  onAfterComplete?: (actionId: number) => void;
  onLang?: (lang: FarmerLang) => void;
  onSpeakAlma: () => void;
  onAskAlma: () => void;
  onDidThis: () => void;
  onPlotTip: () => void;
  onSignOn: () => void;
  speaking?: boolean;
  todoCount?: number;
  elma?: FarmerElmaPayload | null;
}) {
  const copy = farmerCopy(lang);
  const helpText = gap.whereToGetHelp || climate.whereToGetHelp;
  const helpSource = gap.helpSource || climate.helpSource;
  const nextMove = plot?.nextMove || gap.youShouldBe;
  const place = climate.place || "Juja";
  const cropName = plot?.crops?.[0]?.name || assets.find((a) => a.kind === "crop")?.name || "Maize";
  const statusLine = plot?.statusLine || copy.plotStatusUnknown;
  const cropCards = plot?.crops?.length
    ? plot.crops
    : assets
        .filter((a) => a.kind === "crop")
        .map((a) => ({ name: a.name, line: a.howTheyAre, ok: true }));

  return (
    <div className="flex flex-col gap-4 pb-6">
      <section className="relative overflow-hidden rounded-[1.75rem] bg-[#14110e] ring-1 ring-white/10">
        <div className="pointer-events-none absolute -right-2 -top-8 h-[14rem] w-40">
          <CartoonSigner pose={speaking ? "speak" : "point"} scene="dark" />
        </div>
        <div className="relative z-10 flex min-h-[9.5rem] flex-col justify-end p-5 pr-32">
          <p className="text-xs font-medium capitalize text-white/65">
            {cropName} · {place}
          </p>
          <p className="mt-1 text-xl font-bold leading-snug text-white">{statusLine}</p>
        </div>
      </section>

      <div>
        <button type="button" onClick={onSpeakAlma} className="farmer-speak-cta">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/20">
            <Mic className="h-5 w-5" aria-hidden />
          </span>
          {copy.speakAlma}
          <AudioLines className="h-5 w-5 opacity-85" aria-hidden />
        </button>
        <p className="mt-2 text-center text-[11px] leading-relaxed text-white/55">{copy.speakAlmaHint}</p>
      </div>

      {onLang ? <FarmerLangChips lang={lang} onLang={onLang} /> : null}

      {nextMove ? (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-4" aria-labelledby="farmer-why">
          <h2 id="farmer-why" className="text-xs font-bold text-white/55">
            {copy.whyThisPlot}
          </h2>
          <p className="mt-2 text-sm font-semibold leading-relaxed">{nextMove}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {plot?.hoeHint || copy.hoeHint}
          </p>
        </section>
      ) : null}

      <section aria-labelledby="farmer-quick">
        <h2 id="farmer-quick" className="mb-3 text-xs font-bold text-white/55">
          {copy.quickActions}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <QuickTile icon={MessageSquare} label={copy.askAlma} accent onClick={onAskAlma} />
          <QuickTile
            icon={ClipboardCheck}
            label={copy.markDone}
            badge={todoCount > 0 ? String(todoCount) : undefined}
            onClick={onDidThis}
          />
          <QuickTile icon={CloudRain} label={copy.plotTip} onClick={onPlotTip} />
          <QuickTile icon={Hand} label={copy.signOn} onClick={onSignOn} />
        </div>
      </section>

      <FarmerElmaCards lang={lang} elma={elma} />

      <FarmerSection title={copy.soilTitle} titleId="farmer-plot-tip" className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
        <p className="text-sm font-bold capitalize">{plot?.soilFeel?.replace("_", " ")}</p>
        <p className="mt-2 text-sm leading-relaxed">{plot?.soilLine}</p>
        {plot?.rainLine ? (
          <>
            <p className="mt-4 text-sm font-bold">{copy.rainComingTitle}</p>
            <p className="mt-2 text-sm leading-relaxed">{plot.rainLine}</p>
          </>
        ) : null}
        {plot?.honesty ? (
          <p className="mt-3 text-[11px] leading-snug text-muted-foreground">{plot.honesty}</p>
        ) : null}
      </FarmerSection>

      {plot?.irrigation ? (
        <FarmerSection
          title={copy.irrigationTitle}
          titleId="farmer-water"
          className="rounded-2xl border border-white/10 bg-card px-4 py-4"
        >
          <p className="text-xl font-bold leading-snug">{plot.irrigation.title}</p>
          <p className="mt-2 text-sm leading-relaxed">{plot.irrigation.when || plot.irrigation.line}</p>
          {plot.irrigation.crops?.length ? (
            <ul className="mt-3 divide-y divide-border">
              {plot.irrigation.crops.map((item) => (
                <li key={item.name} className="flex items-baseline justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0">
                  <span className="font-bold capitalize">{item.name}</span>
                  <span className="text-right text-muted-foreground">{item.turn}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {plot.irrigation.honesty ? (
            <p className="mt-3 text-[11px] leading-snug text-muted-foreground">{plot.irrigation.honesty}</p>
          ) : null}
        </FarmerSection>
      ) : null}

      <FarmerSection title={copy.myCrops} titleId="farmer-assets" className="rounded-2xl bg-dust px-4 py-4">
        {cropCards.length === 0 ? (
          <p className="text-sm text-muted-foreground">Register crops so Alma can speak to this plot by name.</p>
        ) : (
          <ul className="divide-y divide-border">
            {cropCards.map((crop) => (
              <li key={crop.name} className="py-4 first:pt-0 last:pb-0">
                <p className="text-sm font-bold capitalize">
                  {crop.name}
                  {crop.stageLabel ? (
                    <span className="font-medium text-muted-foreground"> · {crop.stageLabel}</span>
                  ) : null}
                </p>
                <p className="mt-1 text-sm leading-relaxed">{crop.nowLine || crop.line}</p>
                {crop.days ? <p className="mt-1 text-sm text-muted-foreground">{crop.days}</p> : null}
                {crop.stages?.length ? <StageRow stages={crop.stages} /> : null}
                {crop.months?.length ? <MonthStrip months={crop.months} /> : null}
                {crop.months?.length ? (
                  <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
                    {copy.plantMark} · {copy.harvestMark}. {copy.typicalMonth}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {plot?.alsoPlant?.length ? (
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-sm font-bold">{copy.alsoPlant}</p>
            <ul className="mt-2 space-y-2">
              {plot.alsoPlant.map((item) => (
                <li key={item.name} className="text-sm leading-relaxed">
                  <span className="font-bold capitalize">{item.name}. </span>
                  {item.line}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {plot?.calendarHonesty ? (
          <p className="mt-3 text-[11px] leading-snug text-muted-foreground">{plot.calendarHonesty}</p>
        ) : null}
      </FarmerSection>

      {helpText ? (
        <FarmerSection title={copy.getHelp} titleId="farmer-help">
          <p className="text-sm leading-relaxed">
            {helpSource ? <span className="font-bold">{helpSource} · </span> : null}
            {helpText}
          </p>
        </FarmerSection>
      ) : null}

      {smsTip ? (
        <p className="rounded-2xl bg-dust px-4 py-3 text-sm leading-relaxed">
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
        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          <p className="text-sm font-bold">Recovery follow-up</p>
          <p className="mt-1 text-sm leading-relaxed">
            Parametric flag — you were in the hazard zone with a pre-event log. Not a payment.
          </p>
          <Button
            type="button"
            className="farmer-speak-cta mt-3 h-12"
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
        className="inline-flex items-center gap-1 text-sm font-bold text-[#ffb38a]"
      >
        <LogOut className="h-4 w-4" /> {copy.signOut}
      </button>
    </div>
  );
}
