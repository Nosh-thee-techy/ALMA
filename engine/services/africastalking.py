"""Africa's Talking SMS + WhatsApp. Never claims live dam telemetry."""
from __future__ import annotations

import os
from typing import Any

import httpx

AT_API_KEY = os.getenv("AT_API_KEY", "").strip().strip('"').strip("'")
AT_USERNAME = os.getenv("AT_USERNAME", "sandbox").strip().strip('"').strip("'")
AT_SMS_URL = os.getenv(
    "AT_SMS_URL",
    "https://api.sandbox.africastalking.com/version1/messaging",
).strip()
# WhatsApp has no sandbox — production AT WhatsApp sender number required.
AT_WHATSAPP_NUMBER = os.getenv("AT_WHATSAPP_NUMBER", "").strip().strip('"').strip("'")
AT_WHATSAPP_URL = os.getenv(
    "AT_WHATSAPP_URL",
    "https://chat.africastalking.com/whatsapp/message/send",
).strip()


def send_sms(phone: str, message: str) -> dict[str, Any]:
    """
    SMS provider selection.
    Default preference for this project: Africa's Talking first.
    Set SMS_PROVIDER=twilio only if you intentionally want Twilio SMS.
    """
    sms_provider = os.getenv("SMS_PROVIDER", "auto").lower()

    # Explicit Twilio only when requested (or auto with no AT credentials).
    if sms_provider == "twilio":
        from services import twilio_dispatch

        if twilio_dispatch.sms_available():
            return twilio_dispatch.send_sms(phone, message)
        return {
            "mode": "demo",
            "channel": "sms",
            "provider": "twilio",
            "to": phone,
            "message": message,
            "note": "SMS_PROVIDER=twilio but Twilio env incomplete",
        }

    if not AT_API_KEY or not AT_USERNAME:
        # Last-resort fallback for local demos when AT is unset.
        if sms_provider == "auto":
            from services import twilio_dispatch

            if twilio_dispatch.sms_available():
                return twilio_dispatch.send_sms(phone, message)
        return {
            "mode": "demo",
            "channel": "sms",
            "provider": "africastalking",
            "to": phone,
            "message": message,
            "note": "AT_API_KEY/AT_USERNAME missing — SMS simulated only",
        }

    body = {
        "username": AT_USERNAME,
        "to": phone,
        "message": message,
    }
    # Africa's Talking SMS shortcode (e.g. 51567) — used as sender when set.
    shortcode = (os.getenv("AT_SMS_SHORTCODE") or os.getenv("USSD_CHANNEL") or "").strip()
    if shortcode:
        body["from"] = shortcode
    try:
        with httpx.Client(timeout=20.0) as client:
            res = client.post(
                AT_SMS_URL,
                data=body,
                headers={
                    "apiKey": AT_API_KEY,
                    "Accept": "application/json",
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )
    except httpx.HTTPError as exc:
        return {
            "mode": "error",
            "channel": "sms",
            "status": 0,
            "body": str(exc),
        }
    if res.status_code >= 400:
        return {"mode": "error", "channel": "sms", "status": res.status_code, "body": res.text}
    return {
        "mode": "live",
        "channel": "sms",
        "status": res.status_code,
        "body": res.json() if res.content else {},
    }


def send_whatsapp(phone: str, message: str) -> dict[str, Any]:
    """
    Africa's Talking WhatsApp (no sandbox).
    Docs: send body.message to phoneNumber from waNumber.
    """
    if not AT_API_KEY or not AT_USERNAME or not AT_WHATSAPP_NUMBER:
        return {
            "mode": "demo",
            "channel": "whatsapp",
            "to": phone,
            "message": message,
            "note": (
                "WhatsApp demo only — set AT_API_KEY, AT_USERNAME, and AT_WHATSAPP_NUMBER "
                "(registered WhatsApp Business number on Africa's Talking)."
            ),
        }

    payload = {
        "username": AT_USERNAME,
        "waNumber": AT_WHATSAPP_NUMBER,
        "phoneNumber": phone,
        "body": {"message": message},
    }
    with httpx.Client(timeout=20.0) as client:
        res = client.post(
            AT_WHATSAPP_URL,
            json=payload,
            headers={
                "apiKey": AT_API_KEY,
                "Accept": "application/json",
                "Content-Type": "application/json",
            },
        )
    if res.status_code >= 400:
        return {
            "mode": "error",
            "channel": "whatsapp",
            "status": res.status_code,
            "body": res.text,
        }
    return {
        "mode": "live",
        "channel": "whatsapp",
        "status": res.status_code,
        "body": res.json() if res.content else {},
    }


def dispatch(phone: str, message: str, channel: str = "sms") -> dict[str, Any]:
    from services.whatsapp_dispatch import send_whatsapp as send_wa

    channel = (channel or "sms").lower()
    if channel == "whatsapp":
        return {"sms": None, "whatsapp": send_wa(phone, message)}
    if channel == "both":
        return {"sms": send_sms(phone, message), "whatsapp": send_wa(phone, message)}
    return {"sms": send_sms(phone, message), "whatsapp": None}


def make_call(phone: str, client_request_id: str | None = None) -> dict[str, Any]:
    """Outbound Africa's Talking Voice.

    Stubbed by default — never reports live without a real AT response.
    Toll-free AT is not live. Set AT credentials and ALMA_VOICE_LIVE_CALLS=true
    to place real calls.
    """
    voice_from = os.getenv("AT_VOICE_NUMBER", "").strip()
    live_flag = os.getenv("ALMA_VOICE_LIVE_CALLS", "").strip().lower() in (
        "1",
        "true",
        "yes",
        "on",
    )
    if not live_flag or not AT_API_KEY or not AT_USERNAME or not voice_from:
        return {
            "mode": "demo",
            "channel": "voice",
            "to": phone,
            "clientRequestId": client_request_id,
            "note": (
                "Outbound AT Voice is simulated. Toll-free is not live. "
                "Set AT credentials and ALMA_VOICE_LIVE_CALLS=true to place real calls."
            ),
        }

    url = (os.getenv("AT_VOICE_URL") or "https://voice.africastalking.com/call").strip()
    try:
        with httpx.Client(timeout=20.0) as client:
            res = client.post(
                url,
                data={
                    "username": AT_USERNAME,
                    "from": voice_from,
                    "to": phone,
                    "clientRequestId": client_request_id or "",
                },
                headers={
                    "apiKey": AT_API_KEY,
                    "Accept": "application/json",
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )
    except httpx.HTTPError as exc:
        return {
            "mode": "error",
            "channel": "voice",
            "to": phone,
            "status": 0,
            "body": str(exc)[:300],
            "note": "Africa's Talking Voice request failed — not a live call.",
        }
    if res.status_code >= 400:
        return {
            "mode": "error",
            "channel": "voice",
            "to": phone,
            "status": res.status_code,
            "body": (res.text or "")[:300],
            "note": "Africa's Talking Voice rejected the call — not live.",
        }
    body: Any = {}
    try:
        body = res.json() if res.content else {}
    except Exception:
        body = {"raw": (res.text or "")[:200]}
    return {
        "mode": "live",
        "channel": "voice",
        "to": phone,
        "status": res.status_code,
        "body": body,
        "clientRequestId": client_request_id,
    }
