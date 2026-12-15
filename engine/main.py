"""
ALMA Engine — FastAPI gateway for risk, USSD, Voice, Simulator, Gemma.
Run from repo root:
  cd engine && python -m venv .venv && .venv/Scripts/activate && pip install -r requirements.txt
  uvicorn main:app --reload --port 8787
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv

# Root .env (AT / ElevenLabs / Featherless) then engine/.env (Gemma / coords)
_ROOT = Path(__file__).resolve().parent.parent
_ENGINE = Path(__file__).resolve().parent
load_dotenv(_ENGINE / ".env", override=True)
load_dotenv(_ROOT / ".env", override=True)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from routes import after_phase, dashboard, farmer, rieraa, simulator, telegram, twilio_webhook, ussd, voice
from services import session_store, telegram_bridge


@asynccontextmanager
async def lifespan(_app: FastAPI):
    session_store.init_db()
    telegram_bridge.start_runtime()
    try:
        yield
    finally:
        telegram_bridge.stop_runtime()


app = FastAPI(
    title="Rieraa Engine",
    description=(
        "Rieraa climate-resilience gateway: ALMA compound risk, "
        "ELMA shelters/policy seeds, Aetheris sandbox corroboration, "
        "USSD/Voice last-mile, Gemma as language only."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ussd.router)
app.include_router(voice.router)
app.include_router(simulator.router)
app.include_router(dashboard.router)
app.include_router(farmer.router)
app.include_router(after_phase.router)
app.include_router(rieraa.router)
app.include_router(telegram.router)
app.include_router(twilio_webhook.router)

_audio = Path(__file__).resolve().parent / "data" / "audio"
_audio.mkdir(parents=True, exist_ok=True)
app.mount("/media/audio", StaticFiles(directory=str(_audio)), name="audio")


@app.get("/health")
def health():
    return {"ok": True, "service": "alma-engine", "version": "0.1.0"}
