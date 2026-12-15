import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  OPERATING_AREAS,
  communitiesInArea,
  hazardModeForArea,
  isDamCoupledArea,
  isOperatingAreaId,
  wardIdFromName,
  type HazardMode,
  type OperatingAreaId,
} from "@/lib/turkana-data";

export type RieraaRole =
  | "trader"
  | "farmer"
  | "student"
  | "pastoralist"
  | "county"
  | "verifier";

export type RieraaAudience = "organizations" | "innovations";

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

export const RIERAA_AUDIENCES: {
  id: RieraaAudience;
  label: string;
  beat: string;
  role: RieraaRole;
}[] = [
  {
    id: "organizations",
    label: "Responders",
    beat: "First-line and agricultural organizations.",
    role: "county",
  },
  {
    id: "innovations",
    label: "Farmers",
    beat: "Readiness, SMS, USSD, voice, sign.",
    role: "farmer",
  },
];

export function audienceForRole(role: RieraaRole | null): RieraaAudience | null {
  if (!role) return null;
  return role === "county" || role === "verifier" ? "organizations" : "innovations";
}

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

export const RIERAA_AREAS = OPERATING_AREAS;

export function wardsForArea(areaId: OperatingAreaId) {
  return communitiesInArea(areaId).map((c) => ({
    id: wardIdFromName(c.name),
    name: c.name,
    region: c.region,
    livelihood: c.primaryLivelihood,
    areaId: c.areaId,
  }));
}

/** All wards (legacy helpers / SOS). Prefer wardsForArea for chrome. */
export const RIERAA_WARDS = RIERAA_AREAS.flatMap((a) => wardsForArea(a.id));

const KEY = "rieraa.prefs.v2";

type Prefs = {
  role: RieraaRole | null;
  stage: RieraaStage;
  channel: RieraaChannel;
  areaId: OperatingAreaId;
  wardId: string;
  skippedRole: boolean;
};

const DEFAULTS: Prefs = {
  role: null,
  stage: "before",
  channel: "text",
  areaId: "omo-turkana",
  wardId: "kalokol",
  skippedRole: false,
};

function firstWardId(areaId: OperatingAreaId): string {
  return wardsForArea(areaId)[0]?.id || DEFAULTS.wardId;
}

function areaForWard(wardId: string): OperatingAreaId | null {
  const hit = RIERAA_WARDS.find((w) => w.id === wardId);
  return hit?.areaId ?? null;
}

function readPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY) || localStorage.getItem("rieraa.prefs.v1");
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Prefs> & { wardId?: string };
    const wardId = parsed.wardId || DEFAULTS.wardId;
    const inferred = parsed.areaId && isOperatingAreaId(parsed.areaId) ? parsed.areaId : areaForWard(wardId);
    const areaId = inferred || DEFAULTS.areaId;
    const wards = wardsForArea(areaId);
    const safeWard = wards.some((w) => w.id === wardId) ? wardId : firstWardId(areaId);
    return { ...DEFAULTS, ...parsed, areaId, wardId: safeWard };
  } catch {
    return DEFAULTS;
  }
}

type Ctx = Prefs & {
  ready: boolean;
  audience: RieraaAudience | null;
  setRole: (role: RieraaRole | null) => void;
  setAudience: (audience: RieraaAudience) => void;
  skipRole: () => void;
  setStage: (stage: RieraaStage) => void;
  setChannel: (channel: RieraaChannel) => void;
  setAreaId: (areaId: OperatingAreaId) => void;
  setWardId: (wardId: string) => void;
  wardName: string;
  areaLabel: string;
  hazardMode: HazardMode;
  damCoupled: boolean;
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
    const wards = wardsForArea(prefs.areaId);
    const wardName = wards.find((w) => w.id === prefs.wardId)?.name || prefs.wardId;
    const area = RIERAA_AREAS.find((a) => a.id === prefs.areaId);
    return {
      ...prefs,
      ready,
      wardName,
      areaLabel: area?.label || prefs.areaId,
      hazardMode: hazardModeForArea(prefs.areaId),
      damCoupled: isDamCoupledArea(prefs.areaId),
      signOn: prefs.channel === "sign",
      audience: audienceForRole(prefs.role),
      setRole: (role) => persist({ ...prefs, role, skippedRole: role === null }),
      setAudience: (audience) => {
        const row = RIERAA_AUDIENCES.find((a) => a.id === audience);
        persist({ ...prefs, role: row?.role ?? "farmer", skippedRole: false });
      },
      skipRole: () => persist({ ...prefs, role: null, skippedRole: true }),
      setStage: (stage) => persist({ ...prefs, stage }),
      setChannel: (channel) => persist({ ...prefs, channel }),
      setAreaId: (areaId) => {
        const nextWard =
          areaForWard(prefs.wardId) === areaId ? prefs.wardId : firstWardId(areaId);
        persist({ ...prefs, areaId, wardId: nextWard });
      },
      setWardId: (wardId) => {
        const areaId = areaForWard(wardId) || prefs.areaId;
        persist({ ...prefs, wardId, areaId });
      },
    };
  }, [prefs, ready]);

  return createElement(RieraaContext.Provider, { value }, children);
}

export function useRieraa(): Ctx {
  const ctx = useContext(RieraaContext);
  if (!ctx) throw new Error("useRieraa must be used inside RieraaProvider");
  return ctx;
}
