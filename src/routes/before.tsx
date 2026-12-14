import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { SignLayer } from "@/components/rieraa/SignLayer";
import { engineBaseUrl } from "@/lib/alma-engine";
import { useRieraa } from "@/lib/rieraa";
import { roleLine, stageBlurb } from "@/lib/rieraa-copy";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/before")({
  head: () => ({
    meta: [{ title: "Before — Rieraa" }],
  }),
  component: () => (
    <RieraaShell engines={["alma", "elma"]}>
      <BeforeBody />
    </RieraaShell>
  ),
});

type Why = { headline?: string; body?: string; kind?: string; outlook?: string };
type Project = {
  id: string;
  title: string;
  ward: string;
  contractor: string;
  paperStatus: string;
  fieldStatus: string;
  budgetKes: number;
};

function BeforeBody() {
  const { role, wardId, signOn } = useRieraa();
  const [why, setWhy] = useState<Why | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [honesty, setHonesty] = useState("Seeded policy data until live feeds are wired.");

  useEffect(() => {
    fetch(`${engineBaseUrl()}/api/rieraa/why-no-rains`)
      .then((r) => r.json())
      .then(setWhy)
      .catch(() =>
        setWhy({
          headline: "Climate signal unavailable",
          body: "Engine offline. This is not a flood all-clear.",
          kind: "offline",
        }),
      );
    fetch(`${engineBaseUrl()}/api/transparency/projects?ward_id=${encodeURIComponent(wardId)}`)
      .then((r) => r.json())
      .then((j) => {
        setProjects(j.projects || []);
        if (j.honesty) setHonesty(j.honesty);
      })
      .catch(() => setProjects([]));
  }, [wardId]);

  return (
    <div className="space-y-12">
      <header className="rieraa-basin max-w-3xl pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-primary">Before the event</p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
          Why the sky is doing this — and what you can prepare.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{stageBlurb("before")}</p>
        <p className="mt-4 text-base font-medium">{roleLine(role, "before")}</p>
      </header>

      <SignLayer tier="watch" visible={signOn} />

      <section className="rounded-[2rem] border border-border/80 bg-card/90 p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">ALMA · outlook</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{why?.headline || "Reading the catchment…"}</h2>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{why?.body}</p>
        {why?.kind === "non_occurrence" ? (
          <p className="mt-6 inline-block rounded-full bg-risk-watch-bg px-3 py-1 text-xs font-bold text-risk-watch-foreground">
            Non-occurrence of rain — not a flood siren
          </p>
        ) : null}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-muted-foreground">ELMA · policy</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Paper vs field</h2>
          </div>
          <HonestyNote>{honesty}</HonestyNote>
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const mismatch = p.paperStatus !== p.fieldStatus;
            return (
              <li key={p.id} className="rieraa-card rounded-[1.75rem] border border-border/80 bg-card/90 p-6">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{p.ward}</p>
                <h3 className="mt-2 text-xl font-bold tracking-tight">{p.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{p.contractor}</p>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <div className="rounded-2xl bg-dust/80 px-3 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Paper</p>
                    <p className="mt-1 text-sm font-bold">{p.paperStatus.replaceAll("_", " ")}</p>
                  </div>
                  <div
                    className={cn(
                      "rounded-2xl px-3 py-3",
                      mismatch ? "bg-risk-warning-bg text-risk-warning-foreground" : "bg-dust/80",
                    )}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-70">Field</p>
                    <p className="mt-1 text-sm font-bold">{p.fieldStatus.replaceAll("_", " ")}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm tabular-nums text-muted-foreground">
                  KES {Number(p.budgetKes).toLocaleString()} allocated
                </p>
                <FlagButton projectId={p.id} wardId={wardId} />
              </li>
            );
          })}
          {projects.length === 0 ? (
            <li className="rounded-[1.75rem] border border-dashed border-border p-6 text-sm text-muted-foreground">
              No seeded project for this ward. Other wards still have demo rows.
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}

function FlagButton({ projectId, wardId }: { projectId: string; wardId: string }) {
  const [sent, setSent] = useState(false);
  return (
    <button
      type="button"
      disabled={sent}
      onClick={() => {
        fetch(`${engineBaseUrl()}/api/transparency/flags`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_id: projectId,
            ward_id: wardId,
            reason: "paper_field_mismatch",
            description: "Citizen discrepancy flag from Rieraa Before stage (demo).",
          }),
        }).finally(() => setSent(true));
      }}
      className="mt-4 text-sm font-bold text-primary underline-offset-4 hover:underline disabled:text-muted-foreground"
    >
      {sent ? "Flag recorded (demo)" : "Flag a discrepancy"}
    </button>
  );
}
