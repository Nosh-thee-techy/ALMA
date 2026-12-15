"""
Shared prep / recover / help catalog — one product for app, USSD, voice, Telegram.

Climate numbers stay INPUT. This module translates them into livelihood words,
next moves, how to get better, and where to get help.

Honesty:
  - No yield or agronomy models.
  - No scrapers. No fabricated KALRO / NDMA / Kenya Met API.
  - Sources are seeded well-known public advisory types.
  - Juja rain input prefers JHub Conduit; help-office copy stays seeded.
"""
from __future__ import annotations

from typing import Any

HELP_HONESTY = (
    "KALRO / NDMA / Kenya Met / county extension pointers are seeded public guidance types "
    "— drought-tolerant varieties, destocking, fodder, drainage, seed systems. "
    "Not a live KALRO API. No scraper. Confirm at the named office before a live deployment."
)

HELP_SOURCES: dict[str, dict[str, str]] = {
    "kalro": {
        "id": "kalro",
        "name": "KALRO",
        "full": "Kenya Agricultural & Livestock Research Organization",
        "where": (
            "Ask the ward agricultural office for the current KALRO bulletin for this zone "
            "(seed systems, drought-tolerant varieties, drainage). This app does not scrape kalro.org."
        ),
    },
    "ward_extension": {
        "id": "ward_extension",
        "name": "Ward agricultural extension",
        "full": "Ward agricultural / livestock extension officer",
        "where": (
            "Walk to the ward agricultural or livestock desk. We do not invent a phone number."
        ),
    },
    "kiambu_agri": {
        "id": "kiambu_agri",
        "name": "Kiambu County agriculture",
        "full": "Kiambu County agriculture / Juja ward extension",
        "where": (
            "Ask Kiambu County agriculture or the Juja ward extension desk. "
            "We do not invent a phone number."
        ),
    },
    "county": {
        "id": "county",
        "name": "County agriculture / disaster office",
        "full": "County government agriculture and disaster management",
        "where": (
            "County agriculture or disaster office for this operating area. Unknown if not on the seeded list."
        ),
    },
    "ndma": {
        "id": "ndma",
        "name": "NDMA",
        "full": "National Drought Management Authority",
        "where": (
            "NDMA county office for destocking, fodder, and drought-window questions. "
            "Not a live NDMA bulletin feed."
        ),
    },
    "kenya_met": {
        "id": "kenya_met",
        "name": "Kenya Met",
        "full": "Kenya Meteorological Department",
        "where": (
            "Kenya Met county forecast is the official confirmation. "
            "ALMA rain input is Open-Meteo (live) — this is not a Kenya Met API."
        ),
    },
    "social_protection": {
        "id": "social_protection",
        "name": "Social protection window",
        "full": "County / HSNP-style social protection desk",
        "where": (
            "When the county or NDMA opens a drought or flood window, ask the ward social protection desk. "
            "This app does not enroll you and does not invent IFMIS."
        ),
    },
    "woreda": {
        "id": "woreda",
        "name": "South Omo woreda agriculture",
        "full": "Woreda agriculture office (Ethiopia, Lower Omo)",
        "where": (
            "Omorate / Kalam growers: ask the South Omo woreda agriculture desk. "
            "KALRO is Kenya-side public guidance — not an Ethiopian live feed."
        ),
    },
}

NAIROBI_WARDS = frozenset({"mathare", "kibera", "eastlands", "juja", "ruiru", "thika", "kiambu"})
ETHIOPIA_WARDS = frozenset({"omorate", "kalam"})
OMO_TURKANA_WARDS = frozenset(
    {
        "omorate",
        "kalam",
        "todonyang",
        "nachukui",
        "lowarengak",
        "kalokol",
        "eliye springs",
        "eliye_springs",
        "kangatotha",
    }
)

LOCATIONS: dict[str, dict[str, Any]] = {
    "omo-turkana": {
        "id": "omo-turkana",
        "label": "Omo–Turkana",
        "hazard_mode": "rain_dam",
        "plain": (
            "Rain on the catchment can meet a dam pulse. "
            "People here herd, fish the lake, or farm the floodplain."
        ),
        "livelihoods": ("pastoralist", "fisher", "farmer"),
        "help_default": "ndma",
    },
    "nairobi": {
        "id": "nairobi",
        "label": "Juja · Kiambu farms",
        "hazard_mode": "rain_drainage",
        "plain": (
            "Peri-urban farms around Juja: rain, dry spell, and flooded fields from blocked drains. "
            "No reservoir release in this picture. Maize, sukuma, tomatoes, and mixed plots."
        ),
        "livelihoods": ("farmer", "urban_grower", "trader"),
        "help_default": "kiambu_agri",
    },
}

SITUATION_LABELS = {
    "rains_not_here": {"en": "Rains are not here", "sw": "Mvua haijafika"},
    "rains_coming": {"en": "Rains may still come", "sw": "Mvua inaweza kuja"},
    "too_much_water": {"en": "Too much water", "sw": "Maji mengi"},
    "dry_spell": {"en": "Dry spell", "sw": "Kipindi kavu"},
}

# Location extras merged into PREP_TASKS-style checklists.
LOCATION_PREP_TASKS: dict[str, dict[str, dict[str, list[tuple[str, str]]]]] = {
    "omo-turkana": {
        "farmer": {
            "before": [
                (
                    "farmer:gibe-line",
                    "Rain here can meet a dam pulse — lift seed above the flood line, not only the furrow.",
                ),
            ],
            "after": [
                (
                    "farmer:silt",
                    "After the pulse, inspect silted plots before replanting. Ask ward extension, not this screen, for seed.",
                ),
            ],
        },
        "pastoralist": {
            "before": [
                (
                    "herder:destock",
                    "If rains are late, destock weak animals early — NDMA-style drought advice, not a yield forecast.",
                ),
            ],
            "after": [
                (
                    "herder:count",
                    "Count the herd. Stay on the named corridor until banks dry. Ask NDMA / county livestock.",
                ),
            ],
        },
        "herder": {
            "before": [
                (
                    "herder:destock",
                    "If rains are late, destock weak animals early — NDMA-style drought advice, not a yield forecast.",
                ),
            ],
            "after": [
                (
                    "herder:count",
                    "Count the herd. Stay on the named corridor until banks dry. Ask NDMA / county livestock.",
                ),
            ],
        },
        "fisher": {
            "before": [
                (
                    "fisher:lake-rise",
                    "Lake and river can rise from rain plus dam — tether boats above the surge, not the usual beach.",
                ),
            ],
            "after": [
                (
                    "fisher:landing",
                    "Use a known landing after the surge. County fisheries can advise; this app does not.",
                ),
            ],
        },
    },
    "nairobi": {
        "farmer": {
            "before": [
                (
                    "farmer:nbo-drain",
                    "Clear field and roadside drains — Juja flooding is rain and blocked drainage, not a dam.",
                ),
                (
                    "farmer:nbo-bags",
                    "Lift maize sacks and vegetable seed off the low side before the next storm.",
                ),
            ],
            "after": [
                (
                    "farmer:nbo-mud",
                    "Hose silt off maize and sukuma beds. Replant only when the drain runs. Ask Kiambu agriculture, not a yield app.",
                ),
            ],
        },
        "trader": {
            "before": [
                (
                    "trader:nbo-drain",
                    "Name the estate drain that serves this stall. If it is silted, lift stock tonight.",
                ),
            ],
            "after": [
                (
                    "trader:nbo-log",
                    "Log damaged stock with the market committee. This screen is not IFMIS and not a payout.",
                ),
            ],
        },
        "student": {
            "before": [
                (
                    "student:nbo-route",
                    "Name which lanes flood when drains block. That is the dry commute — not a river corridor.",
                ),
            ],
            "after": [
                (
                    "student:nbo-return",
                    "Return when a teacher says the lane is open. City flooding is rain and drainage.",
                ),
            ],
        },
    },
}

# Cards: location × situation × role → next move, improve, help source id.
# Help source ids must exist in HELP_SOURCES.
_CARDS: dict[tuple[str, str, str], dict[str, str]] = {
    # --- Omo–Turkana: rain + dam ---
    ("omo-turkana", "rains_not_here", "farmer"): {
        "you_are": "Expected rains have not arrived on the floodplain.",
        "you_should": "Protect seed and delay thirsty planting until the ward desk says plant.",
        "next": "Keep seed dry and high. Do not plant water-hungry crops on a late start.",
        "better": "Ask KALRO-style drought-tolerant sorghum or millet through ward extension — not a yield promise.",
        "help": "kalro",
    },
    ("omo-turkana", "rains_not_here", "pastoralist"): {
        "you_are": "The catchment is dry. Grazing will tighten before the lake or river rises.",
        "you_should": "Move toward known water and destock weak animals early.",
        "next": "Walk the next water point today. Destock weak stock while they still walk.",
        "better": "NDMA-style destocking and fodder — not a herd-size forecast from this app.",
        "help": "ndma",
    },
    ("omo-turkana", "rains_not_here", "fisher"): {
        "you_are": "Lake edge may recede while rains stay away. This is not a flood all-clear.",
        "you_should": "Secure nets above the dry-season line and keep a high-ground camp named.",
        "next": "Lift nets and gear above the dry-season mark. Stay off crumbling banks.",
        "better": "County fisheries can say when landings are safe. We do not invent catch.",
        "help": "county",
    },
    ("omo-turkana", "rains_coming", "farmer"): {
        "you_are": "Rains may still shift into this window. Rain can later meet a dam pulse.",
        "you_should": "Clear drainage and lift seed now, while the plot is still walkable.",
        "next": "Open blocked furrows. Bag seed onto a rack above splash height.",
        "better": "KALRO-style drainage and seed-system advice via the ward agricultural office.",
        "help": "kalro",
    },
    ("omo-turkana", "rains_coming", "pastoralist"): {
        "you_are": "A wet window may still open. High ground must be named before water moves.",
        "you_should": "Name Corridor B (or this ward’s ridge) and raise dry fodder.",
        "next": "Walk the high-ground path in daylight. Stack fodder above the flood line.",
        "better": "County livestock / NDMA fodder pointers — not a new grazing map from this screen.",
        "help": "ward_extension",
    },
    ("omo-turkana", "rains_coming", "fisher"): {
        "you_are": "A surge can still arrive from rain, dam, or both.",
        "you_should": "Tether boats above the usual beach before the night pulse.",
        "next": "Pull boats above the surge line. Lift engines and nets into a dry hut.",
        "better": "County fisheries landing advice. This is prep, not a catch forecast.",
        "help": "county",
    },
    ("omo-turkana", "too_much_water", "farmer"): {
        "you_are": "Too much water — rain and possibly a dam pulse on the floodplain.",
        "you_should": "Leave floodplain plots. Save seed, not the standing crop in the path.",
        "next": "Stop field work on the floodplain. Carry seed and tools to high ground.",
        "better": "After water drops, ward extension / KALRO-style seed systems — we do not estimate yield loss.",
        "help": "ward_extension",
    },
    ("omo-turkana", "too_much_water", "pastoralist"): {
        "you_are": "Too much water on the plain. Rain plus dam can close the usual grazing.",
        "you_should": "Move the herd on the named corridor now.",
        "next": "Move livestock to the named high-ground corridor. Keep fodder dry and raised.",
        "better": "County livestock desk. NDMA if this becomes a drought-to-flood swing.",
        "help": "ndma",
    },
    ("omo-turkana", "too_much_water", "fisher"): {
        "you_are": "Too much water — lake or river surge. Banks can collapse.",
        "you_should": "Boats off the water. People inland of the crumbly edge.",
        "next": "All boats off. Gear high. Do not sleep at the water’s edge.",
        "better": "County disaster / fisheries. SOS is a separate number if someone is in the water.",
        "help": "county",
    },
    ("omo-turkana", "dry_spell", "farmer"): {
        "you_are": "Dry spell on the floodplain. This is not a flood siren and not an all-clear.",
        "you_should": "Delay thirsty planting. Keep seed for a later window.",
        "next": "Hold maize-on-thirsty-soil. Ask extension for drought-tolerant types before you buy seed.",
        "better": "KALRO-style drought-tolerant varieties and seed systems via the ward desk. Not a yield model.",
        "help": "kalro",
    },
    ("omo-turkana", "dry_spell", "pastoralist"): {
        "you_are": "Dry spell. Water points matter before the plain empties.",
        "you_should": "Destock early, save fodder, walk to known water.",
        "next": "Move herds toward known water. Destock weak animals. Stack dry fodder.",
        "better": "NDMA county drought office. Social protection only if a window is actually open — we will not invent one.",
        "help": "ndma",
    },
    ("omo-turkana", "dry_spell", "fisher"): {
        "you_are": "Dry spell at the lake edge. Landings shift. This is not flood evacuation.",
        "you_should": "Secure gear above the dry-season line.",
        "next": "Move camps with the receding edge. Keep nets dry and named.",
        "better": "County fisheries. Kenya Met / Open-Meteo say when rain may return — not a fish forecast.",
        "help": "kenya_met",
    },
    # --- Nairobi: rain + drainage ---
    ("nairobi", "rains_not_here", "farmer"): {
        "you_are": "Expected rains have not arrived on your Juja plots. Drains may still be silted.",
        "you_should": "Keep maize and vegetables watered from a known turn. Clear field drains anyway.",
        "next": "Mulch beds. Share an irrigation turn. Unblock the plot drain before the next storm.",
        "better": "Kiambu County agriculture / Juja ward extension. KALRO-style notes — not a live feed.",
        "help": "kiambu_agri",
    },
    ("nairobi", "rains_not_here", "trader"): {
        "you_are": "A dry stall week — customers stay home when rains fail, drains still clog later.",
        "you_should": "Photograph inventory and know the stall drain.",
        "next": "Photo the stall. Name which drain serves you. Lift stock off the floor anyway.",
        "better": "Market committee. County does not pay for unsold stock from this screen.",
        "help": "county",
    },
    ("nairobi", "rains_not_here", "student"): {
        "you_are": "Rains are late. The dry commute still needs a named flood lane for when they come.",
        "you_should": "Write the high-ground walk to school on paper.",
        "next": "Name which lanes flood when drains block. Keep a teacher number on paper.",
        "better": "Teacher or headteacher — not this website — for school dates.",
        "help": "ward_extension",
    },
    ("nairobi", "rains_coming", "farmer"): {
        "you_are": "Rains may still hit your Juja farm. Flooding here is rain and blocked drains, not a dam.",
        "you_should": "Clear field and roadside drains. Lift seed and harvested maize off the wet side.",
        "next": "Open the plot drain. Lift maize sacks and vegetable seed onto a rack.",
        "better": "Kiambu agriculture / Juja ward extension. KALRO-style drainage notes, not a yield app.",
        "help": "kiambu_agri",
    },
    ("nairobi", "rains_coming", "trader"): {
        "you_are": "A rain window may still open. Estate drains silt fast.",
        "you_should": "Lift stock and know the stall drain tonight.",
        "next": "Lift goods off the floor. Check the estate drain mouth for silt.",
        "better": "Ward administrator / market committee. Seeded ELMA cards are not IFMIS.",
        "help": "county",
    },
    ("nairobi", "rains_coming", "student"): {
        "you_are": "Rains may still come. Lanes flood when drains block.",
        "you_should": "Pack a dry-commute plan — which road stays high.",
        "next": "Name the dry walk. Keep books above floor level.",
        "better": "Teacher. City flooding is drainage, not a river corridor.",
        "help": "ward_extension",
    },
    ("nairobi", "too_much_water", "farmer"): {
        "you_are": "Too much water on the Juja farm — rain and blocked drains. No dam in this picture.",
        "you_should": "Leave flooded beds. Save seed and tools. Do not wade roadside ditches.",
        "next": "Carry seed, tools, and harvested maize to the high side of the plot. Stay off standing water.",
        "better": "Kiambu disaster / agriculture after water drops. We do not estimate plot loss.",
        "help": "kiambu_agri",
    },
    ("nairobi", "too_much_water", "trader"): {
        "you_are": "Too much water at the stall. Drains have failed or rain is heavy.",
        "you_should": "Close if water is rising. Move goods to a neighbour on higher ground.",
        "next": "Lift remaining stock. Photograph damage for the market committee — not a claim form here.",
        "better": "Market committee and ward office. Not IFMIS. Not a payout.",
        "help": "county",
    },
    ("nairobi", "too_much_water", "student"): {
        "you_are": "Too much water on the commute. Do not wade.",
        "you_should": "Wait for a teacher or county radio all-clear.",
        "next": "Stay off flooded lanes. Call a parent from high ground.",
        "better": "Teacher. SOS is a separate number if someone is trapped.",
        "help": "county",
    },
    ("nairobi", "dry_spell", "farmer"): {
        "you_are": "Dry spell on Juja farms. Maize and vegetables still need a watering plan.",
        "you_should": "Mulch, share irrigation turns, keep seed for when drains run again.",
        "next": "Mulch beds. Do not waste seed on dust. Ask Kiambu agriculture for KALRO-style notes.",
        "better": "KALRO-style public guidance via Kiambu County agriculture — not a live KALRO API.",
        "help": "kiambu_agri",
    },
    ("nairobi", "dry_spell", "trader"): {
        "you_are": "Dry, dusty stall week. Drains will still matter when rain returns.",
        "you_should": "Keep a water jerrycan for the stall and photograph stock.",
        "next": "Photo inventory. Keep drinking water. Unblock the drain mouth on a dry day.",
        "better": "Market committee. Social protection only if a county window is open — unknown here.",
        "help": "social_protection",
    },
    ("nairobi", "dry_spell", "student"): {
        "you_are": "Dry spell. Still name the flood lane for later.",
        "you_should": "Keep the dry-commute note. Heat and dust are the now.",
        "next": "Carry water. Keep books off the floor for when storms return.",
        "better": "Teacher. Kenya Met for the next rain window — we do not headline degrees.",
        "help": "kenya_met",
    },
}

# Kiswahili bodies for Juja farmer cards — chrome-only translation is not enough.
_CARDS_SW: dict[tuple[str, str, str], dict[str, str]] = {
    ("nairobi", "rains_not_here", "farmer"): {
        "you_are": "Mvua iliyotarajiwa haijafika kwenye mashamba yako ya Juja. Mifereji bado inaweza kuwa na tope.",
        "you_should": "Weka mahindi na mboga kwa zamu ya maji unayoijua. Safisha mifereji hata hivyo.",
        "next": "Funika vitanda. Gawana zamu ya umwagiliaji. Fungua mfereji kabla ya dhoruba ijayo.",
        "better": "Kilimo cha Kaunti ya Kiambu / ofisi ya ward ya Juja. Maelekezo ya KALRO — si mlisho hai.",
        "help": "kiambu_agri",
    },
    ("nairobi", "rains_coming", "farmer"): {
        "you_are": "Mvua inaweza kufika shambani Juja. Mafuriko hapa ni mvua na mifereji iliyoziba, si bwawa.",
        "you_should": "Safisha mifereji ya shamba na barabara. Inua mbegu na mahindi yaliyovunwa kutoka upande wa maji.",
        "next": "Fungua mfereji wa shamba. Inua magunia ya mahindi na mbegu za mboga kwenye rafu.",
        "better": "Kilimo cha Kiambu / ofisi ya ward ya Juja. Maelekezo ya mifereji, si programu ya mavuno.",
        "help": "kiambu_agri",
    },
    ("nairobi", "too_much_water", "farmer"): {
        "you_are": "Maji mengi shambani Juja — mvua na mifereji iliyoziba. Hakuna bwawa katika picha hii.",
        "you_should": "Acha vitanda vilivyofurika. Okoa mbegu na zana. Usipige hatua kwenye mitaro ya barabara.",
        "next": "Chukua mbegu, zana, na mahindi yaliyovunwa upande wa juu wa shamba. Epuka maji yaliyotuama.",
        "better": "Kilimo / maafa ya Kiambu baada ya maji kushuka. Hatuwezi kukadiria hasara ya shamba.",
        "help": "kiambu_agri",
    },
    ("nairobi", "dry_spell", "farmer"): {
        "you_are": "Kipindi kavu kwenye mashamba ya Juja. Mahindi na mboga bado zinahitaji mpango wa kumwagilia.",
        "you_should": "Funika udongo, gawana zamu ya umwagiliaji, weka mbegu hadi mifereji irudi.",
        "next": "Funika vitanda. Usipoteze mbegu kwenye vumbi. Uliza kilimo cha Kiambu.",
        "better": "Maelekezo ya KALRO kupitia kilimo cha Kaunti ya Kiambu — si API hai.",
        "help": "kiambu_agri",
    },
}

_ROLE_FALLBACK = {
    "herder": "pastoralist",
    "livestock": "pastoralist",
    "agriculture": "farmer",
    "crops": "farmer",
    "urban_grower": "farmer",
    "fisheries": "fisher",
    "fishing": "fisher",
}


def _norm(value: str | None) -> str:
    return " ".join((value or "").strip().lower().replace("_", " ").replace("-", " ").split())


def resolve_location(
    *,
    ward_id: str | None = None,
    area_id: str | None = None,
    community: str | None = None,
) -> str:
    area = _norm(area_id).replace(" ", "-")
    if area in LOCATIONS:
        return area
    if area in ("nairobi", "nairobi-city"):
        return "nairobi"
    if area in ("omo", "turkana", "omo turkana", "omo-turkana"):
        return "omo-turkana"
    blob = _norm(ward_id) or _norm(community) or area.replace("-", " ")
    key = blob.replace(" ", "_")
    if blob in NAIROBI_WARDS or key in NAIROBI_WARDS:
        return "nairobi"
    if blob in OMO_TURKANA_WARDS or key in OMO_TURKANA_WARDS:
        return "omo-turkana"
    return "omo-turkana"


def resolve_role(role: str | None, *, location_id: str | None = None) -> str:
    raw = (role or "farmer").strip().lower()
    mapped = _ROLE_FALLBACK.get(raw, raw)
    if mapped in ("farmer", "pastoralist", "fisher", "trader", "student"):
        if location_id == "nairobi" and mapped == "pastoralist":
            return "trader"
        if location_id == "nairobi" and mapped == "fisher":
            return "farmer"
        return mapped
    if mapped in ("county", "verifier"):
        return mapped
    return "farmer"


def resolve_situation(
    *,
    climate_state: str | None = None,
    outlook_kind: str | None = None,
    compound_active: bool = False,
    tier: str | None = None,
) -> str:
    climate = (climate_state or "").strip().lower()
    kind = (outlook_kind or "").strip().lower()
    tier_l = (tier or "").strip().lower()
    if compound_active or tier_l == "severe":
        return "too_much_water"
    if climate == "dry_spell":
        return "dry_spell"
    if kind == "non_occurrence":
        return "rains_not_here"
    if climate == "wet_trend" or tier_l in ("warning",):
        return "too_much_water"
    if kind == "watch_shift" or kind == "in_season":
        return "rains_coming" if kind == "watch_shift" else "too_much_water"
    if climate == "wet_trend":
        return "too_much_water"
    return "rains_not_here" if kind == "non_occurrence" else "rains_coming"


def _rain_line(
    lang: str,
    rain_7d_mm: float | None,
    rain_24h_mm: float | None,
    rain_source: str | None,
) -> str:
    if rain_7d_mm is None:
        return ""
    src = "JHub" if rain_source == "jhub_conduit" else "Open-Meteo"
    if lang == "sw":
        day = "" if rain_24h_mm is None else f", mm {rain_24h_mm:.1f} jana"
        return f"{src} Juja: mm {rain_7d_mm:.1f} katika siku 7{day}."
    day = "" if rain_24h_mm is None else f", {rain_24h_mm:.1f} mm yesterday"
    return f"{src} Juja station: {rain_7d_mm:.1f} mm in 7 days{day}."


def _rain_honesty(location_id: str, rain_source: str | None) -> str:
    if location_id == "nairobi" and rain_source == "jhub_conduit":
        return (
            "Rain on this Juja card is JHub Conduit (JKUAT weather). "
            + HELP_HONESTY
        )
    if location_id == "nairobi" and rain_source == "open_meteo_juja":
        return (
            "Rain on this Juja card is Open-Meteo at Juja. "
            "JHub Conduit is not configured or did not answer. "
            + HELP_HONESTY
        )
    return HELP_HONESTY


def _live_climate_input(location_id: str, rain_source: str | None) -> str:
    if location_id == "nairobi" and rain_source == "jhub_conduit":
        return "JHub Conduit rain is live for Juja; this card translates it into farm actions."
    if location_id == "nairobi" and rain_source == "open_meteo_juja":
        return "Open-Meteo at Juja coords is live; JHub did not answer. Card is translation + prep."
    return "Open-Meteo rain is live elsewhere; this card is translation + prep + help-finding."


def _clip(text: str, limit: int) -> str:
    text = " ".join((text or "").split())
    if len(text) <= limit:
        return text
    return text[: limit - 1].rstrip() + "."


def _row(location_id: str, situation: str, role: str, lang: str = "en") -> dict[str, str]:
    loc = location_id if location_id in LOCATIONS else "omo-turkana"
    sit = situation if situation in SITUATION_LABELS else "rains_coming"
    want = role
    pack = _CARDS_SW if (lang or "en").startswith("sw") else _CARDS
    for candidate in (want, "farmer", "pastoralist", "trader"):
        hit = pack.get((loc, sit, candidate)) or _CARDS.get((loc, sit, candidate))
        if hit:
            return hit
    # Last resort: other location same situation/role
    other = "nairobi" if loc == "omo-turkana" else "omo-turkana"
    hit = pack.get((other, sit, want)) or _CARDS.get((other, sit, want))
    if hit:
        return hit
    return {
        "you_are": "Watch this week’s sky and the named high ground.",
        "you_should": "Prepare the next move for your livelihood. Ask the ward desk for help.",
        "next": "Name high ground. Keep seed, fodder, or stock dry.",
        "better": "Ward agricultural extension — not a yield model.",
        "help": "ward_extension",
    }


def location_prep_tasks(location_id: str, role: str, phase: str) -> list[tuple[str, str]]:
    loc = resolve_location(area_id=location_id)
    role_key = resolve_role(role, location_id=loc)
    extra_key = "after" if phase in ("post_risk", "after", "recover") else "before"
    block = (LOCATION_PREP_TASKS.get(loc) or {}).get(role_key) or {}
    if not block and role_key == "farmer":
        block = (LOCATION_PREP_TASKS.get(loc) or {}).get("farmer") or {}
    return list(block.get(extra_key) or [])


def _help_id_for(location_id: str, ward_id: str | None, community: str | None, source_id: str) -> str:
    blob = _norm(ward_id) or _norm(community)
    if blob in ETHIOPIA_WARDS and source_id in ("kalro", "ndma", "ward_extension"):
        return "woreda"
    if source_id in HELP_SOURCES:
        return source_id
    return str(LOCATIONS.get(location_id, {}).get("help_default") or "ward_extension")


def prep_help_card(
    *,
    ward_id: str | None = None,
    area_id: str | None = None,
    community: str | None = None,
    role: str | None = None,
    phase: str | None = None,
    climate_state: str | None = None,
    outlook_kind: str | None = None,
    compound_active: bool = False,
    tier: str | None = None,
    lang: str = "en",
    rain_24h_mm: float | None = None,
    rain_7d_mm: float | None = None,
    rain_source: str | None = None,
) -> dict[str, Any]:
    """Single card every channel reads. Degrees/mm are never the headline."""
    loc = resolve_location(ward_id=ward_id, area_id=area_id, community=community)
    loc_meta = LOCATIONS[loc]
    sit = resolve_situation(
        climate_state=climate_state,
        outlook_kind=outlook_kind,
        compound_active=bool(compound_active),
        tier=tier,
    )
    role_key = resolve_role(role, location_id=loc)
    catalog_role = "farmer" if role_key in ("county", "verifier") else role_key
    phase_key = "recover" if (phase or "").lower() in ("post_risk", "after", "recover") else "prep"
    lang_use = "sw" if (lang or "en").startswith("sw") else "en"
    row = _row(loc, sit, catalog_role, lang=lang_use)
    help_id = _help_id_for(loc, ward_id, community, row.get("help") or "ward_extension")
    help_src = HELP_SOURCES[help_id]
    sit_label = SITUATION_LABELS[sit][lang_use]
    place = (community or ward_id or loc_meta["label"]).replace("_", " ")
    place = str(place).title() if place else loc_meta["label"]

    you_are = f"{place}: {sit_label}. {row['you_are']}"
    rain_line = _rain_line(lang_use, rain_7d_mm, rain_24h_mm, rain_source)
    if rain_line:
        you_are = f"{you_are} {rain_line}"
    you_should = row["you_should"]
    nxt = row["next"]
    better = row["better"]
    help_line = f"{help_src['name']}: {help_src['where']}"
    if phase_key == "recover":
        you_should = f"Recover: {you_should}"
        after_bit = "After the water drops: " if loc == "nairobi" else "After the pulse: "
        nxt = f"{after_bit}{nxt}"

    ussd_line = _clip(f"{place}: {sit_label}. {nxt}", 90)
    ussd_help = _clip(f"Help: {help_src['name']}. Dial *384*96428# 7.", 90)
    if lang_use == "sw":
        voice = (
            f"Habari, mimi ni Alma. {place}. {sit_label}. "
            f"Hatua: {nxt} Jinsi ya kuboreka: {better} "
            f"Msaada: {help_src['name']}. {help_src['where']} "
            "SOS ni nambari tofauti."
        )
        alma = (
            f"Mimi ni Alma. {place}, {sit_label}. "
            f"Unapaswa: {you_should} "
            f"Ifuatayo: {nxt} "
            f"Msaada: {help_src['full']}. {help_src['where']} "
            "Hii si ramani ya mavuno. Data ya msaada ni seeded, si API hai."
        )
    else:
        voice = (
            f"Hello, I'm Alma. {place}. {sit_label}. "
            f"Next: {nxt} How to get better: {better} "
            f"Where to get help: {help_src['name']}. {help_src['where']} "
            "SOS is a separate number."
        )
        alma = (
            f"I'm Alma. {place}: {sit_label} — not a degrees headline. "
            f"You should: {you_should} "
            f"Next: {nxt} "
            f"How to get better: {better} "
            f"Where to get help: {help_src['full']}. {help_src['where']} "
            "This is seeded public guidance, not a live KALRO or NDMA API, and not a yield forecast."
        )

    return {
        "ok": True,
        "location_id": loc,
        "location_label": loc_meta["label"],
        "hazard_mode": loc_meta["hazard_mode"],
        "location_plain": loc_meta["plain"],
        "situation": sit,
        "situation_label": sit_label,
        "role": catalog_role,
        "phase": phase_key,
        "place": place,
        "you_are": you_are,
        "you_should_be": you_should,
        "next_moves": [nxt],
        "how_to_get_better": better,
        "where_to_get_help": {
            "id": help_src["id"],
            "name": help_src["name"],
            "full": help_src["full"],
            "line": help_src["where"],
        },
        "ussd_line": ussd_line,
        "ussd_help_line": ussd_help,
        "voice_line": _clip(voice, 360),
        "alma_line": _clip(alma, 700),
        "honesty": _rain_honesty(loc, rain_source),
        "data_quality": rain_source if rain_source in ("jhub_conduit", "open_meteo_juja") else "seeded",
        "rain_source": rain_source,
        "rain_7d_mm": rain_7d_mm,
        "rain_24h_mm": rain_24h_mm,
        "sources_cited": [help_src["name"], "KALRO", "NDMA", "Kenya Met", "ward extension", "JHub Conduit"],
        "not_live_api": rain_source != "jhub_conduit",
        "not_yield_model": True,
        "live_climate_input": _live_climate_input(loc, rain_source),
    }


def card_from_live(
    *,
    ward_id: str | None = None,
    area_id: str | None = None,
    community: str | None = None,
    role: str | None = None,
    phase: str | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    """Attach live climate INPUT then return the translation card."""
    climate_state = "stable"
    outlook_kind = None
    compound = False
    tier = "watch"
    rain_24h: float | None = None
    rain_7d: float | None = None
    rain_source: str | None = None
    loc = resolve_location(ward_id=ward_id, area_id=area_id, community=community)
    try:
        from services.forecast_outlook import classify_rain_arrival

        if loc == "nairobi":
            from services.jhub_conduit import juja_plot_weather

            wx = juja_plot_weather()
            compound = False
            rain_24h = float(wx.get("rain_24h_mm") or 0)
            rain_7d = float(wx.get("rain_7d_mm") or 0)
            rain_source = str(wx.get("source") or "") or None
            climate_state = str(wx.get("climate_state") or "stable")
            outlook_kind = str(wx.get("outlook_kind") or "watch_shift")
            if wx.get("ok") and rain_7d >= 40:
                tier = "warning"
            elif climate_state == "dry_spell":
                tier = "watch"
        else:
            from services import ground_conditions as gc
            from services.live_signals import get_live_signals

            live = get_live_signals()
            risk = live.get("risk") or {}
            rain = live.get("rain") or {}
            compound = bool(risk.get("compound_active"))
            tier = str(risk.get("tier") or "watch")
            region_id = "omo" if (_norm(ward_id) in ETHIOPIA_WARDS or _norm(community) in ETHIOPIA_WARDS) else "turkana"
            snap = gc.snapshot_from_live()
            st = (snap.get("regions") or {}).get(region_id) or {}
            climate_state = str(st.get("climate_state") or "stable")
            forecast = ((live.get("catchments") or {}).get("downstream") or {}).get("forecast_rainfall") or {}
            outlook = str(
                (live.get("risk_outlook") or {}).get("downstream_flood")
                or "Stable"
            )
            outlook_kind = classify_rain_arrival(
                outlook=outlook,
                rain_24h_mm=float(rain.get("rain_24h_mm") or 0),
                rain_3d_mm=float(forecast.get("next3_day") or 0),
            )
    except Exception:
        pass
    return prep_help_card(
        ward_id=ward_id,
        area_id=area_id,
        community=community,
        role=role,
        phase=phase,
        climate_state=climate_state,
        outlook_kind=outlook_kind,
        compound_active=compound,
        tier=tier,
        lang=lang,
        rain_24h_mm=rain_24h,
        rain_7d_mm=rain_7d,
        rain_source=rain_source,
    )
