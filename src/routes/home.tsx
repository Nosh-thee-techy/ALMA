/*
  Operator Home — traffic light + actions first. Deep dam/rain live on their own pages.
*/
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CloudRain, Dam, Loader2 } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";

import { askAlmaExplain } from "@/lib/alma-agent-events";
import { AfterPhaseDesk } from "@/components/turkana/AfterPhaseDesk";
import { AppShell } from "@/components/turkana/AppShell";
import {
  DeskCard,
  DeskCardHeader,
  DeskList,
  DeskListItem,
  DeskMetric,
} from "@/components/turkana/DeskCard";

import { LiveSourceBadge } from "@/components/turkana/LiveSourceBadge";
import { RiskOutlookPanel } from "@/components/turkana/RiskOutlookPanel";

import { SosQueuePanel } from "@/components/turkana/SosQueuePanel";
import { Button } from "@/components/ui/button";
import { useLiveBasin } from "@/hooks/use-live-basin";
import {
  dispatchCommunityFollowUp,
  fetchReachBlindSpots,
  markCommunityReached,
  type ReachBlindSpots,
} from "@/lib/alma-engine";
import { useRieraa } from "@/lib/rieraa";
import { RequireAuth } from "@/lib/require-auth";
import { lightMeta, tierToLight, worstLight, type TrafficLight } from "@/lib/status-light";
import { tierMeta, verificationMeta } from "@/lib/turkana-data";
import { ussdDialCode } from "@/lib/ussd-dial";
import { cn } from "@/lib/utils";

const WeatherHeatMap = lazy(() =>
  import("@/components/turkana/WeatherHeatMap").then((m) => ({ default: m.WeatherHeatMap })),
);
const VoiceHelpline = lazy(() =>
  import("@/components/turkana/VoiceHelpline").then((m) => ({ default: m.VoiceHelpline })),
);

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [{ title: "Home — ALMA desk" }],
  }),
  component: () => (
    <RequireAuth>
      <HomePage />
    </RequireAuth>
  ),
});

function HomePage() {
  const { damCoupled } = useRieraa();
  const { data, loading, error, isLive } = useLiveBasin();
  const { damTrigger, rainfallTrigger, compoundTrigger, dam, rain, alerts } = data;
  const [blindSpots, setBlindSpots] = useState<ReachBlindSpots | null>(null);
  const [busyWard, setBusyWard] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      fetchReachBlindSpots().then((r) => {
        if (!cancelled) setBlindSpots(r);
      });
    };

    load();

    const id = window.setInterval(load, 20000);

    return () => {
      cancelled = true;

      window.clearInterval(id);
    };
  }, [data.fetchedAt]);

  const damLight = tierToLight(damTrigger.tier);
  const rainLight = tierToLight(rainfallTrigger.tier);
  const overall = damCoupled
    ? worstLight([damLight, rainLight, tierToLight(compoundTrigger.tier)])
    : rainLight;
  const meta = lightMeta[overall];

  const openAlerts = alerts
    .filter(
      (a) =>
        a.verification === "unconfirmed" || a.severity === "severe" || a.id.startsWith("live-"),
    )

    .slice(0, 5);

  // Surfacing unreached communities is a deliberate honesty signal — the
  // system should show responders its own blind spots so they know who
  // to follow up on manually, not claim full reach.
  const blindCount = blindSpots?.active_event ? blindSpots.unreached_or_unconfirmed_count : 0;
  const blindWards = blindSpots?.active_event ? blindSpots.wards || [] : [];

  async function refreshBlindSpots() {
    const r = await fetchReachBlindSpots();
    setBlindSpots(r);
  }

  async function followUpSms(wardId: string, community: string) {
    setBusyWard(wardId);
    try {
      const regionId = ["omorate", "kalam"].includes(wardId) ? "omo" : "turkana";
      const res = await dispatchCommunityFollowUp(community, regionId);
      if (!res.ok) throw new Error(res.error || "Follow-up failed");
      toast.success(`Follow-up SMS queued for ${community}`, {
        description: `${res.contactCount ?? 0} contact(s)`,
      });
      await refreshBlindSpots();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send follow-up");
    } finally {
      setBusyWard(null);
    }
  }

  async function markReached(wardId: string, community: string) {
    setBusyWard(wardId);
    try {
      const res = await markCommunityReached(wardId, "Manual", "Operator radio/call follow-up");
      if (!res.ok) throw new Error(res.error || "Could not mark reached");
      toast.success(`Marked ${community} as reached (manual)`);
      await refreshBlindSpots();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not mark reached");
    } finally {
      setBusyWard(null);
    }
  }

  return (
    <AppShell>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-primary">Operator home</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            What needs you right now?
          </h1>
        </div>
        <LiveSourceBadge isLive={isLive} loading={loading} error={error} />
      </header>

      <div className="space-y-5">
        <SosQueuePanel />
        <AfterPhaseDesk />

        <DeskCard
          className={cn(
            "border-2",
            overall === "red"
              ? "border-risk-severe bg-risk-severe text-risk-severe-foreground"
              : meta.panel,
          )}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cn("h-3.5 w-3.5 rounded-full ring-2 ring-white/50", meta.dot)}

              aria-hidden
            />

            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{meta.label}</h2>
            <Button
              type="button"
              size="sm"
              variant={overall === "red" ? "secondary" : "outline"}
              className={cn(
                "ml-auto font-bold",
                overall === "red" &&
                  "bg-white text-[oklch(0.35_0.16_28)] hover:bg-white/90 dark:bg-card dark:text-foreground",
              )}
              onClick={() => askAlmaExplain("en")}
            >
              Ask Alma to explain
            </Button>
          </div>
          <p
            className={cn(
              "mt-3 max-w-2xl text-base leading-relaxed",
              overall === "red" ? "text-risk-severe-foreground/95" : "opacity-95",
            )}
          >
            {compoundTrigger.detail || meta.meaning}
          </p>
          <p
            className={cn(
              "mt-2 text-xs font-bold",

              overall === "red" ? "opacity-80" : "text-muted-foreground",
            )}
          >
            {data.pitchLine}
          </p>

          {overall === "red" && (
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                asChild

                size="lg"

                className="bg-act font-bold text-act-foreground hover:bg-act/90"
              >
                <Link to="/helpline">
                  What should each sector do?
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent font-bold hover:bg-white/10"
              >
                <Link to="/simulator">Warn people (SMS)</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent font-bold hover:bg-white/10"
              >
                <Link to="/alerts">Open alerts</Link>
              </Button>
            </div>
          )}

          {overall === "yellow" && (
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                asChild

                size="lg"

                className="bg-act font-bold text-act-foreground hover:bg-act/90"
              >
                <Link to="/helpline">Review sector playbooks</Link>
              </Button>
              <Button
                asChild

                size="lg"

                variant="outline"

                className="border-border/80 bg-card/60 font-bold"
              >
                <Link to="/alerts">Check alerts</Link>
              </Button>
            </div>
          )}

          {overall === "green" && (
            <p className="mt-4 text-sm opacity-90">
              {damCoupled
                ? "No urgent action. Open Dam or Rain below when you want the live numbers."
                : "No urgent action. Open Rain below when you want the live numbers. This area has no dam."}
            </p>
          )}
        </DeskCard>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {damCoupled ? (
          <SummaryCard
            icon={<Dam className="h-5 w-5" aria-hidden />}
            title="Dam (Gibe III)"
            light={damLight}
            line={`Est. release ${dam.releaseM3s} m³/s · pressure index ${dam.fillPercent}`}
            plain={dam.plainSummary}
            to="/dam"
            cta="Open dam details"
          />
          ) : null}
          <SummaryCard
            icon={<CloudRain className="h-5 w-5" aria-hidden />}
            title={damCoupled ? "Rain (upstream)" : "Rain (this city)"}
            light={rainLight}
            line={`${rain.rain24hMm} mm / 24h · soil ~${rain.saturationPercent}%`}
            plain={rain.plainSummary}
            to="/rain"
            cta="Open rain details"
          />
          {/* Surfacing unreached communities is a deliberate honesty signal — the
              system should show responders its own blind spots so they know who
              to follow up on manually, not claim full reach. */}

          <DeskCard className={cn(blindCount > 0 && "border-risk-warning/50")}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold tracking-tight">Reach blind spots</h2>

              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",

                  blindCount > 0
                    ? "bg-risk-warning/15 text-risk-warning"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {blindSpots?.active_event ? blindCount : "—"}
              </span>
            </div>

            <p className="mt-4 text-sm font-bold tabular-nums text-foreground">
              {blindSpots?.active_event
                ? `${blindCount} communities still unreached`
                : "No Warning / Severe / Compound event — follow-up list is idle"}
            </p>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {blindSpots?.honesty_note ||
                "We only count a community as reached when SMS, USSD, voice, or a manual radio/call follow-up is logged. Do not claim full basin coverage."}
            </p>

            {blindWards.length > 0 && (
              <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto">
                {blindWards.map((w) => {
                  const community =
                    w.community || w.ward_id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
                  const busy = busyWard === w.ward_id;
                  return (
                    <li
                      key={w.ward_id}
                      className="rounded-lg border border-border bg-dust/60 px-3 py-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{community}</p>
                          <p className="text-[11px] text-muted-foreground">
                            Status: {w.last_reached_via || "Unreached"}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 rounded-full px-2.5 text-xs font-bold"
                            disabled={busy}
                            onClick={() => void followUpSms(w.ward_id, community)}
                          >
                            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Send SMS"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 rounded-full bg-act px-2.5 text-xs font-bold text-act-foreground hover:bg-act/90"
                            disabled={busy}
                            onClick={() => void markReached(w.ward_id, community)}
                          >
                            Mark reached
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <Button
              asChild
              variant="outline"
              size="sm"
              className="mt-5 rounded-full border-border/80 bg-dust font-bold"
            >
              <Link to="/communities">Open communities map</Link>
            </Button>
          </DeskCard>
        </div>

        {data.riskOutlook && (
          <RiskOutlookPanel
            downstreamFlood={data.riskOutlook.downstreamFlood}

            damReleaseOutlook={data.riskOutlook.damReleaseOutlook}

            note={data.riskOutlook.note}

            downstreamForecast3dMm={data.riskOutlook.downstreamForecast3dMm}

            damForecast3dMm={data.riskOutlook.damForecast3dMm}
            showDam={damCoupled}
          />
        )}

        {data.trainedRisk && (
          <DeskCard>
            <DeskCardHeader
              title="GloFAS + calibrated risk corroboration"

              description="NGO technical view. Adds confidence to the existing rain/dam tier logic; Gemma does not do numeric forecasting."
            />

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <DeskMetric
                label="GloFAS discharge outlook"

                value={
                  data.glofasForecast?.dischargeForecast != null
                    ? `${Math.round(data.glofasForecast.dischargeForecast)} m┬│/s`
                    : "ΓÇö"
                }

                note={data.glofasForecast?.honesty || "Best-effort from Copernicus GloFAS."}
              />

              <DeskMetric
                label="GloFAS exceedance prob"

                value={
                  data.glofasForecast?.exceedanceProbability != null
                    ? `${Math.round(data.glofasForecast.exceedanceProbability * 100)}%`
                    : "ΓÇö"
                }

                note={
                  data.glofasForecast?.exceedanceProbability != null
                    ? "Probability of exceeding a flood return threshold."
                    : "If Copernicus exceedance cannot be computed, we degrade gracefully."
                }
              />

              <DeskMetric
                label="Calibrated flood probability"

                value={`${Math.round((data.trainedRisk.floodProbability ?? 0) * 100)}%`}

                note={
                  data.trainedRisk.honesty ||
                  `Model mode: ${data.trainedRisk.modelMode || "chirps_open_meteo_only"}`
                }
              />
            </div>
          </DeskCard>
        )}

        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Loading map and helpline…</p>
          }
        >
          {damCoupled ? <WeatherHeatMap /> : null}
          <VoiceHelpline />
        </Suspense>

        <DeskCard>
          <DeskCardHeader
            title="Live field actions & alerts"
            description="USSD writes and risk checks from the engine — full log on Alerts."
            action={
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full border-border/80 bg-dust font-bold"
              >
                <Link to="/alerts">All alerts</Link>
              </Button>
            }
          />
          <DeskList>
            {openAlerts.length === 0 ? (
              <DeskListItem>
                <p className="text-sm text-muted-foreground">
                  No USSD actions yet. Dial {ussdDialCode} or wait for the next live risk poll.
                </p>
              </DeskListItem>
            ) : (
              openAlerts.map((a) => (
                <DeskListItem key={a.id}>
                  <p className="font-bold leading-snug text-foreground">
                    {a.message.slice(0, 110)}
                    {a.message.length > 110 ? "…" : ""}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {a.timestamp} · {a.communities.join(", ")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-bold",
                        tierMeta[a.severity].badge,
                      )}
                    >
                      {tierMeta[a.severity].label}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-bold",
                        verificationMeta[a.verification].badge,
                      )}
                    >
                      {verificationMeta[a.verification].label}
                    </span>
                  </div>
                </DeskListItem>
              ))
            )}
          </DeskList>
        </DeskCard>
      </div>
    </AppShell>
  );
}

function SummaryCard({
  icon,
  title,
  light,
  line,
  plain,
  to,
  cta,
}: {
  icon: React.ReactNode;
  title: string;
  light: TrafficLight;
  line: string;
  plain: string;
  to: "/dam" | "/rain";
  cta: string;
}) {
  const lm = lightMeta[light];
  return (
    <DeskCard>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-dust text-primary">
            {icon}
          </div>

          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
            lm.badge,
          )}
        >
          <span className={cn("h-2 w-2 rounded-full", lm.dot)} />
          {light.toUpperCase()}
        </span>
      </div>
      <p className="mt-4 text-sm font-bold tabular-nums text-foreground">{line}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-3">{plain}</p>
      <Button
        asChild

        variant="outline"

        size="sm"

        className="mt-5 rounded-full border-border/80 bg-dust font-bold"
      >
        <Link to={to}>{cta}</Link>
      </Button>
    </DeskCard>
  );
}
