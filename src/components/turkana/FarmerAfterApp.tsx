/**
 * Farmer After app — phone UI, not the operator desk.
 * Tabs: After (situation + SMS) · To do · Alma · Dial (USSD/voice).
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Phone } from "lucide-react";
import {
  completeAfterStep,
  fetchAfterPayload,
  type AfterPayload,
} from "@/components/turkana/AfterPhaseCard";
import { SignLayer } from "@/components/rieraa/SignLayer";
import { FarmerAfterHome } from "@/components/turkana/FarmerAfterHome";
import { FarmerAlmaChat } from "@/components/turkana/FarmerAlmaChat";
import { FarmerInAppCall } from "@/components/turkana/FarmerInAppCall";
import { FarmerPhoneShell, type FarmerTab } from "@/components/turkana/FarmerPhoneShell";
import { FarmerStatusScreen } from "@/components/turkana/FarmerStatusScreen";
import { FarmerTaskPanel } from "@/components/turkana/FarmerTaskPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAlmaVoice } from "@/hooks/use-alma-voice";
import { engineBaseUrl } from "@/lib/alma-engine";
import { FARMER_LANGS, LANG_STORAGE_KEY, farmerCopy, type FarmerLang } from "@/lib/farmer-locale";
import { useRieraa } from "@/lib/rieraa";
import { communitiesInArea } from "@/lib/turkana-data";
import { ussdDialCode } from "@/lib/ussd-dial";
import { cn } from "@/lib/utils";

type ChecklistItem = {
  id: string;
  task: string;
  completed: boolean;
  how?: string;
  afterEffect?: string;
};

type FarmerProfile = {
  phoneNumber: string;
  community: string;
  cropTypes: string[];
  livestockTypes: string[];
  fisheryTypes?: string[];
  sectorRoles?: string[];
  readinessChecklist: ChecklistItem[];
  completedCount: number;
  totalCount: number;
  todoCount?: number;
  doneCount?: number;
  recoveryEligible?: boolean;
  preparednessState?: "UNPREPARED" | "MODERATE" | "READY";
  hazardLevel?: "WATCH" | "WARNING" | "SEVERE" | "COMPOUND";
  readiness?: {
    scorePercent?: number;
    preparednessState?: string;
    hazardLevel?: string;
    notCreditScore?: boolean;
    components?: { preEvent?: number; verification?: number; postEvent?: number };
  };
  recoveryEligibility?: {
    recovery_eligibility_flag?: boolean;
    deny_reasons?: string[];
    note?: string;
  };
  smsTip?: string;
  channels?: { ussd?: string; voice?: string; sms?: string };
  region?: {
    climate_state?: string;
    climate_summary?: string;
    tier?: string;
    event_phase?: string;
    farmer_flood_risk?: string;
    recovery_eligible?: boolean;
  };
  climaticImpact?: {
    intro?: string;
    whatThisMeans?: string[];
    howToGetBetter?: string[];
  };
  assets?: { kind: string; name: string; howTheyAre: string }[];
  gap?: {
    youAre?: string;
    youShouldBe?: string;
    howToGetBetter?: string[];
    whereToGetHelp?: string;
    helpSource?: string;
    done?: number;
    total?: number;
  };
  climate?: {
    place?: string;
    summary?: string;
    prediction?: string;
    phasePlain?: string;
    climateState?: string;
    situationLabel?: string;
    locationLabel?: string;
    hazardMode?: string;
    howToGetBetter?: string;
    whereToGetHelp?: string;
    helpSource?: string;
    honesty?: string;
    dataQuality?: string;
    rainSource?: string;
    rain7dMm?: number;
    rain24hMm?: number;
  };
  plot?: {
    soilFeel?: string;
    soilLine?: string;
    rainLine?: string;
    rainNext48Mm?: number;
    nextMove?: string;
    crops?: {
      name: string;
      line: string;
      ok?: boolean;
      stageLabel?: string;
      nowLine?: string;
      days?: string;
      months?: { month: number; short: string; mark: string; now?: boolean }[];
      stages?: { id: string; label: string; now?: boolean }[];
    }[];
    irrigation?: { action?: string; title?: string; line?: string; honesty?: string };
    calendarHonesty?: string;
    alsoPlant?: { name: string; line: string; ok?: boolean }[];
    hoeHint?: string;
    honesty?: string;
    statusLine?: string;
  };
  elma?: {
    honesty?: string;
    not_ifmis?: boolean;
    projects?: {
      id: string;
      title: string;
      ward?: string;
      paperLabel?: string;
      fieldLabel?: string;
      plotHelp?: string;
      mismatch?: boolean;
      unknown?: boolean;
    }[];
  };
};

const SESSION_KEY = "alma_farmer_phone";
const FARMER_PLACES = communitiesInArea("nairobi");
const CROP_OPTIONS = ["maize", "vegetables", "beans", "tomatoes", "kale"];
const LIVESTOCK_OPTIONS = ["cattle", "goats", "sheep"];

export function FarmerAfterApp() {
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [community, setCommunity] = useState(
    () => FARMER_PLACES.find((c) => c.name === "Juja")?.name || "Juja",
  );
  const [crops, setCrops] = useState<string[]>(["maize", "vegetables"]);
  const [livestock, setLivestock] = useState<string[]>([]);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState("");
  const [interestLogged, setInterestLogged] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [tab, setTab] = useState<FarmerTab>("after");
  const [lang, setLang] = useState<FarmerLang>(() => {
    if (typeof window === "undefined") return "en";
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return FARMER_LANGS.some((item) => item.id === saved) ? (saved as FarmerLang) : "en";
  });
  const [chatSpeaking, setChatSpeaking] = useState(false);
  const [callSpeaking, setCallSpeaking] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [afterPhase, setAfterPhase] = useState<AfterPayload | null>(null);
  const [afterBusyId, setAfterBusyId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState("");
  const alma = useAlmaVoice(profile?.phoneNumber, lang);
  const { signOn, setChannel } = useRieraa();

  function changeLang(next: FarmerLang) {
    setLang(next);
    localStorage.setItem(LANG_STORAGE_KEY, next);
  }

  async function loadProfile(phoneNumber: string, nextLang: FarmerLang, mode: "restore" | "refresh") {
    // Full-screen loading only on first session restore. Language switches refetch
    // in place so chrome, Sign, and Alma stay mounted and re-render with nextLang.
    if (mode === "restore") setRestoring(true);
    setLoadError("");
    try {
      const res = await fetch(
        `${engineBaseUrl()}/api/farmer/profile?phone=${encodeURIComponent(phoneNumber)}&lang=${encodeURIComponent(nextLang)}`,
        { signal: AbortSignal.timeout(15000) },
      );
      const json = (await res.json()) as { ok?: boolean; profile?: FarmerProfile; error?: string };
      if (json.ok && json.profile) {
        setProfile(json.profile);
        setLoadError("");
      } else if (mode === "restore") {
        localStorage.removeItem(SESSION_KEY);
        setLoadError("");
      } else {
        setLoadError(json.error || "not_found");
      }
    } catch {
      setLoadError("offline");
    } finally {
      setRestoring(false);
    }
  }

  useEffect(() => {
    if (!profile?.phoneNumber) {
      setAfterPhase(null);
      return;
    }
    void fetchAfterPayload(profile.phoneNumber, lang)
      .then(setAfterPhase)
      .catch(() => setAfterPhase(null));
  }, [profile?.phoneNumber, lang]);

  async function markAfterStep(actionId: number) {
    if (!profile?.phoneNumber) return;
    setAfterBusyId(actionId);
    try {
      const next = await completeAfterStep(profile.phoneNumber, actionId);
      if (next) setAfterPhase(next);
      else toast.error("Could not record that step.");
    } catch {
      toast.error("Engine offline — recovery step not saved.");
    } finally {
      setAfterBusyId(null);
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem(SESSION_KEY);
    if (!saved) return;
    void loadProfile(saved, lang, "restore");
    // First paint only — language changes use the refresh effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!profile?.phoneNumber) return;
    void loadProfile(profile.phoneNumber, lang, "refresh");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => {
    if (tab !== "dial") {
      setInCall(false);
      setCallSpeaking(false);
    }
  }, [tab]);

  async function login() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${engineBaseUrl()}/api/farmer/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, pin, lang }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: FarmerProfile;
      };
      if (json.error === "not_found") {
        setAuthMode("signup");
        setError("This number is new — register your Juja farm and crops.");
        return;
      }
      if (!json.ok || !json.profile) {
        setError(
          json.error === "bad_pin"
            ? "Wrong PIN. Try again, or register if this is a new number."
            : "Could not sign in. Check the engine is running.",
        );
        return;
      }
      localStorage.setItem(SESSION_KEY, json.profile.phoneNumber);
      setProfile(json.profile);
      setTab("after");
      toast.success("Welcome back");
      void loadProfile(json.profile.phoneNumber, lang, "refresh");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Engine offline — start npm run engine.");
    } finally {
      setBusy(false);
    }
  }

  async function signup() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${engineBaseUrl()}/api/farmer/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          pin,
          community,
          crop_types: crops,
          livestock_types: livestock,
          fishery_types: [],
          lang,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: FarmerProfile;
      };
      if (!json.ok || !json.profile) {
        setError(json.error || "Could not create profile.");
        return;
      }
      localStorage.setItem(SESSION_KEY, json.profile.phoneNumber);
      setProfile(json.profile);
      setTab("after");
      toast.success("After is ready");
      void loadProfile(json.profile.phoneNumber, lang, "refresh");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Engine offline — start npm run engine.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleItem(item: ChecklistItem, completed: boolean) {
    if (!profile) return;
    setPendingId(item.id);
    try {
      const res = await fetch(`${engineBaseUrl()}/api/farmer/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: profile.phoneNumber,
          item_id: item.id,
          completed,
          lang,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; profile?: FarmerProfile };
      if (json.ok && json.profile) setProfile(json.profile);
    } catch {
      toast.error("Could not update — try USSD option 7");
    } finally {
      setPendingId(null);
    }
  }

  async function logRecoveryInterest() {
    if (!profile) return;
    try {
      const res = await fetch(`${engineBaseUrl()}/api/farmer/recovery-interest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: profile.phoneNumber, lang }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; profile?: FarmerProfile };
      if (!json.ok) {
        toast.error(json.error === "not_eligible" ? "Not eligible yet" : "Could not log interest");
        return;
      }
      if (json.profile) setProfile(json.profile);
      setInterestLogged(true);
      toast.success("Interest logged — responders follow up off-platform");
    } catch {
      toast.error("Engine offline");
    }
  }

  if (restoring && !profile) {
    return (
      <FarmerPhoneShell
        tab={tab}
        onTab={setTab}
        title="My Readiness"
        subtitle={farmerCopy(lang).loadingTitle}
        showNav={Boolean(profile)}
        lang={lang}
        onLang={changeLang}
      >
        <FarmerStatusScreen kind="loading" lang={lang} />
      </FarmerPhoneShell>
    );
  }

  if (loadError) {
    const saved = typeof window !== "undefined" ? localStorage.getItem(SESSION_KEY) : null;
    const retryPhone = profile?.phoneNumber || saved;
    return (
      <FarmerPhoneShell
        tab="after"
        onTab={setTab}
        title="My Readiness"
        subtitle={farmerCopy(lang).errorTitle}
        showNav={false}
        lang={lang}
        onLang={changeLang}
      >
        <FarmerStatusScreen
          kind="error"
          lang={lang}
          onRetry={
            retryPhone
              ? () => void loadProfile(retryPhone, lang, profile ? "refresh" : "restore")
              : undefined
          }
        />
      </FarmerPhoneShell>
    );
  }

  if (!profile) {
    return (
      <FarmerPhoneShell
        tab="after"
        onTab={setTab}
        title="My Readiness"
        subtitle={`USSD ${ussdDialCode} → 7 · Voice 6`}
        showNav={false}
        lang={lang}
        onLang={changeLang}
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          Farmer dashboard for a Juja farm (Kiambu). Rain, drainage, maize and vegetables — not the
          county dam desk. Same SMS tips as the feature phone.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Demo: Amina · +254700001101 · PIN 1234 · Juja.
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (authMode === "login") void login();
            else void signup();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone number</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+2547XXXXXXXX"
              required
              autoComplete="tel"
              className="h-12"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pin">4-digit PIN</Label>
            <Input
              id="pin"
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              required
              className="h-12"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            />
          </div>
          {authMode === "signup" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="community">Farm place</Label>
                <Select value={community} onValueChange={setCommunity}>
                  <SelectTrigger id="community" className="h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FARMER_PLACES.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name}
                        {c.name === "Juja" ? " · Kiambu farms" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <fieldset>
                <legend className="text-sm font-medium">Crops</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {CROP_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        setCrops((prev) =>
                          prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
                        )
                      }
                      className={cn(
                        "min-h-11 rounded-lg px-3 py-2 text-sm font-bold capitalize",
                        crops.includes(c) ? "bg-primary text-primary-foreground" : "bg-dust",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-sm font-medium">Livestock</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {LIVESTOCK_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        setLivestock((prev) =>
                          prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
                        )
                      }
                      className={cn(
                        "min-h-11 rounded-lg px-3 py-2 text-sm font-bold capitalize",
                        livestock.includes(c) ? "bg-primary text-primary-foreground" : "bg-dust",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          {error ? (
            <p className="text-sm font-bold text-risk-severe" role="alert">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={busy || pin.length !== 4 || (authMode === "signup" && crops.length + livestock.length === 0)}
            className="h-12 w-full bg-act font-bold text-act-foreground hover:bg-act/90"
          >
            {busy ? "Working…" : authMode === "login" ? "Open After" : "Create profile"}
          </Button>
        </form>
        <p className="mt-3 text-sm text-muted-foreground">
          {authMode === "login" ? (
            <>
              First time?{" "}
              <button type="button" className="font-bold text-primary" onClick={() => setAuthMode("signup")}>
                Register
              </button>
            </>
          ) : (
            <>
              Already registered?{" "}
              <button type="button" className="font-bold text-primary" onClick={() => setAuthMode("login")}>
                Sign in
              </button>
            </>
          )}
        </p>
      </FarmerPhoneShell>
    );
  }

  const todo = profile.readinessChecklist.filter((i) => !i.completed);
  const done = profile.readinessChecklist.filter((i) => i.completed);
  const eligible = Boolean(profile.recoveryEligible) || Boolean(profile.region?.recovery_eligible);
  const smsTip = profile.smsTip || profile.channels?.sms || "";
  const prep = profile.preparednessState || profile.readiness?.preparednessState || "UNPREPARED";

  function openAlmaWithContext() {
    setTab("dial");
    setInCall(true);
  }

  return (
    <FarmerPhoneShell
      tab={tab}
      onTab={setTab}
      title={
        tab === "after"
          ? farmerCopy(lang).yourPlot
          : tab === "do"
            ? farmerCopy(lang).todo
            : tab === "alma"
              ? farmerCopy(lang).alma
              : farmerCopy(lang).dial
      }
      subtitle={
        profile.plot?.soilFeel
          ? `${profile.community} · soil ${profile.plot.soilFeel.replace("_", " ")}`
          : `${profile.community} · ${prep}`
      }
      lang={lang}
      onLang={changeLang}
      showLangChips={tab !== "after"}
      signOn={signOn}
      onSign={(on) => setChannel(on ? "sign" : "text")}
      signRail={
        signOn ? (
          <SignLayer
            visible
            compact
            lang={lang}
            phase={tab === "do" ? "prep" : "recover"}
            onStage={(stage) => setTab(stage === "prep" ? "do" : "after")}
          />
        ) : null
      }
      speaking={alma.speaking || chatSpeaking || callSpeaking}
    >
      {tab === "after" && (
        <FarmerAfterHome
          lang={lang}
          climate={profile.climate || { place: profile.community, summary: profile.region?.climate_summary }}
          gap={
            profile.gap || {
              youAre: prep,
              youShouldBe: "READY — every current action done",
              howToGetBetter: profile.climaticImpact?.howToGetBetter || todo.map((i) => i.task),
            }
          }
          assets={
            profile.assets || [
              ...profile.cropTypes.map((name) => ({
                kind: "crop",
                name,
                howTheyAre: `Your ${name}.`,
              })),
              ...profile.livestockTypes.map((name) => ({
                kind: "animal",
                name,
                howTheyAre: `Your ${name}.`,
              })),
            ]
          }
          plot={profile.plot}
          smsTip={smsTip}
          eligible={eligible}
          interestLogged={interestLogged}
          almaBusy={alma.busy}
          onSpeak={(topic) => void alma.speak(topic)}
          onSpeakAlma={openAlmaWithContext}
          onAskAlma={() => setTab("alma")}
          onDidThis={() => setTab("do")}
          onPlotTip={() => {
            document.getElementById("farmer-plot-tip")?.scrollIntoView({ behavior: "smooth" });
          }}
          onSignOn={() => setChannel("sign")}
          onLang={changeLang}
          speaking={alma.speaking || chatSpeaking || callSpeaking}
          todoCount={todo.length}
          elma={profile.elma}
          onRecovery={() => void logRecoveryInterest()}
          afterPhase={afterPhase}
          afterBusyId={afterBusyId}
          onAfterComplete={(id) => void markAfterStep(id)}
          onSignOut={() => {
            localStorage.removeItem(SESSION_KEY);
            setProfile(null);
            setPin("");
          }}
        />
      )}

      {tab === "do" && (
        <FarmerTaskPanel
          lang={lang}
          todo={todo}
          done={done}
          pendingId={pendingId}
          almaBusy={alma.busy}
          onToggle={(item, completed) => void toggleItem(item, completed)}
          onSpeakTask={(id) => void alma.speak("task", id)}
        />
      )}

      {tab === "alma" && (
        <FarmerAlmaChat
          key={`${profile.phoneNumber}-${lang}`}
          phone={profile.phoneNumber}
          lang={lang}
          onSpeaking={setChatSpeaking}
        />
      )}

      {tab === "dial" && inCall && (
        <FarmerInAppCall
          key={`${profile.phoneNumber}-${lang}`}
          phone={profile.phoneNumber}
          lang={lang}
          onEnd={() => {
            setInCall(false);
            setCallSpeaking(false);
          }}
          onSpeaking={setCallSpeaking}
        />
      )}

      {tab === "dial" && !inCall && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed">
            Talk to Alma in this app. Same tips on a feature phone if you have no internet.
          </p>
          <button
            type="button"
            onClick={() => setInCall(true)}
            className="flex h-16 w-full items-center justify-center gap-3 rounded-xl bg-act font-bold text-act-foreground"
          >
            <Phone className="h-6 w-6" aria-hidden />
            {farmerCopy(lang).callAlma}
          </button>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {farmerCopy(lang).callHonesty}
          </p>
          <div className="rounded-2xl bg-dust px-4 py-5 text-center">
            <p className="text-sm font-bold text-primary">USSD</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{ussdDialCode}</p>
            <p className="mt-1 text-sm">then press 7 After</p>
          </div>
          {smsTip ? (
            <div className="rounded-2xl bg-dust px-4 py-4">
              <p className="text-sm font-bold">Last SMS tip</p>
              <p className="mt-1 text-sm leading-relaxed">{smsTip}</p>
            </div>
          ) : null}
          <p className="text-sm capitalize leading-relaxed">
            {(profile.sectorRoles || []).join(" · ") || "farmer"} · Crops:{" "}
            {profile.cropTypes.join(", ") || "—"} · Livestock: {profile.livestockTypes.join(", ") || "none"}
          </p>
        </div>
      )}
    </FarmerPhoneShell>
  );
}
