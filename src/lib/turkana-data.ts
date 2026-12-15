// Mock data for ALMA (Automated Land & Moisture Action). Structured so it
// can later be swapped for a real API (rainfall telemetry, dam SCADA feeds,
// community registry).

export type RiskTier = "safe" | "watch" | "warning" | "severe";
export type Region = "turkana" | "omo" | "all";
export type TriggerType = "rain" | "dam" | "compound";
/** Place being watched — dam UI follows this, not the user's job title. */
export type OperatingAreaId = "omo-turkana" | "nairobi";
export type HazardMode = "rain_dam" | "rain_only";
// Ground-truth verification state of a dispatched alert. This closes the
// two-way loop: field reports feed back and adjust system confidence.
export type VerificationState = "unconfirmed" | "confirmed" | "false-alarm";
export type LastReachedVia = "SMS" | "USSD" | "Voice" | "Manual" | "Unreached";

export interface TriggerStatus {
  tier: RiskTier;
  label: string;
  detail: string;
  etaHours: number | null;
  trend: "up" | "down" | "flat";
  metric: number; // 0-100 for gauge
}

export interface Community {
  id: string;
  areaId: OperatingAreaId;
  name: string;
  region: "Kenya" | "Ethiopia";
  side: "turkana" | "omo";
  /** People in/near flood-exposed settlement — planning estimate, not a live census. */
  population: number;
  /** Approx. households in the exposed zone (planning estimate). */
  households: number;
  /** Dominant livelihood for sector playbooks. */
  primaryLivelihood: string;
  /** Admin / place label (ward, kebele, lakeshore strip). */
  areaLabel: string;
  /** Short note on who is exposed and where. */
  exposureNote: string;
  distanceFromDamKm: number;
  distanceFromCatchmentKm: number;
  rainEtaHours: number;
  damEtaHours: number;
  tier: RiskTier;
  lastAlert: string;
  lastReachedVia?: LastReachedVia;
  /** Unix seconds when lastReachedVia was last updated (when known). */
  lastReachedAt?: number | null;
  // Position on our schematic map (0-100 % of viewbox)
  x: number;
  y: number;
}

export interface AlertRecord {
  id: string;
  timestamp: string;
  trigger: TriggerType;
  severity: RiskTier;
  communities: string[];
  delivery: Array<"SMS" | "USSD" | "Dashboard" | "Radio">;
  message: string;
  verification: VerificationState;
}

export interface TrendPoint {
  day: string;
  rainfallMm: number;
  reservoirPct: number;
}

export const rainfallTrigger: TriggerStatus = {
  tier: "warning",
  label: "Warning",
  detail: "Upstream catchment 78% saturated · 62mm/24h",
  etaHours: 14,
  trend: "up",
  metric: 74,
};

export const damTrigger: TriggerStatus = {
  tier: "watch",
  label: "Watch",
  detail: "Gibe III is about 91% full · water is being released on purpose",
  etaHours: 22,
  trend: "up",
  metric: 58,
};

/**
 * Current Gibe III operating picture — metrics first, alert second.
 * Prototype values are simulated (not live SCADA / EEP telemetry).
 */
export interface DamMetrics {
  name: string;
  basin: string;
  fillPercent: number;
  waterLevelMasl: number;
  fullSupplyMasl: number;
  liveStorageBcm: number;
  releaseM3s: number;
  spillwayStatus: "closed" | "partial" | "open";
  turbineStatus: string;
  lastUpdatedLabel: string;
  /** simulated = demo numbers; estimated = from live upstream rain proxy; live = partner feed */
  dataQuality: "simulated" | "estimated" | "live";
  plainSummary: string;
}

export const gibeIIIMetrics: DamMetrics = {
  name: "Gibe III",
  basin: "Omo River, Ethiopia",
  fillPercent: 91,
  waterLevelMasl: 889,
  fullSupplyMasl: 892,
  liveStorageBcm: 11.75,
  releaseM3s: 420,
  spillwayStatus: "partial",
  turbineStatus: "Normal generation",
  lastUpdatedLabel:
    "Demo dam numbers — not a live Gibe III feed (see Dam page for live alternatives)",
  dataQuality: "simulated",
  plainSummary:
    "The dam lake is nearly full and some water is already being let out on purpose. This is the dam picture alone — not yet a flood alert by itself.",
};

/**
 * Upstream rainfall picture — CHIRPS-style modeled numbers in this prototype.
 * Not a live CHIRPS API pull yet.
 */
export interface RainMetrics {
  catchmentName: string;
  rain24hMm: number;
  rain7dMm: number;
  saturationPercent: number;
  stationsReporting: number;
  sourceLabel: string;
  lastUpdatedLabel: string;
  dataQuality: "modeled" | "live";
  plainSummary: string;
}

export const upstreamRainMetrics: RainMetrics = {
  catchmentName: "Upper Omo area above Gibe III",
  rain24hMm: 62,
  rain7dMm: 240,
  saturationPercent: 78,
  stationsReporting: 0,
  sourceLabel: "Demo satellite rain estimate — engine can pull live Open-Meteo",
  lastUpdatedLabel: "Demo estimate · use Live signals on Dam/Rain for Open-Meteo",
  dataQuality: "modeled",
  plainSummary:
    "A lot of rain fell upstream in the last day. Soil is mostly wet, so new rain reaches the river faster. This is the rain picture alone.",
};

// Compound is elevated when both individual triggers are >= watch.
export const compoundTrigger: TriggerStatus = {
  tier: "severe",
  label: "Severe — rain and dam together",
  detail:
    "Heavy rain and dam release may hit the same area in about 14 hours. Communities near Lake Turkana need urgent action.",
  etaHours: 14,
  trend: "up",
  metric: 88,
};

export const communities: Community[] = [
  {
    id: "c1",
    areaId: "omo-turkana",
    name: "Omorate",
    region: "Ethiopia",
    side: "omo",
    population: 8400,
    households: 1400,
    primaryLivelihood: "Riverine farming & livestock",
    areaLabel: "Lower Omo · Dasenech kebele strip",
    exposureNote: "Floodplain farms and settlement along the Omo before the lake delta.",
    distanceFromDamKm: 465,
    distanceFromCatchmentKm: 40,
    rainEtaHours: 6,
    damEtaHours: 18,
    tier: "severe",
    lastAlert: "2h ago",
    x: 24,
    y: 22,
  },
  {
    id: "c2",
    areaId: "omo-turkana",
    name: "Kalam",
    region: "Ethiopia",
    side: "omo",
    population: 3200,
    households: 530,
    primaryLivelihood: "Agro-pastoral",
    areaLabel: "Lower Omo · mid-reach settlement",
    exposureNote: "Homesteads and dry-season gardens on the river corridor south of Omorate.",
    distanceFromDamKm: 495,
    distanceFromCatchmentKm: 70,
    rainEtaHours: 9,
    damEtaHours: 21,
    tier: "warning",
    lastAlert: "3h ago",
    x: 32,
    y: 34,
  },
  {
    id: "c3",
    areaId: "omo-turkana",
    name: "Todonyang",
    region: "Kenya",
    side: "turkana",
    population: 5100,
    households: 850,
    primaryLivelihood: "Livestock & fishing",
    areaLabel: "Turkana North · Omo delta / lakeshore",
    exposureNote: "Cross-border grazing and fishing camps where the Omo meets Lake Turkana.",
    distanceFromDamKm: 540,
    distanceFromCatchmentKm: 115,
    rainEtaHours: 13,
    damEtaHours: 26,
    tier: "warning",
    lastAlert: "1h ago",
    x: 44,
    y: 48,
  },
  {
    id: "c4",
    areaId: "omo-turkana",
    name: "Nachukui",
    region: "Kenya",
    side: "turkana",
    population: 2700,
    households: 450,
    primaryLivelihood: "Livestock",
    areaLabel: "West Turkana · west lakeshore",
    exposureNote: "Pastoral settlement on low ground near seasonal inlets to the lake.",
    distanceFromDamKm: 580,
    distanceFromCatchmentKm: 155,
    rainEtaHours: 17,
    damEtaHours: 30,
    tier: "watch",
    lastAlert: "6h ago",
    x: 56,
    y: 60,
  },
  {
    id: "c5",
    areaId: "omo-turkana",
    name: "Lowarengak",
    region: "Kenya",
    side: "turkana",
    population: 6200,
    households: 1030,
    primaryLivelihood: "Fishing & livestock",
    areaLabel: "Turkana North · lakeshore town",
    exposureNote: "Larger lakeshore hub — fish landing, markets, and nearby manyattas.",
    distanceFromDamKm: 610,
    distanceFromCatchmentKm: 185,
    rainEtaHours: 20,
    damEtaHours: 34,
    tier: "watch",
    lastAlert: "8h ago",
    x: 66,
    y: 70,
  },
  {
    id: "c6",
    areaId: "omo-turkana",
    name: "Kalokol",
    region: "Kenya",
    side: "turkana",
    population: 12500,
    households: 2100,
    primaryLivelihood: "Fishing, trade & livestock",
    areaLabel: "Turkana Central · Kalokol ward",
    exposureNote: "Main lakeshore trading centre; flood risk lower but still tracks lake rise.",
    distanceFromDamKm: 680,
    distanceFromCatchmentKm: 255,
    rainEtaHours: 28,
    damEtaHours: 42,
    tier: "safe",
    lastAlert: "3d ago",
    x: 78,
    y: 82,
  },
  {
    id: "c7",
    areaId: "omo-turkana",
    name: "Eliye Springs",
    region: "Kenya",
    side: "turkana",
    population: 1800,
    households: 300,
    primaryLivelihood: "Tourism support & livestock",
    areaLabel: "Turkana Central · west lakeshore",
    exposureNote: "Smaller lakeshore community south of Kalokol; later wave arrival.",
    distanceFromDamKm: 710,
    distanceFromCatchmentKm: 285,
    rainEtaHours: 32,
    damEtaHours: 46,
    tier: "safe",
    lastAlert: "5d ago",
    x: 86,
    y: 90,
  },
  {
    id: "c-juja",
    areaId: "nairobi",
    name: "Juja",
    region: "Kenya",
    side: "turkana",
    population: 156000,
    households: 28000,
    primaryLivelihood: "Maize, vegetables, and mixed farms",
    areaLabel: "Juja · Kiambu peri-urban farms",
    exposureNote:
      "Working plots along the Thika Road corridor. Flooded fields from rain and blocked drainage — no dam in this picture.",
    distanceFromDamKm: 0,
    distanceFromCatchmentKm: 0,
    rainEtaHours: 2,
    damEtaHours: 0,
    tier: "watch",
    lastAlert: "—",
    x: 55,
    y: 28,
  },
  {
    id: "c8",
    areaId: "nairobi",
    name: "Mathare",
    region: "Kenya",
    side: "turkana",
    population: 206000,
    households: 52000,
    primaryLivelihood: "Urban trade & wage work",
    areaLabel: "Mathare · riverside drainage",
    exposureNote:
      "Flash flood along the river and blocked estate drains. No reservoir release in this operating picture.",
    distanceFromDamKm: 0,
    distanceFromCatchmentKm: 0,
    rainEtaHours: 2,
    damEtaHours: 0,
    tier: "watch",
    lastAlert: "—",
    x: 38,
    y: 42,
  },
  {
    id: "c9",
    areaId: "nairobi",
    name: "Kibera",
    region: "Kenya",
    side: "turkana",
    population: 250000,
    households: 62000,
    primaryLivelihood: "Urban trade & wage work",
    areaLabel: "Kibera · Ngong River drainage",
    exposureNote: "Low-lying lanes and the Ngong River strip. Rain and blocked drains only — no dam.",
    distanceFromDamKm: 0,
    distanceFromCatchmentKm: 0,
    rainEtaHours: 2,
    damEtaHours: 0,
    tier: "watch",
    lastAlert: "—",
    x: 48,
    y: 58,
  },
  {
    id: "c10",
    areaId: "nairobi",
    name: "Eastlands",
    region: "Kenya",
    side: "turkana",
    population: 180000,
    households: 40000,
    primaryLivelihood: "Urban trade & wage work",
    areaLabel: "Eastlands · estate drains",
    exposureNote: "Estate flooding when storm drains silt. First responders watch rain, not Gibe III.",
    distanceFromDamKm: 0,
    distanceFromCatchmentKm: 0,
    rainEtaHours: 2,
    damEtaHours: 0,
    tier: "watch",
    lastAlert: "—",
    x: 62,
    y: 48,
  },
];

export const alerts: AlertRecord[] = [
  {
    id: "a1",
    timestamp: "2026-07-22 08:14",
    trigger: "compound",
    severity: "severe",
    communities: ["Omorate", "Kalam", "Todonyang"],
    delivery: ["SMS", "USSD", "Radio", "Dashboard"],
    message: "COMPOUND FLOOD ALERT — move to higher ground within 12 hours.",
    verification: "confirmed",
  },
  {
    id: "a2",
    timestamp: "2026-07-22 06:02",
    trigger: "rain",
    severity: "warning",
    communities: ["Omorate", "Kalam"],
    delivery: ["SMS", "Dashboard"],
    message: "Heavy rainfall upstream. River rise expected in 8-12 hours.",
    verification: "confirmed",
  },
  {
    id: "a3",
    timestamp: "2026-07-21 22:47",
    trigger: "dam",
    severity: "watch",
    communities: ["Todonyang", "Nachukui", "Lowarengak"],
    delivery: ["SMS", "USSD"],
    message: "Gibe III controlled release detected. Monitor water levels.",
    verification: "unconfirmed",
  },
  {
    id: "a4",
    timestamp: "2026-07-21 14:20",
    trigger: "rain",
    severity: "watch",
    communities: ["Omorate"],
    delivery: ["Dashboard"],
    message: "Rainfall accumulation crossing watch threshold.",
    verification: "unconfirmed",
  },
  {
    id: "a5",
    timestamp: "2026-07-20 09:11",
    trigger: "compound",
    severity: "warning",
    communities: ["Kalam", "Todonyang", "Nachukui"],
    delivery: ["SMS", "USSD", "Dashboard"],
    message: "Combined rain + reservoir signal. Prepare evacuation routes.",
    verification: "confirmed",
  },
  {
    id: "a6",
    timestamp: "2026-07-19 17:34",
    trigger: "dam",
    severity: "watch",
    communities: ["Nachukui", "Lowarengak", "Kalokol"],
    delivery: ["SMS"],
    message: "Minor turbine release. No immediate downstream risk.",
    verification: "false-alarm",
  },
];

export const trend: TrendPoint[] = [
  { day: "Jul 16", rainfallMm: 8, reservoirPct: 82 },
  { day: "Jul 17", rainfallMm: 14, reservoirPct: 84 },
  { day: "Jul 18", rainfallMm: 22, reservoirPct: 86 },
  { day: "Jul 19", rainfallMm: 31, reservoirPct: 88 },
  { day: "Jul 20", rainfallMm: 48, reservoirPct: 89 },
  { day: "Jul 21", rainfallMm: 55, reservoirPct: 90 },
  { day: "Jul 22", rainfallMm: 62, reservoirPct: 91 },
];

// Risk tier metadata — colors read from CSS tokens defined in styles.css.
export const tierMeta: Record<
  RiskTier,
  { label: string; dot: string; badge: string; ring: string; text: string }
> = {
  safe: {
    label: "Safe",
    dot: "bg-risk-safe",
    badge: "bg-risk-safe-bg text-risk-safe-foreground",
    ring: "ring-risk-safe/40",
    text: "text-risk-safe",
  },
  watch: {
    label: "Watch",
    dot: "bg-risk-watch",
    badge: "bg-risk-watch-bg text-risk-watch-foreground",
    ring: "ring-risk-watch/50",
    text: "text-risk-watch",
  },
  warning: {
    label: "Warning",
    dot: "bg-risk-warning",
    badge: "bg-risk-warning-bg text-risk-warning-foreground",
    ring: "ring-risk-warning/60",
    text: "text-risk-warning",
  },
  severe: {
    label: "Severe",
    dot: "bg-risk-severe",
    badge: "bg-risk-severe text-risk-severe-foreground",
    ring: "ring-risk-severe/70",
    text: "text-risk-severe",
  },
};

// Compound risk calculation — used by both dashboard and simulator.
// Rule: compound tier is the MAX of the two individual triggers,
// escalated one tier when both are >= watch (windows overlap).
export function computeCompound(rain: RiskTier, dam: RiskTier): RiskTier {
  const order: RiskTier[] = ["safe", "watch", "warning", "severe"];
  const ri = order.indexOf(rain);
  const di = order.indexOf(dam);
  const max = Math.max(ri, di);
  const bothActive = ri >= 1 && di >= 1;
  const escalated = bothActive ? Math.min(max + 1, 3) : max;
  return order[escalated];
}

export function tierFromMetric(v: number): RiskTier {
  if (v >= 75) return "severe";
  if (v >= 55) return "warning";
  if (v >= 30) return "watch";
  return "safe";
}

// ---------------------------------------------------------------------------
// Verification metadata — display label + color coding for the alerts log.
// ---------------------------------------------------------------------------
export const verificationMeta: Record<VerificationState, { label: string; badge: string }> = {
  unconfirmed: {
    label: "Unconfirmed (model estimate)",
    badge: "bg-muted text-muted-foreground border border-border",
  },
  confirmed: {
    label: "Confirmed (field report)",
    badge: "bg-risk-safe-bg text-risk-safe-foreground",
  },
  "false-alarm": {
    label: "False alarm",
    badge: "bg-risk-severe/15 text-risk-severe border border-risk-severe/40",
  },
};

// ---------------------------------------------------------------------------
// Pilot zones. Only Omo–Turkana is wired to live mock data; the others are
// scalability placeholders showing where the platform expands next.
// ---------------------------------------------------------------------------
export type PilotId = "omo-turkana" | "nairobi" | "tana-river" | "northern-arid";

export interface Pilot {
  id: PilotId;
  label: string;
  active: boolean;
  hazardMode: HazardMode;
  hazardFocus: string;
}

export const OPERATING_AREAS: {
  id: OperatingAreaId;
  label: string;
  short: string;
  hazardMode: HazardMode;
  note: string;
}[] = [
  {
    id: "omo-turkana",
    label: "Omo–Turkana",
    short: "Omo–Turkana",
    hazardMode: "rain_dam",
    note: "Rain + Gibe III dam release",
  },
  {
    id: "nairobi",
    label: "Nairobi / Juja (rain)",
    short: "Juja",
    hazardMode: "rain_only",
    note: "Peri-urban farms and city drains — no dam",
  },
];

export const pilots: Pilot[] = [
  {
    id: "omo-turkana",
    label: "Omo–Turkana (Active Pilot)",
    active: true,
    hazardMode: "rain_dam",
    hazardFocus: "Rainfall + Gibe III dam release flooding",
  },
  {
    id: "nairobi",
    label: "Nairobi / Juja — rain farms (Active)",
    active: true,
    hazardMode: "rain_only",
    hazardFocus: "Juja peri-urban farms: rain, dry spell, flooded fields from blocked drains. No dam.",
  },
  {
    id: "tana-river",
    label: "Tana River System (Coming Soon)",
    active: false,
    hazardMode: "rain_dam",
    hazardFocus: "Seven Forks Hydro-Dam overflow",
  },
  {
    id: "northern-arid",
    label: "Northern Arid Lands (Coming Soon)",
    active: false,
    hazardMode: "rain_only",
    hazardFocus: "NDVI/soil-moisture drought and grazing risk",
  },
];

export function isOperatingAreaId(id: string): id is OperatingAreaId {
  return id === "omo-turkana" || id === "nairobi";
}

export function hazardModeForArea(areaId: string): HazardMode {
  return OPERATING_AREAS.find((a) => a.id === areaId)?.hazardMode ?? "rain_dam";
}

export function isDamCoupledArea(areaId: string): boolean {
  return hazardModeForArea(areaId) === "rain_dam";
}

export function communitiesInArea(areaId: string): Community[] {
  return communities.filter((c) => c.areaId === areaId);
}

export function wardIdFromName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "_");
}

// ---------------------------------------------------------------------------
// Sector guidance. The compound risk tier is translated into concrete,
// sector-specific actions so a disaster manager can brief each cluster lead.
// `matrix` gives the one-line summary for every tier x sector combination
// (including the "compound" pseudo-tier used when both triggers align).
// ---------------------------------------------------------------------------
export type SectorId = "agriculture" | "livestock" | "fisheries" | "health";
export type GuidanceTier = RiskTier | "compound";

export interface SectorDetail {
  id: SectorId;
  label: string;
  headline: string;
  action: string;
  bullets: string[];
}

// Detailed action cards keyed by sector, for the CURRENT compound tier.
export const sectorDetails: Record<SectorId, SectorDetail> = {
  agriculture: {
    id: "agriculture",
    label: "Agriculture",
    headline: "Harvest window closing",
    action: "Harvest mature crops within 36h. Clear drainage channels near Omorate and Kalam.",
    bullets: [
      "Prioritise sorghum and maize plots on the Omo floodplain terraces.",
      "Move stored grain above the 5m waterline or to raised granaries.",
      "Unblock feeder drains before the first surge to limit standing water.",
    ],
  },
  livestock: {
    id: "livestock",
    label: "Livestock",
    headline: "Move herds to high-ground corridor",
    action:
      "Move herds to higher-ground corridor. Safe forage available for 8 days at Lokitaung Ridge corridor.",
    bullets: [
      "Use the Todonyang–Lokitaung stock route; avoid the delta crossings.",
      "Pre-position water trucking for 8 days of holding capacity.",
      "Tag and register herds at the corridor entry point for post-flood return.",
    ],
  },
  fisheries: {
    id: "fisheries",
    label: "Fisheries",
    headline: "Surge arriving at Lake Delta",
    action: "Upstream surge arriving at Lake Delta in 18h. Anchor boats above the 5m waterline.",
    bullets: [
      "Suspend night fishing across the delta and northern shoreline.",
      "Secure nets and outboard engines at Kalokol and Eliye Springs landings.",
      "Expect turbid water and displaced catch for 5–7 days after the peak.",
    ],
  },
  health: {
    id: "health",
    label: "Health",
    headline: "Post-flood waterborne disease risk",
    action:
      "Elevated waterborne disease risk in 3-5 days post-flood. Prep water purification at affected health posts.",
    bullets: [
      "Stock aquatabs and ORS at Omorate, Todonyang and Lowarengak posts.",
      "Brief community health volunteers on cholera and AWD case definitions.",
      "Pre-identify referral routes that stay passable at peak water level.",
    ],
  },
};

// At-a-glance matrix: rows = severity tier, columns = sector.
export const sectorMatrix: Record<GuidanceTier, Record<SectorId, string>> = {
  safe: {
    agriculture: "Normal operations. Routine drainage maintenance.",
    livestock: "Normal grazing rotation on floodplain pasture.",
    fisheries: "Normal fishing activity across the lake.",
    health: "Routine surveillance. No additional stock needed.",
  },
  watch: {
    agriculture: "Inspect drainage; plan an early harvest of mature plots.",
    livestock: "Identify high-ground corridors and confirm forage.",
    fisheries: "Check moorings; log boats going out on the delta.",
    health: "Verify purification supplies at riverside posts.",
  },
  warning: {
    agriculture: "Harvest mature crops now; move stored grain up.",
    livestock: "Begin herd movement to the high-ground corridor.",
    fisheries: "Anchor boats above the waterline; suspend night fishing.",
    health: "Pre-position ORS and aquatabs; brief volunteers.",
  },
  severe: {
    agriculture: "Abandon field work. Secure inputs and evacuate plots.",
    livestock: "Complete evacuation of all herds to the corridor.",
    fisheries: "All boats off the water; move gear to high ground.",
    health: "Activate outbreak readiness; secure clean-water supply.",
  },
  compound: {
    agriculture: "Rain + release overlap: 36h harvest window, then evacuate.",
    livestock: "Immediate herd evacuation; 8-day forage at corridor.",
    fisheries: "Surge in 18h — anchor above 5m line, clear the delta.",
    health: "Prep purification now; disease spike expected 3–5 days out.",
  },
};

export const guidanceTierLabel: Record<GuidanceTier, string> = {
  safe: "Safe",
  watch: "Watch",
  warning: "Warning",
  severe: "Severe",
  compound: "Compound",
};
