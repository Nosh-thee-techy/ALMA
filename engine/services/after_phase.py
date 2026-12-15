"""
After-phase maize recovery: flood trigger, prototype payout, recovery steps.

Crops only. No credit score, no recovery points, no shock shield.
Operational readiness_score.py is unchanged and remains not-credit.
Payouts and loan pauses are simulated and labelled as such.
"""
from __future__ import annotations

import time
from typing import Any

from services import session_store

# Alert window and step codes. No scoring numbers.
CONFIG: dict[str, Any] = {
    "eventDays": 90,
    "steps": ("log_damage", "loan_relief", "replant", "repair_field", "coop_log"),
}

STEP_COPY: dict[str, dict[str, dict[str, str]]] = {
    "en": {
        "log_damage": {
            "title": "Confirm payout received and log field damage",
            "how": "Note which maize and vegetable beds were waterlogged on the Juja plot. This payout is a prototype — not licensed insurance.",
        },
        "loan_relief": {
            "title": "Confirm loan relief or restructure with the lender",
            "how": "Only a lender can verify this step. Ask them to confirm pause or restructure.",
        },
        "replant": {
            "title": "Replant or recover the field using the recommended variety",
            "how": "Check waterlogged parts. Replant quick-maturing maize or sukuma within 3 weeks.",
        },
        "repair_field": {
            "title": "Repair drainage or field damage",
            "how": "Dig drainage channels along the low side of the Juja plot before the next rains.",
        },
        "coop_log": {
            "title": "Log recovery with the cooperative",
            "how": "Tell your cooperative what you lost so it is on record.",
        },
    },
    "sw": {
        "log_damage": {
            "title": "Thibitisha malipo na andika uharibifu wa shamba",
            "how": "Andika mistari ya mahindi iliyolowa. Malipo haya ni mfano — si bima halisi.",
        },
        "loan_relief": {
            "title": "Thibitisha kupumzisha mkopo na mkopeshaji",
            "how": "Hatua hii inathibitishwa na mkopeshaji tu.",
        },
        "replant": {
            "title": "Panda tena aina inayopendekezwa",
            "how": "Angalia sehemu zilizojaa maji. Panda mahindi yanayoiva haraka ndani ya wiki 3.",
        },
        "repair_field": {
            "title": "Tengeneza mifereji au uharibifu wa shamba",
            "how": "Chimba mifereji upande wa chini kabla ya mvua ijayo.",
        },
        "coop_log": {
            "title": "Andika uokoaji na chama cha wakulima",
            "how": "Mwambie chama ulichopoteza ili kiwe kwenye rekodi.",
        },
    },
}

# Demo maize farmers. Phones are fake.
DEMO_FARMERS: list[dict[str, Any]] = [
    {
        "id": "demo-mz-1",
        "phone": "+254700001101",
        "name": "Amina (demo)",
        "zone_id": "juja",
        "crop": "maize",
        "crops": ["maize", "vegetables"],
        "lang": "en",
    },
    {
        "id": "demo-mz-2",
        "phone": "+254700001102",
        "name": "Joseph (demo)",
        "zone_id": "juja",
        "crop": "maize",
        "crops": ["maize"],
        "lang": "sw",
    },
    {
        "id": "demo-mz-3",
        "phone": "+254700001103",
        "name": "Mary (demo)",
        "zone_id": "juja",
        "crop": "maize",
        "crops": ["maize", "vegetables"],
        "lang": "en",
    },
]

PAYOUT_KES = 8500  # labelled prototype only


def mask_phone(phone: str) -> str:
    """Show a few digits only — no full numbers on farmer or desk screens."""
    digits = "".join(ch for ch in (phone or "") if ch.isdigit())
    if len(digits) < 6:
        return "•••"
    return f"{digits[:4]}•••{digits[-3:]}"


def _copy(lang: str, code: str) -> dict[str, str]:
    pack = STEP_COPY.get(lang) or STEP_COPY["en"]
    return pack.get(code) or STEP_COPY["en"][code]


def _ensure_tables() -> None:
    session_store.ensure_after_phase_tables()


def seed_demo_farmers() -> None:
    """Insert labelled demo Juja farmers. PIN 1234 on the readiness app."""
    _ensure_tables()
    from services.farmer_readiness import ensure_juja_demo_farmers

    ensure_juja_demo_farmers()
    for demo in DEMO_FARMERS:
        session_store.upsert_after_farmer(
            {
                **demo,
                "cooperative_id": "demo-coop-juja",
                "base": {"crops": demo.get("crops") or [demo.get("crop") or "maize"]},
            }
        )


def fire_trigger(zone_id: str = "juja", actor: str = "demo") -> dict[str, Any]:
    """
    Demo control: one rain-flood alert + simulated payout + loan relief + recovery
    plan for every crops farmer in the Juja zone. Not a dam release.
    """
    seed_demo_farmers()
    now = time.time()
    alert_id = session_store.insert_hazard_alert(
        zone_id=zone_id,
        hazard="flood",
        triggered_at=now,
        expires_at=now + CONFIG["eventDays"] * 86400,
        actor=actor,
    )
    farmers = session_store.list_after_farmers(zone_id)
    created = 0
    for farmer in farmers:
        fid = str(farmer["id"])
        session_store.insert_payout(
            farmer_id=fid,
            alert_id=alert_id,
            amount_kes=PAYOUT_KES,
            status="pending",
        )
        session_store.insert_loan_adjustment(
            farmer_id=fid,
            alert_id=alert_id,
            adj_type="repayment_pause",
            status="pending",
        )
        plan_id = session_store.insert_recovery_plan(fid, alert_id)
        for code in CONFIG["steps"]:
            copy = _copy(str(farmer.get("lang") or "en"), code)
            session_store.insert_recovery_action(
                plan_id=plan_id,
                code=code,
                title=copy["title"],
                max_points=0,
            )
        created += 1
    return {
        "ok": True,
        "alert_id": alert_id,
        "zone_id": zone_id,
        "hazard": "flood",
        "farmers": created,
        "payout_kes": PAYOUT_KES,
        "honesty": "Prototype payout and loan relief — not a licensed insurance payment.",
        "basis_risk_note": "A ward trigger can miss or over-hit a single plot (basis risk).",
        "actor": actor,
        "demo": True,
        "not_credit": True,
    }


def _completions_for_plan(plan_id: int) -> list[dict[str, str]]:
    """Latest kind per action code — verified wins over self."""
    rows = session_store.list_action_completions(plan_id)
    by_code: dict[str, str] = {}
    for row in rows:
        code = str(row["code"])
        kind = str(row["kind"])
        if kind == "verified" or code not in by_code:
            by_code[code] = kind
    return [{"code": c, "kind": k} for c, k in by_code.items()]


def farmer_payload(phone: str, lang: str | None = None) -> dict[str, Any]:
    """Farmer After screen + USSD. Recovery checklist only — no score."""
    _ensure_tables()
    seed_demo_farmers()
    phone_n = "".join(ch for ch in (phone or "") if ch.isdigit() or ch == "+")
    if phone_n.startswith("0") and len(phone_n) == 10:
        phone_n = "+254" + phone_n[1:]
    farmer = session_store.get_after_farmer_by_phone(phone_n)
    if not farmer:
        return {"ok": False, "error": "not_found", "crops_only": True}
    lang = lang or str(farmer.get("lang") or "en")
    if lang not in STEP_COPY:
        lang = "en"
    alert = session_store.active_hazard_alert(str(farmer["zone_id"]))
    plan = session_store.latest_recovery_plan(str(farmer["id"])) if alert else None
    actions = session_store.list_recovery_actions(int(plan["id"])) if plan else []
    completions = _completions_for_plan(int(plan["id"])) if plan else []
    payout = session_store.latest_payout(str(farmer["id"])) if alert else None
    loan = session_store.latest_loan(str(farmer["id"])) if alert else None

    done_codes = {c["code"]: c["kind"] for c in completions}
    steps_out = []
    for action in actions:
        code = str(action["code"])
        kind = done_codes.get(code)
        copy = _copy(lang, code)
        steps_out.append(
            {
                "id": action["id"],
                "code": code,
                "title": copy["title"],
                "how": copy["how"],
                "state": "verified" if kind == "verified" else "self" if kind == "self" else "todo",
                "lenderOnly": code == "loan_relief",
            }
        )

    done = sum(1 for s in steps_out if s["state"] != "todo")
    verified = sum(1 for s in steps_out if s["state"] == "verified")
    total = len(steps_out)
    why = {
        "en": "Recovery steps after rain flooded the Juja farm. Self-report, then an officer or lender verifies. Not a credit score.",
        "sw": "Hatua za uokoaji baada ya mafuriko. Si alama ya mkopo.",
    }[lang]

    return {
        "ok": True,
        "demo": True,
        "crops_only": True,
        "not_credit": True,
        "honesty": "Juja farm After recovery. Prototype payouts. Not insurance and not a credit score.",
        "farmer": {
            "id": farmer["id"],
            "name": farmer["name"],
            "phone_masked": mask_phone(str(farmer["phone"])),
            "zone_id": farmer["zone_id"],
            "crop": farmer["crop"],
            "lang": lang,
        },
        "alert": (
            {
                "id": alert["id"],
                "hazard": "flood",
                "zone_id": alert["zone_id"],
                "triggered_at": alert["triggered_at"],
                "active": True,
            }
            if alert
            else None
        ),
        "payout": payout,
        "loan": loan,
        "progress": {"done": done, "verified": verified, "total": total, "why": why},
        "steps": steps_out,
        "ussd": _ussd_lines(lang, steps_out, payout),
    }


def _ussd_lines(
    lang: str,
    steps: list[dict[str, Any]],
    payout: dict[str, Any] | None,
) -> dict[str, str]:
    """Feature-phone After menu — recovery steps, no score."""
    done = sum(1 for s in steps if s["state"] != "todo")
    total = len(steps)
    nxt = next((s for s in steps if s["state"] == "todo"), None)
    if lang == "sw":
        head = f"Baada {done}/{total}."
        pay = "Malipo mfano PENDING." if payout and payout.get("status") != "paid" else "Malipo mfano."
        tip = (nxt["title"] if nxt else "Hatua zote zimefanywa.")[:80]
    else:
        head = f"After {done}/{total}."
        pay = "Prototype payout PENDING." if payout and payout.get("status") != "paid" else "Prototype payout."
        tip = (nxt["title"] if nxt else "All recovery steps done.")[:80]
    return {"head": head[:140], "pay": pay[:140], "tip": tip[:140]}


def complete_self(phone: str, action_id: int) -> dict[str, Any]:
    """Farmer self-report. Loan relief cannot be self-reported."""
    payload = farmer_payload(phone)
    if not payload.get("ok"):
        return payload
    step = next((s for s in payload["steps"] if int(s["id"]) == int(action_id)), None)
    if not step:
        return {"ok": False, "error": "unknown_step"}
    if step.get("lenderOnly"):
        return {"ok": False, "error": "lender_only"}
    session_store.insert_action_completion(int(action_id), "self", None, None, "farmer self-report")
    return farmer_payload(phone)


def verify_action(
    *,
    farmer_id: str,
    action_id: int,
    verifier_role: str,
    verifier_id: str,
    notes: str = "",
) -> dict[str, Any]:
    """
    Generic verification. lender is required for loan_relief.
    Roles: field_officer | coop_officer | lender
    """
    role = str(verifier_role or "").strip()
    if role not in ("field_officer", "coop_officer", "lender"):
        return {"ok": False, "error": "bad_role"}
    action = session_store.get_recovery_action(int(action_id))
    if not action:
        return {"ok": False, "error": "unknown_step"}
    if str(action.get("code")) == "loan_relief" and role != "lender":
        return {"ok": False, "error": "lender_only"}
    session_store.insert_action_completion(
        int(action_id),
        "verified",
        role,
        verifier_id,
        notes,
    )
    farmer = session_store.get_after_farmer(farmer_id)
    phone = str(farmer["phone"]) if farmer else ""
    return farmer_payload(phone) if phone else {"ok": True}


def desk_queue(zone_id: str = "juja") -> dict[str, Any]:
    """Officer visit list: unfinished recovery steps for the active event."""
    _ensure_tables()
    seed_demo_farmers()
    alert = session_store.active_hazard_alert(zone_id)
    farmers = []
    for farmer in session_store.list_after_farmers(zone_id):
        payload = farmer_payload(str(farmer["phone"]))
        todo = [s for s in payload.get("steps") or [] if s.get("state") != "verified"]
        progress = payload.get("progress") or {}
        farmers.append(
            {
                "id": farmer["id"],
                "name": farmer["name"],
                "phone_masked": mask_phone(str(farmer["phone"])),
                "done": progress.get("done"),
                "verified": progress.get("verified"),
                "total": progress.get("total"),
                "todo": todo,
            }
        )
    return {
        "ok": True,
        "demo": True,
        "not_credit": True,
        "zone_id": zone_id,
        "alert": alert,
        "farmers": farmers,
        "honesty": "Demo maize After recovery. Not a credit score. Verification is a role string.",
    }


def _crops_for(farmer: dict[str, Any]) -> list[str]:
    base = farmer.get("base") if isinstance(farmer.get("base"), dict) else {}
    from_base = base.get("crops") if isinstance(base, dict) else None
    if isinstance(from_base, list) and from_base:
        return [str(c) for c in from_base]
    demo = next((d for d in DEMO_FARMERS if d["id"] == farmer.get("id")), None)
    if demo and demo.get("crops"):
        return [str(c) for c in demo["crops"]]
    return [str(farmer.get("crop") or "maize")]


def extension_roster(zone_id: str = "juja") -> dict[str, Any]:
    """Agricultural extension: crops on each Juja farm, and a log of what the farmer did."""
    _ensure_tables()
    seed_demo_farmers()
    alert = session_store.active_hazard_alert(zone_id)
    farmers: list[dict[str, Any]] = []
    for farmer in session_store.list_after_farmers(zone_id):
        payload = farmer_payload(str(farmer["phone"]))
        plan = session_store.latest_recovery_plan(str(farmer["id"])) if alert else None
        log: list[dict[str, Any]] = []
        if plan:
            lang = str(farmer.get("lang") or "en")
            for row in reversed(session_store.list_action_completions(int(plan["id"]))):
                code = str(row.get("code") or "")
                kind = str(row.get("kind") or "")
                copy = _copy(lang, code)
                log.append(
                    {
                        "at": row.get("completed_at"),
                        "code": code,
                        "title": copy.get("title") or code,
                        "kind": kind,
                        "who": "farmer" if kind == "self" else (row.get("verifier_role") or "officer"),
                        "notes": row.get("notes") or "",
                    }
                )
        steps = payload.get("steps") or []
        nxt = next((s for s in steps if s.get("state") == "todo"), None)
        progress = payload.get("progress") or {}
        farmers.append(
            {
                "id": farmer["id"],
                "name": farmer["name"],
                "phone_masked": mask_phone(str(farmer["phone"])),
                "place": "Juja",
                "crops": _crops_for(farmer),
                "done": progress.get("done"),
                "verified": progress.get("verified"),
                "total": progress.get("total"),
                "next": nxt["title"] if nxt else None,
                "steps": steps,
                "log": log[:12],
            }
        )
    return {
        "ok": True,
        "demo": True,
        "not_credit": True,
        "zone_id": zone_id,
        "role": "agricultural_extension",
        "alert": alert,
        "farmers": farmers,
        "honesty": "Farmers log the step on the phone. Extension verifies on a visit. Not GPS proof of the plot, not a credit score.",
    }
