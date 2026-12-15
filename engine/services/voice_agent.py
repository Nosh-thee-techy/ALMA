"""ALMA voice agent — short spoken briefings for desk + farmer helpline IVR."""
from __future__ import annotations

from typing import Any

from services.live_signals import get_live_signals
from services.playbook_loader import get_playbook_line, ward_props


def _live() -> dict[str, Any]:
    try:
        return get_live_signals()
    except Exception:
        return {}


def brief_script(
    *,
    ward_id: str | None = None,
    lang: str = "en",
    sector: str | None = None,
    audience: str = "farmer",
    include_audio: bool = True,
) -> dict[str, Any]:
    signals = _live()
    risk = signals.get("risk") or {}
    rain = signals.get("rain") or {}
    dam = signals.get("dam_alternative") or {}
    tier = str(risk.get("tier") or "watch")
    rain_mm = round(float(rain.get("rain_24h_mm") or risk.get("rain_mm") or 0), 1)
    release = round(float(dam.get("estimated_release_m3s") or risk.get("dam_discharge_m3s") or 0), 0)
    props = ward_props(ward_id) if ward_id else None
    place = (props or {}).get("name") or ward_id or "the basin"
    sec = sector or (props or {}).get("sector_default") or "pastoralist"
    play = get_playbook_line(sec, tier, lang if lang in ("en", "sw", "trk", "orm", "am") else "en")
    for_organizer = str(audience or "").lower() in ("organizer", "officer", "desk", "ngo")

    why = ""
    try:
        from services import climatic_impact as ci

        state = signals.get("climatic_state") or "flood_rain"
        why = ci.sms_why_clause(str(state), "crops").replace("Reason: ", "")
        if len(why) > 80:
            why = why[:77].rstrip() + "."
    except Exception:
        why = ""

    farmer_card = None
    if not for_organizer:
        try:
            from services.prep_help import card_from_live

            farmer_card = card_from_live(
                ward_id=ward_id, community=place, role=sec, lang=lang
            )
        except Exception:
            farmer_card = None
    if farmer_card and farmer_card.get("voice_line"):
        text = str(farmer_card["voice_line"])
    elif lang == "sw":
        if for_organizer:
            text = (
                f"Habari, mimi ni Alma, wakala wa Early Action. "
                f"Muhtasari wa {place}: hatari {tier}. "
                f"Mvua juu {rain_mm} millimita kwa saa 24. "
                f"Shinikizo la bwawa karibu {release:.0f} mita za ujazo kwa sekunde. "
                + (f"Sababu: {why}. " if why else "")
                + f"Hatua ya sasa: {play}"
            )
        else:
            text = (
                f"Habari, mimi ni Alma. {place}. Hali ya mafuriko {tier}. "
                + (f"Sababu: {why}. " if why else "")
                + f"Hatua: {play}"
            )
    else:
        if for_organizer:
            text = (
                f"Hello, I'm Alma, your Early Action voice agent. "
                f"Officer brief for {place}: flood level {tier}. "
                f"Upstream rain {rain_mm} millimeters in 24 hours. "
                f"Estimated dam pressure {release:.0f} cubic meters per second. "
                + (f"Why it matters: {why}. " if why else "")
                + f"What to do now: {play}"
            )
        else:
            text = (
                f"Hello, I'm Alma. {place}. Flood level {tier}. "
                f"Upstream rain {rain_mm} millimeters in 24 hours. "
                f"Estimated dam pressure {release:.0f} cubic meters per second. "
                + (f"Why it matters: {why}. " if why else "")
                + f"What to do now: {play}"
            )

    # Keep phone TTS short
    text = " ".join(text.split())
    if len(text) > 360:
        text = text[:357].rstrip() + "."

    if include_audio:
        from services import tts

        audio = tts.synthesize(text)
    else:
        audio = {
            "ok": False,
            "mode": "text_only",
            "note": "Audio skipped for fast desk brief — tap Ask Alma to hear voice",
        }

    from services import tts as tts_mod

    return {
        "ok": True,
        "agent": "Alma",
        "audience": "organizer" if for_organizer else "farmer",
        "ward_id": ward_id,
        "place": place,
        "tier": tier,
        "lang": lang,
        "sector": sec,
        "text": text,
        "rain_mm": rain_mm,
        "release_m3s": release,
        "audio_url": tts_mod.desk_audio_url(audio),
        "tts_mode": audio.get("mode") or ("demo" if not audio.get("ok") else "live"),
        "tts_provider": audio.get("provider") or "none",
        "tts_note": audio.get("note") or audio.get("error"),
        "prep_help": farmer_card,
    }


def helpline_menu_script(lang: str = "sw") -> str:
    if lang == "en":
        return (
            "Hello, I'm Alma from ALMA Early Action. "
            "Press 1 for live flood risk. "
            "Press 2 for what to do now. "
            "Press 3 to leave a river report. "
            "Press 6 for after-event readiness. "
            "Press 5 to talk to me freely. "
            "Press 4 to hear this menu again."
        )
    return (
        "Habari, mimi ni Alma kutoka ALMA Early Action. "
        "Bonyeza 1 kwa hatari ya mafuriko. "
        "Bonyeza 2 kwa hatua za sasa. "
        "Bonyeza 3 kuripoti kiwango cha maji. "
        "Bonyeza 6 kwa hatua baada ya tukio. "
        "Bonyeza 5 kuzungumza nami. "
        "Bonyeza 4 kusikia menyu tena."
    )
