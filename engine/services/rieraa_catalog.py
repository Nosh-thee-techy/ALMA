"""Seeded Rieraa catalogs — ELMA policy/shelters, Aetheris snapshot, sign glosses.

All files are demo/sandbox. Never presented as live government or satellite feeds.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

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
def recovery_services() -> dict[str, Any]:
    return _load("recovery_services.json")


def why_no_rains(*, outlook: str, rain_24h_mm: float, rain_3d_mm: float) -> dict[str, Any]:
    """Plain-language watch vs non-occurrence. Does not change the flood tier."""
    outlook_l = (outlook or "Stable").strip()
    rain24 = float(rain_24h_mm or 0)
    rain3 = float(rain_3d_mm or 0)
    if rain24 < 8 and rain3 < 15 and outlook_l in ("Falling", "Stable"):
        kind = "non_occurrence"
        headline = "Expected rains have not arrived"
        body = (
            "The catchment is dry relative to a wet-season watch. "
            "This is a non-occurrence of rain — not a flood all-clear by itself, "
            "and not a reason to panic. Keep preparedness, skip flood evacuation."
        )
    elif outlook_l == "Rising":
        kind = "watch_shift"
        headline = "Rains may still shift into this window"
        body = (
            "Forecast rain over the next days is elevated. That is a watch on timing, "
            "not a flood siren. The compound tier still comes from rain + dam arrival overlap."
        )
    else:
        kind = "in_season"
        headline = "Rain is in the basin picture"
        body = (
            "Upstream rain is part of the live signal. Flood risk still depends on "
            "whether that pulse collides with a dam surge inside 24 hours."
        )
    return {
        "kind": kind,
        "headline": headline,
        "body": body,
        "outlook": outlook_l,
        "rain_24h_mm": round(rain24, 1),
        "rain_3d_forecast_mm": round(rain3, 1),
        "does_not_override_tier": True,
        "engine": "ALMA outlook (rules, not ML)",
    }


def sign_for_tier(tier: str) -> dict[str, Any]:
    blob = sign_glosses()
    key = (tier or "watch").lower()
    if key not in blob.get("by_tier", {}):
        key = "watch"
    row = blob["by_tier"][key]
    return {
        "ok": True,
        "tier": key,
        "caption": row["caption"],
        "gloss": row["gloss"],
        "honesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality"),
    }
