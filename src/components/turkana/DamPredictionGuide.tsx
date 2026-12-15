/**
 * Plain-language guide: how dam water prediction works in general,
 * vs what ALMA uses today for Gibe III (honest telemetry).
 */
import { CloudRain, Satellite, Waves } from "lucide-react";
import { DeskCard, DeskCardHeader } from "@/components/turkana/DeskCard";
import { cn } from "@/lib/utils";

const INPUTS = [
  {
    title: "Rainfall & weather",
    body: "Daily precipitation, temperature, and basin weather that drive inflow.",
  },
  {
    title: "Climate cycles",
    body: "Large patterns such as El Niño / Southern Oscillation that shift seasonal risk.",
  },
  {
    title: "Historical levels",
    body: "Past storage, river flow, and evaporation records for baseline behaviour.",
  },
  {
    title: "Satellite imaging",
    body: "Overhead views that track visible surface-water change over time.",
  },
] as const;

const MODELS = [
  {
    title: "Time series",
    body: "ARIMA / SARIMAX-style tools read past level sequences to project short horizons.",
  },
  {
    title: "Deep learning",
    body: "LSTM / CNN networks handle fast-changing environmental signals and longer patterns.",
  },
  {
    title: "Classical ML",
    body: "Random forests and trees map climate inputs to estimated inflow volumes.",
  },
] as const;

const BENEFITS = [
  {
    icon: Waves,
    title: "Flood control",
    body: "Early warning so operators can release water safely before a storm peak.",
  },
  {
    icon: CloudRain,
    title: "Water supply",
    body: "Fairer sharing for drinking and farming when the basin turns dry.",
  },
  {
    icon: Satellite,
    title: "Power generation",
    body: "Steadier hydro planning when release and storage are forecast, not guessed.",
  },
] as const;

export function DamPredictionGuide({ className }: { className?: string }) {
  return (
    <DeskCard className={cn(className)}>
      <DeskCardHeader
        title="How dam water prediction works"
        description="Computer models + real-time data forecast levels, inflow, and flood risk — so operators can manage supply, generate power safely, and protect people downstream."
      />

      <div className="mt-5 rounded-xl border border-primary/25 bg-dust/70 px-4 py-3 text-sm leading-relaxed">
        <p className="font-bold text-foreground">What ALMA uses for Gibe III today</p>
        <p className="mt-1 text-muted-foreground">
          Open-Meteo rain over the upstream basin → an{" "}
          <strong className="text-foreground">estimated release-pressure proxy</strong> (not official
          EEP / SCADA). Optional partner JSON and{" "}
          <strong className="text-foreground">operator / phone reports</strong> can be blended when
          present. We do not invent a live dam telemetry feed.
        </p>
      </div>

      <section className="mt-6">
        <h3 className="text-sm font-bold text-foreground">Key data inputs</h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {INPUTS.map((item) => (
            <li key={item.title} className="rounded-lg border border-border bg-background/60 px-3 py-2.5">
              <p className="text-sm font-bold text-foreground">{item.title}</p>
              <p className="mt-1 text-xs leading-snug text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h3 className="text-sm font-bold text-foreground">Common prediction models</h3>
        <ul className="mt-3 space-y-2.5">
          {MODELS.map((item) => (
            <li key={item.title} className="text-sm leading-snug">
              <span className="font-bold text-foreground">{item.title}: </span>
              <span className="text-muted-foreground">{item.body}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h3 className="text-sm font-bold text-foreground">Why forecasting matters</h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.title}
                className="rounded-lg border border-border bg-background/60 px-3 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <p className="text-sm font-bold text-foreground">{item.title}</p>
                </div>
                <p className="mt-1 text-xs leading-snug text-muted-foreground">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="mt-5 text-xs text-muted-foreground">
        Field reports from people stay a separate, labeled layer — they corroborate the model; they
        do not replace honesty about missing live SCADA.
      </p>
    </DeskCard>
  );
}
