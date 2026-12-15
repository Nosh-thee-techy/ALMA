"""Telegram last-mile: farmers (Readiness) and first responders (desk).

Env-gated. No token = honest /phone simulator. Never scrapes government sites.
SOS stays ungated. Digest / SOS fan-out only to subscribed responder chats.
"""
from __future__ import annotations

import logging
import os
import threading
import time
from typing import Any

import httpx

from services import alma_agent, session_store

log = logging.getLogger("telegram_bridge")

CHATS_KEY = "telegram_chats"

BTN_FARMER = "Farmer"
BTN_RESPONDER = "First responder"
BTN_PREP = "Prep this week"
BTN_HELP = "Where to get help"
BTN_RISK = "Flood risk"
BTN_SOS = "SOS"
BTN_NOW = "Situation now"
BTN_QUEUE = "SOS queue"
BTN_SHELTERS = "Shelters"
BTN_WATCH = "Watch alerts"

FARMER_KB = [
    [{"text": BTN_PREP}, {"text": BTN_HELP}],
    [{"text": BTN_RISK}, {"text": BTN_SOS}],
]
RESPONDER_KB = [
    [{"text": BTN_NOW}, {"text": BTN_QUEUE}],
    [{"text": BTN_SHELTERS}, {"text": BTN_WATCH}],
]
START_KB = [[{"text": BTN_FARMER}, {"text": BTN_RESPONDER}]]

_poller_stop = threading.Event()
_poller_thread: threading.Thread | None = None
_runtime_lock = threading.Lock()
_bot_meta: dict[str, Any] = {}


def bot_token() -> str:
    return (os.getenv("TELEGRAM_BOT_TOKEN") or "").strip()


def webhook_secret() -> str:
    return (os.getenv("TELEGRAM_WEBHOOK_SECRET") or "").strip()


def public_base() -> str:
    return (os.getenv("PUBLIC_BASE_URL") or "").strip().rstrip("/")


def status() -> dict[str, Any]:
    token = bot_token()
    last = session_store.get_app_setting("telegram_digest_tier") or {}
    chats = _all_chats()
    farmers = sum(1 for c in chats.values() if c.get("audience") == "farmer")
    desks = sum(1 for c in chats.values() if c.get("audience") == "responder")
    watching = sum(
        1
        for c in chats.values()
        if c.get("audience") == "responder" and c.get("subscribed")
    )
    username = str(_bot_meta.get("username") or "")
    return {
        "ok": True,
        "configured": bool(token),
        "mode": "live" if token else "simulator",
        "bot_username": username or None,
        "open_url": f"https://t.me/{username}" if username else None,
        "delivery": _bot_meta.get("delivery") or ("unset" if not token else "unknown"),
        "farmers": farmers,
        "responders": desks,
        "watching": watching,
        "honesty": (
            "Live Telegram bot — farmers get Readiness; first responders get the desk. "
            "Same Alma catalog as web / USSD. Not a certified interpreter. Not live IFMIS."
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
    if any(w in lower for w in ("explain", "dashboard", "desk", "queue", "shelter")):
        return "explain"
    return "phone"


def _all_chats() -> dict[str, dict[str, Any]]:
    blob = session_store.get_app_setting(CHATS_KEY) or {}
    chats = blob.get("chats")
    return dict(chats) if isinstance(chats, dict) else {}


def _chat(chat_id: str | None) -> dict[str, Any]:
    if not chat_id:
        return {}
    return dict(_all_chats().get(str(chat_id)) or {})


def _save_chat(chat_id: str, patch: dict[str, Any]) -> dict[str, Any]:
    chats = _all_chats()
    rec = dict(chats.get(str(chat_id)) or {})
    rec.update(patch)
    rec["updated_at"] = time.time()
    chats[str(chat_id)] = rec
    session_store.set_app_setting(CHATS_KEY, {"chats": chats})
    return rec


def _keyboard_for(audience: str | None) -> list[list[dict[str, str]]]:
    if audience == "farmer":
        return FARMER_KB
    if audience == "responder":
        return RESPONDER_KB
    return START_KB


def _norm(text: str) -> str:
    return " ".join((text or "").strip().lower().split())


def handle_update(payload: dict[str, Any], *, send: bool | None = True) -> dict[str, Any]:
    cq = payload.get("callback_query") or {}
    if cq:
        data = str(cq.get("data") or "")
        chat = ((cq.get("message") or {}).get("chat") or {})
        chat_id = str(chat.get("id") or "")
        cid = str(cq.get("id") or "")
        if cid:
            _api("answerCallbackQuery", {"callback_query_id": cid})
        if not data:
            return {"ok": True, "ignored": True}
        return handle_inbound(data, chat_id=chat_id or None, send=send)
    msg = payload.get("message") or payload.get("edited_message") or {}
    text = str(msg.get("text") or "")
    chat = msg.get("chat") or {}
    chat_id = str(chat.get("id") or "")
    if not text:
        return {"ok": True, "ignored": True}
    return handle_inbound(text, chat_id=chat_id or None, send=send)


def handle_inbound(
    text: str,
    *,
    chat_id: str | None = None,
    lang: str | None = None,
    send: bool | None = None,
    audience: str | None = None,
) -> dict[str, Any]:
    message = (text or "").strip()
    rec = _chat(chat_id)
    if audience in ("farmer", "responder") and chat_id:
        rec = _save_chat(chat_id, {"audience": audience})
    if not message:
        message = "Hello Alma, what should I prepare this week?"

    routed = _route(message, rec=rec, chat_id=chat_id, lang=lang)
    reply = str(routed.get("reply") or "")
    rec = _chat(chat_id) or rec
    kb = routed.get("keyboard")
    if kb is None:
        kb = _keyboard_for(rec.get("audience"))

    token = bot_token()
    should_send = bool(token) if send is None else bool(send) and bool(token)
    delivered: dict[str, Any] = {"mode": "simulator", "sent": False}
    if should_send and chat_id:
        delivered = send_message(str(chat_id), reply, keyboard=kb)

    session_store.log_action(
        None,
        rec.get("ward_id"),
        "telegram_inbound",
        {
            "chat_id": chat_id,
            "text": message[:400],
            "reply": reply[:400],
            "source": (routed.get("alma") or {}).get("source") or routed.get("kind"),
            "mode": routed.get("mode"),
            "audience": rec.get("audience"),
            "delivered": delivered.get("mode"),
        },
    )
    return {
        "ok": True,
        "chat_id": chat_id,
        "message": message,
        "reply": reply,
        "alma": routed.get("alma") or {},
        "audience": rec.get("audience"),
        "kind": routed.get("kind"),
        "delivered": delivered,
        "configured": bool(token),
    }


def _route(
    message: str,
    *,
    rec: dict[str, Any],
    chat_id: str | None,
    lang: str | None,
) -> dict[str, Any]:
    raw = message.strip()
    lower = _norm(raw)
    cmd, arg = _split_command(raw)
    audience = rec.get("audience")

    if cmd in ("start", "whoami") or lower in ("hi", "hello", "habari", "start"):
        if cmd == "whoami" and audience:
            return _who(rec)
        return _start_card()

    if cmd in ("farmer",) or lower in (_norm(BTN_FARMER), "i am a farmer", "farmer"):
        return _become(chat_id, "farmer")

    if cmd in ("desk", "responder", "county") or lower in (
        _norm(BTN_RESPONDER),
        "first responder",
        "first-line responder",
        "i am a responder",
        "desk",
    ):
        return _become(chat_id, "responder")

    if cmd == "ward" and arg:
        ward = arg.strip().lower().replace(" ", "_")
        if chat_id:
            rec = _save_chat(chat_id, {"ward_id": ward, "community": arg.strip()})
        return {
            "kind": "ward",
            "mode": "readiness" if audience == "farmer" else "explain",
            "reply": (
                f"Ward set to {arg.strip()}. Farmer tips and shelters now use this place. "
                "I will not invent a GPS pin."
            ),
            "keyboard": _keyboard_for(rec.get("audience")),
        }

    if cmd == "watch" or lower == _norm(BTN_WATCH):
        return _watch(chat_id, True)
    if cmd == "unwatch":
        return _watch(chat_id, False)

    if cmd == "sos" or lower == "sos" or lower.startswith("sos ") or lower == _norm(BTN_SOS):
        detail = arg if cmd == "sos" else (raw[3:].strip() if lower.startswith("sos") else "")
        return _sos(chat_id, rec, detail=detail, lang=lang)

    farmer_btn = lower in (_norm(BTN_PREP), _norm(BTN_HELP), _norm(BTN_RISK))
    if audience != "responder" and (cmd in ("prep", "risk") or farmer_btn):
        if cmd == "prep" or lower == _norm(BTN_PREP):
            return _farmer_ask("What should I do this week as a farmer?", rec, lang)
        if lower == _norm(BTN_HELP):
            return _farmer_ask("Where do I get help?", rec, lang)
        if cmd == "risk" or lower == _norm(BTN_RISK):
            return _farmer_ask("What is the flood risk this week for a farmer?", rec, lang)

    if audience == "farmer" and cmd == "help":
        return _farmer_ask("Where do I get help?", rec, lang)

    desk_btn = lower in (_norm(BTN_NOW), _norm(BTN_QUEUE), _norm(BTN_SHELTERS))
    if audience != "farmer" and (cmd in ("now", "queue", "sosqueue", "shelters", "shelter") or desk_btn):
        if cmd in ("now",) or lower == _norm(BTN_NOW):
            return _responder_now(rec, lang)
        if cmd in ("queue", "sosqueue") or lower == _norm(BTN_QUEUE):
            return _responder_queue()
        if cmd in ("shelters", "shelter") or lower == _norm(BTN_SHELTERS):
            return _responder_shelters(rec)

    if cmd == "help" or lower in ("help",):
        return _help_card(audience)

    if not audience:
        # Unpicked chat still answers catalog / desk questions so Ask + tests keep working.
        mode = _mode_for(raw)
        role = "farmer" if mode == "readiness" else "county"
        return _alma(raw, rec, lang, mode=mode, role=role)

    if audience == "farmer":
        return _farmer_ask(raw, rec, lang)
    return _alma(raw, rec, lang, mode="explain", role="county")


def _split_command(text: str) -> tuple[str | None, str]:
    raw = (text or "").strip()
    if not raw.startswith("/"):
        return None, ""
    first, _, rest = raw[1:].partition(" ")
    cmd = first.split("@", 1)[0].lower()
    return cmd, rest.strip()


def _start_card() -> dict[str, Any]:
    return {
        "kind": "start",
        "mode": "phone",
        "keyboard": START_KB,
        "reply": (
            "I'm Alma on Rieraa. This chat is a last-mile channel, not the marketing site.\n\n"
            "Who is this chat for?\n"
            "• Farmer — this week's actions, where to get help, flood risk, SOS.\n"
            "• First responder — situation now, SOS queue, shelters, watch alerts.\n\n"
            "SOS never needs an account. Tap a button or send /farmer or /desk.\n"
            "Captions stay English. I do not invent government spend or live dam SCADA."
        ),
    }


def _help_card(audience: str | None) -> dict[str, Any]:
    if audience == "farmer":
        reply = (
            "Farmer Readiness on Telegram — same catalog as USSD *384*96428# option 7.\n"
            "/prep this week · /help where to get help · /risk · /sos\n"
            "/ward Juja to set a farm place. KALRO / Kiambu agriculture pointers are seeded, not a live API."
        )
    elif audience == "responder":
        reply = (
            "First-responder desk on Telegram.\n"
            "/now situation · /queue open SOS · /shelters · /watch alerts\n"
            "/sos still files an ungated emergency. Humans respond — Alma routes."
        )
    else:
        reply = "Send /farmer or /desk (First responder), then /help again."
    return {
        "kind": "help",
        "mode": "phone",
        "keyboard": _keyboard_for(audience),
        "reply": reply,
    }


def _who(rec: dict[str, Any]) -> dict[str, Any]:
    aud = rec.get("audience") or "unpicked"
    ward = rec.get("community") or rec.get("ward_id") or "Juja (default)"
    watch = "on" if rec.get("subscribed") else "off"
    return {
        "kind": "who",
        "mode": "phone",
        "keyboard": _keyboard_for(rec.get("audience")),
        "reply": f"This chat: {aud}. Place: {ward}. Alert watch: {watch}.",
    }


def _become(chat_id: str | None, audience: str) -> dict[str, Any]:
    rec: dict[str, Any] = {
        "audience": audience,
        "subscribed": audience == "responder",
    }
    if chat_id:
        rec = _save_chat(chat_id, rec)
    if audience == "farmer":
        reply = (
            "This chat is farmer Readiness — not the county desk.\n"
            "Prep this week, where to get help, flood risk, or SOS. "
            "Same catalog as the farmer dashboard and USSD *384*96428#.\n"
            "Ask in your own words. Unknown wording keeps the English caption — I will not invent a sign or a payout."
        )
    else:
        reply = (
            "This chat is the first-responder desk — not a farmer checklist.\n"
            "Situation now, SOS queue, shelters, watch alerts. "
            "You are subscribed to SOS and flood-tier changes on this chat.\n"
            "Alma routes. Humans respond. Send /unwatch to mute alerts."
        )
    return {
        "kind": "audience",
        "mode": "readiness" if audience == "farmer" else "explain",
        "keyboard": _keyboard_for(audience),
        "reply": reply,
        "alma": {"source": "telegram_audience", "audience": audience},
    }


def _watch(chat_id: str | None, on: bool) -> dict[str, Any]:
    rec = {"audience": "responder", "subscribed": on}
    if chat_id:
        rec = _save_chat(chat_id, rec)
    reply = (
        "Watch on — SOS and flood-tier changes land in this chat."
        if on
        else "Watch off. You can still ask /now and /queue."
    )
    return {
        "kind": "watch",
        "mode": "explain",
        "keyboard": RESPONDER_KB,
        "reply": reply,
    }


def _farmer_ask(prompt: str, rec: dict[str, Any], lang: str | None) -> dict[str, Any]:
    return _alma(
        prompt,
        rec,
        lang,
        mode="readiness",
        role="farmer",
        kind="farmer",
    )


def _alma(
    prompt: str,
    rec: dict[str, Any],
    lang: str | None,
    *,
    mode: str,
    role: str,
    kind: str | None = None,
) -> dict[str, Any]:
    result = alma_agent.chat(
        prompt,
        lang=lang,
        include_audio=False,
        mode=mode,
        ward_id=str(rec.get("ward_id") or "kalokol"),
        role=role,
        community=rec.get("community"),
    )
    return {
        "kind": kind or mode,
        "mode": mode,
        "alma": result,
        "reply": str(result.get("reply") or ""),
        "keyboard": _keyboard_for(rec.get("audience")),
    }


def _responder_now(rec: dict[str, Any], lang: str | None) -> dict[str, Any]:
    result = alma_agent.chat(
        "Explain the current situation on the desk.",
        lang=lang,
        include_audio=False,
        mode="explain",
        ward_id=str(rec.get("ward_id") or "kalokol"),
        role="county",
    )
    open_n = len(session_store.list_sos_queue(limit=20, include_resolved=False))
    extra = (
        f"\n\nOpen SOS on the desk: {open_n}. "
        "Tap SOS queue. Dam figures are estimates — no live Gibe III SCADA."
    )
    return {
        "kind": "desk_now",
        "mode": "explain",
        "alma": result,
        "reply": str(result.get("reply") or "") + extra,
        "keyboard": RESPONDER_KB,
    }


def _responder_queue() -> dict[str, Any]:
    rows = session_store.list_sos_queue(limit=8, include_resolved=False)
    if not rows:
        reply = (
            "No open SOS. Queue is quiet. Keep Watch on so the next one reaches this chat. "
            "Alma routes — humans respond."
        )
    else:
        lines = ["Open SOS (newest first). Alma routes — humans respond."]
        for row in rows:
            sid = row.get("id")
            phone = row.get("phone") or "?"
            community = row.get("community") or "unknown place"
            channel = row.get("channels") or row.get("channel") or "?"
            status = row.get("status") or "new"
            body = str(row.get("message_body") or "")[:80]
            lines.append(f"#{sid} {status} {community} via {channel}\n{phone} — {body}")
        reply = "\n\n".join(lines)
    return {
        "kind": "sos_queue",
        "mode": "explain",
        "reply": reply,
        "keyboard": RESPONDER_KB,
    }


def _responder_shelters(rec: dict[str, Any]) -> dict[str, Any]:
    from services import rieraa_catalog

    pick = rieraa_catalog.nearest_shelter(str(rec.get("ward_id") or "kalokol"))
    if not pick:
        reply = "No seeded shelter for this ward. Unknown — I will not invent a camp."
    else:
        honesty = pick.get("honesty") or "Seeded ELMA shelter list — not a live occupancy feed."
        reply = (
            f"Nearest seeded shelter: {pick.get('name') or pick.get('id')}. "
            f"Ward {pick.get('ward') or rec.get('ward_id')}. "
            f"Status {pick.get('status') or 'unknown'}. "
            f"{honesty}"
        )
    return {
        "kind": "shelters",
        "mode": "explain",
        "reply": reply,
        "keyboard": RESPONDER_KB,
    }


def _sos(
    chat_id: str | None,
    rec: dict[str, Any],
    *,
    detail: str,
    lang: str | None,
) -> dict[str, Any]:
    from services import sos_lifecycle

    phone = f"tg:{chat_id}" if chat_id else "tg:unknown"
    body = (detail or "SOS from Telegram").strip()
    out = sos_lifecycle.ingest_sos(
        phone,
        channel="TELEGRAM",
        message_body=body,
        lang=lang or "en",
        community=rec.get("community") or rec.get("ward_id") or "Kalokol",
        ward_id=str(rec.get("ward_id") or "kalokol"),
        send_confirm_sms=False,
    )
    confirm = str(out.get("confirm_message") or sos_lifecycle.confirm_message("en"))
    honesty = str(out.get("honesty") or "")
    reply = (
        f"{confirm}\n"
        "This did not need an account. Feature-phone SOS is still *384*96429#.\n"
        f"{honesty}"
    )
    return {
        "kind": "sos",
        "mode": "phone",
        "alma": {"source": "sos_ungated", "entry": (out.get("entry") or {}).get("id")},
        "reply": reply,
        "keyboard": _keyboard_for(rec.get("audience")),
    }


def notify_subscribed_responders(text: str) -> list[dict[str, Any]]:
    """Fan SOS / digest copy to responder chats that turned Watch on."""
    out: list[dict[str, Any]] = []
    if not bot_token():
        return [{"ok": False, "channel": "telegram", "note": "TELEGRAM_BOT_TOKEN unset"}]
    for cid, rec in _all_chats().items():
        if rec.get("audience") != "responder" or not rec.get("subscribed"):
            continue
        delivered = send_message(str(cid), text, keyboard=RESPONDER_KB)
        out.append(
            {
                "ok": bool(delivered.get("sent")),
                "channel": "telegram",
                "to": cid,
                "delivered": delivered,
            }
        )
    return out


def send_message(
    chat_id: str,
    text: str,
    *,
    keyboard: list[list[dict[str, str]]] | None = None,
) -> dict[str, Any]:
    token = bot_token()
    if not token:
        return {"mode": "simulator", "sent": False, "note": "TELEGRAM_BOT_TOKEN unset"}
    payload: dict[str, Any] = {"chat_id": chat_id, "text": (text or "")[:3900]}
    if keyboard:
        payload["reply_markup"] = {
            "keyboard": keyboard,
            "resize_keyboard": True,
        }
    return _api("sendMessage", payload)


def _api(method: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
    token = bot_token()
    if not token:
        return {"mode": "simulator", "sent": False, "ok": False}
    url = f"https://api.telegram.org/bot{token}/{method}"
    try:
        with httpx.Client(timeout=28.0) as client:
            res = client.post(url, json=payload or {})
        try:
            body: Any = res.json()
        except Exception:
            body = {"raw": (res.text or "")[:300]}
        ok = res.status_code < 400 and bool(
            body.get("ok") if isinstance(body, dict) else False
        )
        return {
            "mode": "live" if ok else "error",
            "sent": ok,
            "ok": ok,
            "status": res.status_code,
            "body": body,
        }
    except httpx.HTTPError as exc:
        return {"mode": "error", "sent": False, "ok": False, "error": str(exc)}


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
    else:
        result = {}
        reply = (
            f"Tier is now {tier}"
            f"{' (rain+dam compound)' if compound else ''}. "
            "Not a static bulletin — this line only appears when the tier changes. "
            "No TELEGRAM_BOT_TOKEN, so this stays on the dispatch ledger."
        )
    fanout: list[dict[str, Any]] = []
    if token:
        fanout.extend(notify_subscribed_responders(f"ALMA desk digest\n{reply}"))
        if chat_id:
            fanout.append(send_message(chat_id, reply))
    delivered = {
        "mode": "live" if any(x.get("sent") or x.get("ok") for x in fanout) else "logged",
        "sent": any(x.get("sent") or x.get("ok") for x in fanout),
        "targets": len(fanout),
    }
    if not token:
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
        "alma": result,
        "delivered": delivered,
    }


def refresh_bot_meta() -> dict[str, Any]:
    if not bot_token():
        _bot_meta.clear()
        return {}
    got = _api("getMe", {})
    user = ((got.get("body") or {}) if isinstance(got.get("body"), dict) else {}).get(
        "result"
    ) or {}
    if isinstance(user, dict) and user.get("username"):
        _bot_meta["username"] = user.get("username")
        _bot_meta["id"] = user.get("id")
        _bot_meta["name"] = user.get("first_name")
    return dict(_bot_meta)


def _set_commands() -> None:
    _api(
        "setMyCommands",
        {
            "commands": [
                {"command": "start", "description": "Pick farmer or first responder"},
                {"command": "farmer", "description": "Farmer Readiness — this week, help, SOS"},
                {"command": "desk", "description": "First responder desk — situation, SOS queue"},
                {"command": "prep", "description": "This week's farmer actions"},
                {"command": "help", "description": "Where to get help / desk commands"},
                {"command": "sos", "description": "Ungated emergency — no account"},
                {"command": "now", "description": "Responders: situation now"},
                {"command": "queue", "description": "Responders: open SOS"},
                {"command": "watch", "description": "Responders: subscribe to SOS + tier alerts"},
            ]
        },
    )


def start_runtime() -> dict[str, Any]:
    """Webhook if PUBLIC_BASE_URL is https; otherwise long-poll so the bot works locally."""
    with _runtime_lock:
        if not bot_token():
            _bot_meta["delivery"] = "simulator"
            return {"ok": True, "delivery": "simulator"}
        refresh_bot_meta()
        _set_commands()
        base = public_base()
        secret = webhook_secret()
        want_hook = (os.getenv("TELEGRAM_USE_WEBHOOK") or "").strip().lower() in (
            "1",
            "true",
            "yes",
        )
        if want_hook and base.startswith("https://"):
            hook_payload: dict[str, Any] = {
                "url": f"{base}/api/telegram/webhook",
                "allowed_updates": ["message", "edited_message", "callback_query"],
                "drop_pending_updates": False,
            }
            if secret:
                hook_payload["secret_token"] = secret
            hook = _api("setWebhook", hook_payload)
            if hook.get("ok"):
                _bot_meta["delivery"] = "webhook"
                log.info("telegram webhook set")
                return {"ok": True, "delivery": "webhook", "url": f"{base}/api/telegram/webhook"}
            log.warning("telegram webhook failed, falling back to poll")
        dropped = _api("deleteWebhook", {"drop_pending_updates": False})
        _start_poller_locked()
        _bot_meta["delivery"] = "polling"
        return {
            "ok": True,
            "delivery": "polling",
            "webhook_deleted": bool(dropped.get("ok")),
        }


def stop_runtime() -> None:
    _poller_stop.set()


def _start_poller_locked() -> None:
    global _poller_thread
    _poller_stop.clear()
    if _poller_thread and _poller_thread.is_alive():
        return
    _poller_thread = threading.Thread(
        target=_poll_loop, name="telegram-poller", daemon=True
    )
    _poller_thread.start()


def _poll_loop() -> None:
    offset = 0
    while not _poller_stop.is_set():
        token = bot_token()
        if not token:
            _poller_stop.wait(5)
            continue
        url = f"https://api.telegram.org/bot{token}/getUpdates"
        try:
            with httpx.Client(timeout=32.0) as client:
                res = client.post(
                    url,
                    json={
                        "offset": offset,
                        "timeout": 25,
                        "allowed_updates": ["message", "edited_message", "callback_query"],
                    },
                )
            body = res.json()
        except Exception as exc:
            log.warning("telegram poll error: %s", exc)
            _poller_stop.wait(3)
            continue
        if not body.get("ok"):
            _poller_stop.wait(3)
            continue
        for upd in body.get("result") or []:
            try:
                offset = int(upd.get("update_id") or 0) + 1
                handle_update(upd, send=True)
            except Exception:
                log.exception("telegram update failed")
