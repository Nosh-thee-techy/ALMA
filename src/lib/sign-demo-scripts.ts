/**
 * Concept Sign scripts for the farmer phone.
 *
 * Sentences are original Juja rain / drainage / crop lines. Gloss keys overlap
 * OpenASL, YouTube-ASL (Google), and ASL Citizen lexicons. How2Sign is cited
 * for continuous-gloss convention only — no dataset video is vendored or played.
 * Captions are the source of truth. Not a certified interpreter, not neural ASL.
 */
export type SignDemoScript = {
  id: string;
  phase: string;
  title: string;
  /** Short farmer caption — what they should actually read. */
  phrase: string;
  pose: string[];
  corpus: "openasl" | "youtube_asl" | "asl_citizen" | "how2sign";
};

export const SIGN_SENTENCE_CORPORA = [
  {
    id: "openasl",
    title: "OpenASL (Shi et al., ACL 2022)",
    url: "https://github.com/chevaliernoir/OpenASL",
    role: "Continuous ASL–English sentence genre (weather, help, home). YouTube source videos not used.",
  },
  {
    id: "youtube_asl",
    title: "YouTube-ASL / Google ASL (Uthus, Tanzer, Georg, NeurIPS 2023)",
    url: "https://arxiv.org/abs/2306.15162",
    role: "Open-domain how-to caption pattern for short imperatives. Clips not used.",
  },
  {
    id: "asl_citizen",
    title: "ASL Citizen (Desai et al., NeurIPS 2023)",
    url: "https://www.aslcitizen.com/",
    role: "Isolated-sign gloss overlap: HELP, WATER, RAIN, HOME, GO, NEED, WAIT. Contributor video not used.",
  },
  {
    id: "how2sign",
    title: "How2Sign (Duarte et al., CVPR 2021)",
    url: "https://how2sign.github.io/",
    role: "Citation only — continuous gloss convention. Videos are not embedded.",
  },
] as const;

const AFTER: SignDemoScript[] = [
  {
    id: "after.walk_plot",
    phase: "recover",
    title: "Walk the plot",
    phrase: "Walk the Juja plot slowly. Do not plant into standing water.",
    pose: ["after", "field", "watch", "water", "no", "seed", "now"],
    corpus: "openasl",
  },
  {
    id: "after.dry_maize",
    phase: "recover",
    title: "Dry what you can",
    phrase: "Dry maize and sukuma that can be saved. Write down what the rain took.",
    pose: ["dry", "field", "paper", "watch", "rain", "prove"],
    corpus: "youtube_asl",
  },
  {
    id: "after.replant",
    phase: "recover",
    title: "Replant if the soil can take a hoe",
    phrase: "If the soil can take a hoe, replant a quick maize this week.",
    pose: ["watch", "field", "dry", "seed", "prepare", "now", "go"],
    corpus: "how2sign",
  },
  {
    id: "after.drain",
    phase: "recover",
    title: "Clear the drain again",
    phrase: "Clear the drain beside the plot so the next rain does not sit.",
    pose: ["water", "move", "field", "prepare", "rain", "watch"],
    corpus: "youtube_asl",
  },
  {
    id: "after.help",
    phase: "recover",
    title: "Tell the agri desk",
    phrase: "Tell Kiambu agriculture what you lost. This app does not pay you.",
    pose: ["where", "help", "paper", "no", "pay", "watch", "dial"],
    corpus: "asl_citizen",
  },
];

const DURING: SignDemoScript[] = [
  {
    id: "during.drain",
    phase: "alert",
    title: "Drain is filling",
    phrase: "Rain is filling the Juja drain now. Move bags to the dry side of the plot.",
    pose: ["rain", "water", "rise", "now", "move", "dry", "field", "go"],
    corpus: "openasl",
  },
  {
    id: "during.hall",
    phase: "alert",
    title: "Go to the named hall",
    phrase: "Go to the named hall on this alert. Do not wait for water at the door.",
    pose: ["go", "hall", "shelter", "no", "wait", "water", "watch", "now"],
    corpus: "youtube_asl",
  },
  {
    id: "during.no_cross",
    phase: "alert",
    title: "Do not cross",
    phrase: "Do not cross a flooded drain on foot. Stay with people you know.",
    pose: ["no", "cross", "water", "flood", "stay", "help", "safe"],
    corpus: "asl_citizen",
  },
];

const SOS: SignDemoScript[] = [
  {
    id: "sos.need",
    phase: "sos",
    title: "I need help now",
    phrase: "I need help now. Send SOS. Stay if moving is worse than waiting.",
    pose: ["need", "help", "now", "dial", "stay", "wait", "safe"],
    corpus: "asl_citizen",
  },
  {
    id: "sos.water",
    phase: "sos",
    title: "Water in the drain",
    phrase: "Water is in the drain. Do not cross. Responders get this pin.",
    pose: ["water", "flood", "no", "cross", "watch", "dial", "help"],
    corpus: "openasl",
  },
  {
    id: "sos.hold",
    phase: "sos",
    title: "Hold on",
    phrase: "Hold on until someone answers. Do not invent a second number.",
    pose: ["wait", "help", "stay", "safe", "no", "dial", "watch"],
    corpus: "youtube_asl",
  },
];

const BEFORE: SignDemoScript[] = [
  {
    id: "before.drain",
    phase: "prep",
    title: "Clear the drain",
    phrase: "This week on the Juja plot: clear the drain while the ground is easy to dig.",
    pose: ["prepare", "now", "field", "dry", "water", "watch", "go"],
    corpus: "how2sign",
  },
  {
    id: "before.seed",
    phase: "prep",
    title: "Bag seed and tools",
    phrase: "Keep seed and tools bagged and high — not on the wet side of the plot.",
    pose: ["seed", "prepare", "high", "no", "water", "field", "now"],
    corpus: "youtube_asl",
  },
  {
    id: "before.paper",
    phase: "prep",
    title: "Save the USSD on paper",
    phrase: "Write the USSD code on paper, not only in the phone.",
    pose: ["paper", "dial", "prepare", "watch", "now", "home"],
    corpus: "openasl",
  },
  {
    id: "before.path",
    phase: "prep",
    title: "Name the dry path",
    phrase: "Name the dry path you will take if rain comes at night.",
    pose: ["where", "home", "rain", "watch", "go", "safe", "prepare"],
    corpus: "asl_citizen",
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

/** Next script in order so a farmer can walk Before, then After, then SOS. */
export function nextDemoScript(phase: string, currentId?: string): SignDemoScript {
  const pool = demoScriptsFor(phase);
  const i = pool.findIndex((s) => s.id === currentId);
  return pool[(i + 1) % pool.length]!;
}

export function stageLabel(phase: string): "Before" | "After" | "SOS" | "Alert" {
  if (phase === "prep") return "Before";
  if (phase === "recover" || phase === "help" || phase === "policy") return "After";
  if (phase === "sos") return "SOS";
  return "Alert";
}
