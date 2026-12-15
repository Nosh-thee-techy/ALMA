import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SignSpeak } from "@/components/rieraa/SignSpeak";
import { AlmaLogo } from "@/components/turkana/AlmaLogo";
import { engineBaseUrl } from "@/lib/alma-engine";
import { RIERAA_WARDS, useRieraa } from "@/lib/rieraa";
import { ussdDialCode } from "@/lib/ussd-dial";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { id: "flooding", label: "Flooding" },
  { id: "trapped", label: "Trapped" },
  { id: "medical", label: "Medical" },
  { id: "infrastructure", label: "Infrastructure" },
  { id: "other", label: "Other" },
] as const;

export const Route = createFileRoute("/sos")({
  head: () => ({
    meta: [
      { title: "SOS — Rieraa" },
      {
        name: "description",
        content: "Emergency help. No sign-up. No map. No role required.",
      },
    ],
  }),
  component: SosPage,
});

function SosPage() {
  const { signOn } = useRieraa();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["id"]>("flooding");
  const [wardId, setWardId] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const ward = RIERAA_WARDS.find((w) => w.id === wardId);
    const body = {
      phone: phone.trim() || `web-${Date.now()}`,
      channel: "WEB",
      category,
      ward_id: wardId || undefined,
      community: ward?.name,
      message_body: note.trim() || `SOS ${category}`,
    };
    try {
      const res = await fetch(`${engineBaseUrl()}/api/dashboard/sos/ingest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || json.ok === false) {
        throw new Error(json.error || "Could not send SOS");
      }
      setDone("Help request received. Responders on the county queue are notified. Stay as safe as you can.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Engine unreachable — dial *384*96429#");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rieraa-sos-page min-h-dvh text-risk-severe-foreground">
      <header className="mx-auto flex max-w-xl items-center justify-between px-4 py-5">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <AlmaLogo className="h-9 w-9 rounded-lg object-cover" />
          Rieraa
        </Link>
        <Link to="/" className="text-sm font-bold underline-offset-4 hover:underline">
          Not an emergency
        </Link>
      </header>

      <main className="mx-auto max-w-xl px-4 pb-16 pt-4">
        <div className="relative mx-auto mb-8 flex h-36 w-36 items-center justify-center">
          <span className="rieraa-ring absolute inset-0 rounded-full border-2 border-white/30" />
          <span className="rieraa-ring absolute inset-3 rounded-full border-2 border-white/25" />
          <p className="relative text-6xl font-bold tracking-tight">SOS</p>
        </div>
        <p className="text-center text-xs font-bold uppercase tracking-[0.28em] text-white/70">
          No account. No map. No wait.
        </p>
        <p className="mx-auto mt-4 max-w-md text-center text-lg leading-relaxed text-white/90">
          Tell us what is happening. County responders see this on the desk. You can also dial{" "}
          <span className="font-bold">*384*96429#</span> or USSD {ussdDialCode}.
        </p>
        {signOn ? (
          <SignSpeak
            intentId={done ? "sos.responders_notified" : "sos.need_help"}
            caption={done || undefined}
            tone="on-sos"
            className="mx-auto mt-6 max-w-md"
          />
        ) : null}

        {done ? (
          <div className="mt-10 rounded-[1.75rem] bg-white p-7 text-risk-severe shadow-lg">
            <p className="text-3xl font-bold tracking-tight">Received</p>
            <p className="mt-3 text-base leading-relaxed">{done}</p>
            <Link to="/" className="mt-6 inline-block font-bold underline underline-offset-4">
              Back to Rieraa
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-10 space-y-6">
            <fieldset>
              <legend className="text-sm font-bold">What is happening</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-bold transition-colors",
                      category === c.id ? "bg-white text-risk-severe" : "bg-white/15 text-white hover:bg-white/25",
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className="text-sm font-bold">Ward (optional)</span>
              <select
                value={wardId}
                onChange={(e) => setWardId(e.target.value)}
                className="mt-2 w-full rounded-2xl border-0 bg-white/15 px-4 py-3.5 text-base font-bold text-white"
              >
                <option value="">Skip — I do not know</option>
                {RIERAA_WARDS.map((w) => (
                  <option key={w.id} value={w.id} className="text-foreground">
                    {w.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-bold">Phone (optional)</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                placeholder="If you can be called back"
                className="mt-2 w-full rounded-2xl border-0 bg-white/15 px-4 py-3.5 text-base text-white placeholder:text-white/50"
              />
            </label>

            <label className="block">
              <span className="text-sm font-bold">One line (optional)</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Water at the stall / cannot leave"
                className="mt-2 w-full rounded-2xl border-0 bg-white/15 px-4 py-3.5 text-base text-white placeholder:text-white/50"
              />
            </label>

            {error ? <p className="rounded-2xl bg-black/25 px-4 py-3 text-sm font-bold">{error}</p> : null}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-white py-4 text-lg font-bold text-risk-severe shadow-lg disabled:opacity-60"
            >
              {busy ? "Sending…" : "Send SOS"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
