/**
 * Farmer Sign scripts — WLASL isolated glosses as questions.
 *
 * The avatar signs one word-level gloss. The farmer answers in words
 * (type or speak). Captions are the source of truth.
 *
 * Word-level source: WLASL (Li, Rodriguez, Yu, Li, WACV 2020).
 * We do not download or embed WLASL YouTube clips. Not How2Sign video.
 * Gloss labels are ASL, not Kenyan Sign Language. Seeking a Kenyan Sign partner.
 * Not a certified interpreter, not neural ASL.
 */
import { farmerCopy, type FarmerLang } from "@/lib/farmer-locale";

export type SignDemoScript = {
  id: string;
  phase: string;
  title: string;
  /** Isolated WLASL-style gloss, shown as the signed question. */
  gloss: string;
  /** English question the farmer answers in words — caption source of truth. */
  phrase: string;
  pose: string[];
  corpus: "wlasl";
};

export const SIGN_WORD_CORPORA = [
  {
    id: "wlasl",
    title: "WLASL (Li, Rodriguez, Yu, Li, WACV 2020)",
    url: "https://dxli94.github.io/WLASL/",
    role: "Word-level isolated ASL glosses used as questions. YouTube source clips are not downloaded or embedded.",
  },
] as const;

/** @deprecated Use SIGN_WORD_CORPORA — Sign is locked to WLASL word-level glosses, not continuous video. */
export const SIGN_SENTENCE_CORPORA = SIGN_WORD_CORPORA;

const AFTER: SignDemoScript[] = [
  {
    id: "after.water",
    phase: "recover",
    title: "Water",
    gloss: "WATER?",
    phrase: "Is water on the plot?",
    pose: ["water"],
    corpus: "wlasl",
  },
  {
    id: "after.dry",
    phase: "recover",
    title: "Dry",
    gloss: "DRY?",
    phrase: "Is it dry enough to plant?",
    pose: ["dry"],
    corpus: "wlasl",
  },
  {
    id: "after.help",
    phase: "recover",
    title: "Help",
    gloss: "WHERE HELP?",
    phrase: "Did you get help?",
    pose: ["where", "help"],
    corpus: "wlasl",
  },
  {
    id: "after.after",
    phase: "recover",
    title: "After",
    gloss: "AFTER?",
    phrase: "After the water — are you OK?",
    pose: ["after"],
    corpus: "wlasl",
  },
];

const DURING: SignDemoScript[] = [
  {
    id: "during.water",
    phase: "alert",
    title: "Water",
    gloss: "WATER?",
    phrase: "Is water on the plot?",
    pose: ["water"],
    corpus: "wlasl",
  },
  {
    id: "during.rain",
    phase: "alert",
    title: "Rain",
    gloss: "RAIN?",
    phrase: "Is it raining now?",
    pose: ["rain"],
    corpus: "wlasl",
  },
  {
    id: "during.flood",
    phase: "alert",
    title: "Flood",
    gloss: "FLOOD?",
    phrase: "Is there flood water where you walk?",
    pose: ["flood"],
    corpus: "wlasl",
  },
  {
    id: "during.go",
    phase: "alert",
    title: "Go",
    gloss: "GO HOUSE?",
    phrase: "Can you go to a house?",
    pose: ["go", "home"],
    corpus: "wlasl",
  },
];

const SOS: SignDemoScript[] = [
  {
    id: "sos.hurt",
    phase: "sos",
    title: "Hurt",
    gloss: "HURT?",
    phrase: "Are you hurt?",
    pose: ["hurt"],
    corpus: "wlasl",
  },
  {
    id: "sos.help",
    phase: "sos",
    title: "Help",
    gloss: "HELP?",
    phrase: "Do you need help now?",
    pose: ["help"],
    corpus: "wlasl",
  },
  {
    id: "sos.water",
    phase: "sos",
    title: "Water",
    gloss: "WATER?",
    phrase: "Is water on the plot?",
    pose: ["water"],
    corpus: "wlasl",
  },
  {
    id: "sos.stay",
    phase: "sos",
    title: "Stay",
    gloss: "STAY?",
    phrase: "Can you stay where you are?",
    pose: ["stay"],
    corpus: "wlasl",
  },
];

const BEFORE: SignDemoScript[] = [
  {
    id: "before.water",
    phase: "prep",
    title: "Water",
    gloss: "WATER?",
    phrase: "Did you open the drain?",
    pose: ["water"],
    corpus: "wlasl",
  },
  {
    id: "before.high",
    phase: "prep",
    title: "High",
    gloss: "HIGH?",
    phrase: "Are seed and tools high?",
    pose: ["high"],
    corpus: "wlasl",
  },
  {
    id: "before.paper",
    phase: "prep",
    title: "Paper",
    gloss: "PAPER?",
    phrase: "Do you have the number on paper?",
    pose: ["paper"],
    corpus: "wlasl",
  },
  {
    id: "before.home",
    phase: "prep",
    title: "Home",
    gloss: "HOME?",
    phrase: "Can you get home if rain comes?",
    pose: ["home"],
    corpus: "wlasl",
  },
];

const BY_PHASE: Record<string, SignDemoScript[]> = {
  recover: AFTER,
  alert: DURING,
  sos: SOS,
  shelter: DURING,
  prep: BEFORE,
  help: AFTER,
  policy: AFTER,
};

export function demoScriptsFor(phase: string): SignDemoScript[] {
  return BY_PHASE[phase] || AFTER;
}

/** Next question in the WLASL gloss list for this stage. */
export function nextDemoScript(phase: string, currentId?: string): SignDemoScript {
  const pool = demoScriptsFor(phase);
  const i = pool.findIndex((s) => s.id === currentId);
  return pool[(i + 1) % pool.length]!;
}

export function stageLabel(phase: string, lang: FarmerLang = "en"): string {
  const copy = farmerCopy(lang);
  if (phase === "prep") return copy.signBefore;
  if (phase === "recover" || phase === "help" || phase === "policy") return copy.signAfter;
  if (phase === "sos") return copy.signSos;
  return copy.signAlert;
}

/** Spoken/written caption for a gloss. Gloss stays ASL; this follows farmer lang. */
export function scriptPhrase(script: SignDemoScript, lang: FarmerLang): string {
  if (lang === "en") return script.phrase;
  return PHRASES[script.id]?.[lang] || script.phrase;
}

const PHRASES: Record<string, Partial<Record<FarmerLang, string>>> = {
  "after.water": { sw: "Je, maji yako kwenye shamba?" },
  "after.dry": { sw: "Je, umekauka kiasi cha kupanda?" },
  "after.help": { sw: "Je, umepata msaada?" },
  "after.after": { sw: "Baada ya maji — uko sawa?" },
  "during.water": { sw: "Je, maji yako kwenye shamba?" },
  "during.rain": { sw: "Je, inanyesha sasa?" },
  "during.flood": { sw: "Je, kuna maji ya mafuriko unapotembea?" },
  "during.go": { sw: "Je, unaweza kwenda nyumbani?" },
  "sos.hurt": { sw: "Je, umeumia?" },
  "sos.help": { sw: "Je, unahitaji msaada sasa?" },
  "sos.water": { sw: "Je, maji yako kwenye shamba?" },
  "sos.stay": { sw: "Je, unaweza kukaa hapa?" },
  "before.water": { sw: "Je, umefungua mfereji?" },
  "before.high": { sw: "Je, mbegu na vifaa viko juu?" },
  "before.paper": { sw: "Je, una namba kwenye karatasi?" },
  "before.home": { sw: "Je, unaweza kufika nyumbani mvua ikija?" },
};
