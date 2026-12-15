import { useEffect, useMemo, useState } from "react";
import { engineBaseUrl } from "@/lib/alma-engine";

export type SignJoints = {
  lShoulder?: number;
  lElbow?: number;
  rShoulder?: number;
  rElbow?: number;
  headTilt?: number;
  brow?: number;
  mouth?: "rest" | "speak" | "concern" | "smile";
  lHand?: "open" | "flat" | "point" | "fist";
  rHand?: "open" | "flat" | "point" | "fist";
};

export type SignPoseFrame = {
  t?: number;
  kpts?: number[][];
};

export type SignPoseEntry = {
  joints?: SignJoints;
  frames?: SignPoseFrame[];
};

export type SignIntent = {
  id: string;
  phase: string;
  caption: string;
  gloss: string;
  pose?: string[];
  spectrum?: string[];
  chips?: string[];
  keywords?: string[];
  lexicon_glosses?: string[];
};

export type SignCitation = {
  id: string;
  title?: string;
  venue?: string;
  url?: string;
  role?: string;
  license?: string;
};

export type SignPayload = {
  ok?: boolean;
  caption?: string;
  gloss?: string;
  pose?: string[];
  pose_frames?: Array<{ key: string; joints?: SignJoints; frames?: SignPoseFrame[] }>;
  phase?: string;
  intent_id?: string;
  id?: string;
  honesty?: string;
  data_quality?: string;
  matched?: boolean;
  refused?: boolean;
  note?: string;
  lexicon?: Record<string, unknown>;
  citations?: SignCitation[];
  avatar?: { kind?: string; not_neural_asl?: boolean; claim?: string };
};

export type SignCatalog = {
  ok?: boolean;
  intents: SignIntent[];
  pose_map: Record<string, SignPoseEntry>;
  citations: SignCitation[];
  honesty: string;
  data_quality: string;
  spectrum?: Record<string, { count: number; ids: string[] }>;
  not_certified_interpreter?: boolean;
};

const HONESTY =
  "Not a certified interpreter. Captions are the source of truth. Posed concept signer — not a How2Sign video, not neural ASL.";

const FALLBACK_INTENTS: SignIntent[] = [
  {
    id: "alert.watch",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "Water is rising. Stay near the high ground you named. Watch ALMA alerts.",
    gloss: "WATER RISE. HIGH-GROUND NEAR. WATCH ALERT.",
    pose: ["water", "rise", "high-ground", "watch"],
    keywords: ["watch", "rising", "alert"],
  },
  {
    id: "alert.dual_trigger",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "Rain arrival and dam release are shown together. Flood risk is the overlap — not a single gauge.",
    gloss: "RAIN AND DAM TOGETHER. FLOOD IS OVERLAP. NOT ONE GAUGE.",
    pose: ["rain", "dam", "flood", "watch"],
    keywords: ["dual", "dam", "overlap"],
  },
  {
    id: "alert.rain_only",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "This area has no dam in the operating picture. Responders see rainfall and drainage — not Gibe III.",
    gloss: "NO DAM HERE. RAIN AND DRAIN. NOT GIBE.",
    pose: ["no", "dam", "rain", "watch"],
    keywords: ["no dam", "nairobi", "rain only"],
  },
  {
    id: "alert.rain_not_arrived",
    phase: "alert",
    spectrum: ["before", "during"],
    chips: ["prep", "alert"],
    caption: "Expected rains have not arrived. That is a dry watch — not a flood all-clear. Keep fodder and seed high.",
    gloss: "RAIN NOT-ARRIVE. DRY WATCH. NOT FLOOD-CLEAR. FODDER SEED HIGH.",
    pose: ["rain", "no", "watch", "fodder", "seed", "high-ground"],
    keywords: ["no rain", "dry", "drought", "not arrived"],
  },
  {
    id: "shelter.go_named",
    phase: "shelter",
    spectrum: ["during"],
    chips: ["alert", "shelter"],
    caption: "Go to the named hall on the ELMA board — occupancy is seeded demo, not a live Red Cross feed.",
    gloss: "GO NAMED HALL. OCCUPANCY DEMO. NOT LIVE FEED.",
    pose: ["go", "hall", "shelter", "watch"],
    keywords: ["shelter", "hall"],
  },
  {
    id: "shelter.full_next",
    phase: "shelter",
    spectrum: ["during"],
    chips: ["alert", "shelter"],
    caption: "If that hall is marked full, use the next open site on the same board. Status is staff-seeded.",
    gloss: "HALL FULL. NEXT OPEN SITE. STAFF-SEEDED.",
    pose: ["hall", "full", "next", "move"],
    keywords: ["full", "next shelter"],
  },
  {
    id: "aetheris.sandbox",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "Radar versus rain is sandbox corroboration — not live Sentinel-1. Rainfall alone cannot open a trigger.",
    gloss: "RADAR VERSUS RAIN. SANDBOX. RAIN ALONE NO TRIGGER.",
    pose: ["radar", "rain", "no", "watch"],
    keywords: ["radar", "aetheris", "sandbox"],
  },
  {
    id: "prep.this_week",
    phase: "prep",
    spectrum: ["before"],
    chips: ["prep"],
    caption: "This week: name the high ground you would walk to. Save USSD on paper, not only the phone.",
    gloss: "THIS WEEK. NAME HIGH-GROUND. SAVE USSD PAPER.",
    pose: ["prepare", "high-ground", "dial", "paper"],
    keywords: ["prepare", "this week", "prep"],
  },
  {
    id: "prep.where_help",
    phase: "help",
    spectrum: ["before", "after"],
    chips: ["prep", "recover", "help"],
    caption: "Where to get help: ward extension, county agriculture, NDMA, or Kenya Met — seeded pointers, not a live KALRO API.",
    gloss: "WHERE HELP. WARD EXTENSION. COUNTY. NDMA. NOT LIVE API.",
    pose: ["where", "help", "government", "paper"],
    keywords: ["where to get help", "kalro", "ndma"],
  },
  {
    id: "sos.need_help",
    phase: "sos",
    spectrum: ["before", "during", "after"],
    chips: ["prep", "alert", "sos", "recover"],
    caption: "Need help now. SOS does not need an account. Responders on the county queue are notified.",
    gloss: "HELP NOW. NO ACCOUNT. RESPONDERS NOTIFIED. STAY SAFE.",
    pose: ["help", "now", "stay", "safe"],
    keywords: ["sos", "help", "emergency"],
  },
  {
    id: "sos.responders_notified",
    phase: "sos",
    spectrum: ["during", "after"],
    chips: ["sos"],
    caption: "Help request received. Humans respond — ALMA only routes and escalates.",
    gloss: "HELP RECEIVED. HUMANS RESPOND. ALMA ROUTE ONLY.",
    pose: ["help", "safe", "watch"],
    keywords: ["received", "notified", "queued"],
  },
  {
    id: "policy.paper_vs_field",
    phase: "policy",
    spectrum: ["before", "after"],
    chips: ["prep", "policy", "recover"],
    caption: "ELMA cards are paper versus field — seeded demo, not a live IFMIS feed.",
    gloss: "PAPER VERSUS FIELD. COUNTY SAID. YOU SEE. NOT LIVE IFMIS.",
    pose: ["paper", "field", "government", "watch"],
    keywords: ["policy", "paper", "field", "ifmis"],
  },
  {
    id: "recover.this_week",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "This week after the water: dry what can be saved, log damage, then ask the named local office.",
    gloss: "AFTER WATER. DRY SAVE. LOG DAMAGE. ASK LOCAL OFFICE.",
    pose: ["after", "water", "dry", "recover", "where"],
    keywords: ["recover this week"],
  },
  {
    id: "recover.where_help",
    phase: "help",
    spectrum: ["after"],
    chips: ["recover", "help"],
    caption: "Where to get help after: use the number your county already publishes. Rieraa will not print a fake number.",
    gloss: "WHERE HELP AFTER. LOCAL OFFICE. RED CROSS COUNTY. NO FAKE NUMBER.",
    pose: ["where", "help", "after", "government", "no"],
    keywords: ["recovery services", "red cross"],
  },
  {
    id: "recover.eligibility_not_pay",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "Parametric eligibility is a yes/no flag for county dispatch. It is not a payout, voucher, or credit score.",
    gloss: "ELIGIBILITY FLAG. DISPATCH ONLY. NOT PAY. NOT CREDIT.",
    pose: ["prove", "flag", "no", "pay"],
    keywords: ["eligibility", "payout"],
  },
  {
    id: "recover.plan",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "After the flood: follow the recovery plan — log damage, replant, repair drainage. This is not a credit score.",
    gloss: "AFTER FLOOD. LOG DAMAGE. REPLANT. NOT CREDIT.",
    pose: ["flood", "after", "dry", "no"],
    keywords: ["recovery plan", "replant"],
  },
  {
    id: "recover.prove",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "Prove what happened: citizen flags, alert verification on the desk, and sandbox Aetheris audit.",
    gloss: "PROVE WHAT HAPPEN. FLAGS AUDIT. NOT COURT.",
    pose: ["prove", "flag", "paper", "watch"],
    keywords: ["prove", "audit", "verification"],
  },
];

export const FALLBACK_SIGN_CATALOG: SignCatalog = {
  ok: true,
  intents: FALLBACK_INTENTS,
  pose_map: {},
  citations: [
    {
      id: "openasl",
      title: "OpenASL",
      url: "https://github.com/chevaliernoir/OpenASL",
      role: "Sentence genre citation. Videos not vendored.",
    },
    {
      id: "youtube_asl",
      title: "YouTube-ASL (Google)",
      url: "https://arxiv.org/abs/2306.15162",
      role: "How-to caption pattern. Videos not vendored.",
    },
    {
      id: "asl_citizen",
      title: "ASL Citizen",
      url: "https://www.aslcitizen.com/",
      role: "Isolated-sign gloss overlap. Clips not vendored.",
    },
    {
      id: "how2sign",
      title: "How2Sign",
      url: "https://how2sign.github.io/",
      role: "Citation only. Videos not embedded.",
    },
  ],
  honesty: HONESTY,
  data_quality: "offline_fallback",
  not_certified_interpreter: true,
};

let cached: SignCatalog | null = null;
let inflight: Promise<SignCatalog> | null = null;

export function matchSignIntent(query: string, intents: SignIntent[]): SignIntent | null {
  const q = query.toLowerCase().replace(/\s+/g, " ").trim();
  if (!q) return null;
  let best: SignIntent | null = null;
  let bestScore = 0;
  for (const row of intents) {
    let score = 0;
    if (row.id && q.includes(row.id.toLowerCase())) score += 5;
    for (const kw of row.keywords || []) {
      if (kw && q.includes(kw.toLowerCase())) score += 2;
    }
    for (const token of (row.gloss || "").toLowerCase().replace(/[.—,-]/g, " ").split(/\s+/)) {
      if (token.length > 3 && q.includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = row;
    }
  }
  return bestScore >= 2 ? best : null;
}

async function loadCatalog(): Promise<SignCatalog> {
  if (cached) return cached;
  if (!inflight) {
    inflight = fetch(`${engineBaseUrl()}/api/accessibility/sign/catalog`)
      .then((r) => r.json())
      .then((j) => {
        const next: SignCatalog = {
          ok: true,
          intents: (j.intents || FALLBACK_INTENTS) as SignIntent[],
          pose_map: (j.pose_map || {}) as Record<string, SignPoseEntry>,
          citations: (j.citations || []) as SignCitation[],
          honesty: j.honesty || HONESTY,
          data_quality: j.data_quality || "catalog_mapped_not_extracted",
          spectrum: j.spectrum,
          not_certified_interpreter: true,
        };
        cached = next;
        return next;
      })
      .catch(() => FALLBACK_SIGN_CATALOG)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function useSignCatalog() {
  const [catalog, setCatalog] = useState<SignCatalog>(cached || FALLBACK_SIGN_CATALOG);
  const [ready, setReady] = useState(Boolean(cached));

  useEffect(() => {
    let alive = true;
    void loadCatalog().then((c) => {
      if (!alive) return;
      setCatalog(c);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const byId = useMemo(() => {
    const map = new Map<string, SignIntent>();
    for (const row of catalog.intents) map.set(row.id, row);
    return map;
  }, [catalog.intents]);

  return {
    catalog,
    ready,
    byId,
    poseMap: catalog.pose_map,
    match: (query: string) => matchSignIntent(query, catalog.intents),
  };
}

export async function matchSignQuery(query: string): Promise<SignPayload> {
  try {
    const res = await fetch(`${engineBaseUrl()}/api/accessibility/sign/match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    return (await res.json()) as SignPayload;
  } catch {
    const hit = matchSignIntent(query, cached?.intents || FALLBACK_INTENTS);
    if (hit) {
      return { ok: true, matched: true, refused: false, ...hit, intent_id: hit.id };
    }
    return {
      ok: true,
      matched: false,
      refused: true,
      note: "No catalog sign for this wording — caption only. We do not invent ASL.",
      honesty: HONESTY,
    };
  }
}
