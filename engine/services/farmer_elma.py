"""ELMA cards for the Juja farmer app — Kiambu paper-vs-field only.

Seeded demo. Not live IFMIS. Omo / Turkana / dam rows are filtered out.
If the field walk is missing, the label is unknown — never a guess.
"""
from __future__ import annotations

import re
from typing import Any

from services import rieraa_catalog

KIAMBU_WARDS = frozenset({"juja", "thika", "ruiru", "githunguri", "kiambu"})
OMO_TURKANA_WARDS = frozenset(
    {
        "kalokol",
        "todonyang",
        "omorate",
        "kalam",
        "nachukui",
        "lowarengak",
        "kangatotha",
        "eliye_springs",
    }
)
NAIROBI_WARDS = frozenset({"mathare", "kibera", "eastlands"})
DAM_OMO_RE = re.compile(
    r"\b(gibe|turkana|omo|dam pulse|dam release|lake turkana|delta high-ground)\b",
    re.I,
)
UNKNOWN_FIELD = frozenset({"unknown", "unverified", ""})

HONESTY = {
    "en": (
        "Seeded county paper versus a walk of Juja farm roads. Not live IFMIS. "
        "If we have not seen a drain or furrow, we say unknown."
    ),
    "sw": (
        "Karatasi ya kaunti dhidi ya matembezi ya mashamba ya Juja. Si IFMIS hai. "
        "Tusichoona mfereji au mtaro, tunasema hatujui."
    ),
}

PAPER_LABEL = {
    "en": {
        "planned": "County listed this",
        "in_progress": "County says work started",
        "complete": "County says finished",
        "delayed": "County says delayed",
    },
    "sw": {
        "planned": "Kaunti imeorodhesha",
        "in_progress": "Kaunti inasema kazi imeanza",
        "complete": "Kaunti inasema imemalizika",
        "delayed": "Kaunti inasema imechelewa",
    },
}

FIELD_LABEL = {
    "en": {
        "not_started": "Not seen on the ground",
        "partial": "Partly done on the ground",
        "not_done": "Not done on the ground",
        "complete": "Seen finished on the ground",
        "unverified": "Unknown",
        "unknown": "Unknown",
    },
    "sw": {
        "not_started": "Haijaonekana uwanjani",
        "partial": "Sehemu imefanywa uwanjani",
        "not_done": "Haijafanywa uwanjani",
        "complete": "Imeonekana imemalizika",
        "unverified": "Haijulikani",
        "unknown": "Haijulikani",
    },
}

# How each seeded row helps THIS Juja plot. No live spend claims.
PLOT_HELP = {
    "proj-juja-drain": {
        "en": (
            "If the roadside drain is actually clear, rain leaves your maize and sukuma beds. "
            "Paper says work started. We have not walked your own outlet — unknown if yours is open."
        ),
        "sw": (
            "Mfereji wa barabara ukiwa wazi, mvua inaondoka vitanda vya mahindi na sukuma. "
            "Karatasi inasema kazi imeanza. Hatujatembea mfereji wako — haijulikani kama uko wazi."
        ),
    },
    "proj-juja-culvert": {
        "en": (
            "A clear culvert under the farm track keeps the path passable after rain so you can "
            "move vegetables to Juja market. Paper lists it. Field status is unknown."
        ),
        "sw": (
            "Mfereji chini ya njia ya shamba ukiwa wazi, unaweza kufika soko la Juja baada ya mvua. "
            "Karatasi inaeleza. Hali uwanjani haijulikani."
        ),
    },
    "proj-juja-furrow": {
        "en": (
            "Paper says a lined furrow on the Juja stretch is finished. We do not know if water "
            "reaches this plot. Unknown stays unknown — not a live government feed."
        ),
        "sw": (
            "Karatasi inasema mtaro wa Juja umemalizika. Hatujui kama maji yanafika shamba hili. "
            "Tusichojua tunasema hatujui — si mlolongo hai wa serikali."
        ),
    },
    "proj-juja-extension": {
        "en": (
            "County agriculture listed Juja walk-throughs. This app does not book a visit. "
            "Ask the Juja ward office — we do not know if they have come to this plot."
        ),
        "sw": (
            "Kilimo cha kaunti kimeorodhesha matembezi ya Juja. Programu hii haibooki ziara. "
            "Uliza ofisi ya wadi — hatujui kama wamefika shamba hili."
        ),
    },
}

UNKNOWN_HELP = {
    "en": "We do not know how this plan reaches this plot. Unknown stays unknown.",
    "sw": "Hatujui jinsi mpango huu unavyofika shamba hili. Tusichojua tunasema hatujui.",
}


def _lang(lang: str) -> str:
    return "sw" if (lang or "en").lower().startswith("sw") else "en"


def _blob(project: dict[str, Any]) -> str:
    return " ".join(
        str(project.get(key) or "")
        for key in ("id", "title", "description", "ward", "ward_id", "contractor")
    )


def is_kiambu_farm_project(project: dict[str, Any]) -> bool:
    """Keep Juja/Kiambu rain-drain plans. Drop Omo, Turkana, dam, and Nairobi rows."""
    area = str(project.get("farmerArea") or "").lower()
    if area == "kiambu":
        return True
    if area in {"omo_turkana", "nairobi"}:
        return False
    ward = str(project.get("ward_id") or "").lower()
    if ward in OMO_TURKANA_WARDS or ward in NAIROBI_WARDS:
        return False
    if DAM_OMO_RE.search(_blob(project)):
        return False
    return ward in KIAMBU_WARDS


def _plain(table: dict[str, dict[str, str]], lang: str, status: str, fallback: str) -> str:
    loc = _lang(lang)
    key = (status or "").lower()
    return table.get(loc, {}).get(key) or table["en"].get(key) or fallback


def _plot_help(project_id: str, lang: str) -> str:
    loc = _lang(lang)
    row = PLOT_HELP.get(project_id) or {}
    return row.get(loc) or row.get("en") or UNKNOWN_HELP[loc]


def empty_card(lang: str = "en", place: str = "Juja") -> dict[str, Any]:
    loc = _lang(lang)
    return {
        "ok": True,
        "seeded": True,
        "not_ifmis": True,
        "unknownStaysUnknown": True,
        "engine": "ELMA",
        "place": place or "Juja",
        "county": "Kiambu",
        "honesty": HONESTY[loc],
        "projects": [],
    }


def for_farmer_plot(
    *,
    community: str | None = None,
    crops: list[str] | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    """Seeded ELMA for this Juja plot. Never invent IFMIS or a dam project."""
    loc = _lang(lang)
    place = community or "Juja"
    try:
        blob = rieraa_catalog.policy_projects()
    except Exception:
        out = empty_card(lang, place)
        out["honesty"] = (
            "ELMA catalog unavailable. Do not invent government spend or IFMIS."
            if loc == "en"
            else "Katalogi ya ELMA haipatikani. Tusibuni matumizi ya serikali wala IFMIS."
        )
        return out

    projects: list[dict[str, Any]] = []
    for raw in blob.get("projects") or []:
        if not is_kiambu_farm_project(raw):
            continue
        field = str(raw.get("fieldStatus") or "unknown").lower()
        paper = str(raw.get("paperStatus") or "planned").lower()
        unknown = field in UNKNOWN_FIELD
        pid = str(raw.get("id") or "")
        projects.append(
            {
                "id": pid,
                "title": raw.get("title"),
                "ward": raw.get("ward") or "Juja",
                "ward_id": raw.get("ward_id") or "juja",
                "description": raw.get("description"),
                "paperStatus": paper,
                "fieldStatus": field if field else "unknown",
                "paperLabel": _plain(PAPER_LABEL, loc, paper, "County listed this"),
                "fieldLabel": _plain(
                    FIELD_LABEL,
                    loc,
                    "unknown" if unknown else field,
                    "Unknown",
                ),
                "plotHelp": _plot_help(pid, loc),
                "mismatch": (not unknown) and paper != field,
                "unknown": unknown,
                "notIfmis": True,
            }
        )

    return {
        "ok": True,
        "seeded": True,
        "not_ifmis": True,
        "unknownStaysUnknown": True,
        "engine": "ELMA",
        "place": place,
        "county": "Kiambu",
        "crops": list(crops or []),
        "honesty": HONESTY[loc],
        "catalogHonesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality") or "seeded_demo",
        "projects": projects,
    }
