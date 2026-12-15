import type { RieraaRole, RieraaStage } from "@/lib/rieraa";

export const ENGINE_ATTRIBUTIONS = [
  {
    id: "alma",
    name: "ALMA",
    job: "Dual-trigger rain + dam compound risk",
  },
  {
    id: "elma",
    name: "ELMA",
    job: "Local policy, shelters, citizen flags",
  },
  {
    id: "aetheris",
    name: "Aetheris",
    job: "Radar + rainfall corroboration (sandbox)",
  },
  {
    id: "sign",
    name: "Sign layer",
    job: "ASL catalog + captions across Before / During / After — not a certified interpreter",
  },
] as const;

const STAGE_BLURB: Record<RieraaStage, string> = {
  before:
    "County stage: read the climate signal — including when expected rains do not arrive — and see what the county said it would build. Farmers prepare in Readiness, not here.",
  during:
    "County stage: the same compound-risk number as the desk, shelter occupancy, and whether radar and rainfall agree. SOS is always one tap away.",
  after:
    "County stage: recovery pointers, then an audit trail. This is not the same checklist as Before. Farmer tasks live in Readiness. Eligibility flags are not payouts.",
};

const ROLE_PREP: Record<RieraaRole, { before: string; during: string; after: string }> = {
  trader: {
    before: "Lift stock off the floor. Photograph inventory. Know the stall drain path.",
    during: "Close the stall if water is rising. Move goods to a neighbour on higher ground.",
    after: "Dry what can be saved. Log damaged stock. Ask the market committee about restocking help.",
  },
  farmer: {
    before: "Clear field and roadside drains. Bag maize and vegetable seed. Harvest if a 36-hour rain window is open.",
    during: "Leave flooded beds. Do not wade roadside ditches or standing water on the plot.",
    after: "Hose silt, replant when drains run, log what was lost with the cooperative.",
  },
  student: {
    before: "Know the dry commute. Note which roads flood. Keep school contacts off the phone-only cloud.",
    during: "Do not wade. Wait for the all-clear from teachers or county radio.",
    after: "Return when the route is open. Tell a teacher if the classroom or latrine is still wet.",
  },
  pastoralist: {
    before: "Keep herds within two hours of high ground. Know Corridor B by name, not “somewhere higher.”",
    during: "Move now if the compound window is open. Water and forage notes travel with the alert.",
    after: "Count animals. Use the named corridor until riverbanks dry.",
  },
  county: {
    before: "See paper vs field on drainage works. Rehearse SMS fan-out. Keep the SOS queue staffed.",
    during: "Triage SOS. Confirm or kill rumours. Watch shelter occupancy.",
    after: "Close alerts honestly. Parametric flags are for dispatch, not money.",
  },
  verifier: {
    before: "Read the frozen corroboration rule. Rainfall alone cannot open a trigger.",
    during: "Watch radar vs rain agreement. Challenge window is sandbox/testnet.",
    after: "Audit evidence hashes and escrow status. Nothing here moves KES.",
  },
};

export function stageBlurb(stage: RieraaStage): string {
  return STAGE_BLURB[stage];
}

export function roleLine(role: RieraaRole | null, stage: RieraaStage): string {
  if (!role) return "Pick a role anytime — or skip. Guidance stays general until you do.";
  return ROLE_PREP[role][stage];
}
