"""TTS facade: Msingi (primary) → ElevenLabs → Africa's Talking <Say>.

Honesty: callers must surface `provider` + `mode` (live vs demo). Never log keys.
"""
from __future__ import annotations

from typing import Any

from services import elevenlabs_tts, msingi_tts


def synthesize(text: str, *, voice_id: str | None = None) -> dict[str, Any]:
    """Speak `text`. Prefer Msingi when MSINGI_API_KEY is set."""
    if msingi_tts.configured():
        audio = msingi_tts.synthesize(text, voice_id=voice_id)
        if audio.get("ok"):
            return audio
        fallback = elevenlabs_tts.synthesize(text)
        if fallback.get("ok"):
            fallback["fallback_from"] = "msingi"
            fallback["provider"] = fallback.get("provider") or "elevenlabs"
            fallback["tts_note"] = audio.get("note") or audio.get("error")
            return fallback
        return {
            "ok": False,
            "mode": "demo",
            "provider": "say",
            "note": (
                audio.get("note")
                or "Msingi and ElevenLabs unavailable — Voice uses Africa's Talking <Say>"
            ),
        }

    audio = elevenlabs_tts.synthesize(text)
    if audio.get("ok"):
        audio["provider"] = audio.get("provider") or "elevenlabs"
        return audio
    return {
        "ok": False,
        "mode": audio.get("mode") or "demo",
        "provider": "say",
        "note": audio.get("note")
        or "No TTS key succeeded — Voice uses Africa's Talking <Say>",
    }


def desk_audio_url(audio: dict[str, Any]) -> str | None:
    if not audio.get("ok"):
        return None
    return audio.get("desk_url") or audio.get("url")


def health() -> dict[str, Any]:
    ms = msingi_tts.health()
    el = elevenlabs_tts.health()
    if ms.get("ok"):
        primary = "msingi"
        voice_ready = True
        note = ms.get("note")
    elif el.get("ok"):
        primary = "elevenlabs"
        voice_ready = True
        note = el.get("note")
    else:
        primary = "say"
        voice_ready = False
        note = "No live TTS — Africa's Talking <Say> / on-screen text"
    return {
        "ok": True,
        "primary": primary,
        "voice_ready": voice_ready,
        "note": note,
        "msingi": ms,
        "elevenlabs": el,
        "honesty": (
            "Live means a billed Msingi WAV or ElevenLabs MP3 is served. "
            "Demo means Africa's Talking <Say> / on-screen text — not a Kenyan neural voice. "
            "AT <Play> published spec is MP3; Msingi returns WAV (transcoded when ffmpeg exists)."
        ),
        "at_play": (
            "Africa's Talking Voice <Play> documents MP3. Msingi returns WAV. "
            "The engine transcodes to MP3 for <Play> when ffmpeg is installed; otherwise it "
            "plays the WAV URL and live AT may reject it. The browser desk plays WAV."
        ),
    }
