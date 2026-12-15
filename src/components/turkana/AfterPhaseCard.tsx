/**
 * Crops After overlay: flood event, prototype payout, recovery steps.
 * Not a credit score. Not licensed insurance.
 */
import { engineBaseUrl } from "@/lib/alma-engine";
import { cn } from "@/lib/utils";
import type { FarmerLang } from "@/lib/farmer-locale";

export type AfterStep = {
  id: number;
  code: string;
  title: string;
  how: string;
  state: "todo" | "self" | "verified";
  lenderOnly?: boolean;
};

export type AfterPayload = {
  ok?: boolean;
  honesty?: string;
  farmer?: { name: string; zone_id: string };
  alert?: { triggered_at: number; zone_id: string; hazard: string } | null;
  payout?: { amount_kes: number; status: string; method_label?: string; prototype?: boolean } | null;
  loan?: { status: string; detail?: string; prototype?: boolean } | null;
  progress?: { done: number; verified: number; total: number; why: string };
  steps?: AfterStep[];
  ussd?: { head: string; pay: string; tip: string };
};

const COPY = {
  en: {
    title: "After the rains (Juja farm)",
    fireHint: "No flood event yet. Ask the desk to fire the Juja trigger, or use the demo control on After.",
    payout: "Prototype payout",
    loan: "Loan relief (simulated)",
    todo: "To do",
    self: "Self-reported",
    verified: "Verified",
    mark: "I did this",
    ussd: "USSD",
    progress: "Steps done",
  },
  sw: {
    title: "Baada ya mvua (shamba Juja)",
    fireHint: "Hakuna tukio bado. Dawati linaweza kuwasha kichocheo cha Juja.",
    payout: "Malipo ya mfano",
    loan: "Kupumzisha mkopo (mfano)",
    todo: "Bado",
    self: "Ulijiripoti",
    verified: "Imethibitishwa",
    mark: "Nimefanya",
    ussd: "USSD",
    progress: "Hatua zilizofanywa",
  },
} as const;

function stateLabel(lang: "en" | "sw", state: AfterStep["state"]) {
  return COPY[lang][state];
}

export function AfterPhaseCard({
  payload,
  lang,
  busyId,
  onComplete,
}: {
  payload: AfterPayload | null;
  lang: FarmerLang;
  busyId?: number | null;
  onComplete: (actionId: number) => void;
}) {
  const loc = lang === "sw" ? "sw" : "en";
  const t = COPY[loc];
  if (!payload?.ok) return null;
  const alert = payload.alert;
  const when = alert?.triggered_at
    ? new Date(alert.triggered_at * 1000).toLocaleDateString()
    : null;
  const progress = payload.progress;

  return (
    <section className="rounded-xl border-2 border-border bg-card px-4 py-4" aria-labelledby="after-phase-title">
      <h2 id="after-phase-title" className="text-base font-bold leading-snug">
        {t.title}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {alert
          ? `Flood in ${alert.zone_id}, ${when}. ${payload.farmer?.name || ""}`
          : t.fireHint}
      </p>
      {payload.honesty ? (
        <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{payload.honesty}</p>
      ) : null}

      {progress ? (
        <p className="mt-3 text-sm font-bold">
          {t.progress}: {progress.done}/{progress.total} · {progress.verified} verified
        </p>
      ) : null}
      {progress?.why ? <p className="mt-1 text-sm leading-relaxed">{progress.why}</p> : null}

      {payload.payout ? (
        <p className="mt-3 text-sm leading-relaxed">
          <span className="font-bold">{t.payout} · </span>
          {payload.payout.amount_kes} KES · {payload.payout.status} ·{" "}
          {payload.payout.method_label || "M-Pesa (simulated)"}
        </p>
      ) : null}
      {payload.loan ? (
        <p className="mt-1 text-sm leading-relaxed">
          <span className="font-bold">{t.loan} · </span>
          {payload.loan.status}. {payload.loan.detail}
        </p>
      ) : null}

      <ul className="mt-4 divide-y divide-border">
        {(payload.steps || []).map((step) => (
          <li key={step.id} className="py-3 first:pt-0 last:pb-0">
            <p className="text-sm font-bold leading-snug">{step.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.how}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wide",
                  step.state === "verified"
                    ? "text-act"
                    : step.state === "self"
                      ? "text-primary"
                      : "text-muted-foreground",
                )}
              >
                {stateLabel(loc, step.state)}
                {step.lenderOnly ? " · lender" : ""}
              </span>
              {step.state === "todo" && !step.lenderOnly ? (
                <button
                  type="button"
                  className="h-11 min-w-28 rounded-lg bg-act px-3 text-sm font-bold text-act-foreground disabled:opacity-60"
                  disabled={busyId === step.id}
                  onClick={() => onComplete(step.id)}
                >
                  {t.mark}
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {payload.ussd ? (
        <p className="mt-3 rounded-lg bg-dust px-3 py-2 font-mono text-xs leading-relaxed">
          {t.ussd} · {payload.ussd.head} {payload.ussd.tip}
        </p>
      ) : null}
      <p className="mt-2 text-[11px] text-muted-foreground">
        Basis risk: a ward trigger can miss or over-hit a single plot.
      </p>
    </section>
  );
}

/** Load the After overlay for a logged-in farmer. Returns null if they are not a demo maize farmer. */
export async function fetchAfterPayload(phone: string, lang: string): Promise<AfterPayload | null> {
  const res = await fetch(
    `${engineBaseUrl()}/api/after/farmer?phone=${encodeURIComponent(phone)}&lang=${encodeURIComponent(lang)}`,
  );
  const json = (await res.json()) as AfterPayload;
  return json.ok ? json : null;
}

export async function completeAfterStep(phone: string, actionId: number): Promise<AfterPayload | null> {
  const res = await fetch(`${engineBaseUrl()}/api/after/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, action_id: actionId }),
  });
  const json = (await res.json()) as AfterPayload;
  return json.ok ? json : null;
}
