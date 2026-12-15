"""Telegram webhook + honest simulator — farmers and first responders."""
from __future__ import annotations

from fastapi import APIRouter, Header, Request
from pydantic import BaseModel, Field

from services import telegram_bridge

router = APIRouter(tags=["telegram"])


class TelegramSimIn(BaseModel):
    message: str = Field("", max_length=800)
    chat_id: str | None = None
    lang: str | None = None
    audience: str | None = None


@router.get("/api/telegram/status")
def telegram_status():
    return telegram_bridge.status()


@router.post("/api/telegram/simulate")
def telegram_simulate(body: TelegramSimIn):
    audience = body.audience if body.audience in ("farmer", "responder") else None
    return telegram_bridge.handle_inbound(
        body.message,
        chat_id=body.chat_id or "sim-web",
        lang=body.lang,
        send=False,
        audience=audience,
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
    return telegram_bridge.handle_update(payload, send=True)
