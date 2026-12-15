"""MsingiAI Sauti TTS — Kenyan/Swahili WAV for Alma + Africa's Talking <Play>.

Docs: https://platform.msingiai.com/docs/tts.md
API: POST https://api.msingiai.com/v1/audio/speech
Auth: Authorization: Bearer msk_...  (MSINGI_API_KEY, engine-side only)
"""
from __future__ import annotations

import hashlib
import os
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv

_ENGINE_DIR = Path(__file__).resolve().parent.parent
_ROOT_DIR = _ENGINE_DIR.parent
load_dotenv(_ENGINE_DIR / ".env")
load_dotenv(_ROOT_DIR / ".env", override=True)

AUDIO_DIR = _ENGINE_DIR / "data" / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

# Alma female default. Override with MSINGI_VOICE_ID (Sauti quickstart lists "male").
DEFAULT_VOICE = "female3"
MAX_CHARS = 2000


def _api_key() -> str:
    return (os.getenv("MSINGI_API_KEY") or "").strip().strip('"').strip("'")


def _api_base() -> str:
    return (os.getenv("MSINGI_BASE_URL") or "https://api.msingiai.com").rstrip("/")


def _voice_id() -> str:
    return (os.getenv("MSINGI_VOICE_ID") or DEFAULT_VOICE).strip() or DEFAULT_VOICE


def _engine_base() -> str:
    return (os.getenv("ALMA_ENGINE_URL") or "http://127.0.0.1:8787").rstrip("/")


def _public_base() -> str:
    return (os.getenv("PUBLIC_BASE_URL") or _engine_base()).rstrip("/")


def _headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {_api_key()}"}


def _safe_error_body(text: str) -> str:
    """Strip anything that looks like a key before logging or returning."""
    key = _api_key()
    body = (text or "")[:400]
    if key and key in body:
        body = body.replace(key, "[redacted]")
    if "msk_" in body:
        body = "msingi_error (body redacted)"
    return body


def desk_audio_url(audio: dict[str, Any]) -> str | None:
    if not audio.get("ok"):
        return None
    return audio.get("desk_url") or audio.get("url")


def configured() -> bool:
    return bool(_api_key())


def _wav_to_mp3(wav_path: Path) -> Path | None:
    """AT <Play> published spec is MP3. Convert when ffmpeg exists; never fake it."""
    import shutil
    import subprocess

    mp3 = wav_path.with_suffix(".mp3")
    if mp3.exists() and mp3.stat().st_size > 0:
        return mp3
    ff = shutil.which("ffmpeg")
    if not ff:
        return None
    try:
        subprocess.run(
            [
                ff,
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(wav_path),
                "-codec:a",
                "libmp3lame",
                "-q:a",
                "4",
                str(mp3),
            ],
            check=True,
            timeout=40,
            capture_output=True,
        )
        return mp3 if mp3.exists() and mp3.stat().st_size > 0 else None
    except Exception:
        return None


def health() -> dict[str, Any]:
    """Auth probe via GET /v1/voices — not a billed speech request."""
    key = _api_key()
    out: dict[str, Any] = {
        "configured": bool(key),
        "ok": False,
        "mode": "demo",
        "provider": "msingi",
        "voice_id": _voice_id(),
        "public_base_url": _public_base(),
        "engine_base_url": _engine_base(),
        "note": None,
        "voices": [],
    }
    if not key:
        out["note"] = "MSINGI_API_KEY missing — TTS falls through to ElevenLabs then <Say>"
        return out
    try:
        with httpx.Client(timeout=8.0) as client:
            res = client.get(f"{_api_base()}/v1/voices", headers=_headers())
        if res.status_code == 200:
            data = res.json() if res.content else {}
            voices = data.get("voices") or []
            ids = [str(v.get("id") or "") for v in voices if isinstance(v, dict)]
            out["ok"] = True
            out["mode"] = "live"
            out["voices"] = ids
            out["note"] = "Msingi Sauti ready — Kenyan/Swahili WAV for Alma and <Play>"
            return out
        out["mode"] = "error"
        out["status"] = res.status_code
        if res.status_code == 401:
            out["note"] = "Msingi key rejected — rotate MSINGI_API_KEY on the engine"
        elif res.status_code == 402:
            out["note"] = "Msingi workspace has no prepaid credit"
        elif res.status_code == 403:
            out["note"] = "Msingi key is not permitted for TTS"
        else:
            out["note"] = _safe_error_body(res.text) or f"Msingi HTTP {res.status_code}"
        return out
    except Exception as exc:
        out["mode"] = "error"
        out["note"] = str(exc)[:200]
        return out


def synthesize(text: str, *, voice_id: str | None = None) -> dict[str, Any]:
    """Generate WAV via Msingi. Same url/desk_url shape as ElevenLabs."""
    text = " ".join((text or "").split())
    if not text:
        return {"ok": False, "error": "empty_text", "provider": "msingi"}
    if len(text) > MAX_CHARS:
        text = text[: MAX_CHARS - 1].rstrip() + "."

    key = _api_key()
    if not key:
        return {
            "ok": False,
            "mode": "demo",
            "provider": "msingi",
            "note": "MSINGI_API_KEY missing",
        }

    vid = (voice_id or _voice_id()).strip() or DEFAULT_VOICE
    digest = hashlib.sha256(f"msingi:{vid}:{text}".encode("utf-8")).hexdigest()[:20]
    filename = f"alma_ms_{digest}.wav"
    path = AUDIO_DIR / filename

    if not path.exists():
        try:
            with httpx.Client(timeout=60.0) as client:
                res = client.post(
                    f"{_api_base()}/v1/audio/speech",
                    headers={**_headers(), "Content-Type": "application/json"},
                    json={"text": text, "voice_id": vid},
                )
            ctype = (res.headers.get("content-type") or "").split(";")[0].strip().lower()
            if res.status_code >= 400:
                note = _safe_error_body(res.text)
                if res.status_code == 402:
                    note = "Msingi prepaid credit exhausted"
                elif res.status_code == 403:
                    note = "Msingi key is not permitted for TTS"
                elif res.status_code == 401:
                    note = "Msingi key rejected"
                return {
                    "ok": False,
                    "mode": "error",
                    "provider": "msingi",
                    "status": res.status_code,
                    "note": note,
                }
            if ctype not in ("audio/wav", "audio/x-wav", "audio/wave") and not (
                res.content[:4] == b"RIFF"
            ):
                return {
                    "ok": False,
                    "mode": "error",
                    "provider": "msingi",
                    "note": "Msingi did not return WAV audio",
                }
            path.write_bytes(res.content)
        except Exception as exc:
            return {"ok": False, "mode": "error", "provider": "msingi", "error": str(exc)[:200]}

    mp3_path = _wav_to_mp3(path)
    play_name = mp3_path.name if mp3_path else filename
    at_fmt = "mp3" if mp3_path else "wav"
    at_note = (
        "Converted Msingi WAV to MP3 for Africa's Talking <Play> (AT's published Play spec is MP3)."
        if mp3_path
        else (
            "Africa's Talking <Play> docs specify MP3. ffmpeg is not on this host, "
            "so <Play> uses the cached WAV URL. Browser desk plays WAV. Live AT may reject WAV."
        )
    )
    public_url = f"{_public_base()}/media/audio/{play_name}"
    local_url = f"{_engine_base()}/media/audio/{filename}"
    return {
        "ok": True,
        "mode": "live",
        "provider": "msingi",
        "path": str(path),
        "url": public_url,
        "desk_url": local_url,
        "voice_id": vid,
        "format": "wav",
        "at_play_format": at_fmt,
        "at_play_note": at_note,
    }


def transcribe_bytes(
    audio: bytes,
    *,
    filename: str = "recording.wav",
) -> dict[str, Any]:
    """POST /v1/audio/transcriptions — Swahili ASR. Never logs the key."""
    key = _api_key()
    if not key:
        return {
            "ok": False,
            "text": "",
            "confidence": 0.0,
            "provider": "msingi",
            "error": "MSINGI_API_KEY not set",
            "low_confidence": True,
        }
    if not audio:
        return {
            "ok": False,
            "text": "",
            "confidence": 0.0,
            "provider": "msingi",
            "error": "empty_audio",
            "low_confidence": True,
        }
    try:
        with httpx.Client(timeout=120.0) as client:
            res = client.post(
                f"{_api_base()}/v1/audio/transcriptions",
                headers=_headers(),
                files={"file": (filename, audio, "application/octet-stream")},
            )
        if res.status_code >= 400:
            return {
                "ok": False,
                "text": "",
                "confidence": 0.0,
                "provider": "msingi",
                "error": _safe_error_body(res.text) or f"HTTP {res.status_code}",
                "low_confidence": True,
            }
        data = res.json() if res.content else {}
        text = str(data.get("text") or "").strip()
        speech = data.get("speech_detected")
        conf = 0.9 if text and speech is not False else (0.4 if text else 0.0)
        return {
            "ok": bool(text),
            "text": text,
            "confidence": conf,
            "provider": "msingi",
            "model": data.get("model") or "asr-general",
            "duration": data.get("duration"),
            "speech_detected": speech,
            "low_confidence": not bool(text) or speech is False,
        }
    except Exception as exc:
        return {
            "ok": False,
            "text": "",
            "confidence": 0.0,
            "provider": "msingi",
            "error": str(exc)[:200],
            "low_confidence": True,
        }
