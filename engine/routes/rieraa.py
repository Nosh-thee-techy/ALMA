"""Rieraa public APIs — seeded ELMA / Aetheris / sign catalogs + SOS-friendly reads."""
from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services import rieraa_catalog, session_store

router = APIRouter(tags=["rieraa"])


class AskIn(BaseModel):
    message: str = Field("", max_length=800)
    lang: str | None = None
    mode: str = "phone"
    include_audio: bool = False
    ward_id: str | None = None
    area_id: str | None = None
    role: str | None = None
    phone: str | None = None


class ShelterStatusIn(BaseModel):
    occupancy: int | None = Field(default=None, ge=0)
    status: str | None = None
    actor: str = "demo_staff"


class CitizenFlagIn(BaseModel):
    project_id: str
    reason: str
    description: str = ""
    ward_id: str | None = None


@router.post("/api/rieraa/ask")
def rieraa_ask(body: AskIn):
    from services import alma_agent

    mode = body.mode if body.mode in ("desk", "explain", "phone", "readiness") else "phone"
    return alma_agent.chat(
        body.message,
        lang=body.lang,
        include_audio=body.include_audio,
        mode=mode,
        phone=body.phone,
        ward_id=body.ward_id,
        area_id=body.area_id,
        role=body.role,
        community=body.ward_id,
    )


@router.get("/api/rieraa/prep-help")
def prep_help(
    ward_id: str | None = None,
    area_id: str | None = None,
    role: str | None = None,
    phase: str | None = None,
    lang: str = "en",
):
    card = rieraa_catalog.card_from_live(
        ward_id=ward_id,
        area_id=area_id,
        community=ward_id,
        role=role,
        phase=phase,
        lang=lang,
    )
    return {"ok": True, **card}


@router.get("/api/rieraa/why-no-rains")
def why_no_rains(
    ward_id: str | None = None,
    area_id: str | None = None,
    role: str | None = None,
):
    from services.live_signals import get_live_signals

    live = get_live_signals()
    rain = live.get("rain") or {}
    downstream = (live.get("catchments") or {}).get("downstream") or {}
    forecast = downstream.get("forecast_rainfall") or {}
    outlook = str(
        (live.get("risk_outlook") or {}).get("downstream_flood")
        or downstream.get("risk_outlook")
        or "Stable"
    )
    stamp = session_store.latest_rain_stamp()
    return {
        "ok": True,
        **rieraa_catalog.why_no_rains(
            outlook=outlook,
            rain_24h_mm=float(rain.get("rain_24h_mm") or 0),
            rain_3d_mm=float(forecast.get("next3_day") or 0),
            ward_id=ward_id,
            area_id=area_id,
            community=ward_id,
            role=role,
        ),
        "stamp": {
            "status": (stamp or {}).get("status") or "unconfirmed",
            "note": (stamp or {}).get("note") or "",
            "actor": (stamp or {}).get("actor"),
            "at": (stamp or {}).get("created_at"),
            "honesty": "Organizer stamp on the Open-Meteo outlook — not a new forecast model.",
        }
        if stamp
        else {
            "status": "unconfirmed",
            "note": "",
            "actor": None,
            "at": None,
            "honesty": "Open-Meteo outlook is live. No organizer has stamped it yet.",
        },
    }


class RainStampIn(BaseModel):
    status: str = "confirmed"
    ward_id: str | None = None
    note: str = ""
    actor: str = "demo_officer"


@router.get("/api/shelters")
def list_shelters(ward_id: str | None = None):
    seed = rieraa_catalog.shelters_seed()
    rows = session_store.list_rieraa_shelters(seed, ward_id=ward_id)
    return {
        "ok": True,
        "shelters": rows,
        "honesty": seed.get("honesty"),
        "data_quality": seed.get("data_quality"),
        "engine": "ELMA",
    }


@router.post("/api/shelters/{shelter_id}/status")
def update_shelter(shelter_id: str, body: ShelterStatusIn):
    row = session_store.update_rieraa_shelter(
        shelter_id,
        occupancy=body.occupancy,
        status=body.status,
        actor=body.actor,
    )
    if not row:
        return {"ok": False, "error": "not_found"}
    return {"ok": True, "shelter": row, "data_quality": "seeded_demo"}


@router.get("/api/transparency/projects")
def list_projects(ward_id: str | None = None):
    blob = rieraa_catalog.policy_projects()
    projects = blob.get("projects") or []
    if ward_id:
        projects = [p for p in projects if p.get("ward_id") == ward_id]
    flags = session_store.list_rieraa_flags()
    return {
        "ok": True,
        "projects": projects,
        "flags": flags,
        "honesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality"),
        "engine": "ELMA",
    }


@router.post("/api/transparency/flags")
def add_flag(body: CitizenFlagIn):
    row = session_store.add_rieraa_flag(
        project_id=body.project_id,
        reason=body.reason,
        description=body.description,
        ward_id=body.ward_id,
    )
    return {"ok": True, "flag": row, "data_quality": "seeded_demo"}


@router.get("/api/aetheris/status")
def aetheris_status(ward_id: str | None = None):
    blob = rieraa_catalog.aetheris_agreement()
    zones = blob.get("zones") or []
    if ward_id:
        zones = [z for z in zones if z.get("id") == ward_id]
    return {
        "ok": True,
        "sandbox": True,
        "not_ground_truth": True,
        "not_payment": True,
        "rule": blob.get("rule"),
        "pre_season": blob.get("pre_season"),
        "zones": zones,
        "honesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality"),
        "engine": "Aetheris",
    }


@router.get("/api/accessibility/sign")
def sign_layer(
    tier: str = "watch",
    intent: str | None = None,
    q: str | None = None,
    phase: str | None = None,
):
    if intent:
        return rieraa_catalog.sign_for_intent(intent)
    if q:
        return rieraa_catalog.sign_match(q)
    return rieraa_catalog.sign_for_tier(tier, phase=phase)


@router.get("/api/accessibility/sign/catalog")
def sign_catalog(phase: str | None = None):
    return rieraa_catalog.sign_intents(phase=phase)


class SignMatchIn(BaseModel):
    query: str = Field("", max_length=800)


@router.post("/api/accessibility/sign/match")
def sign_match(body: SignMatchIn):
    return rieraa_catalog.sign_match(body.query)


class PrepTickIn(BaseModel):
    session_id: str
    item_id: str
    completed: bool = True


@router.get("/api/rieraa/prep")
def prep(
    role: str | None = None,
    phase: str | None = "prep",
    session_id: str | None = None,
    phone: str | None = None,
    ward_id: str | None = None,
):
    from services import farmer_readiness as fr

    return fr.public_checklist(
        role=role,
        phase=phase,
        session_id=session_id,
        phone=phone,
        ward=ward_id,
    )


@router.post("/api/rieraa/prep/tick")
def prep_tick(body: PrepTickIn):
    from services import farmer_readiness as fr

    return fr.tick_public_item(body.session_id, body.item_id, body.completed)


@router.post("/api/rieraa/rain-stamp")
def rain_stamp(body: RainStampIn):
    row = session_store.add_rain_stamp(
        status=body.status,
        ward_id=body.ward_id,
        note=body.note,
        actor=body.actor,
    )
    return {
        "ok": True,
        "stamp": row,
        "honesty": "Organizer confirm/stamp on the live Open-Meteo outlook — not a new ML forecast.",
        "data_quality": "organizer_stamp",
    }


@router.get("/api/rieraa/rain-stamp")
def get_rain_stamp(ward_id: str | None = None):
    row = session_store.latest_rain_stamp(ward_id)
    return {
        "ok": True,
        "stamp": row,
        "status": (row or {}).get("status") or "unconfirmed",
        "honesty": "Unconfirmed until an organizer stamps the Open-Meteo picture.",
    }


@router.get("/api/rieraa/nearest-shelter")
def nearest_shelter(ward_id: str | None = None):
    row = rieraa_catalog.nearest_shelter(ward_id)
    return {
        "ok": bool(row),
        "shelter": row,
        "honesty": (row or {}).get("honesty")
        or "Seeded ELMA-style occupancy — not a live Red Cross feed.",
        "data_quality": "seeded_demo",
    }


@router.get("/api/rieraa/audit")
def audit():
    blob = rieraa_catalog.aetheris_agreement()
    flags = session_store.list_rieraa_flags()
    return {
        "ok": True,
        "flags": flags,
        "aetheris": {
            "sandbox": True,
            "not_payment": True,
            "rule": blob.get("rule"),
            "pre_season": blob.get("pre_season"),
            "honesty": blob.get("honesty"),
        },
        "alerts_note": "Alert verification (Unconfirmed / Confirmed / False alarm) lives on the county desk.",
        "data_quality": "seeded_demo",
    }


@router.get("/api/rieraa/eligibility-preview")
def eligibility_preview():
    from services.live_signals import get_live_signals

    live = get_live_signals()
    risk = live.get("risk") or {}
    audit = rieraa_catalog.demo_eligibility(
        overlap_hours=float(risk.get("overlap_hours") or 0),
        compound_active=bool(risk.get("compound_active")),
        tier=str(risk.get("tier") or "watch"),
    )
    return {"ok": True, **audit}


@router.get("/api/rieraa/recovery-services")
def recovery_services(role: str | None = None):
    blob = rieraa_catalog.recovery_services()
    services = blob.get("services") or []
    if role:
        services = [s for s in services if role in (s.get("roles") or [])]
    return {
        "ok": True,
        "services": services,
        "honesty": blob.get("honesty"),
        "data_quality": blob.get("data_quality"),
    }
