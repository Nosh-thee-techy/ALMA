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
  "Not a certified interpreter. Captions are the source of truth — questions the farmer answers in words. Cartoon poses, not a live interpreter. ASL glosses are WLASL word-level (Li et al.), not Kenyan Sign Language, not How2Sign video. Seeking a Kenyan Sign partner.";

const FALLBACK_INTENTS: SignIntent[] = [
  {
    id: "alert.watch",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "Is water rising near you?",
    gloss: "WATER?",
    pose: ["water"],
    keywords: ["watch", "rising", "alert"],
  },
  {
    id: "alert.dual_trigger",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "Do you see rain now?",
    gloss: "RAIN?",
    pose: ["rain"],
    keywords: ["dual", "dam", "overlap"],
  },
  {
    id: "alert.rain_only",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "Is there rain — no flood?",
    gloss: "RAIN? NO FLOOD?",
    pose: ["rain", "no"],
    keywords: ["no dam", "nairobi", "rain only"],
  },
  {
    id: "alert.rain_not_arrived",
    phase: "alert",
    spectrum: ["before", "during"],
    chips: ["prep", "alert"],
    caption: "Has rain arrived? Is seed high?",
    gloss: "RAIN? HIGH?",
    pose: ["rain", "high"],
    keywords: ["no rain", "dry", "drought", "not arrived"],
  },
  {
    id: "shelter.go_named",
    phase: "shelter",
    spectrum: ["during"],
    chips: ["alert", "shelter"],
    caption: "Can you go to a house?",
    gloss: "GO HOUSE?",
    pose: ["go", "home"],
    keywords: ["shelter", "hall"],
  },
  {
    id: "shelter.full_next",
    phase: "shelter",
    spectrum: ["during"],
    chips: ["alert", "shelter"],
    caption: "Is that house full? Can you go?",
    gloss: "HOUSE? GO?",
    pose: ["home", "go"],
    keywords: ["full", "next shelter"],
  },
  {
    id: "aetheris.sandbox",
    phase: "alert",
    spectrum: ["during"],
    chips: ["alert"],
    caption: "Do you see rain?",
    gloss: "RAIN?",
    pose: ["rain"],
    keywords: ["radar", "aetheris", "sandbox"],
  },
  {
    id: "prep.this_week",
    phase: "prep",
    spectrum: ["before"],
    chips: ["prep"],
    caption: "Have you named high ground? Is it on paper?",
    gloss: "HIGH? PAPER?",
    pose: ["high", "paper"],
    keywords: ["prepare", "this week", "prep"],
  },
  {
    id: "prep.where_help",
    phase: "help",
    spectrum: ["before", "after"],
    chips: ["prep", "recover", "help"],
    caption: "Do you know where to get help?",
    gloss: "WHERE HELP?",
    pose: ["where", "help"],
    keywords: ["where to get help", "kalro", "ndma"],
  },
  {
    id: "sos.need_help",
    phase: "sos",
    spectrum: ["before", "during", "after"],
    chips: ["prep", "alert", "sos", "recover"],
    caption: "Are you hurt?",
    gloss: "HURT?",
    pose: ["hurt"],
    keywords: ["sos", "help", "emergency"],
  },
  {
    id: "sos.responders_notified",
    phase: "sos",
    spectrum: ["during", "after"],
    chips: ["sos"],
    caption: "Did someone help you?",
    gloss: "HELP?",
    pose: ["help"],
    keywords: ["received", "notified", "queued"],
  },
  {
    id: "policy.paper_vs_field",
    phase: "policy",
    spectrum: ["before", "after"],
    chips: ["prep", "policy", "recover"],
    caption: "Does the paper match what you see?",
    gloss: "PAPER?",
    pose: ["paper"],
    keywords: ["policy", "paper", "field", "ifmis"],
  },
  {
    id: "recover.this_week",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "After the water — is it dry?",
    gloss: "AFTER? DRY?",
    pose: ["after", "dry"],
    keywords: ["recover this week"],
  },
  {
    id: "recover.where_help",
    phase: "help",
    spectrum: ["after"],
    chips: ["recover", "help"],
    caption: "Where do you get help after the water?",
    gloss: "WHERE HELP?",
    pose: ["where", "help"],
    keywords: ["recovery services", "red cross"],
  },
  {
    id: "recover.eligibility_not_pay",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "Do you need help — not pay?",
    gloss: "NEED HELP? NO?",
    pose: ["need", "help", "no"],
    keywords: ["eligibility", "payout"],
  },
  {
    id: "recover.plan",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "After the flood — is it dry?",
    gloss: "FLOOD? DRY?",
    pose: ["flood", "dry"],
    keywords: ["recovery plan", "replant"],
  },
  {
    id: "recover.prove",
    phase: "recover",
    spectrum: ["after"],
    chips: ["recover"],
    caption: "What did the rain take?",
    gloss: "RAIN?",
    pose: ["rain"],
    keywords: ["prove", "audit", "verification"],
  },
];

export const FALLBACK_SIGN_CATALOG: SignCatalog = {
  ok: true,
  intents: FALLBACK_INTENTS,
  pose_map: {},
  citations: [
    {
      id: "wlasl",
      title: "WLASL (Li, Rodriguez, Yu, Li, WACV 2020)",
      url: "https://dxli94.github.io/WLASL/",
      role: "Word-level isolated ASL glosses used as questions. YouTube clips not downloaded or embedded.",
    },
    {
      id: "how2sign",
      title: "How2Sign",
      url: "https://how2sign.github.io/",
      role: "Not used. No How2Sign video is embedded.",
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
