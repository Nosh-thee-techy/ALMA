import { useState } from "react";
import { HonestyNote } from "@/components/rieraa/EngineChip";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import { engineBaseUrl } from "@/lib/alma-engine";
import { cn } from "@/lib/utils";

export type PolicyProject = {
  id: string;
  title: string;
  ward: string;
  ward_id?: string;
  contractor: string;
  paperStatus: string;
  fieldStatus: string;
  budgetKes: number;
  disbursedKes?: number;
  description?: string;
};

export function PolicyBoard({
  projects,
  honesty,
  wardId,
  wardName,
}: {
  projects: PolicyProject[];
  honesty: string;
  wardId: string;
  wardName: string;
}) {
  const here = projects.filter((p) => p.ward_id === wardId);
  const elsewhere = projects.filter((p) => p.ward_id !== wardId);
  const ordered = [...here, ...elsewhere];

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Paper vs field</h2>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
            What the county said it would build in {wardName}, next to what a walk on the ground
            still finds. Seeded ELMA rows — not a live IFMIS scrape. For agronomy or drought
            windows, go to ward extension, county agriculture, NDMA, or Kenya Met — not this
            paper list.
          </p>
        </div>
        <HonestyNote>{honesty}</HonestyNote>
      </div>
      <SignSpeak intentId="policy.paper_vs_field" className="mt-5" />

      {ordered.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          No seeded projects yet. Other wards still have demo rows once the catalog loads.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/90">
          {ordered.map((p) => {
            const mismatch = p.paperStatus !== p.fieldStatus;
            const local = p.ward_id === wardId;
            return (
              <li
                key={p.id}
                className={cn("grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:p-6", !local && "opacity-80")}
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                    {p.ward}
                    {local ? " · this ward" : ""}
                  </p>
                  <h3 className="mt-1 text-xl font-bold tracking-tight">{p.title}</h3>
                  {p.description ? (
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                      {p.description}
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm text-muted-foreground">{p.contractor}</p>
                  <p className="mt-3 text-sm tabular-nums">
                    KES {Number(p.budgetKes).toLocaleString()} allocated
                    {p.disbursedKes != null
                      ? ` · ${Number(p.disbursedKes).toLocaleString()} disbursed (paper)`
                      : ""}
                  </p>
                  <FlagButton projectId={p.id} wardId={wardId} />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:w-64">
                  <StatusBox label="Paper" value={p.paperStatus} />
                  <StatusBox label="Field" value={p.fieldStatus} mismatch={mismatch} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function StatusBox({
  label,
  value,
  mismatch = false,
}: {
  label: string;
  value: string;
  mismatch?: boolean;
}) {
  return (
    <div className={cn("rounded-2xl px-3 py-3", mismatch ? "bg-foreground text-background" : "bg-dust/90")}>
      <p className="text-[10px] font-bold uppercase tracking-widest opacity-70">{label}</p>
      <p className="mt-1 text-sm font-bold capitalize">{value.replaceAll("_", " ")}</p>
    </div>
  );
}

function FlagButton({ projectId, wardId }: { projectId: string; wardId: string }) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      disabled={sent || busy}
      onClick={() => {
        setBusy(true);
        fetch(`${engineBaseUrl()}/api/transparency/flags`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_id: projectId,
            ward_id: wardId,
            reason: "paper_field_mismatch",
            description: "Citizen discrepancy flag from Rieraa Before stage (demo).",
          }),
        })
          .then((r) => r.json())
          .then((j) => {
            if (j?.ok) setSent(true);
          })
          .finally(() => setBusy(false));
      }}
      className="mt-3 text-sm font-bold text-primary underline-offset-4 hover:underline disabled:text-muted-foreground"
    >
      {sent ? "Flag recorded (demo)" : busy ? "Sending…" : "Flag a discrepancy"}
    </button>
  );
}
