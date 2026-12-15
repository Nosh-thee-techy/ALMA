"""Seeded Rieraa catalogs — ELMA policy/shelters, Aetheris snapshot, sign glosses.

All files are demo/sandbox. Never presented as live government or satellite feeds.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from services.prep_help import (  # noqa: F401 — public API for app / USSD / voice / Telegram
    HELP_HONESTY,
    HELP_SOURCES,
    LOCATION_PREP_TASKS,
    LOCATIONS,
    card_from_live,
    location_prep_tasks,
    prep_help_card,
    resolve_location,
    resolve_role,
    resolve_situation,
)

DATA = Path(__file__).resolve().parent.parent / "data"


def _load(name: str) -> dict[str, Any]:
    path = DATA / name
    with path.open(encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=8)
def policy_projects() -> dict[str, Any]:
    return _load("policy_projects.json")


@lru_cache(maxsize=8)
def shelters_seed() -> dict[str, Any]:
    return _load("shelters.json")


@lru_cache(maxsize=8)
def aetheris_agreement() -> dict[str, Any]:
    return _load("aetheris_agreement.json")


@lru_cache(maxsize=8)
def sign_glosses() -> dict[str, Any]:
    return _load("sign_glosses.json")


@lru_cache(maxsize=8)
def sign_poses() -> dict[str, Any]:
    return _load("sign_poses.json")


PHASE_DEFAULT_INTENT = {
    "prep": "prep.this_week",
    "help": "prep.where_help",
    "sos": "sos.need_help",
    "policy": "policy.paper_vs_field",
    "recover": "recover.this_week",
    "shelter": "shelter.go_named",
}


@lru_cache(maxsize=8)
def recovery_services() -> dict[str, Any]:
    return _load("recovery_services.json")


def why_no_rains(
    *,
    outlook: str,
    rain_24h_mm: float,
    rain_3d_mm: float,
    ward_id: str | None = None,
    area_id: str | None = None,
    community: str | None = None,
    role: str | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    """Plain-language watch vs non-occurrence. Does not change the flood tier."""
    from services.climatic_impact import farmer_briefing, get_cascade
    from services.forecast_outlook import classify_rain_arrival

    outlook_l = (outlook or "Stable").strip()
    rain24 = float(rain_24h_mm or 0)
    rain3 = float(rain_3d_mm or 0)
    kind = classify_rain_arrival(outlook=outlook_l, rain_24h_mm=rain24, rain_3d_mm=rain3)
    if kind == "non_occurrence":
        headline = "Expected rains have not arrived"
        body = (
            "The catchment is dry relative to a wet-season watch. "
            "This is a non-occurrence of rain — not a flood all-clear by itself, "
            "and not a reason to panic. Keep preparedness, skip flood evacuation."
        )
        drought = farmer_briefing("drought")
        cascade = get_cascade("drought")
    elif kind == "watch_shift":
        headline = "Rains may still shift into this window"
        body = (
            "Forecast rain over the next days is elevated. That is a watch on timing, "
            "not a flood siren. The compound tier still comes from rain + dam arrival overlap."
        )
        drought = None
        cascade = None
    else:
        headline = "Rain is in the basin picture"
        body = (
            "Upstream rain is part of the live signal. Flood risk still depends on "
            "whether that pulse collides with a dam surge inside 24 hours."
        )
        drought = None
        cascade = None
    return {
        "kind": kind,
        "headline": headline,
        "body": body,
        "outlook": outlook_l,
        "rain_24h_mm": round(rain24, 1),
        "rain_3d_forecast_mm": round(rain3, 1),
        "does_not_override_tier": True,
        "engine": "ALMA outlook (rules, not ML)",
        "drought": drought,
        "drought_label": (cascade or {}).get("label") if kind == "non_occurrence" else None,
        "prep_help": prep_help_card(
            ward_id=ward_id,
            area_id=area_id,
            community=community,
            role=role,
            phase="prep",
            climate_state="dry_spell" if kind == "non_occurrence" else None,
            outlook_kind=kind,
            lang=lang,
        ),
    }


PREP_TASKS: dict[str, list[tuple[str, str]]] = {
    "trader": [
        ("trader:lift", "Lift stock off the stall floor."),
        ("trader:photo", "Photograph inventory before water — or before a dry stall week."),
        ("trader:drain", "Know which drain serves this stall, and whether it is silted."),
    ],
    "farmer": [
        ("farmer:drain", "Clear drainage so crop roots do not drown if rain does arrive."),
        ("farmer:seed", "Move seed stock to elevated dry storage."),
        ("farmer:harvest", "If the 36-hour window is open, harvest what is ripe."),
        ("farmer:help", "Ask ward extension for KALRO-style seed and drainage notes — not a live KALRO feed."),
    ],
    "student": [
        ("student:route", "Name the dry commute — which roads flood, which stay high."),
        ("student:contacts", "Keep a teacher or parent number on paper, not only the phone."),
        ("student:bag", "Keep books and a change of clothes above floor level."),
    ],
    "pastoralist": [
        ("herder:route", "Name Corridor B (or the ridge for this ward) — not “somewhere higher.”"),
        ("herder:fodder", "Store fodder dry above the flood line."),
        ("herder:water", "Know the next water point if rains do not arrive."),
        ("herder:help", "Ask NDMA / county livestock for destocking and fodder — seeded guidance, not a live bulletin."),
    ],
    "county": [
        ("county:fanout", "Rehearse SMS fan-out while the queue is quiet."),
        ("county:paper", "Walk one paper-vs-field site this week."),
        ("county:sos", "Keep the SOS queue staffed even on a dry day."),
    ],
    "verifier": [
        ("verifier:rule", "Rainfall alone cannot open a corroboration trigger."),
        ("verifier:sandbox", "Challenge and escrow stay sandbox / testnet."),
        ("verifier:hash", "Audit is evidence, not a payout."),
    ],
    "general": [
        ("all:ussd", "Save USSD *384*96428# on paper, not only the phone."),
        ("all:high", "Name the high ground you would walk to."),
        ("all:sos", "SOS *384*96429# works without an account."),
    ],
}


def prep_for_role(
    role: str | None,
    *,
    ward_id: str | None = None,
    area_id: str | None = None,
    phase: str | None = None,
) -> dict[str, Any]:
    from services.playbook_loader import get_playbook_line

    key = (role or "").strip().lower()
    tasks = list(PREP_TASKS.get(key) or PREP_TASKS["general"])
    loc = resolve_location(ward_id=ward_id, area_id=area_id)
    phase_key = "after" if (phase or "").lower() in ("post_risk", "after", "recover") else "before"
    seen = {i for i, _ in tasks}
    for extra_id, extra_task in location_prep_tasks(loc, key, phase_key):
        if extra_id not in seen:
            tasks.append((extra_id, extra_task))
            seen.add(extra_id)
    card = card_from_live(
        ward_id=ward_id,
        area_id=area_id,
        role=key,
        phase=phase_key,
    )
    sector = {
        "trader": "trader",
        "farmer": "farmer",
        "student": "student",
        "pastoralist": "pastoralist",
        "county": "health",
        "verifier": "pastoralist",
    }.get(key, "pastoralist")
    line = get_playbook_line(sector, "watch", "en")
    return {
        "ok": True,
        "role": key or None,
        "location_id": loc,
        "tasks": [{"id": i, "title": t} for i, t in tasks],
        "playbook_line": line,
        "prep_help": card,
        "how_to_get_better": card.get("how_to_get_better"),
        "where_to_get_help": card.get("where_to_get_help"),
        "honesty": card.get("honesty") or "Playbook copy and prep ticks — not a live field officer.",
        "data_quality": card.get("data_quality") or "seeded",
    }


def nearest_shelter(ward_id: str | None) -> dict[str, Any] | None:
    from services import session_store

    rows = session_store.list_rieraa_shelters(shelters_seed(), ward_id=ward_id)
    if not rows:
        rows = session_store.list_rieraa_shelters(shelters_seed())
    openish = [r for r in rows if str(r.get("status") or "").upper() != "FULL"]
    pool = openish or rows
    if not pool:
        return None
    pool.sort(
        key=lambda r: float(r.get("occupancy") or 0) / max(float(r.get("capacity") or 1), 1)
    )
    pick = dict(pool[0])
    pick["honesty"] = shelters_seed().get("honesty")
    return pick


def demo_eligibility(
    *,
    overlap_hours: float,
    compound_active: bool,
    tier: str | None,
) -> dict[str, Any]:
    from services.recovery_eligibility import resolve_parametric_flag

    hours = float(overlap_hours or 0) if compound_active else 0.0
    audit = resolve_parametric_flag(
        presence_verified=False,
        region_hazard_hours=hours,
        pre_event_log_active=False,
        hazard_level=tier,
    )
    audit["honesty"] = (
        "Public preview cannot verify presence or a pre-event log. "
        "Flag is for dispatch only — not a payout."
    )
    return audit


def _lexicon_for_row(blob: dict[str, Any], row: dict[str, Any]) -> dict[str, Any]:
    table = blob.get("lexicon") or {}
    out: dict[str, Any] = {}
    for g in row.get("lexicon_glosses") or []:
        hit = table.get(str(g).upper())
        if hit:
            out[str(g).upper()] = hit
    return out


def _pose_frames(keys: list[str]) -> list[dict[str, Any]]:
    poses = (sign_poses().get("poses") or {})
    frames: list[dict[str, Any]] = []
    for key in keys:
        row = poses.get(key)
        if not isinstance(row, dict):
            continue
        frames.append(
            {
                "key": key,
                "joints": row.get("joints") or {},
                "frames": list(row.get("frames") or []),
            }
        )
    return frames


def sign_spectrum_coverage() -> dict[str, Any]:
    blob = sign_glosses()
    buckets: dict[str, list[str]] = {"before": [], "during": [], "after": []}
    for row in blob.get("intents") or []:
        iid = str(row.get("id") or "")
        for stage in row.get("spectrum") or []:
            key = str(stage).lower()
            if key in buckets and iid:
                buckets[key].append(iid)
    return {
        stage: {"count": len(ids), "ids": ids} for stage, ids in buckets.items()
    }


def _sign_row(row: dict[str, Any], *, extra: dict[str, Any] | None = None) -> dict[str, Any]:
    blob = sign_glosses()
    pose_keys = list(row.get("pose") or [])
    out = {
        "ok": True,
        "caption": row.get("caption") or "",
        "gloss": row.get("gloss") or "",
        "pose": pose_keys,
        "pose_frames": _pose_frames(pose_keys),
        "phase": row.get("phase"),
        "spectrum": list(row.get("spectrum") or []),
        "intent_id": row.get("intent_id") or row.get("id"),
        "lexicon": _lexicon_for_row(blob, row),
        "honesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality"),
        "not_certified_interpreter": True,
        "avatar": blob.get("avatar") or {
            "kind": "keyed_illustration",
            "not_neural_asl": True,
        },
        "citations": blob.get("citations") or [],
        "pose_schema": sign_poses().get("schema"),
    }
    if extra:
        out.update(extra)
    return out


def sign_for_tier(tier: str, phase: str | None = None) -> dict[str, Any]:
    blob = sign_glosses()
    phase_l = (phase or "").strip().lower()
    default_id = PHASE_DEFAULT_INTENT.get(phase_l)
    if default_id:
        hit = sign_for_intent(default_id)
        if hit.get("ok"):
            hit["tier"] = (tier or "watch").lower()
            hit["phase"] = phase_l or hit.get("phase")
            return hit
    key = (tier or "watch").lower()
    if key not in blob.get("by_tier", {}):
        key = "watch"
    row = dict(blob["by_tier"][key])
    return _sign_row(row, extra={"tier": key})


def sign_intents(*, phase: str | None = None) -> dict[str, Any]:
    blob = sign_glosses()
    poses = sign_poses()
    intents = list(blob.get("intents") or [])
    if phase:
        want = (phase or "").strip().lower()
        intents = [
            i
            for i in intents
            if str(i.get("phase") or "") == want
            or want in (i.get("chips") or [])
            or want in (i.get("spectrum") or [])
        ]
    pose_map = {
        key: {"joints": (val or {}).get("joints") or {}, "frames": (val or {}).get("frames") or []}
        for key, val in (poses.get("poses") or {}).items()
        if isinstance(val, dict)
    }
    return {
        "ok": True,
        "intents": intents,
        "pose_map": pose_map,
        "pose_schema": poses.get("schema"),
        "lexicon": blob.get("lexicon") or {},
        "citations": blob.get("citations") or [],
        "spectrum": sign_spectrum_coverage(),
        "honesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality"),
        "not_certified_interpreter": True,
        "avatar": blob.get("avatar"),
    }


def sign_for_intent(intent_id: str) -> dict[str, Any]:
    blob = sign_glosses()
    want = (intent_id or "").strip()
    for row in blob.get("intents") or []:
        if str(row.get("id") or "") == want:
            return _sign_row(dict(row), extra={"id": want})
    return {
        "ok": False,
        "error": "unknown_intent",
        "honesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality"),
    }


def sign_match(query: str) -> dict[str, Any]:
    """Map user/Alma text to a catalog intent. Never invent a gloss."""
    blob = sign_glosses()
    q = " ".join((query or "").lower().split())
    if not q:
        return {
            "ok": False,
            "matched": False,
            "refused": True,
            "honesty": blob.get("honesty"),
            "data_quality": blob.get("data_quality"),
            "not_certified_interpreter": True,
            "note": "Empty query — pick a catalog intent. We do not invent ASL.",
        }
    best: dict[str, Any] | None = None
    best_score = 0
    for row in blob.get("intents") or []:
        score = 0
        rid = str(row.get("id") or "").lower()
        if rid and rid in q:
            score += 5
        for kw in row.get("keywords") or []:
            k = str(kw).lower()
            if k and k in q:
                score += 2
        gloss = str(row.get("gloss") or "").lower()
        for token in gloss.replace("—", " ").replace("-", " ").split():
            if len(token) > 3 and token in q:
                score += 1
        if score > best_score:
            best_score = score
            best = row
    if not best or best_score < 2:
        return {
            "ok": True,
            "matched": False,
            "refused": True,
            "honesty": blob.get("honesty"),
            "data_quality": blob.get("data_quality"),
            "not_certified_interpreter": True,
            "citations": blob.get("citations") or [],
            "note": "No catalog sign for this wording — caption only. We do not invent ASL.",
        }
    return {
        **_sign_row(dict(best)),
        "matched": True,
        "refused": False,
        "match_score": best_score,
    }
