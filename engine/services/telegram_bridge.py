"""Telegram inbound adapter on the same Alma chat path.

Env-gated. No token = honest simulator only. Never scrapes government sites.
Digest fires only when the flood tier actually changes (tier_history / app_settings).
"""
from __future__ import annotations

import os
import time
from typing import Any

import httpx

from services import alma_agent, session_store


def bot_token() -> str:
    return (os.getenv("TELEGRAM_BOT_TOKEN") or "").strip()


def webhook_secret() -> str:
    return (os.getenv("TELEGRAM_WEBHOOK_SECRET") or "").strip()


def status() -> dict[str, Any]:
    token = bot_token()
    last = session_store.get_app_setting("telegram_digest_tier") or {}
    return {
        "ok": True,
        "configured": bool(token),
        "mode": "live" if token else "simulator",
        "honesty": (
            "Live Telegram bot — inbound messages use the same Alma handler as web Ask."
            if token
            else "No TELEGRAM_BOT_TOKEN. Use the /phone Telegram tab simulator — same Alma path, no live bot."
        ),
        "last_digest": last,
        "not_a_scrape": True,
    }


def _mode_for(text: str) -> str:
    lower = (text or "").lower()
    if any(
        w in lower
        for w in (
            "prepare",
            "readiness",
            "farmer",
            "after",
            "recover",
            "what should i do",
            "where do i get help",
            "where to get help",
            "kalro",
            "ndma",
            "nini nifanye",
            "msaada",
        )
    ):
        return "readiness"
    if any(w in lower for w in ("explain", "dashboard", "desk")):
        return "explain"
    return "phone"


def handle_inbound(
    text: str,
    *,
    chat_id: str | None = None,
    lang: str | None = None,
    send: bool | None = None,
) -> dict[str, Any]:
    message = (text or "").strip()
    if not message:
        message = "Hello Alma, what should I prepare this week?"
    mode = _mode_for(message)
    result = alma_agent.chat(message, lang=lang, include_audio=False, mode=mode)
    reply = str(result.get("reply") or "")
    token = bot_token()
    should_send = bool(token) if send is None else bool(send) and bool(token)
    delivered: dict[str, Any] = {"mode": "simulator", "sent": False}
    if should_send and chat_id:
        delivered = send_message(str(chat_id), reply)
    session_store.log_action(
        None,
        None,
        "telegram_inbound",
        {
            "chat_id": chat_id,
            "text": message[:400],
            "reply": reply[:400],
            "source": result.get("source"),
            "mode": mode,
            "delivered": delivered.get("mode"),
        },
    )
    return {
        "ok": True,
        "chat_id": chat_id,
        "message": message,
        "reply": reply,
        "alma": result,
        "delivered": delivered,
        "configured": bool(token),
    }


def send_message(chat_id: str, text: str) -> dict[str, Any]:
    token = bot_token()
    if not token:
        return {"mode": "simulator", "sent": False, "note": "TELEGRAM_BOT_TOKEN unset"}
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    try:
        with httpx.Client(timeout=12.0) as client:
            res = client.post(url, json={"chat_id": chat_id, "text": text[:3900]})
        body: Any
        try:
            body = res.json()
        except Exception:
            body = {"raw": (res.text or "")[:300]}
        return {
            "mode": "live" if res.status_code < 400 else "error",
            "sent": res.status_code < 400,
            "status": res.status_code,
            "body": body,
        }
    except httpx.HTTPError as exc:
        return {"mode": "error", "sent": False, "error": str(exc)}


def maybe_digest(risk: dict[str, Any]) -> dict[str, Any]:
    """Outbound bulletin only when the compound/rain tier actually changes."""
    tier = str(risk.get("tier") or "watch")
    compound = bool(risk.get("compound_active"))
    key = f"{tier}:{'1' if compound else '0'}"
    last = session_store.get_app_setting("telegram_digest_tier") or {}
    if last.get("key") == key:
        return {"ok": True, "sent": False, "reason": "tier_unchanged"}
    prompt = (
        f"Flood tier changed to {tier}"
        f"{' with rain+dam compound' if compound else ''}. "
        "Explain in one short digest what residents should do this week. "
        "Do not invent government spend."
    )
    chat_id = (os.getenv("TELEGRAM_DIGEST_CHAT_ID") or "").strip()
    token = bot_token()
    if token or chat_id:
        result = alma_agent.chat(prompt, lang="en", include_audio=False, mode="phone")
        reply = str(result.get("reply") or "")
        delivered = send_message(chat_id, reply) if chat_id else {
            "mode": "logged",
            "sent": False,
            "note": "No TELEGRAM_DIGEST_CHAT_ID — digest logged on the simulator ledger only.",
        }
    else:
        reply = (
            f"Tier is now {tier}"
            f"{' (rain+dam compound)' if compound else ''}. "
            "Not a static bulletin — this line only appears when the tier changes. "
            "No TELEGRAM_BOT_TOKEN, so this stays on the dispatch ledger."
        )
        delivered = {
            "mode": "logged",
            "sent": False,
            "note": "Token unset — digest recorded, not sent.",
        }
    session_store.set_app_setting(
        "telegram_digest_tier",
        {"key": key, "tier": tier, "compound": compound, "at": time.time()},
    )
    session_store.log_action(
        None,
        None,
        "telegram_digest",
        {
            "tier": tier,
            "compound": compound,
            "reply": reply[:400],
            "delivered": delivered.get("mode"),
            "triggeredBy": "tier_change",
        },
    )
    return {
        "ok": True,
        "sent": bool(delivered.get("sent")),
        "reason": "tier_changed",
        "tier": tier,
        "reply": reply,
        "delivered": delivered,
    }
