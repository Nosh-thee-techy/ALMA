"""HTTP for maize After recovery — trigger, prototype payout, steps. Not a credit score."""
from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services import after_phase

router = APIRouter(tags=["after-phase"])


class FireIn(BaseModel):
    zone_id: str = "juja"
    actor: str = "demo"


class CompleteIn(BaseModel):
    phone: str
    action_id: int


class VerifyIn(BaseModel):
    farmer_id: str
    action_id: int
    verifier_role: str = Field(..., description="field_officer | coop_officer | lender")
    verifier_id: str = "demo-officer"
    notes: str = ""


@router.post("/api/after/fire")
def fire_trigger(body: FireIn | None = None):
    """Demo control: flood trigger → alert, prototype payout, loan pause, recovery plan."""
    body = body or FireIn()
    return after_phase.fire_trigger(body.zone_id, body.actor)


@router.get("/api/after/farmer")
def farmer_after(phone: str, lang: str | None = None):
    """Farmer After screen payload (English/Swahili)."""
    return after_phase.farmer_payload(phone, lang)


@router.post("/api/after/complete")
def complete_self(body: CompleteIn):
    """Self-report a recovery step. Loan relief is lender-only."""
    return after_phase.complete_self(body.phone, body.action_id)


@router.post("/api/after/verify")
@router.post("/verify")
def verify(body: VerifyIn):
    """Generic verification: field officer, cooperative officer, or lender."""
    return after_phase.verify_action(
        farmer_id=body.farmer_id,
        action_id=body.action_id,
        verifier_role=body.verifier_role,
        verifier_id=body.verifier_id,
        notes=body.notes,
    )


@router.get("/api/after/queue")
def desk_queue(zone_id: str = "juja"):
    """Officer queue for unfinished maize recovery steps."""
    return after_phase.desk_queue(zone_id)


@router.get("/api/after/extension")
def extension_roster(zone_id: str = "juja"):
    """Agricultural extension: crops and the action log for each Juja farm."""
    return after_phase.extension_roster(zone_id)


@router.get("/api/after/demo")
def demo_hint():
    """How to run the maize After demo. PIN 1234 on /readiness."""
    after_phase.seed_demo_farmers()
    return {
        "ok": True,
        "demo": True,
        "crops_only": True,
        "not_credit": True,
        "farmers": [
            {"phone": f["phone"], "name": f["name"], "pin": "1234", "lang": f["lang"]}
            for f in after_phase.DEMO_FARMERS
        ],
        "how": "POST /api/after/fire then open /readiness as +254700001101 PIN 1234, or desk /after.",
        "honesty": "Prototype payouts and loan relief. Not licensed insurance.",
    }
