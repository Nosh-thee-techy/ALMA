/**
 * Concept Sign stage — illustrated cartoon signer on the farmer phone,
 * stronger band on SOS, bottom sheet on the desk. Not How2Sign video,
 * not neural ASL, not a certified interpreter.
 *
 * Loop: avatar signs a question → farmer answers in words → next question.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { Pause, Play, RotateCcw, Turtle } from "lucide-react";
import { SignAvatar } from "@/components/rieraa/SignAvatar";
import {
  demoScriptsFor,
  nextDemoScript,
  scriptPhrase,
  stageLabel,
  type SignDemoScript,
} from "@/lib/sign-demo-scripts";
import { farmerCopy, type FarmerLang } from "@/lib/farmer-locale";
import { useRieraa } from "@/lib/rieraa";
import { cn } from "@/lib/utils";

export type SignPhase = "alert" | "prep" | "sos" | "policy" | "recover" | "shelter" | "help";
export type SignVariant = "overlay" | "pane" | "sos";

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function useSpeechAnswer(onHeard: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRec | null>(null);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  function speak() {
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRec }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!Ctor) return false;
    recRef.current?.stop();
    const rec = new Ctor();
    rec.lang = "en-KE";
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const text = ev.results[0]?.[0]?.transcript?.trim();
      if (text) onHeard(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
    return true;
  }

  return { listening, speak };
}

function AnswerForm({
  onSubmit,
  lang = "en",
}: {
  onSubmit: (text: string) => void;
  lang?: FarmerLang;
}) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const copy = farmerCopy(lang);
  const { listening, speak } = useSpeechAnswer((text) => {
    setDraft("");
    onSubmit(text);
  });

  function send(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    onSubmit(text);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full text-center text-sm font-bold text-[#145c55]"
      >
        {copy.typeInstead}
      </button>
    );
  }

  return (
    <form onSubmit={send} className="space-y-2">
      <label htmlFor="sign-farmer-answer" className="sr-only">
        {copy.signAnswerLabel}
      </label>
      <input
        id="sign-farmer-answer"
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={copy.signPlaceholder}
        autoComplete="off"
        className="h-12 w-full rounded-xl bg-white px-3 text-base font-medium text-[#12211c] outline-none ring-1 ring-[#145c55]/25 focus:ring-2 focus:ring-[#145c55]"
      />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="min-h-11 rounded-xl bg-[#145c55] px-4 text-sm font-bold text-white">
          {copy.signSend}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!speak()) {
              document.getElementById("sign-farmer-answer")?.focus();
            }
          }}
          aria-pressed={listening}
          className={cn(
            "min-h-11 rounded-xl px-4 text-sm font-bold ring-1 ring-[#145c55]/30",
            listening ? "bg-[#145c55] text-white" : "bg-white text-[#145c55]",
          )}
        >
          {listening ? copy.signListening : copy.signSpeak}
        </button>
      </div>
    </form>
  );
}

export function SignLayer({
  visible,
  phase = "alert",
  compact = false,
  variant,
  onStage,
  lang = "en",
}: {
  tier?: string;
  visible: boolean;
  phase?: SignPhase;
  compact?: boolean;
  variant?: SignVariant;
  onStage?: (phase: "prep" | "recover") => void;
  lang?: FarmerLang;
}) {
  const { setChannel } = useRieraa();
  const copy = farmerCopy(lang);
  const mode: SignVariant = variant || (compact ? "pane" : "overlay");
  const pool = useMemo(() => demoScriptsFor(phase), [phase]);
  const [script, setScript] = useState<SignDemoScript>(pool[0]!);
  const [mounted, setMounted] = useState(false);
  const [heard, setHeard] = useState("");
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [replay, setReplay] = useState(0);
  const label = stageLabel(phase, lang);
  const phrase = scriptPhrase(script, lang);
  const line = Math.max(1, pool.findIndex((s) => s.id === script.id) + 1);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    setScript(pool[0]!);
    setHeard("");
  }, [visible, pool]);

  useEffect(() => {
    if (!visible || mode !== "overlay") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChannel("text");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, mode, setChannel]);

  if (!visible || !mounted) return null;

  const honesty = copy.signHonesty;

  function goNext() {
    setHeard("");
    setPaused(false);
    setScript(nextDemoScript(phase, script.id));
  }

  function acceptAnswer(text: string) {
    setHeard(text);
    setPaused(false);
    setScript(nextDemoScript(phase, script.id));
  }

  const stageToggle = onStage ? (
    <div className="flex gap-2" role="group" aria-label="Sign stage">
      <button
        type="button"
        className={cn(
          "min-h-11 flex-1 rounded-xl px-3 text-sm font-bold",
          phase === "prep" ? "bg-[#145c55] text-white" : "bg-white text-[#145c55] ring-1 ring-[#145c55]/25",
        )}
        aria-pressed={phase === "prep"}
        onClick={() => onStage("prep")}
      >
        {copy.signBefore}
      </button>
      <button
        type="button"
        className={cn(
          "min-h-11 flex-1 rounded-xl px-3 text-sm font-bold",
          phase === "recover" ? "bg-[#145c55] text-white" : "bg-white text-[#145c55] ring-1 ring-[#145c55]/25",
        )}
        aria-pressed={phase === "recover"}
        onClick={() => onStage("recover")}
      >
        {copy.signAfter}
      </button>
    </div>
  ) : null;

  const guide = (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#eef6f1] text-[#12211c]">
      <div className="mx-3 mt-3 rounded-2xl bg-white shadow-[0_8px_24px_rgba(18,40,32,0.08)]">
        <p className="px-4 pt-3 text-sm font-bold text-[#145c55]">
          {copy.signLineOf(line, pool.length)} · {label}
        </p>
        <SignAvatar
          size="guide"
          scene="light"
          gloss={script.gloss}
          pose={script.pose}
          paused={paused}
          tickMs={slow ? 1800 : 900}
          replay={replay}
        />
        <p className="px-4 pt-2 text-center text-3xl font-bold leading-tight tracking-tight">{script.gloss}</p>
        <div className="flex flex-wrap justify-center gap-2 px-3 pb-4 pt-2">
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#e8f4ee] px-3 text-sm font-bold text-[#145c55] ring-1 ring-[#145c55]/20"
          >
            {paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
            {paused ? copy.signPlay : copy.signPause}
          </button>
          <button
            type="button"
            onClick={() => {
              setPaused(false);
              setReplay((n) => n + 1);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#e8f4ee] px-3 text-sm font-bold text-[#145c55] ring-1 ring-[#145c55]/20"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            {copy.signAgain}
          </button>
          <button
            type="button"
            onClick={() => setSlow((v) => !v)}
            aria-pressed={slow}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold",
              slow ? "bg-[#145c55] text-white" : "bg-[#e8f4ee] text-[#145c55]",
            )}
          >
            <Turtle className="h-4 w-4" aria-hidden />
            {copy.signSlower}
          </button>
        </div>
      </div>

      <div className="mx-3 mt-3 rounded-2xl bg-[#d4eee4] px-4 py-3">
        <p className="text-sm font-bold text-[#145c55]">{copy.signGuideSays}</p>
        <p className="mt-1 text-lg font-bold leading-snug">{phrase}</p>
      </div>

      <div className="mx-3 mt-3 space-y-2 pb-4">
        <p className="text-sm font-bold">{copy.signYourAnswer}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => acceptAnswer(copy.signYes)}
            className="min-h-14 rounded-xl bg-[#145c55] text-lg font-bold text-white"
          >
            {copy.signYes}
          </button>
          <button
            type="button"
            onClick={() => acceptAnswer(copy.signNo)}
            className="min-h-14 rounded-xl bg-[#145c55] text-lg font-bold text-white"
          >
            {copy.signNo}
          </button>
        </div>
        <p className="text-sm leading-snug text-[#2a4a40]">{copy.signTapsHint}</p>
        {heard ? (
          <p className="text-sm font-bold text-[#145c55]">
            {copy.signLastAnswer}: {heard}
          </p>
        ) : null}
        <AnswerForm onSubmit={acceptAnswer} lang={lang} />
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {stageToggle}
          <button
            type="button"
            onClick={goNext}
            className="min-h-11 rounded-xl bg-white px-3 text-sm font-bold text-[#145c55] ring-1 ring-[#145c55]/25"
          >
            {copy.signNext}
          </button>
          {mode !== "sos" ? (
            <Link
              to="/sos"
              className="inline-flex min-h-11 items-center rounded-xl bg-risk-severe px-3 text-sm font-bold text-risk-severe-foreground"
            >
              {copy.signSos}
            </Link>
          ) : (
            <button
              type="button"
              className="min-h-11 rounded-xl bg-white px-3 text-sm font-bold text-[#145c55] ring-1 ring-[#145c55]/25"
              onClick={() => setChannel("text")}
            >
              {copy.signOff}
            </button>
          )}
        </div>
        <p className="text-[11px] leading-relaxed text-[#2a4a40]">{honesty}</p>
      </div>
    </div>
  );

  if (mode === "pane") {
    return (
      <aside className="flex h-full min-h-0 flex-col overflow-hidden" aria-label="Concept signing avatar">
        {guide}
      </aside>
    );
  }

  if (mode === "sos") {
    return (
      <aside className="mb-6 overflow-hidden rounded-2xl" aria-label="SOS concept signing avatar">
        {guide}
      </aside>
    );
  }

  const sheet = (
    <section
      className="fixed inset-x-0 bottom-0 z-[90] max-h-[78vh] overflow-hidden rounded-t-2xl bg-[#eef6f1] shadow-[0_-16px_40px_rgba(0,0,0,0.25)] md:inset-x-auto md:bottom-5 md:right-5 md:w-[24rem] md:rounded-2xl"
      aria-label="Concept signing avatar"
      role="dialog"
    >
      <div className="flex items-center justify-end px-3 pt-2">
        <button
          type="button"
          className="min-h-10 rounded-full bg-white px-3 text-sm font-bold text-[#145c55]"
          onClick={() => setChannel("text")}
        >
          {copy.signOff}
        </button>
      </div>
      {guide}
    </section>
  );

  return createPortal(sheet, document.body);
}

export function SignCaptionBar({ text, className }: { text: string; className?: string }) {
  return (
    <p
      className={cn(
        "rounded-xl bg-foreground px-4 py-3 text-center text-sm font-bold tracking-wide text-background",
        className,
      )}
    >
      {text}
    </p>
  );
}
