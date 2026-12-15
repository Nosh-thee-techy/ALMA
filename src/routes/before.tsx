import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AskAlma } from "@/components/rieraa/AskAlma";
import { PolicyBoard, type PolicyProject } from "@/components/rieraa/PolicyBoard";
import { PrepList } from "@/components/rieraa/PrepList";
import { RieraaShell } from "@/components/rieraa/RieraaShell";
import { SignLayer } from "@/components/rieraa/SignLayer";
import { WhyNoRains, type WhyNoRainsData } from "@/components/rieraa/WhyNoRains";
import { engineBaseUrl } from "@/lib/alma-engine";
import { useRieraa } from "@/lib/rieraa";
import { stageBlurb } from "@/lib/rieraa-copy";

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

function BeforeBody() {
  const { role, wardId, wardName, signOn, areaId } = useRieraa();
  const [why, setWhy] = useState<WhyNoRainsData | null>(null);
  const [projects, setProjects] = useState<PolicyProject[]>([]);
  const [honesty, setHonesty] = useState("Seeded policy data until live feeds are wired.");

  useEffect(() => {
    const whyQs = new URLSearchParams();
    if (wardId) whyQs.set("ward_id", wardId);
    if (areaId) whyQs.set("area_id", areaId);
    if (role) whyQs.set("role", role);
    fetch(`${engineBaseUrl()}/api/rieraa/why-no-rains?${whyQs.toString()}`)
      .then((r) => r.json())
      .then(setWhy)
      .catch(() =>
        setWhy({
          headline: "Climate signal unavailable",
          body: "Engine offline. This is not a flood all-clear.",
          kind: "offline",
        }),
      );
    fetch(`${engineBaseUrl()}/api/transparency/projects`)
      .then((r) => r.json())
      .then((j) => {
        setProjects(j.projects || []);
        if (j.honesty) setHonesty(j.honesty);
      })
      .catch(() => setProjects([]));
  }, [wardId, areaId, role]);

  return (
    <div className="space-y-16">
      <header className="rieraa-basin max-w-3xl pb-4">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-primary">Before the event</p>
        <h1 className="mt-3 text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
          Why the sky is doing this — and what you can prepare.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{stageBlurb("before")}</p>
      </header>

      <SignLayer tier="watch" visible={signOn} phase="prep" />
      <WhyNoRains why={why} />
      <PrepList role={role || "farmer"} phase="prep" wardId={wardId} />
      <AskAlma
        wardName={wardName}
        wardId={wardId}
        areaId={areaId}
        role={role || "farmer"}
        defaultMode="readiness"
      />
      <PolicyBoard
        projects={
          areaId === "nairobi"
            ? projects.filter((p) => ["mathare", "kibera", "eastlands"].includes(p.ward_id || ""))
            : projects.filter((p) => !["mathare", "kibera", "eastlands"].includes(p.ward_id || ""))
        }
        honesty={honesty}
        wardId={wardId}
        wardName={wardName}
      />
    </div>
  );
}
