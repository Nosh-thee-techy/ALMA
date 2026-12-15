"""
Farmer readiness profiles + checklist generation.

AFTER the climatic pulse: same last-mile tips as SMS / USSD / voice.
Checklist is GENERATED from after-guidance when event_phase is post_risk,
else before-guidance — clipped to SMS length. No separate content set.

Lightweight demo auth for hackathon prototype — production version would
need OTP verification via existing AT SMS integration.
"""
from __future__ import annotations

import hashlib
import secrets
import time
from typing import Any

from services import ground_conditions as gc
from services import readiness_coach
from services import recovery_eligibility as recovery_elig
from services import readiness_score
from services import session_store
from services.prep_help import card_from_live, location_prep_tasks, resolve_location

SECTOR_ROLES = ("farmer", "herder", "fisher", "trader", "student")
DEFAULT_FARMER_PLACE = "Juja"
JUJA_DEMO_FARMERS = (
    {"phone": "+254700001101", "crops": ["maize", "vegetables"]},
    {"phone": "+254700001102", "crops": ["maize"]},
    {"phone": "+254700001103", "crops": ["maize", "vegetables"]},
)
SECTOR_EXTRAS: dict[str, dict[str, list[tuple[str, str]]]] = {
    "farmer": {
        "before": [
            ("farmer:drain", "Clear drainage so crop roots do not drown."),
            ("farmer:seed", "Move seed stock to elevated dry storage."),
        ],
        "after": [
            ("farmer:inspect", "Inspect crops before eating or selling."),
            ("farmer:soil", "Test soil before replanting waterlogged plots."),
        ],
    },
    "herder": {
        "before": [
            ("herder:route", "Confirm high-ground grazing route before water rises."),
            ("herder:fodder", "Store fodder dry above the flood line."),
        ],
        "after": [
            ("herder:disease", "Keep livestock off flooded pasture; watch for disease."),
            ("herder:water", "Use clean water points; avoid stagnant flood pools."),
        ],
    },
    "fisher": {
        "before": [
            ("fisher:tether", "Tether boats above the surge line."),
            ("fisher:gear", "Lift nets and gear onto elevated ground."),
            ("fisher:bank", "Stay off crumbling riverbanks."),
        ],
        "after": [
            ("fisher:check", "Check boats and nets before launching."),
            ("fisher:bank2", "Avoid unstable banks after the surge."),
        ],
    },
    "trader": {
        "before": [
            ("trader:lift", "Lift stock off the stall floor."),
            ("trader:photo", "Photograph inventory before water — or a dry stall week."),
        ],
        "after": [
            ("trader:dry", "Dry what can be saved. Do not sell wet grain as good."),
            ("trader:log", "Log damaged stock with the market committee — not this screen."),
        ],
    },
    "student": {
        "before": [
            ("student:route", "Name the dry commute — which roads flood."),
            ("student:bag", "Keep books above floor level."),
        ],
        "after": [
            ("student:return", "Return when a teacher or county radio says the route is open."),
            ("student:tell", "Tell a teacher if the classroom or latrine is still wet."),
        ],
    },
}


def _hash_pin(pin: str, salt: str | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_hex(8)
    digest = hashlib.sha256(f"{salt}:{pin}".encode("utf-8")).hexdigest()
    return digest, salt


def verify_pin(pin: str, pin_hash: str, salt: str) -> bool:
    digest, _ = _hash_pin(pin, salt)
    return secrets.compare_digest(digest, pin_hash)


def _normalize_phone(phone: str) -> str:
    digits = "".join(ch for ch in (phone or "") if ch.isdigit() or ch == "+")
    if digits.startswith("0") and len(digits) == 10:
        return "+254" + digits[1:]
    if digits.startswith("254") and not digits.startswith("+"):
        return "+" + digits
    return digits if digits.startswith("+") else ("+" + digits if digits else phone)


def _sms_clip(text: str, limit: int = 90) -> str:
    """First sentence, SMS length — same family as Africa's Talking alerts."""
    text = " ".join((text or "").split())
    for sep in (". ", "; "):
        if sep in text:
            first = text.split(sep)[0].strip()
            if len(first) >= 20:
                text = first.rstrip(".;") + "."
                break
    if len(text) > limit:
        text = text[: limit - 1].rstrip() + "."
    return text


def _phase_line(
    sector: str,
    *,
    climate_state: str,
    tier: str,
    compound_active: bool,
    rain_eta_h: float,
    event_phase: str,
) -> str:
    if event_phase == "post_risk":
        return gc.after_guidance(sector)
    return gc.before_guidance(sector, climate_state, tier, compound_active, rain_eta_h)


def resolve_sector_roles(
    crop_types: list[str] | None = None,
    livestock_types: list[str] | None = None,
    fishery_types: list[str] | None = None,
    sector_roles: list[str] | None = None,
) -> list[str]:
    if sector_roles:
        roles = [r for r in sector_roles if r in SECTOR_ROLES]
        if roles:
            return roles
    roles: list[str] = []
    if crop_types:
        roles.append("farmer")
    if livestock_types:
        roles.append("herder")
    if fishery_types:
        roles.append("fisher")
    return roles or ["farmer"]


def _append_item(
    items: list[dict[str, Any]],
    by_id: dict[str, dict[str, Any]],
    *,
    item_id: str,
    task: str,
    climate_state: str,
    phase: str,
    sector: str,
    legacy_ids: list[str] | None = None,
) -> None:
    prev = by_id.get(item_id)
    for lid in legacy_ids or []:
        if prev:
            break
        prev = by_id.get(lid)
    coach = readiness_coach.coach_for(item_id, sector, phase, task)
    items.append(
        {
            "id": item_id,
            "task": task,
            "how": coach.get("how"),
            "afterEffect": coach.get("afterEffect"),
            "linkedClimateState": climate_state,
            "eventPhase": phase,
            "sector": sector,
            "completed": bool(prev and prev.get("completed")),
            "completedAt": (prev or {}).get("completedAt"),
        }
    )


def generate_checklist(
    *,
    crop_types: list[str],
    livestock_types: list[str],
    climate_state: str,
    tier: str,
    compound_active: bool,
    rain_eta_h: float,
    event_phase: str = "pre_risk",
    existing: list[dict[str, Any]] | None = None,
    fishery_types: list[str] | None = None,
    sector_roles: list[str] | None = None,
    location_id: str | None = None,
) -> list[dict[str, Any]]:
    """
    SMS-length after/before tips, branched by farmer / herder / fisher.
    Keep already-completed historical items; add new ones when climate changes.
    """
    existing = list(existing or [])
    by_id = {i["id"]: i for i in existing if i.get("id")}
    phase = event_phase or "pre_risk"
    phase_tag = "after" if phase == "post_risk" else "before"
    roles = resolve_sector_roles(crop_types, livestock_types, fishery_types, sector_roles)

    items: list[dict[str, Any]] = []
    if crop_types or "farmer" in roles:
        agri = _sms_clip(
            _phase_line(
                "agriculture",
                climate_state=climate_state,
                tier=tier,
                compound_active=compound_active,
                rain_eta_h=rain_eta_h,
                event_phase=phase,
            )
        )
        item_id = f"agri:{phase_tag}:{climate_state}:{tier}"
        _append_item(
            items,
            by_id,
            item_id=item_id,
            task=agri,
            climate_state=climate_state,
            phase=phase,
            sector="agriculture",
            legacy_ids=[f"agri:{climate_state}:{tier}"],
        )
    if livestock_types or "herder" in roles:
        live = _sms_clip(
            _phase_line(
                "livestock",
                climate_state=climate_state,
                tier=tier,
                compound_active=compound_active,
                rain_eta_h=rain_eta_h,
                event_phase=phase,
            )
        )
        item_id = f"live:{phase_tag}:{climate_state}:{tier}"
        _append_item(
            items,
            by_id,
            item_id=item_id,
            task=live,
            climate_state=climate_state,
            phase=phase,
            sector="livestock",
            legacy_ids=[f"live:{climate_state}:{tier}"],
        )

    if fishery_types or "fisher" in roles:
        fish = _sms_clip(
            _phase_line(
                "fisheries",
                climate_state=climate_state,
                tier=tier,
                compound_active=compound_active,
                rain_eta_h=rain_eta_h,
                event_phase=phase,
            )
        )
        item_id = f"fish:{phase_tag}:{climate_state}:{tier}"
        _append_item(
            items,
            by_id,
            item_id=item_id,
            task=fish,
            climate_state=climate_state,
            phase=phase,
            sector="fisheries",
        )

    extra_key = "after" if phase == "post_risk" else "before"
    loc = resolve_location(area_id=location_id, ward_id=location_id, community=location_id)
    for role in roles:
        extras = list(SECTOR_EXTRAS.get(role, {}).get(extra_key, []))
        extras.extend(location_prep_tasks(loc, role, extra_key))
        for extra_id, extra_task in extras:
            eid = f"{extra_id}:{phase_tag}:{climate_state}"
            _append_item(
                items,
                by_id,
                item_id=eid,
                task=_sms_clip(extra_task),
                climate_state=climate_state,
                phase=phase,
                sector=role,
                legacy_ids=[extra_id],
            )

    for old in existing:
        if old.get("completed") and old.get("id") not in {i["id"] for i in items}:
            items.append(old)

    return items


# Public Rieraa Before/After uses the same generator. PIN farmer app is separate.
_PUBLIC_ROLE_ASSETS: dict[str, tuple[list[str], list[str], list[str], list[str]]] = {
    "farmer": (["farmer"], ["maize"], [], []),
    "pastoralist": (["herder"], [], ["cattle"], []),
    "trader": (["trader"], [], [], []),
    "student": (["student"], [], [], []),
    "county": (["farmer"], ["maize"], [], []),
    "verifier": (["farmer"], ["maize"], [], []),
}


def _phase_from_label(phase: str | None) -> str:
    raw = (phase or "").strip().lower()
    if raw in ("post_risk", "after", "recover", "recovery"):
        return "post_risk"
    return "pre_risk"


def public_checklist(
    *,
    role: str | None = None,
    phase: str | None = None,
    session_id: str | None = None,
    phone: str | None = None,
    ward: str | None = None,
) -> dict[str, Any]:
    """Anonymous (or optional PIN) checklist from before/after-guidance — one source."""
    event_phase = _phase_from_label(phase)
    role_key = (role or "farmer").strip().lower()
    if role_key not in _PUBLIC_ROLE_ASSETS:
        role_key = "farmer"
    phase_label = "After" if event_phase == "post_risk" else "Before"

    if phone:
        got = get_public_by_phone(phone)
        if got.get("ok"):
            pub = got["profile"]
            items = list(pub.get("readinessChecklist") or [])
            live_phase = str((pub.get("region") or {}).get("event_phase") or event_phase)
            return {
                "ok": True,
                "role": role_key,
                "phase": live_phase,
                "phase_label": "After" if live_phase == "post_risk" else "Before",
                "source": "farmer_readiness",
                "profile_kind": "farmer_pin",
                "tasks": [
                    {
                        "id": i.get("id"),
                        "title": i.get("task"),
                        "how": i.get("how"),
                        "afterEffect": i.get("afterEffect"),
                        "completed": bool(i.get("completed")),
                    }
                    for i in items
                ],
                "playbook_line": pub.get("smsTip"),
                "honesty": (
                    "My readiness — PIN farmer profile. Same engine as USSD 7. "
                    "This is not a public anonymous list."
                ),
                "data_quality": "farmer_profile",
            }

    snap = gc.snapshot_from_live()
    community = (ward or DEFAULT_FARMER_PLACE).replace("_", " ").title()
    region_id = _region_id_for(community)
    loc = resolve_location(ward_id=ward, community=community)
    st = snap["regions"].get(region_id) or snap["regions"].get("nairobi") or snap["regions"]["turkana"]
    from services.live_signals import get_live_signals

    rain_eta = float((get_live_signals().get("risk") or {}).get("t_rain_arrival_h") or 24)
    roles, crops, livestock, fishery = _PUBLIC_ROLE_ASSETS[role_key]
    items = generate_checklist(
        crop_types=crops,
        livestock_types=livestock,
        fishery_types=fishery,
        sector_roles=roles,
        climate_state=st["climate_state"],
        tier=st["tier"],
        compound_active=bool(st["compound_active"]),
        rain_eta_h=rain_eta,
        event_phase=event_phase,
        location_id=loc,
    )
    ticks = session_store.list_public_ticks(session_id or "")
    tasks = []
    for i in items:
        iid = str(i.get("id") or "")
        tasks.append(
            {
                "id": iid,
                "title": i.get("task"),
                "how": i.get("how"),
                "afterEffect": i.get("afterEffect"),
                "completed": bool(ticks.get(iid)),
            }
        )
    done = sum(1 for t in tasks if t["completed"])
    line = str(tasks[0]["title"] if tasks else "")
    help_card = card_from_live(
        ward_id=ward,
        community=community,
        role=role_key,
        phase=event_phase,
    )
    return {
        "ok": True,
        "role": role_key,
        "phase": event_phase,
        "phase_label": phase_label,
        "source": "farmer_readiness",
        "profile_kind": "public_anonymous",
        "done": done,
        "total": len(tasks),
        "tasks": tasks,
        "playbook_line": line,
        "prep_help": help_card,
        "how_to_get_better": help_card.get("how_to_get_better"),
        "where_to_get_help": help_card.get("where_to_get_help"),
        "situation_label": help_card.get("situation_label"),
        "honesty": (
            f"{phase_label} checklist from the same farmer-readiness engine as USSD 7. "
            f"{help_card.get('honesty') or ''} "
            "Anonymous ticks on this device — not a PIN farmer account. "
            "Open My readiness if you already registered."
        ),
        "data_quality": help_card.get("data_quality") or "seeded",
    }


def tick_public_item(session_id: str, item_id: str, completed: bool = True) -> dict[str, Any]:
    return session_store.set_public_tick(session_id, item_id, completed)


def _region_id_for(community: str) -> str:
    loc = resolve_location(community=community, ward_id=community)
    if loc == "nairobi":
        return "nairobi"
    key = (community or "").strip().lower()
    if key in ("omorate", "kalam"):
        return "omo"
    return "turkana"


def register_farmer(
    phone: str,
    pin: str,
    community: str,
    crop_types: list[str] | None = None,
    livestock_types: list[str] | None = None,
    fishery_types: list[str] | None = None,
    sector_roles: list[str] | None = None,
    lang: str = "en",
) -> dict[str, Any]:
    phone_n = _normalize_phone(phone)
    pin = (pin or "").strip()
    if len(pin) != 4 or not pin.isdigit():
        return {"ok": False, "error": "pin_must_be_4_digits"}
    roles = resolve_sector_roles(crop_types, livestock_types, fishery_types, sector_roles)
    crops = list(crop_types or [])
    livestock = list(livestock_types or [])
    fishery = list(fishery_types or [])
    if "farmer" in roles and not crops:
        crops = ["maize"]
    if "herder" in roles and not livestock:
        livestock = ["cattle"]
    if "fisher" in roles and not fishery:
        fishery = ["boats"]
    pin_hash, salt = _hash_pin(pin)

    snap = gc.snapshot_from_live()
    region_id = _region_id_for(community)
    st = snap["regions"].get(region_id) or snap["regions"].get("nairobi") or snap["regions"]["turkana"]

    from services.live_signals import get_live_signals

    live = get_live_signals()
    rain_eta = float((live.get("risk") or {}).get("t_rain_arrival_h") or 24)

    checklist = generate_checklist(
        crop_types=crops,
        livestock_types=livestock,
        fishery_types=fishery,
        sector_roles=roles,
        climate_state=st["climate_state"],
        tier=st["tier"],
        compound_active=bool(st["compound_active"]),
        rain_eta_h=rain_eta,
        event_phase=str(st.get("event_phase") or "pre_risk"),
        location_id=resolve_location(community=community, ward_id=community),
    )

    profile = {
        "phoneNumber": phone_n,
        "pinHash": pin_hash,
        "pinSalt": salt,
        "community": community,
        "cropTypes": crops,
        "livestockTypes": livestock,
        "fisheryTypes": fishery,
        "sectorRoles": roles,
        "readinessChecklist": checklist,
        "createdAt": time.time(),
        "updatedAt": time.time(),
    }
    session_store.upsert_farmer(profile)
    return {"ok": True, "profile": public_profile(profile, lang=lang)}


_OMO_DEFAULT_PLACES = {
    "kalokol",
    "kangatotha",
    "todonyang",
    "nachukui",
    "omorate",
    "kalam",
    "lowarengak",
    "eliye springs",
    "eliye_springs",
}


def rehome_farmer_to_juja(row: dict[str, Any] | None) -> dict[str, Any] | None:
    """Farmer app is Juja farms — do not keep leftover Kalokol/Omo defaults."""
    if not row:
        return row
    comm = str(row.get("community") or "").strip().lower().replace("_", " ")
    if comm in _OMO_DEFAULT_PLACES or not comm:
        row["community"] = DEFAULT_FARMER_PLACE
        if not row.get("cropTypes"):
            row["cropTypes"] = ["maize", "vegetables"]
        row["fisheryTypes"] = []
        session_store.upsert_farmer(row)
    return row


def ensure_juja_demo_farmers() -> None:
    """Demo PIN 1234 farmers on Juja plots. Does not import after_phase (avoids import cycles)."""
    for demo in JUJA_DEMO_FARMERS:
        crops = list(demo["crops"])
        existing = session_store.get_farmer(demo["phone"])
        if not existing:
            pin_hash, salt = _hash_pin("1234")
            session_store.upsert_farmer(
                {
                    "phoneNumber": demo["phone"],
                    "pinHash": pin_hash,
                    "pinSalt": salt,
                    "community": DEFAULT_FARMER_PLACE,
                    "cropTypes": crops,
                    "livestockTypes": [],
                    "fisheryTypes": [],
                    "sectorRoles": ["farmer"],
                    "readinessChecklist": [],
                    "createdAt": time.time(),
                }
            )
            continue
        existing["community"] = DEFAULT_FARMER_PLACE
        existing["cropTypes"] = crops
        existing["fisheryTypes"] = []
        existing["sectorRoles"] = ["farmer"]
        session_store.upsert_farmer(existing)


def login_farmer(phone: str, pin: str, lang: str = "en") -> dict[str, Any]:
    ensure_juja_demo_farmers()
    phone_n = _normalize_phone(phone)
    row = rehome_farmer_to_juja(session_store.get_farmer(phone_n))
    if not row:
        return {"ok": False, "error": "not_found"}
    if not verify_pin(pin, row["pinHash"], row["pinSalt"]):
        return {"ok": False, "error": "bad_pin"}
    refreshed = refresh_checklist(row)
    return {"ok": True, "profile": public_profile(refreshed, lang=lang)}


def refresh_checklist(profile: dict[str, Any]) -> dict[str, Any]:
    snap = gc.snapshot_from_live()
    community = str(profile.get("community") or "Juja")
    region_id = _region_id_for(community)
    st = snap["regions"].get(region_id) or snap["regions"].get("nairobi") or snap["regions"]["turkana"]
    from services.live_signals import get_live_signals

    rain_eta = float((get_live_signals().get("risk") or {}).get("t_rain_arrival_h") or 24)
    roles = resolve_sector_roles(
        list(profile.get("cropTypes") or []),
        list(profile.get("livestockTypes") or []),
        list(profile.get("fisheryTypes") or []),
        list(profile.get("sectorRoles") or []) or None,
    )
    checklist = generate_checklist(
        crop_types=list(profile.get("cropTypes") or []),
        livestock_types=list(profile.get("livestockTypes") or []),
        fishery_types=list(profile.get("fisheryTypes") or []),
        sector_roles=roles,
        climate_state=st["climate_state"],
        tier=st["tier"],
        compound_active=bool(st["compound_active"]),
        rain_eta_h=rain_eta,
        event_phase=str(st.get("event_phase") or "pre_risk"),
        existing=list(profile.get("readinessChecklist") or []),
        location_id=resolve_location(community=community, ward_id=community),
    )
    profile = {
        **profile,
        "readinessChecklist": checklist,
        "sectorRoles": roles,
        "updatedAt": time.time(),
    }
    profile["_region"] = st
    session_store.upsert_farmer(profile)
    return profile


def _channel_sector(profile: dict[str, Any]) -> str:
    roles = resolve_sector_roles(
        list(profile.get("cropTypes") or []),
        list(profile.get("livestockTypes") or []),
        list(profile.get("fisheryTypes") or []),
        list(profile.get("sectorRoles") or []) or None,
    )
    if "fisher" in roles and "farmer" not in roles:
        return "fisheries"
    if "herder" in roles and "farmer" not in roles:
        return "pastoralist"
    return "agriculture"


def score_for_profile(profile: dict[str, Any], region: dict[str, Any] | None = None) -> dict[str, Any]:
    phone = str(profile.get("phoneNumber") or "")
    region = region or profile.get("_region") or {}
    stats = session_store.verification_stats(phone) if phone else {
        "checks_sent": 0,
        "timely_responses": 0,
    }
    reports = session_store.count_ground_truth_for_phone(phone) if phone else 0
    return readiness_score.compute_readiness_score(
        checklist=list(profile.get("readinessChecklist") or []),
        checks_sent=stats.get("checks_sent") or 0,
        timely_responses=stats.get("timely_responses") or 0,
        ground_truth_reports=reports,
        event_phase=str(region.get("event_phase") or "pre_risk"),
        compound_active=bool(region.get("compound_active")),
        farmer_flood_risk=str(region.get("farmer_flood_risk") or "") or None,
        tier=str(region.get("tier") or "watch"),
    )


def eligibility_for_profile(profile: dict[str, Any], region: dict[str, Any] | None = None) -> dict[str, Any]:
    community = str(profile.get("community") or "Juja")
    region_id = _region_id_for(community)
    region = region or profile.get("_region") or {}
    hours = float(
        region.get("severe_or_compound_hours")
        if region.get("severe_or_compound_hours") is not None
        else session_store.severe_or_compound_hours(region_id)
    )
    hazard = readiness_score.normalize_hazard_level(
        str(region.get("tier") or "watch"),
        compound_active=bool(region.get("compound_active")),
        farmer_flood_risk=str(region.get("farmer_flood_risk") or "") or None,
    )
    audit = recovery_elig.resolve_parametric_flag(
        presence_verified=bool(profile.get("phoneNumber") and community),
        region_hazard_hours=hours,
        pre_event_log_active=recovery_elig.pre_event_log_active(
            list(profile.get("readinessChecklist") or [])
        ),
        region_id=region_id,
        community=community,
        phone=str(profile.get("phoneNumber") or "") or None,
        hazard_level=hazard,
        event_phase=str(region.get("event_phase") or "pre_risk"),
    )
    return audit


def public_profile(profile: dict[str, Any], lang: str = "en") -> dict[str, Any]:
    checklist = []
    for item in list(profile.get("readinessChecklist") or []):
        if item.get("how") and item.get("afterEffect"):
            checklist.append(item)
            continue
        coach = readiness_coach.coach_for(
            str(item.get("id") or ""),
            str(item.get("sector") or "farmer"),
            str(item.get("eventPhase") or "pre_risk"),
            str(item.get("task") or ""),
        )
        checklist.append({**item, "how": coach.get("how"), "afterEffect": coach.get("afterEffect")})
    done = sum(1 for i in checklist if i.get("completed"))
    region = profile.get("_region") or {}
    # Audience-tiered display — farmers get fused consequence (impact-based),
    # NGOs get full mechanism (technical). Same underlying data, different
    # presentation layer. Strip dam/rain attribution from farmer portal payload.
    farmer_region = None
    if region:
        farmer_region = {
            "climate_state": region.get("climate_state"),
            "climate_summary": region.get("climate_summary"),
            "agriculture_summary": region.get("agriculture_summary"),
            "livestock_summary": region.get("livestock_summary"),
            "event_phase": region.get("event_phase"),
            "farmer_flood_risk": region.get("farmer_flood_risk"),
            "drought_risk": region.get("drought_risk"),
            "recovery_eligible": bool(region.get("recovery_eligible")),
            "severe_or_compound_hours": region.get("severe_or_compound_hours"),
            # tier alias = fused flood risk for older UI
            "tier": region.get("farmer_flood_risk") or region.get("tier"),
        }

    sms_tip = ""
    try:
        from services.alert_copy import phase_alert

        community = str(profile.get("community") or "Juja")
        region_id = _region_id_for(community)
        sector = _channel_sector(profile)
        sms_tip = phase_alert(sector=sector, region_id=region_id, lang="sw" if (lang or "en").startswith("sw") else "en")
    except Exception:
        sms_tip = ""

    # Climatic impact cascade — farmer tier only (no full mechanism)
    impact = None
    try:
        from services import climatic_impact as ci
        from services.live_signals import get_live_signals

        live = get_live_signals()
        state = live.get("climatic_state")
        rain_only = resolve_location(community=str(profile.get("community") or "Juja")) == "nairobi"
        if not state and region:
            risk = live.get("risk") or {}
            state = ci.resolve_climatic_state(
                tier=str(region.get("tier") or risk.get("tier") or "safe"),
                compound_active=False if rain_only else bool(region.get("compound_active") or risk.get("compound_active")),
                climate_state=str(region.get("climate_state") or "stable"),
                rain_score=float(risk.get("rain_score") or 0),
                dam_score=0.0 if rain_only else float(risk.get("dam_score") or 0),
                drought_risk=str(region.get("drought_risk") or "safe"),
            )
        if rain_only and state in ("flood_dam", "compound"):
            state = "flood_rain"
        unfinished = [
            str(i.get("task") or "")
            for i in checklist
            if not i.get("completed") and i.get("task")
        ]
        impact = ci.farmer_briefing(
            str(state or "flood_rain"),
            crop_types=list(profile.get("cropTypes") or []),
            livestock_types=list(profile.get("livestockTypes") or []),
            fishery_types=list(profile.get("fisheryTypes") or []),
            checklist_tasks=unfinished,
        )
    except Exception:
        impact = None

    score = score_for_profile(profile, region)
    audit = eligibility_for_profile(profile, region)
    nxt = next((i for i in checklist if not i.get("completed")), None)
    sms_status = readiness_score.sms_status_line(
        score, str((nxt or {}).get("task") or sms_tip or "")
    )
    community = str(profile.get("community") or "Juja")
    crop_why = ""
    live_why = ""
    water_why = ""
    if impact:
        secs = impact.get("sectors") or {}
        crop_why = str((secs.get("crops") or {}).get("whatIsHappening") or "")
        live_why = str((secs.get("livestock") or {}).get("whatIsHappening") or "")
        water_why = str((secs.get("water") or {}).get("whatIsHappening") or "")
    assets = readiness_coach.asset_cards(
        crop_types=list(profile.get("cropTypes") or []),
        livestock_types=list(profile.get("livestockTypes") or []),
        fishery_types=list(profile.get("fisheryTypes") or []),
        climate_state=str((farmer_region or {}).get("climate_state") or region.get("climate_state") or "stable"),
        hazard=str(score.get("hazardLevel") or "WATCH"),
        phase=str((farmer_region or {}).get("event_phase") or "pre_risk"),
        crop_why=crop_why,
        livestock_why=live_why,
        water_why=water_why,
    )
    roles_out = resolve_sector_roles(
        list(profile.get("cropTypes") or []),
        list(profile.get("livestockTypes") or []),
        list(profile.get("fisheryTypes") or []),
        list(profile.get("sectorRoles") or []) or None,
    )
    help_card = card_from_live(
        community=community,
        ward_id=community,
        role=(roles_out or ["farmer"])[0],
        phase=str((farmer_region or {}).get("event_phase") or "pre_risk"),
        lang=lang,
    )
    next_tips = list((impact or {}).get("howToGetBetter") or [])
    if help_card.get("how_to_get_better"):
        next_tips = [str(help_card["how_to_get_better"]), *next_tips]
    if not next_tips:
        next_tips = [str(i.get("task") or "") for i in checklist if not i.get("completed") and i.get("task")][:4]
    if help_card.get("next_moves"):
        next_tips = list(help_card["next_moves"]) + [t for t in next_tips if t not in (help_card.get("next_moves") or [])]
    gap = readiness_coach.gap_brief(
        preparedness_state=str(score.get("preparednessState") or "UNPREPARED"),
        score_percent=int(score.get("scorePercent") or 0),
        done=done,
        total=len(checklist),
        next_tips=next_tips[:4],
    )
    gap["youAre"] = help_card.get("you_are") or gap.get("youAre")
    gap["youShouldBe"] = help_card.get("you_should_be") or gap.get("youShouldBe")
    help_blob = help_card.get("where_to_get_help") or {}
    if help_blob.get("line"):
        gap["whereToGetHelp"] = f"{help_blob.get('name')}: {help_blob.get('line')}"
        gap["helpSource"] = help_blob.get("name")
    prediction = str(
        help_card.get("situation_label")
        or (impact or {}).get("intro")
        or (farmer_region or {}).get("climate_summary")
        or ""
    )
    climate = readiness_coach.climate_brief(
        place=community,
        summary=str(help_card.get("location_plain") or (farmer_region or {}).get("climate_summary") or prediction),
        hazard=str(score.get("hazardLevel") or "WATCH"),
        phase=str((farmer_region or {}).get("event_phase") or "pre_risk"),
        climate_state=str((farmer_region or {}).get("climate_state") or "stable"),
        prediction=prediction,
    )
    climate["situationLabel"] = help_card.get("situation_label")
    climate["locationLabel"] = help_card.get("location_label")
    climate["hazardMode"] = help_card.get("hazard_mode")
    climate["howToGetBetter"] = help_card.get("how_to_get_better")
    climate["whereToGetHelp"] = gap.get("whereToGetHelp")
    climate["helpSource"] = gap.get("helpSource")
    climate["honesty"] = help_card.get("honesty")
    climate["dataQuality"] = help_card.get("data_quality") or "seeded"
    climate["rainSource"] = help_card.get("rain_source")
    climate["rain7dMm"] = help_card.get("rain_7d_mm")
    climate["rain24hMm"] = help_card.get("rain_24h_mm")
    plot = {}
    try:
        from services.plot_advice import advise as plot_advise

        plot = plot_advise(
            crops=list(profile.get("cropTypes") or []),
            lang=lang or "en",
            community=community,
        )
        if plot.get("nextMove"):
            next_tips = [str(plot["nextMove"]), *[t for t in next_tips if t != plot["nextMove"]]]
            gap["howToGetBetter"] = next_tips[:4]
            gap["youShouldBe"] = plot["nextMove"]
    except Exception:
        plot = {}

    out = {
        "phoneNumber": profile.get("phoneNumber"),
        "community": profile.get("community"),
        "cropTypes": profile.get("cropTypes") or [],
        "livestockTypes": profile.get("livestockTypes") or [],
        "fisheryTypes": profile.get("fisheryTypes") or [],
        "sectorRoles": resolve_sector_roles(
            list(profile.get("cropTypes") or []),
            list(profile.get("livestockTypes") or []),
            list(profile.get("fisheryTypes") or []),
            list(profile.get("sectorRoles") or []) or None,
        ),
        "readinessChecklist": checklist,
        "completedCount": done,
        "totalCount": len(checklist),
        "region": farmer_region,
        "readiness": score,
        "preparednessState": score["preparednessState"],
        "hazardLevel": score["hazardLevel"],
        "recoveryEligible": bool(audit.get("recovery_eligibility_flag")),
        "recoveryEligibility": audit,
        "climaticImpact": impact,
        "smsTip": sms_status if sms_status else sms_tip,
        "channels": {
            "ussd": "*384*96428# then 7 After",
            "voice": "Helpline — press 6 for after-event tips (Alma)",
            "sms": sms_status or sms_tip,
        },
        "todoCount": sum(1 for i in checklist if not i.get("completed")),
        "doneCount": done,
        "assets": assets,
        "gap": gap,
        "climate": climate,
        "prepHelp": help_card,
        "whereToGetHelp": gap.get("whereToGetHelp"),
        "helpHonesty": help_card.get("honesty"),
        "plot": plot,
        "elma": _farmer_elma_card(community, list(profile.get("cropTypes") or []), lang),
    }
    return out


def _farmer_elma_card(community: str, crops: list[str], lang: str) -> dict[str, Any]:
    """Juja/Kiambu paper-vs-field only. Never attach Omo dam rows to the farmer phone."""
    try:
        from services.farmer_elma import for_farmer_plot

        return for_farmer_plot(community=community, crops=crops, lang=lang or "en")
    except Exception:
        return {
            "ok": True,
            "seeded": True,
            "not_ifmis": True,
            "unknownStaysUnknown": True,
            "honesty": "ELMA catalog unavailable. Do not invent government spend or IFMIS.",
            "projects": [],
        }


def log_recovery_interest(phone: str, lang: str = "en") -> dict[str, Any]:
    """
    Parametric eligibility FLAG only — not a payment or credit score.
    Requires verified presence + region trigger hours + pre-event readiness log.
    """
    phone_n = _normalize_phone(phone)
    row = session_store.get_farmer(phone_n)
    if not row:
        return {"ok": False, "error": "not_found"}
    refreshed = refresh_checklist(row)
    audit = eligibility_for_profile(refreshed)
    session_store.save_eligibility_audit(phone_n, audit)
    if not audit.get("recovery_eligibility_flag"):
        return {
            "ok": False,
            "error": "not_eligible",
            "recoveryEligible": False,
            "recoveryEligibility": audit,
            "profile": public_profile(refreshed, lang=lang),
            "note": recovery_elig.sms_eligibility_line(audit),
        }
    community = str(refreshed.get("community") or "Juja")
    region_id = _region_id_for(community)
    session_store.log_recovery_interest(
        phone_n,
        community.lower().replace(" ", "_"),
        community=community,
        region_id=region_id,
    )
    return {
        "ok": True,
        "logged": True,
        "recoveryEligible": True,
        "recoveryEligibility": audit,
        "profile": public_profile(refreshed, lang=lang),
        "note": (
            "Eligibility FLAG for county/NGO dispatch only. "
            "Not a payment, voucher, or credit score."
        ),
    }


def complete_item(phone: str, item_id: str, completed: bool = True, lang: str = "en") -> dict[str, Any]:
    phone_n = _normalize_phone(phone)
    row = session_store.get_farmer(phone_n)
    if not row:
        return {"ok": False, "error": "not_found"}
    checklist = list(row.get("readinessChecklist") or [])
    found = False
    for item in checklist:
        if item.get("id") == item_id:
            item["completed"] = completed
            item["completedAt"] = time.time() if completed else None
            found = True
            break
    if not found:
        return {"ok": False, "error": "item_not_found"}
    row["readinessChecklist"] = checklist
    row["updatedAt"] = time.time()
    session_store.upsert_farmer(row)
    if completed:
        session_store.record_ground_check_response(phone_n, "web")
    refreshed = refresh_checklist(row)
    return {"ok": True, "profile": public_profile(refreshed, lang=lang)}


def readiness_rollup() -> dict[str, Any]:
    farmers = session_store.list_farmers()
    by_community: dict[str, dict[str, Any]] = {}
    for f in farmers:
        community = str(f.get("community") or "Unknown")
        bucket = by_community.setdefault(community, {"farmers": 0, "completed_all": 0, "items_done": 0, "items_total": 0})
        checklist = list(f.get("readinessChecklist") or [])
        bucket["farmers"] += 1
        done = sum(1 for i in checklist if i.get("completed"))
        total = len(checklist)
        bucket["items_done"] += done
        bucket["items_total"] += total
        if total > 0 and done >= total:
            bucket["completed_all"] += 1
    communities = []
    for name, b in by_community.items():
        pct = round(100 * b["items_done"] / b["items_total"]) if b["items_total"] else 0
        communities.append(
            {
                "community": name,
                "farmers": b["farmers"],
                "pctComplete": pct,
                "completedAll": b["completed_all"],
            }
        )
    return {"ok": True, "communities": communities, "farmerCount": len(farmers)}


def ussd_register_minimal(phone: str, crop_code: str) -> dict[str, Any]:
    crops = {"1": ["maize"], "2": ["vegetables"], "3": ["beans"]}.get(crop_code, ["maize"])
    # Demo PIN 0000 hashed — USSD path skips PIN (SIM auth)
    return register_farmer(phone, "0000", "Juja", crops, [], [], ["farmer"])


def ussd_register_sector(phone: str, sector_code: str, community: str = "Juja") -> dict[str, Any]:
    """USSD After role pick: 1 farmer (then crops), 2 herder, 3 fisher, 4 trader, 5 student."""
    if sector_code == "2":
        return register_farmer(phone, "0000", community, [], ["cattle"], [], ["herder"])
    if sector_code == "3":
        return register_farmer(phone, "0000", community, [], [], ["boats"], ["fisher"])
    if sector_code == "4":
        return register_farmer(phone, "0000", community, [], [], [], ["trader"])
    if sector_code == "5":
        return register_farmer(phone, "0000", community, [], [], [], ["student"])
    return {"ok": False, "need_crop": True, "sector": "farmer"}


def get_public_by_phone(phone: str, lang: str = "en") -> dict[str, Any]:
    ensure_juja_demo_farmers()
    phone_n = _normalize_phone(phone)
    row = rehome_farmer_to_juja(session_store.get_farmer(phone_n))
    if not row:
        return {"ok": False, "error": "not_found"}
    refreshed = refresh_checklist(row)
    return {"ok": True, "profile": public_profile(refreshed, lang=lang)}


def top_unfinished(profile: dict[str, Any]) -> dict[str, Any] | None:
    for item in profile.get("readinessChecklist") or []:
        if not item.get("completed"):
            return item
    return None


def complete_next(phone: str) -> dict[str, Any]:
    phone_n = _normalize_phone(phone)
    row = session_store.get_farmer(phone_n)
    if not row:
        return {"ok": False, "error": "not_found"}
    item = top_unfinished(row)
    if not item:
        refreshed = refresh_checklist(row)
        return {
            "ok": True,
            "all_done": True,
            "profile": public_profile(refreshed),
        }
    return complete_item(phone_n, str(item.get("id") or ""), True)


def ussd_readiness(phone: str, lang: str = "en") -> dict[str, Any]:
    """USSD option 7 — SIM-identified after-event tips, no PIN."""
    phone_n = _normalize_phone(phone)
    row = session_store.get_farmer(phone_n)
    if not row:
        return {"ok": False, "error": "not_found", "need_register": True}
    refreshed = refresh_checklist(row)
    pub = public_profile(refreshed)
    nxt = top_unfinished(refreshed)
    score = score_for_profile(refreshed)
    audit = eligibility_for_profile(refreshed)
    session_store.record_ground_check_response(phone_n, "ussd")
    help_card = pub.get("prepHelp") or card_from_live(
        community=str(pub.get("community") or ""),
        role=(pub.get("sectorRoles") or ["farmer"])[0],
        phase=str((pub.get("region") or {}).get("event_phase") or "pre_risk"),
        lang=lang,
    )
    tip = _sms_clip(
        str(
            help_card.get("ussd_line")
            or (nxt or {}).get("task")
            or pub.get("smsTip")
            or "All current actions done."
        )
    )
    help_tip = _sms_clip(str(help_card.get("ussd_help_line") or ""))
    out = {
        "ok": True,
        "need_register": False,
        "profile": pub,
        "next": nxt,
        "tip": tip,
        "help_tip": help_tip,
        "done": pub.get("doneCount") or 0,
        "total": pub.get("totalCount") or 0,
        "eligible": bool(audit.get("recovery_eligibility_flag")),
        "preparednessState": score.get("preparednessState"),
        "hazardLevel": score.get("hazardLevel"),
        "scorePercent": score.get("scorePercent"),
        "ussdHead": readiness_score.ussd_status_head(
            score, int(pub.get("doneCount") or 0), int(pub.get("totalCount") or 0)
        ),
        "smsLine": readiness_score.sms_status_line(score, tip),
        "phase": (pub.get("region") or {}).get("event_phase") or "pre_risk",
        "lang": lang,
        "situation_label": help_card.get("situation_label"),
        "data_quality": help_card.get("data_quality") or "seeded",
    }
    # Crops After recovery overlay (checklist + prototype payout — not a score).
    try:
        from services import after_phase as ap

        overlay = ap.farmer_payload(phone_n, lang)
        if overlay.get("ok"):
            out["afterRecovery"] = overlay.get("progress")
            out["afterUssd"] = overlay.get("ussd")
            ussd_extra = (overlay.get("ussd") or {}).get("head")
            if ussd_extra:
                out["ussdHead"] = f"{out['ussdHead']}. {ussd_extra}"[:140]
            nxt_after = (overlay.get("ussd") or {}).get("tip")
            if nxt_after and (pub.get("region") or {}).get("event_phase") == "post_risk":
                out["tip"] = nxt_after
    except Exception:
        pass
    return out


def voice_readiness_script(
    phone: str | None = None,
    *,
    ward: str = "juja",
    lang: str = "en",
) -> str:
    """Spoken brief from the same prep/help catalog as USSD 7 and the app."""
    phone_n = _normalize_phone(phone or "")
    row = session_store.get_farmer(phone_n) if phone_n else None
    community = ward
    role = "farmer"
    phase = "pre_risk"
    if row:
        refreshed = refresh_checklist(row)
        pub = public_profile(refreshed)
        community = str(pub.get("community") or ward)
        role = (pub.get("sectorRoles") or ["farmer"])[0]
        phase = str((pub.get("region") or {}).get("event_phase") or "pre_risk")
        session_store.record_ground_check_response(phone_n, "voice")
        card = pub.get("prepHelp") or card_from_live(
            community=community, ward_id=ward, role=role, phase=phase, lang=lang
        )
        nxt = top_unfinished(refreshed)
        done = pub.get("doneCount") or 0
        total = pub.get("totalCount") or 0
        line = str(card.get("voice_line") or "")
        extra = f" You have done {done} of {total}."
        if nxt and lang == "sw":
            extra = f" Umekamilisha {done} kati ya {total}. Piga nyota 384 nyota 96428 hash, chaguo saba."
        elif nxt:
            extra = f" You have done {done} of {total}. Dial star 384 star 96428 hash, then 7."
        return _sms_clip(line + extra, 360)
    card = card_from_live(ward_id=ward, community=community, role=role, phase=phase, lang=lang)
    return str(card.get("voice_line") or "Hello, I'm Alma. Ask your ward desk for help.")


def _facts_speech(pub: dict[str, Any], topic: str, task_id: str | None = None, lang: str = "en") -> str:
    """Fact script Alma speaks. Plot/climate lines already follow lang. Never invents hazard."""
    climate = pub.get("climate") or {}
    gap = pub.get("gap") or {}
    assets = list(pub.get("assets") or [])
    plot = pub.get("plot") or {}
    place = climate.get("place") or pub.get("community") or "your ward"
    hazard = pub.get("hazardLevel") or climate.get("hazard") or "WATCH"
    sw = (lang or "").startswith("sw")
    if topic == "assets":
        if plot.get("crops"):
            bits = [c.get("line") for c in plot.get("crops") or [] if c.get("line")]
            also = [c.get("name") for c in plot.get("alsoPlant") or [] if c.get("ok")]
            skip = next((c.get("line") for c in (plot.get("alsoPlant") or []) if not c.get("ok")), "")
            return (
                f"In {place}. Your crops: {' '.join(bits[:3])} "
                f"What else can grow here: {', '.join(also)}. {skip}"
            )
        if not assets:
            return f"In {place}, no crops, animals, or gear are registered yet. Hazard is {hazard}."
        bits = [a.get("howTheyAre") for a in assets if a.get("howTheyAre")]
        return f"In {place}. Hazard {hazard}. " + " ".join(bits[:4])
    if topic in ("calendar", "lifecycle"):
        lives = plot.get("lifecycle") or plot.get("crops") or []
        bits = []
        for c in lives[:3]:
            bits.append(
                f"{c.get('name')}: {c.get('stageLabel') or ''} — {c.get('nowLine') or c.get('days') or ''}"
            )
        extra = " ".join(bits) or "Register your crops so Alma can name the season."
        return f"{extra} {plot.get('calendarHonesty') or ''}"
    if topic == "irrigate":
        irr = plot.get("irrigation") or {}
        return f"{irr.get('title') or ''} {irr.get('line') or ''} {irr.get('honesty') or ''}".strip() or (
            "No irrigation turn yet. Soil and rain did not answer."
        )
    if topic in ("climate", "soil", "rain"):
        if plot.get("nextMove"):
            if sw:
                return (
                    f"Uko {place}. {plot.get('soilLine') or ''} {plot.get('rainLine') or ''} "
                    f"Fanya hivi: {plot.get('nextMove')} {plot.get('hoeHint') or ''} {plot.get('honesty') or ''}"
                )
            return (
                f"You are in {place}. {plot.get('soilLine') or ''} {plot.get('rainLine') or ''} "
                f"Do this: {plot.get('nextMove')} {plot.get('hoeHint') or ''} {plot.get('honesty') or ''}"
            )
        return (
            f"You are in {place}. {climate.get('situationLabel') or climate.get('prediction') or ''} "
            f"{climate.get('summary') or ''} "
            f"How to get better: {climate.get('howToGetBetter') or ''} "
            f"Where to get help: {climate.get('whereToGetHelp') or 'Ask the ward agricultural desk.'} "
            "This is not a degrees headline. Help copy is seeded, not a live KALRO API."
        )
    if topic == "gap":
        tips = "; ".join(gap.get("howToGetBetter") or [])
        return (
            f"You are {gap.get('youAre')}. You should be {gap.get('youShouldBe')}. "
            f"Next: {tips or 'all current actions are done.'} "
            f"Where to get help: {gap.get('whereToGetHelp') or 'Ward agricultural extension.'} "
            "This is operational readiness, not credit, and not a yield model."
        )
    if topic == "help":
        return (
            f"Where to get help in {place}: {gap.get('whereToGetHelp') or climate.get('whereToGetHelp') or 'Ward agricultural extension.'} "
            "Named sources: KALRO, county extension, NDMA, Kenya Met. Seeded public guidance — no scraper."
        )
    if topic == "task":
        item = next((i for i in pub.get("readinessChecklist") or [] if i.get("id") == task_id), None)
        if not item:
            item = next((i for i in pub.get("readinessChecklist") or [] if not i.get("completed")), None)
        if not item:
            return f"All current actions in {place} are done. Hazard remains {hazard}."
        return (
            f"{item.get('task')} How: {item.get('how') or 'Do this in daylight.'} "
            f"When it is done: {item.get('afterEffect') or 'The next action unlocks.'}"
        )
    # home — one next move, not a hazard lecture (plot lines already follow lang)
    if plot.get("nextMove"):
        if sw:
            return (
                f"Habari, mimi ni Alma. {place}. {plot.get('nextMove')} "
                f"{plot.get('soilLine') or ''} {plot.get('hoeHint') or ''}"
            )
        return (
            f"Hello, I'm Alma. {place}. {plot.get('nextMove')} "
            f"{plot.get('soilLine') or ''} {plot.get('hoeHint') or ''}"
        )
    asset_line = assets[0].get("howTheyAre") if assets else "Register your crops or animals."
    tips = "; ".join((gap.get("howToGetBetter") or [])[:2])
    return (
        f"Hello, I'm Alma. You are in {place}. {asset_line} "
        f"You are {gap.get('youAre')}. Next: {tips}"
    )


def alma_speak(
    phone: str,
    *,
    topic: str = "home",
    task_id: str | None = None,
    lang: str = "en",
    include_audio: bool = True,
) -> dict[str, Any]:
    """
    Voice-first After helper. Facts are pre-calculated; Gemma/Featherless only translate.
    Audio is Msingi (Kenyan/Swahili) with ElevenLabs fallback.
    """
    from services import readiness_guardrail as rg
    from services import tts

    got = get_public_by_phone(phone, lang=lang)
    if not got.get("ok"):
        return {**got, "reply": "I could not find your After profile. Register on USSD option 7."}
    pub = got["profile"]
    facts = _facts_speech(pub, topic, task_id, lang=lang)
    lang_use = lang if lang in readiness_coach.LANG_NAMES else "en"
    ctx = rg.structured_context(
        hazard_level=str(pub.get("hazardLevel") or "WATCH"),
        sector=(pub.get("sectorRoles") or ["farmer"])[0],
        lang=lang_use,
        event_phase=str((pub.get("climate") or {}).get("phase") or "pre_risk"),
        preparedness_state=pub.get("preparednessState"),
        score_percent=(pub.get("readiness") or {}).get("scorePercent")
        if isinstance(pub.get("readiness"), dict)
        else None,
        community=pub.get("community"),
        next_tip=facts[:160],
        compound_active=str(pub.get("hazardLevel") or "") == "COMPOUND",
    )
    question = (
        f"Speak these facts to a community member in {readiness_coach.LANG_NAMES.get(lang_use, 'English')}. "
        "Do not add flood conditions. Do not change hazard. "
        f"Facts: {facts}"
    )
    if lang_use in ("en", "sw"):
        # public_profile already localized plot/climate lines for EN and SW.
        bounded = {
            "text": facts,
            "source": f"script_{lang_use}",
            "confidence": 1.0,
            "fallback_reason": None,
        }
    else:
        bounded = rg.bounded_advice(question, ctx, llm_fn=rg._try_gemma_translate)
        if bounded.get("source", "").startswith("script"):
            bounded = {**bounded, "text": facts}
    reply = str(bounded.get("text") or facts).strip()
    audio: dict[str, Any] = {"ok": False, "mode": "text_only"}
    if include_audio:
        audio = tts.synthesize(reply)
    return {
        "ok": True,
        "topic": topic,
        "lang": lang_use,
        "reply": reply,
        "source": bounded.get("source"),
        "fallback_reason": bounded.get("fallback_reason"),
        "audio_url": tts.desk_audio_url(audio),
        "tts_mode": audio.get("mode") or "demo",
        "tts_provider": audio.get("provider") or "none",
        "tts_note": audio.get("note") or audio.get("error"),
        "facts": facts,
        "voice": audio.get("provider") or "none",
    }
