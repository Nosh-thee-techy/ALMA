import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { AlmaLogo } from "@/components/turkana/AlmaLogo";
import { ThemeToggle } from "@/components/turkana/ThemeToggle";
import { EngineStrip } from "@/components/rieraa/EngineChip";
import { SosFab } from "@/components/rieraa/SosFab";
import {
  RIERAA_AREAS,
  RIERAA_AUDIENCES,
  RIERAA_CHANNELS,
  RIERAA_STAGES,
  useRieraa,
  wardsForArea,
  type RieraaAudience,
  type RieraaStage,
} from "@/lib/rieraa";
import type { OperatingAreaId } from "@/lib/turkana-data";
import { sosDialCode } from "@/lib/sos-dial";
import { ussdDialCode } from "@/lib/ussd-dial";
import { cn } from "@/lib/utils";

export function RieraaShell({
  children,
  engines,
  landing = false,
}: {
  children: ReactNode;
  engines?: string[];
  landing?: boolean;
}) {
  const {
    audience,
    skippedRole,
    skipRole,
    setAudience,
    stage,
    setStage,
    channel,
    setChannel,
    areaId,
    setAreaId,
    wardId,
    setWardId,
    wardName,
    damCoupled,
  } = useRieraa();
  const wards = wardsForArea(areaId);
  const pathname = useRouterState({
    select: (s: { location: { pathname: string } }) => s.location.pathname,
  });
  const pathStage: RieraaStage =
    pathname === "/before"
      ? "before"
      : pathname === "/during"
        ? "during"
        : pathname === "/after"
          ? "after"
          : stage;

  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={cn("rieraa-canvas min-h-dvh text-foreground", `rieraa-stage-${pathStage}`)}>
      <div className="rieraa-grain" aria-hidden />
      <a href="#rieraa-main" className="rieraa-skip">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <AlmaLogo className="h-10 w-10 rounded-xl object-cover shadow-sm ring-1 ring-border/60" />
            <span className="min-w-0">
              <span className="block text-lg font-bold leading-none tracking-tight">Rieraa</span>
              <span className="mt-0.5 block truncate text-[11px] tracking-wide text-muted-foreground">
                Before · During · After
              </span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <label className="min-w-[8.5rem]">
              <span className="sr-only">Area</span>
              <select
                value={areaId}
                onChange={(e) => setAreaId(e.target.value as OperatingAreaId)}
                className="w-full rounded-full border border-border bg-card/80 px-3 py-1.5 text-sm font-bold shadow-sm"
              >
                {RIERAA_AREAS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.short}
                  </option>
                ))}
              </select>
            </label>
            {!landing ? (
              <label className="hidden min-w-[10rem] lg:block">
                <span className="sr-only">Ward</span>
                <select
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="w-full rounded-full border border-border bg-card/80 px-3 py-1.5 text-sm font-bold shadow-sm"
                >
                  {wards.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <SosFab className="rieraa-sos-pulse" />
            <ThemeToggle collapsed />
          </div>
        </div>
        <div className="rieraa-river" />
      </header>

      {!landing ? (
      <div className="relative z-[1] mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
          Who this stage is for
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {RIERAA_AUDIENCES.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAudience(a.id as RieraaAudience)}
              className={cn(
                "rounded-xl border px-4 py-3 text-left transition-colors",
                audience === a.id
                  ? "border-foreground bg-foreground text-background"
                  : "border-border/80 bg-card/70 hover:border-foreground/40",
              )}
            >
              <p className="text-sm font-bold">{a.label}</p>
              <p className={cn("mt-0.5 text-xs", audience === a.id ? "opacity-80" : "text-muted-foreground")}>
                {a.beat}
              </p>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={skipRole}
          className={cn(
            "mt-2 rounded-full px-1 py-1 text-xs font-bold",
            skippedRole && !audience ? "text-foreground underline" : "text-muted-foreground hover:text-foreground",
          )}
        >
          Skip
        </button>

        <div className="mt-3 flex flex-wrap gap-2 sm:hidden">
          <select
            value={areaId}
            onChange={(e) => setAreaId(e.target.value as OperatingAreaId)}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-bold"
          >
            {RIERAA_AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.short}
              </option>
            ))}
          </select>
          <select
            value={wardId}
            onChange={(e) => setWardId(e.target.value)}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-sm font-bold"
          >
            {wards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <nav aria-label="Lifecycle" className="relative mt-7">
          <div
            className="pointer-events-none absolute left-[16%] right-[16%] top-[1.4rem] hidden h-px bg-border sm:block"
            aria-hidden
          />
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {RIERAA_STAGES.map((s, i) => {
              const href = `/${s.id}` as "/before" | "/during" | "/after";
              const on = pathname === href || (pathname === "/" && stage === s.id);
              return (
                <Link
                  key={s.id}
                  to={href}
                  onClick={() => setStage(s.id as RieraaStage)}
                  className={cn(
                    "relative rounded-2xl border px-3 py-3 transition-colors sm:px-4 sm:py-4",
                    on
                      ? "border-foreground bg-foreground text-background shadow-sm"
                      : "border-border/80 bg-card/80 hover:border-foreground/40",
                  )}
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] opacity-70">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-1 text-base font-bold sm:text-lg">{s.label}</p>
                  <p className={cn("mt-1 hidden text-xs sm:block", on ? "opacity-80" : "text-muted-foreground")}>
                    {s.beat}
                  </p>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-full border border-border/80 bg-card/80 p-1 shadow-sm">
            {RIERAA_CHANNELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold",
                  channel === c.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {wardName} · {damCoupled ? "rain + dam" : "rain only"} · USSD {ussdDialCode} · SOS {sosDialCode}
          </p>
        </div>
      </div>
      ) : null}

      <main
        id="rieraa-main"
        className={cn(
          "relative z-[1] mx-auto max-w-6xl px-4 sm:px-6",
          landing ? "py-4 sm:py-5" : "py-10",
        )}
      >
        {children}
      </main>

      <footer className="relative z-[1] mt-4 border-t border-border/70 bg-card/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            {landing ? (
              <p className="text-sm text-muted-foreground">
                {damCoupled ? "Omo River · Lake Turkana" : "Nairobi · urban rain — no dam"}
              </p>
            ) : (
              <>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Inside the stages</p>
                <p className="mt-2 max-w-md text-sm font-bold">Engines, not separate apps.</p>
                <div className="mt-4">
                  <EngineStrip active={engines} />
                </div>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-bold">
            <Link to="/phone" className="text-primary underline-offset-4 hover:underline">
              Feature phone
            </Link>
            <Link to="/login" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Sign in
            </Link>
            <Link to="/sos" className="text-risk-severe underline-offset-4 hover:underline">
              SOS
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
