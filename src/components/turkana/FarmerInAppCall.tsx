/**
 * In-app Alma call on Dial — Web Speech in, Msingi WAV out.
 * Not Africa's Talking PSTN. Captions stay if voice is offline.
 */
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, PhoneOff } from "lucide-react";
import { CartoonSigner } from "@/components/rieraa/CartoonSigner";
import { engineBaseUrl, engineMediaUrl } from "@/lib/alma-engine";
import { farmerCopy, type FarmerLang } from "@/lib/farmer-locale";
import { cn } from "@/lib/utils";

type CallPhase = "connecting" | "speaking" | "listening" | "offline";

const STT_LANG: Record<FarmerLang, string> = {
  en: "en-KE",
  sw: "sw-KE",
  trk: "sw-KE",
  orm: "om-ET",
  am: "am-ET",
};

export function FarmerInAppCall({
  phone,
  lang,
  onEnd,
  onSpeaking,
}: {
  phone: string;
  lang: FarmerLang;
  onEnd: () => void;
  onSpeaking?: (v: boolean) => void;
}) {
  const copy = farmerCopy(lang);
  const [phase, setPhase] = useState<CallPhase>("connecting");
  const [reply, setReply] = useState("");
  const [heard, setHeard] = useState("");
  const [busy, setBusy] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [ttsProvider, setTtsProvider] = useState<string>("");
  const [showType, setShowType] = useState(false);
  const [draft, setDraft] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);
  const started = useRef(false);

  function stopAudio() {
    audioRef.current?.pause();
    audioRef.current = null;
    onSpeaking?.(false);
  }

  function stopMic() {
    recRef.current?.stop();
    recRef.current = null;
  }

  function playAudio(url: string | null | undefined, text: string, provider?: string, note?: string) {
    setReply(text);
    if (provider) setTtsProvider(provider);
    if (note) setVoiceNote(note);
    const src = engineMediaUrl(url);
    if (!src) {
      setPhase("offline");
      onSpeaking?.(false);
      return;
    }
    stopAudio();
    const a = new Audio(src);
    audioRef.current = a;
    setPhase("speaking");
    onSpeaking?.(true);
    a.onended = () => {
      onSpeaking?.(false);
      setPhase("listening");
    };
    a.onerror = () => {
      onSpeaking?.(false);
      setPhase("offline");
    };
    void a.play().catch(() => {
      onSpeaking?.(false);
      setPhase("offline");
    });
  }

  async function speakTopic() {
    setBusy(true);
    setPhase("connecting");
    try {
      const res = await fetch(`${engineBaseUrl()}/api/farmer/alma-speak`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, topic: "home", lang, include_audio: true }),
      });
      const json = (await res.json()) as {
        reply?: string;
        audio_url?: string | null;
        tts_provider?: string;
        tts_mode?: string;
        tts_note?: string;
      };
      const text = json.reply || "Alma could not reach the engine.";
      const note =
        json.tts_mode && json.tts_mode !== "live"
          ? json.tts_note || copy.callVoiceOffline
          : json.tts_note || "";
      playAudio(json.audio_url, text, json.tts_provider, note);
    } catch {
      setReply("Engine is offline. Dial the USSD code, then 7.");
      setPhase("offline");
      setVoiceNote(copy.callVoiceOffline);
    } finally {
      setBusy(false);
    }
  }

  async function sendChat(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    stopMic();
    setHeard(trimmed);
    setBusy(true);
    setPhase("connecting");
    try {
      const res = await fetch(`${engineBaseUrl()}/api/dashboard/alma-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          message: trimmed,
          lang,
          include_audio: true,
          mode: "readiness",
          phone,
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        audio_url?: string | null;
        tts_provider?: string;
        tts_mode?: string;
        tts_note?: string;
      };
      const out = json.reply || "I could not reach the live basin just now.";
      const note =
        json.tts_mode && json.tts_mode !== "live"
          ? json.tts_note || copy.callVoiceOffline
          : json.tts_note || "";
      playAudio(json.audio_url, out, json.tts_provider, note);
    } catch {
      setReply("Engine is offline. Read the caption. Not a live phone line.");
      setPhase("offline");
      setVoiceNote(copy.callVoiceOffline);
    } finally {
      setBusy(false);
    }
  }

  function startVoice() {
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRec }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!Ctor) {
      setShowType(true);
      return;
    }
    stopMic();
    const rec = new Ctor();
    rec.lang = STT_LANG[lang] || "en-KE";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (ev) => {
      const said = ev.results[0]?.[0]?.transcript?.trim();
      if (said) void sendChat(said);
    };
    rec.onerror = () => setShowType(true);
    rec.onend = () => {
      recRef.current = null;
    };
    recRef.current = rec;
    rec.start();
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void speakTopic();
    return () => {
      stopAudio();
      stopMic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pose = phase === "speaking" ? "speak" : phase === "listening" ? "listen" : "rest";
  const status =
    phase === "connecting"
      ? copy.callConnecting
      : phase === "speaking"
        ? copy.callSpeaking
        : phase === "listening"
          ? copy.callListening
          : copy.callVoiceOffline;

  return (
    <div className="-mx-4 -mb-4 flex min-h-[calc(100%-0.5rem)] flex-col bg-[#1a1612] text-[#f3ead8]">
      <div className={cn("relative mx-auto h-56 w-44 overflow-hidden", phase === "speaking" && "alma-speak-ring rounded-[1.25rem]")}>
        <CartoonSigner pose={pose} />
      </div>
      <p className="px-4 pt-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-[#f3ead8]/70">
        {status}
      </p>
      {heard ? (
        <p className="px-4 pt-2 text-center text-sm text-[#7ec8c4]">You: {heard}</p>
      ) : null}
      <p className="min-h-[4.5rem] flex-1 overflow-y-auto px-4 py-3 text-center text-base font-bold leading-snug">
        {reply || (busy ? <Loader2 className="mx-auto h-5 w-5 animate-spin" aria-hidden /> : null)}
      </p>
      <p className="px-4 pb-2 text-center text-[11px] leading-relaxed text-[#f3ead8]/65">
        {voiceNote || copy.callHonesty}
        {ttsProvider ? ` · ${ttsProvider}` : ""}
      </p>
      <div className="space-y-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          disabled={busy || phase === "speaking" || phase === "connecting"}
          onClick={startVoice}
          className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-act font-bold text-act-foreground disabled:opacity-50"
        >
          <Mic className="h-6 w-6" aria-hidden />
          {copy.callListening}
        </button>
        <button
          type="button"
          className="w-full text-center text-sm font-bold text-[#7ec8c4]"
          onClick={() => setShowType((v) => !v)}
        >
          {copy.typeInstead}
        </button>
        {showType ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = draft.trim();
              if (!text) return;
              setDraft("");
              void sendChat(text);
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-xl bg-white/12 px-3 text-sm text-[#f3ead8] outline-none ring-1 ring-white/20"
              placeholder={copy.typeInstead}
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-[#2a6a73] px-3 text-sm font-bold"
              disabled={busy || !draft.trim()}
            >
              {copy.signSend}
            </button>
          </form>
        ) : null}
        <button
          type="button"
          onClick={() => {
            stopAudio();
            stopMic();
            onEnd();
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-risk-severe font-bold text-risk-severe-foreground"
        >
          <PhoneOff className="h-5 w-5" aria-hidden />
          {copy.endCall}
        </button>
      </div>
    </div>
  );
}

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
