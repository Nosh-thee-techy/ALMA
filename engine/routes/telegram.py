"""Telegram webhook + honest simulator — same Alma chat handler as web Ask."""
from __future__ import annotations

from fastapi import APIRouter, Header, Request
from pydantic import BaseModel, Field

from services import telegram_bridge

router = APIRouter(tags=["telegram"])


class TelegramSimIn(BaseModel):
    message: str = Field("", max_length=800)
    chat_id: str | None = None
    lang: str | None = None


@router.get("/api/telegram/status")
def telegram_status():
    return telegram_bridge.status()


@router.post("/api/telegram/simulate")
def telegram_simulate(body: TelegramSimIn):
    return telegram_bridge.handle_inbound(
        body.message,
        chat_id=body.chat_id or "sim-web",
        lang=body.lang,
        send=False,
    )


@router.post("/api/telegram/webhook")
async def telegram_webhook(
    request: Request,
    x_telegram_bot_api_secret_token: str | None = Header(default=None),
):
    secret = telegram_bridge.webhook_secret()
    if secret and x_telegram_bot_api_secret_token != secret:
        return {"ok": False, "error": "bad_secret"}
    payload = await request.json()
    msg = payload.get("message") or payload.get("edited_message") or {}
    text = str(msg.get("text") or "")
    chat = msg.get("chat") or {}
    chat_id = str(chat.get("id") or "")
    if not text:
        return {"ok": True, "ignored": True}
    return telegram_bridge.handle_inbound(text, chat_id=chat_id or None)
