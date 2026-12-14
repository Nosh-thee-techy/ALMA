import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { communities } from "@/lib/turkana-data";

export type RieraaRole =
  | "trader"
  | "farmer"
  | "student"
  | "pastoralist"
  | "county"
  | "verifier";

export type RieraaStage = "before" | "during" | "after";
export type RieraaChannel = "voice" | "text" | "sign";

export const RIERAA_ROLES: { id: RieraaRole; label: string; short: string }[] = [
  { id: "trader", label: "Market trader", short: "Trader" },
  { id: "farmer", label: "Farmer", short: "Farmer" },
  { id: "student", label: "Student / youth", short: "Student" },
  { id: "pastoralist", label: "Pastoralist", short: "Herder" },
  { id: "county", label: "County / responder", short: "County" },
  { id: "verifier", label: "Verifier / insurer", short: "Verifier" },
];

export const RIERAA_STAGES: { id: RieraaStage; label: string; beat: string }[] = [
  { id: "before", label: "Before", beat: "Learn. Prepare. Ask why." },
  { id: "during", label: "During", beat: "Verify. Alert. Shelter." },
  { id: "after", label: "After", beat: "Recover. Audit. Go home." },
];

export const RIERAA_CHANNELS: { id: RieraaChannel; label: string }[] = [
  { id: "text", label: "Text" },
  { id: "voice", label: "Voice" },
  { id: "sign", label: "Sign" },
];

export const RIERAA_WARDS = communities.map((c) => ({
  id: c.name.toLowerCase().replace(/\s+/g, "_"),
  name: c.name,
  region: c.region,
  livelihood: c.primaryLivelihood,
}));

const KEY = "rieraa.prefs.v1";

type Prefs = {
  role: RieraaRole | null;
  stage: RieraaStage;
  channel: RieraaChannel;
  wardId: string;
  skippedRole: boolean;
};

const DEFAULTS: Prefs = {
  role: null,
  stage: "before",
  channel: "text",
  wardId: "kalokol",
  skippedRole: false,
};

function readPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return { ...DEFAULTS, ...parsed };
  } catch {
    return DEFAULTS;
  }
}

type Ctx = Prefs & {
  ready: boolean;
  setRole: (role: RieraaRole | null) => void;
  skipRole: () => void;
  setStage: (stage: RieraaStage) => void;
  setChannel: (channel: RieraaChannel) => void;
  setWardId: (wardId: string) => void;
  wardName: string;
  signOn: boolean;
};

const RieraaContext = createContext<Ctx | null>(null);

export function RieraaProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPrefs(readPrefs());
    setReady(true);
  }, []);

  const persist = (next: Prefs) => {
    setPrefs(next);
    if (typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(next));
  };

  const value = useMemo<Ctx>(() => {
    const wardName = RIERAA_WARDS.find((w) => w.id === prefs.wardId)?.name || prefs.wardId;
    return {
      ...prefs,
      ready,
      wardName,
      signOn: prefs.channel === "sign",
      setRole: (role) => persist({ ...prefs, role, skippedRole: role === null }),
      skipRole: () => persist({ ...prefs, role: null, skippedRole: true }),
      setStage: (stage) => persist({ ...prefs, stage }),
      setChannel: (channel) => persist({ ...prefs, channel }),
      setWardId: (wardId) => persist({ ...prefs, wardId }),
    };
  }, [prefs, ready]);

  return createElement(RieraaContext.Provider, { value }, children);
}

export function useRieraa(): Ctx {
  const ctx = useContext(RieraaContext);
  if (!ctx) throw new Error("useRieraa must be used inside RieraaProvider");
  return ctx;
}
