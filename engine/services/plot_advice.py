"""
One Juja plot: soil feel, rain already / rain coming, crops, one next move.

Honesty:
  - Soil moisture is Open-Meteo 0–7 cm at the Juja pin — not a lab sample or hoe.
  - Rain that already fell prefers JHub Conduit; rain coming is Open-Meteo forecast.
  - What else to plant is a Kiambu season table, not a yield or satellite crop model.
  - No Sentinel NDVI in this slice.
"""
from __future__ import annotations

import os
import time
from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

import httpx

from services.jhub_conduit import JUJA_LAT, JUJA_LON, juja_plot_weather

_TIMEOUT_S = float(os.getenv("ALMA_OPEN_METEO_TIMEOUT_S", "5.0"))
_CACHE_TTL_S = float(os.getenv("PLOT_FORECAST_CACHE_S", "300"))
_CACHE: dict[str, Any] = {"at": 0.0, "data": None}

# Open-Meteo volumetric water (m³/m³) at 0–7 cm. Bands for Juja nitisols — rules, not a probe.
SOIL_DRY = 0.16
SOIL_WET = 0.32

# Kiambu peri-urban: maize/sukuma/tomato/beans fit; paddy does not.
CROP_FIT: dict[str, dict[str, Any]] = {
    "maize": {
        "ok": True,
        "en": "Maize fits Juja in the long rains (Mar–May) and short rains (Oct–Dec). Hold seed if the soil is dry or waterlogged.",
        "sw": "Mahindi yanafaa Juja mvua ndefu (Machi–Mei) na fupi (Okt–Des). Usipande udongo ukiwa kavu au umelowa.",
    },
    "sukuma": {
        "ok": True,
        "en": "Sukuma / kale can sit through a dry spell if you mulch and keep a known irrigation turn.",
        "sw": "Sukuma inaweza kuvumilia kipindi kavu ukimulia na kushiriki zamu ya maji.",
    },
    "kale": {
        "ok": True,
        "en": "Kale likes the same beds as sukuma — mulch, don't let the drain silt.",
        "sw": "Kale ni kama sukuma — mulia, usiruhusu mfereji uzibe.",
    },
    "vegetables": {
        "ok": True,
        "en": "Mixed vegetables on Juja plots: keep the low-side drain open and lift crates off the wet edge.",
        "sw": "Mboga mchanganyiko Juja: fungua mfereji wa chini, inua kreti kutoka ukingo wa maji.",
    },
    "tomato": {
        "ok": True,
        "en": "Tomatoes need a drained bed and a stake. Don't plant into standing water.",
        "sw": "Nyanya zinahitaji kitanda kavu na kigingi. Usipande kwenye maji yaliyotuama.",
    },
    "tomatoes": {
        "ok": True,
        "en": "Tomatoes need a drained bed and a stake. Don't plant into standing water.",
        "sw": "Nyanya zinahitaji kitanda kavu na kigingi. Usipande kwenye maji yaliyotuama.",
    },
    "beans": {
        "ok": True,
        "en": "Beans after a rain once the hoe goes in easy — not while the bed smells sour.",
        "sw": "Maharagwe baada ya mvua jembe linapoingia rahisi — si kitanda kinachonuka.",
    },
    "rice": {
        "ok": False,
        "en": "Rice / paddy is a poor fit — Juja soils drain. Ask extension before you buy paddy seed.",
        "sw": "Mchele hauendi vizuri Juja — udongo unamwaga maji. Uliza extension kabla ya kununua mbegu.",
    },
}

ALSO_PLANT = ("sukuma", "beans", "tomato", "maize")

# Typical Juja / Kiambu season — not the farmer's planting date, not KALRO live.
# Stages: prep → plant → grow → flower → harvest. Months are 1–12.
LIFE_STAGES = ("prep", "plant", "grow", "flower", "harvest")
MONTH_SHORT_EN = ("J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D")
MONTH_NAME_EN = (
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
)
MONTH_NAME_SW = (
    "Januari",
    "Februari",
    "Machi",
    "Aprili",
    "Mei",
    "Juni",
    "Julai",
    "Agosti",
    "Septemba",
    "Oktoba",
    "Novemba",
    "Desemba",
)
STAGE_LABEL = {
    "prep": {"en": "Land prep", "sw": "Andaa shamba"},
    "plant": {"en": "Plant", "sw": "Panda"},
    "grow": {"en": "Grow", "sw": "Kua"},
    "flower": {"en": "Flower / fruit", "sw": "Ua / tunda"},
    "harvest": {"en": "Harvest", "sw": "Vuna"},
}

# Per-crop typical month → stage. Sukuma is year-round cut-and-come-again.
CROP_LIFE: dict[str, dict[str, Any]] = {
    "maize": {
        "days_en": "About 90–120 days from seed to cob.",
        "days_sw": "Siku 90–120 kutoka mbegu hadi kigunzi.",
        "by_month": {
            1: "harvest",
            2: "prep",
            3: "plant",
            4: "grow",
            5: "flower",
            6: "harvest",
            7: "harvest",
            8: "prep",
            9: "prep",
            10: "plant",
            11: "grow",
            12: "flower",
        },
        "plant_months": (3, 4, 10, 11),
        "harvest_months": (1, 6, 7),
        "water": {"prep": "low", "plant": "med", "grow": "high", "flower": "high", "harvest": "low"},
        "now_en": {
            "prep": "Typical maize now: clear the bed and hold seed until the hoe goes in easy.",
            "plant": "Typical maize now: plant with the rains, not into dry dust or standing water.",
            "grow": "Typical maize now: growing. Keep the drain open. Do not let water sit on the roots.",
            "flower": "Typical maize now: tasseling / cob. Thirsty stage — water only if the hoe says dry, not if the bed is wet.",
            "harvest": "Typical maize now: harvest window. Lift cobs off the wet edge. Do not leave grain on the ground.",
        },
        "now_sw": {
            "prep": "Mahindi sasa: andaa kitanda, shika mbegu mpaka jembe liingie rahisi.",
            "plant": "Mahindi sasa: panda na mvua, si vumbi kavu wala maji yaliyotuama.",
            "grow": "Mahindi sasa: yanakua. Fungua mfereji. Maji yasikae kwenye mizizi.",
            "flower": "Mahindi sasa: maua / kigunzi. Hatua ya kiu — mwagia tu jembe likisema kavu, si kitanda kilicholowa.",
            "harvest": "Mahindi sasa: wakati wa kuvuna. Inua mahindi kutoka ukingo wa maji.",
        },
    },
    "sukuma": {
        "days_en": "Cut-and-come-again. First cut about 6–8 weeks after transplant.",
        "days_sw": "Kata tena. Kata ya kwanza wiki 6–8 baada ya kupandikiza.",
        "by_month": {m: "grow" for m in range(1, 13)},
        "plant_months": (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
        "harvest_months": (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
        "water": {"prep": "med", "plant": "med", "grow": "high", "flower": "med", "harvest": "high"},
        "now_en": {
            "grow": "Typical sukuma now: keep cutting. Mulch. A known irrigation turn carries it through a dry week.",
        },
        "now_sw": {
            "grow": "Sukuma sasa: kata. Mulia. Zamu ya maji unayoijua inabeba wiki kavu.",
        },
    },
    "kale": {
        "days_en": "Same beds as sukuma. First cut about 6–8 weeks after transplant.",
        "days_sw": "Kama sukuma. Kata ya kwanza wiki 6–8 baada ya kupandikiza.",
        "by_month": {m: "grow" for m in range(1, 13)},
        "plant_months": (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
        "harvest_months": (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
        "water": {"prep": "med", "plant": "med", "grow": "high", "flower": "med", "harvest": "high"},
        "now_en": {
            "grow": "Typical kale now: keep cutting. Mulch. Share an irrigation turn in a dry week.",
        },
        "now_sw": {
            "grow": "Kale sasa: kata. Mulia. Shiriki zamu ya maji wiki kavu.",
        },
    },
    "vegetables": {
        "days_en": "Mixed beds. Leaf crops cut in weeks; fruit crops follow the rain windows.",
        "days_sw": "Vitanda mchanganyiko. Majani hukatwa kwa wiki; matunda yanafuata mvua.",
        "by_month": {m: "grow" for m in range(1, 13)},
        "plant_months": (3, 4, 9, 10, 11),
        "harvest_months": (1, 2, 5, 6, 7, 11, 12),
        "water": {"prep": "med", "plant": "med", "grow": "high", "flower": "high", "harvest": "med"},
        "now_en": {
            "grow": "Typical mixed vegetables now: mulch, keep the low-side drain open, lift crates off the wet edge.",
        },
        "now_sw": {
            "grow": "Mboga sasa: mulia, fungua mfereji wa chini, inua kreti kutoka ukingo wa maji.",
        },
    },
    "tomato": {
        "days_en": "About 70–90 days from transplant to ripe fruit.",
        "days_sw": "Siku 70–90 kutoka kupandikiza hadi tunda mbivu.",
        "by_month": {
            1: "harvest",
            2: "prep",
            3: "plant",
            4: "grow",
            5: "flower",
            6: "harvest",
            7: "harvest",
            8: "prep",
            9: "prep",
            10: "plant",
            11: "grow",
            12: "flower",
        },
        "plant_months": (3, 4, 10, 11),
        "harvest_months": (1, 6, 7, 12),
        "water": {"prep": "low", "plant": "med", "grow": "high", "flower": "high", "harvest": "med"},
        "now_en": {
            "prep": "Typical tomato now: stake and drain the bed before you transplant.",
            "plant": "Typical tomato now: transplant onto a drained, staked bed — not standing water.",
            "grow": "Typical tomato now: growing. Water the soil, not the leaves. Keep the drain open.",
            "flower": "Typical tomato now: flowering / fruit set. Do not let the bed dry out, and do not flood.",
            "harvest": "Typical tomato now: pick ripe fruit. Lift crates off the wet edge.",
        },
        "now_sw": {
            "prep": "Nyanya sasa: weka vigingi na kauka kitanda kabla ya kupandikiza.",
            "plant": "Nyanya sasa: pandikiza kitanda kavu na kigingi — si maji yaliyotuama.",
            "grow": "Nyanya sasa: zinakua. Mwagia udongo, si majani. Fungua mfereji.",
            "flower": "Nyanya sasa: maua / tunda. Usikaushe kitanda, wala usifurike.",
            "harvest": "Nyanya sasa: chuma mbivu. Inua kreti kutoka ukingo wa maji.",
        },
    },
    "tomatoes": {},  # filled below
    "beans": {
        "days_en": "About 60–90 days from seed to dry bean.",
        "days_sw": "Siku 60–90 kutoka mbegu hadi maharagwe makavu.",
        "by_month": {
            1: "harvest",
            2: "prep",
            3: "plant",
            4: "grow",
            5: "flower",
            6: "harvest",
            7: "prep",
            8: "prep",
            9: "prep",
            10: "plant",
            11: "grow",
            12: "flower",
        },
        "plant_months": (3, 4, 10, 11),
        "harvest_months": (1, 6, 12),
        "water": {"prep": "low", "plant": "med", "grow": "med", "flower": "high", "harvest": "low"},
        "now_en": {
            "prep": "Typical beans now: wait. Plant when the hoe goes in easy after rain.",
            "plant": "Typical beans now: plant after a rain, not while the bed smells sour.",
            "grow": "Typical beans now: growing. Do not flood. A light irrigation turn if the soil is dry.",
            "flower": "Typical beans now: flowering / pods. This is the thirsty week if the soil is dry.",
            "harvest": "Typical beans now: harvest dry pods. Keep them off the wet ground.",
        },
        "now_sw": {
            "prep": "Maharagwe sasa: subiri. Panda jembe linapoingia rahisi baada ya mvua.",
            "plant": "Maharagwe sasa: panda baada ya mvua, si kitanda kinachonuka.",
            "grow": "Maharagwe sasa: yanakua. Usifurike. Zamu fupi udongo ukiwa kavu.",
            "flower": "Maharagwe sasa: maua / maganda. Wiki hii yanahitaji maji udongo ukiwa kavu.",
            "harvest": "Maharagwe sasa: vuna maganda makavu. Yasiwe ardhini yenye maji.",
        },
    },
}
CROP_LIFE["tomatoes"] = CROP_LIFE["tomato"]


def _lang(lang: str) -> str:
    return "sw" if (lang or "").startswith("sw") else "en"


def _month() -> int:
    try:
        return datetime.now(ZoneInfo("Africa/Nairobi")).month
    except Exception:
        return datetime.now().month


def soil_feel_from_m3(value: float | None) -> str:
    if value is None:
        return "unknown"
    if value < SOIL_DRY:
        return "dry"
    if value > SOIL_WET:
        return "too_wet"
    return "just_right"


def soil_feel_from_rain(rain_7d_mm: float) -> str:
    if rain_7d_mm < 15:
        return "dry"
    if rain_7d_mm >= 50:
        return "too_wet"
    return "just_right"


def fetch_plot_forecast(*, force: bool = False) -> dict[str, Any]:
    """Open-Meteo soil + next days of rain at the Juja pin."""
    now = time.time()
    cached = _CACHE.get("data")
    if not force and cached and now - float(_CACHE.get("at") or 0) < _CACHE_TTL_S:
        return cached
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={JUJA_LAT}&longitude={JUJA_LON}"
        "&daily=precipitation_sum"
        "&hourly=soil_moisture_0_to_7cm"
        "&past_days=1"
        "&forecast_days=7"
        "&timezone=Africa%2FNairobi"
    )
    try:
        with httpx.Client(timeout=_TIMEOUT_S) as client:
            res = client.get(url)
            res.raise_for_status()
            payload = res.json()
        daily = payload.get("daily") or {}
        precip = [float(v or 0) for v in (daily.get("precipitation_sum") or [])]
        dates = [str(d) for d in (daily.get("time") or [])]
        # past_days=1 + today + 7 forecast → index 0 yesterday, 1 today, 2+ forward
        if len(precip) >= 3:
            next48 = round(sum(precip[2:4]), 1)
            next7 = round(sum(precip[2:9]), 1)
        elif len(precip) >= 2:
            next48 = round(float(precip[-1]), 1)
            next7 = round(sum(precip), 1)
        else:
            next48 = 0.0
            next7 = 0.0
        hourly = payload.get("hourly") or {}
        series = [float(v) for v in (hourly.get("soil_moisture_0_to_7cm") or []) if v is not None]
        soil_m3 = round(series[-1], 3) if series else None
        out = {
            "ok": True,
            "source": "open_meteo_juja",
            "rain_next48_mm": next48,
            "rain_next7_mm": next7,
            "soil_m3": soil_m3,
            "soil_feel": soil_feel_from_m3(soil_m3),
            "dates": dates,
            "daily_mm": [round(v, 2) for v in precip],
        }
        _CACHE["at"] = now
        _CACHE["data"] = out
        return out
    except Exception as exc:
        failed = {
            "ok": False,
            "source": "open_meteo_juja",
            "error": str(exc),
            "rain_next48_mm": 0.0,
            "rain_next7_mm": 0.0,
            "soil_m3": None,
            "soil_feel": "unknown",
        }
        _CACHE["at"] = now
        _CACHE["data"] = failed
        return failed


def _crop_key(name: str) -> str:
    return str(name or "").strip().lower()


def _crop_line(name: str, lang: str) -> dict[str, Any]:
    key = _crop_key(name)
    pack = CROP_FIT.get(key) or CROP_FIT.get("vegetables")
    use = _lang(lang)
    return {
        "name": name,
        "ok": bool(pack.get("ok")) if pack else True,
        "line": str((pack or {}).get(use) or (pack or {}).get("en") or ""),
    }


def _also_plant(have: list[str], lang: str) -> list[dict[str, Any]]:
    have_keys = {_crop_key(n) for n in have}
    month = _month()
    out: list[dict[str, Any]] = []
    for name in ALSO_PLANT:
        if name in have_keys or (name == "sukuma" and "kale" in have_keys):
            continue
        # Short rains Oct–Dec; long rains Mar–May. Dry months: suggest sukuma/beans over new maize.
        if name == "maize" and month not in (3, 4, 5, 10, 11, 12):
            continue
        out.append(_crop_line(name, lang))
        if len(out) >= 3:
            break
    rice = _crop_line("rice", lang)
    out.append(rice)
    return out


def _life_pack(name: str) -> dict[str, Any] | None:
    return CROP_LIFE.get(_crop_key(name))


def _crop_life(name: str, lang: str, month: int | None = None) -> dict[str, Any]:
    """Typical Juja month → stage. Not the farmer's planting date."""
    sw = _lang(lang) == "sw"
    month = month or _month()
    pack = _life_pack(name)
    if not pack:
        return {
            "name": name,
            "ok": False,
            "stage": "unknown",
            "stageLabel": "Unknown" if not sw else "Haijulikani",
            "days": "",
            "nowLine": (
                "No Juja season table for this crop — ask ward extension before you buy seed."
                if not sw
                else "Hakuna kalenda ya Juja kwa zao hili — uliza extension kabla ya kununua mbegu."
            ),
            "months": [],
            "stages": [],
            "waterNeed": "low",
            "typical": True,
        }
    stage = str(pack["by_month"].get(month) or "grow")
    use = "sw" if sw else "en"
    now_map = pack.get("now_sw") if sw else pack.get("now_en")
    now_line = str((now_map or {}).get(stage) or (now_map or {}).get("grow") or "")
    plant = set(pack.get("plant_months") or ())
    harvest = set(pack.get("harvest_months") or ())
    months = []
    names = MONTH_NAME_SW if sw else MONTH_NAME_EN
    for i in range(1, 13):
        mark = "idle"
        if i in plant and i in harvest:
            mark = "both"
        elif i in plant:
            mark = "plant"
        elif i in harvest:
            mark = "harvest"
        elif pack["by_month"].get(i) == "grow":
            mark = "grow"
        months.append(
            {
                "month": i,
                "short": MONTH_SHORT_EN[i - 1],
                "name": names[i - 1],
                "mark": mark,
                "now": i == month,
            }
        )
    stages = []
    for sid in LIFE_STAGES:
        stages.append(
            {
                "id": sid,
                "label": STAGE_LABEL[sid][use],
                "now": sid == stage,
            }
        )
    return {
        "name": name,
        "ok": True,
        "stage": stage,
        "stageLabel": STAGE_LABEL[stage][use],
        "days": str(pack.get("days_sw") if sw else pack.get("days_en") or ""),
        "nowLine": now_line,
        "months": months,
        "stages": stages,
        "waterNeed": str((pack.get("water") or {}).get(stage) or "med"),
        "typical": True,
        "monthName": names[month - 1],
    }


def _irrigation(
    *,
    soil: str,
    rain48: float,
    lives: list[dict[str, Any]],
    lang: str,
) -> dict[str, Any]:
    """One plot water turn. Soil + rain + typical stage — not a pump timer."""
    sw = _lang(lang) == "sw"
    rain_soon = rain48 >= 8
    thirsty = any(c.get("waterNeed") == "high" for c in lives)
    if rain_soon and soil == "too_wet":
        action = "drain"
        title = "Open the drain — skip irrigation" if not sw else "Fungua mfereji — usimwagilie"
        when = (
            "Wait. Rain is coming onto wet soil. Flooding the bed now loses seed."
            if not sw
            else "Subiri. Mvua inakuja kwenye udongo uliolowa. Kumwagilia sasa kunapoteza mbegu."
        )
    elif rain_soon:
        action = "skip_rain"
        title = "Skip irrigation — rain is coming" if not sw else "Usisitishe maji — mvua inakuja"
        when = (
            f"About {rain48} mm in 48h (Open-Meteo). Mulch today. If the rain misses, take a morning turn after you hoe-check."
            if not sw
            else f"Takriban {rain48} mm katika masaa 48 (Open-Meteo). Mulia leo. Mvua ikikosa, chukua zamu asubuhi baada ya kujaribu jembe."
        )
    elif soil == "too_wet":
        action = "hold"
        title = "Hold water — soil is too wet" if not sw else "Shika maji — udongo umelowa"
        when = (
            "Open the drain. Irrigate only when the hoe goes in easy and the bed does not smell sour."
            if not sw
            else "Fungua mfereji. Mwagia tu jembe linapoingia rahisi na kitanda hakinuki."
        )
    elif soil == "dry" and thirsty:
        action = "irrigate"
        title = "Take a morning irrigation turn" if not sw else "Chukua zamu ya maji asubuhi"
        when = (
            "Soil is dry and a crop is in a thirsty stage. Water the soil, not the leaves. Do not flood. This is not a pump timer."
            if not sw
            else "Udongo ni kavu na zao linahitaji maji. Mwagia udongo, si majani. Usifurike. Hii si kipima maji."
        )
    elif soil == "dry":
        action = "irrigate"
        title = "Light irrigation turn — mulch first" if not sw else "Zamu fupi — mulia kwanza"
        when = (
            "Soil is dry. A known shared turn is enough. Mulch so the water stays. Confirm with a hoe."
            if not sw
            else "Udongo ni kavu. Zamu unayoijua inatosha. Mulia maji yakaee. Thibitisha kwa jembe."
        )
    else:
        action = "hold"
        title = "Hold irrigation — soil is just right" if not sw else "Shika maji — udongo uko sawa"
        when = (
            "Walk the drain. Water only if a flowering crop wilts at noon. Confirm with a hoe."
            if not sw
            else "Tembea mfereji. Mwagia tu zao la maua likinyauka adhuhuri. Thibitisha kwa jembe."
        )
    crop_turns = []
    for life in lives:
        need = life.get("waterNeed") or "med"
        if action in ("drain", "skip_rain", "hold") and need != "high":
            turn = "Skip this week" if not sw else "Ruka wiki hii"
        elif action == "irrigate" and need == "high":
            turn = "Morning turn — thirsty stage" if not sw else "Zamu asubuhi — inahitaji maji"
        elif action == "irrigate":
            turn = "Light turn if the hoe says dry" if not sw else "Zamu fupi jembe likisema kavu"
        else:
            turn = "Hold unless it wilts" if not sw else "Shika isipokuwa linanyauka"
        crop_turns.append(
            {
                "name": life.get("name"),
                "stage": life.get("stageLabel"),
                "need": need,
                "turn": turn,
            }
        )
    line = when
    if lives:
        bits = [f"{c.get('name')} — {c.get('turn')}" for c in crop_turns[:3]]
        line = f"{when} " + " ".join(bits)
    return {
        "action": action,
        "title": title,
        "line": line,
        "when": when,
        "crops": crop_turns,
        "honesty": (
            "A suggested turn from soil feel + forecast rain + a typical season stage. "
            "Not a pump schedule, not a probe in your bed."
            if not sw
            else (
                "Zamu kutoka unyevu wa udongo + utabiri wa mvua + hatua ya kawaida ya mwezi. "
                "Si ratiba ya pampu, si kipima kwenye kitanda chako."
            )
        ),
    }


def _calendar_honesty(lang: str) -> str:
    if _lang(lang) == "sw":
        return (
            "Kalenda ya msimu ya Kiambu / Juja. Si API hai ya KALRO. "
            "Hatua ni ya kawaida kwa mwezi huu — hatujui siku ulipanda isipokuwa umwambie Alma."
        )
    return (
        "Kiambu / Juja season table. Not a live KALRO calendar. "
        "Stages are typical for this month — we do not know your planting date unless you tell Alma."
    )


def _next_move(
    *,
    soil: str,
    rain48: float,
    crops: list[str],
    lang: str,
) -> str:
    sw = _lang(lang) == "sw"
    has_maize = any(_crop_key(c) in ("maize",) for c in crops)
    has_veg = any(_crop_key(c) in ("vegetables", "sukuma", "kale", "tomato", "tomatoes") for c in crops)
    rain_soon = rain48 >= 8
    if rain_soon and soil == "too_wet":
        if sw:
            return "Maji yako mengi na mvua inakuja. Fungua mfereji wa chini leo. Usipande mahindi mpaka jembe liingie rahisi."
        return "Soil is too wet and rain is coming. Open the low-side drain today. Don't plant maize until the hoe goes in easy."
    if rain_soon and soil == "dry":
        if sw:
            return "Udongo ni kavu; mvua inakuja. Mulia sukuma leo. Usipande mahindi mapya mpaka baada ya mvua na jaribio la jembe."
        return "Soil is dry and rain is coming. Mulch sukuma today. Don't put new maize in until after the rain, when the hoe goes in easy."
    if rain_soon:
        if sw:
            return "Mvua inakuja. Fungua mfereji, inua mbegu na mahindi yaliyovunwa kutoka upande wa chini."
        return "Rain is coming. Open the plot drain and lift seed and harvested maize off the wet side."
    if soil == "dry":
        if has_maize and sw:
            return "Udongo ni kavu. Usipande mahindi yanayohitaji maji. Mulia mboga na tumia zamu ya umwagiliaji unayoijua."
        if has_maize:
            return "Soil is dry. Don't plant thirsty maize. Mulch vegetables and use a known irrigation turn."
        if sw:
            return "Udongo ni kavu. Mulia vitanda na usipande mpaka jembe liingie rahisi."
        return "Soil is dry. Mulch the beds. Don't plant until the hoe goes in easy."
    if soil == "too_wet":
        if sw:
            return "Udongo umelowa. Subiri. Fungua mfereji. Panda tena tu kitanda kinaponuka kama udongo, si kama tope."
        return "Soil is too wet. Wait. Open the drain. Replant only when the bed smells like soil, not sour mud."
    if has_veg:
        if sw:
            return "Udongo uko sawa. Angalia mfereji usizibe. Nyanya na sukuma: inua kreti kutoka ukingo wa maji."
        return "Soil is just right. Keep the drain clear. Tomatoes and sukuma: lift crates off the wet edge."
    if sw:
        return "Udongo uko sawa. Tembea ukingo wa shamba na jembe — maji yasikae kwenye mizizi."
    return "Soil is just right. Walk the plot edge with a hoe so water does not sit on the roots."


def advise(
    *,
    crops: list[str] | None = None,
    lang: str = "en",
    community: str = "Juja",
    observed: dict[str, Any] | None = None,
    forecast: dict[str, Any] | None = None,
) -> dict[str, Any]:
    crops = [c for c in (crops or ["maize"]) if c]
    observed = observed if observed is not None else juja_plot_weather()
    forecast = forecast if forecast is not None else fetch_plot_forecast()
    rain24 = float((observed or {}).get("rain_24h_mm") or 0)
    rain7 = float((observed or {}).get("rain_7d_mm") or 0)
    rain48 = float((forecast or {}).get("rain_next48_mm") or 0)
    rain_next7 = float((forecast or {}).get("rain_next7_mm") or 0)
    soil_m3 = (forecast or {}).get("soil_m3")
    if soil_m3 is not None:
        feel = soil_feel_from_m3(float(soil_m3))
        soil_source = "open_meteo_soil"
    else:
        feel = soil_feel_from_rain(rain7)
        soil_source = "rain_7d_proxy"
    sw = _lang(lang) == "sw"
    feel_word = {
        "dry": "kavu" if sw else "dry",
        "just_right": "sawa" if sw else "just right",
        "too_wet": "umelowa" if sw else "too wet",
        "unknown": "haijulikani" if sw else "unknown",
    }.get(feel, feel)
    if soil_source == "open_meteo_soil":
        soil_line = (
            f"Udongo {feel_word} ({soil_m3} m³/m³, sentimita 0–7, Open-Meteo Juja). Si kipimo cha maabara — thibitisha kwa jembe."
            if sw
            else f"Soil is {feel_word} ({soil_m3} m³/m³ at 0–7 cm, Open-Meteo at Juja). Not a lab test — confirm with a hoe."
        )
    else:
        soil_line = (
            f"Udongo {feel_word} kutoka mvua ya wiki ({rain7} mm / siku 7). Open-Meteo ya unyevu haikujibu. Thibitisha kwa jembe."
            if sw
            else f"Soil looks {feel_word} from this week's rain ({rain7} mm / 7d). Soil probe did not answer. Confirm with a hoe."
        )
    rain_obs = str((observed or {}).get("source") or "none")
    if sw:
        rain_line = (
            f"Tayari: {rain24} mm / 24h, {rain7} mm / wiki ({'JHub' if rain_obs == 'jhub_conduit' else 'Open-Meteo'}). "
            f"Inakuja: {rain48} mm katika masaa 48, {rain_next7} mm katika siku 7 (Open-Meteo)."
        )
    else:
        rain_line = (
            f"Already fell: {rain24} mm / 24h, {rain7} mm / 7d "
            f"({'JHub Conduit' if rain_obs == 'jhub_conduit' else 'Open-Meteo at Juja'}). "
            f"Coming: {rain48} mm in 48h, {rain_next7} mm in 7d (Open-Meteo forecast)."
        )
    crop_cards = [_crop_line(c, lang) for c in crops]
    lives = [_crop_life(c, lang) for c in crops]
    for card, life in zip(crop_cards, lives):
        card["stage"] = life.get("stage")
        card["stageLabel"] = life.get("stageLabel")
        card["nowLine"] = life.get("nowLine")
        card["days"] = life.get("days")
        card["waterNeed"] = life.get("waterNeed")
        card["months"] = life.get("months")
        card["stages"] = life.get("stages")
        card["typical"] = True
    also = _also_plant(crops, lang)
    nxt = _next_move(soil=feel, rain48=rain48, crops=crops, lang=lang)
    irrigation = _irrigation(soil=feel, rain48=rain48, lives=lives, lang=lang)
    status_line = {
        "dry": "Udongo kavu — usipande bado" if sw else "Soil dry — hold seed",
        "too_wet": "Vitanda vimeowa — fungua mifereji" if sw else "Beds wet — keep drains open",
        "just_right": "Udongo sawa — angalia mfereji" if sw else "Soil ready — watch the drain",
        "unknown": "Hali ya shamba haijulikani" if sw else "Plot status unknown",
    }.get(feel, "Plot status unknown")
    if rain48 >= 15 and feel != "unknown":
        status_line = (
            "Mvua inakuja — fungua mfereji" if sw else "Rain coming — clear the drain"
        )
    honesty = (
        (
            "Unyevu wa udongo ni Open-Meteo, si sampuli. Mvua iliyonyesha inapendelea JHub. "
            "Inayokuja ni utabiri. Hii si ramani ya mavuno wala Sentinel. "
        )
        if sw
        else (
            "Soil moisture is Open-Meteo at the Juja pin, not a sample. Rain already fallen prefers JHub. "
            "Rain coming is a forecast. Not a yield model and not live Sentinel. "
        )
    ) + _calendar_honesty(lang)
    return {
        "ok": True,
        "community": community or "Juja",
        "soilFeel": feel,
        "soilM3": soil_m3,
        "soilLine": soil_line,
        "soilSource": soil_source,
        "rain24hMm": round(rain24, 1),
        "rain7dMm": round(rain7, 1),
        "rainNext48Mm": round(rain48, 1),
        "rainNext7Mm": round(rain_next7, 1),
        "rainSource": rain_obs,
        "rainLine": rain_line,
        "nextMove": nxt,
        "statusLine": status_line,
        "crops": crop_cards,
        "lifecycle": lives,
        "irrigation": irrigation,
        "calendarHonesty": _calendar_honesty(lang),
        "alsoPlant": also,
        "hoeHint": (
            "Jembe linapoingia rahisi na udongo haunuki, unaweza kupanda."
            if sw
            else "When the hoe goes in easy and the soil does not smell sour, you can plant."
        ),
        "honesty": honesty,
        "notYieldModel": True,
        "notSentinel": True,
        "notPumpTimer": True,
        "notPlantingDate": True,
    }


def answer_question(
    message: str,
    *,
    crops: list[str] | None = None,
    lang: str = "en",
    community: str = "Juja",
    plot: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Different questions get different replies. Never rewrite the farmer as 'what should I do this week'."""
    plot = plot or advise(crops=crops, lang=lang, community=community)
    lower = (message or "").strip().lower()
    sw = _lang(lang) == "sw"
    soil_q = any(w in lower for w in ("soil", "udongo", "hoe", "jembe", "wet", "dry", "kavu", "lowa"))
    plant_q = any(
        w in lower
        for w in (
            "plant",
            "panda",
            "crop",
            "maize",
            "mahindi",
            "sukuma",
            "tomato",
            "nyanya",
            "beans",
            "maharagwe",
            "what else",
            "nini kingine",
        )
    )
    rain_q = any(w in lower for w in ("rain", "mvua", "forecast", "storm", "dhoruba", "thursday", "48"))
    help_q = any(w in lower for w in ("help", "msaada", "extension", "kalro", "who can", "wapi"))
    irrig_q = any(
        w in lower
        for w in (
            "irrigat",
            "watering",
            "water turn",
            "zamu",
            "umwagilia",
            "mwagia",
            "pump",
            "drip",
        )
    )
    cal_q = any(
        w in lower
        for w in (
            "calendar",
            "kalenda",
            "season",
            "msimu",
            "when to plant",
            "when do i plant",
            "when should i plant",
            "should i plant",
            "plant when",
            "harvest when",
            "wakati wa kupanda",
            "wakati wa kuvuna",
        )
    )
    life_q = any(
        w in lower
        for w in (
            "lifecycle",
            "life cycle",
            "stage",
            "hatua",
            "tassel",
            "flower",
            "seedling",
            "mzunguko",
            "how old",
            "growing",
        )
    )

    if soil_q and not rain_q and not irrig_q:
        text = f"{plot['soilLine']} {plot['hoeHint']}"
        topic = "soil"
    elif irrig_q:
        irr = plot.get("irrigation") or {}
        text = f"{irr.get('title') or ''} {irr.get('line') or ''} {irr.get('honesty') or ''}"
        topic = "irrigate"
    elif cal_q:
        lives = plot.get("lifecycle") or plot.get("crops") or []
        bits = []
        for c in lives[:3]:
            bits.append(
                f"{c.get('name')}: {c.get('stageLabel') or ''} — {c.get('nowLine') or c.get('line') or ''}"
            )
        text = f"{' '.join(bits)} {plot.get('calendarHonesty') or ''}"
        topic = "calendar"
    elif life_q:
        lives = plot.get("lifecycle") or plot.get("crops") or []
        bits = []
        for c in lives[:3]:
            bits.append(
                f"{c.get('name')}: {c.get('days') or ''} Now: {c.get('nowLine') or ''}"
            )
        text = f"{' '.join(bits)} {plot.get('calendarHonesty') or ''}"
        topic = "lifecycle"
    elif plant_q:
        mine = " ".join(c["line"] for c in (plot.get("crops") or [])[:3])
        also = " ".join(
            f"{c['name']}: {c['line']}" for c in (plot.get("alsoPlant") or []) if c.get("ok")
        )
        skip = next((c for c in (plot.get("alsoPlant") or []) if not c.get("ok")), None)
        skip_line = skip["line"] if skip else ""
        if sw:
            text = f"Mazao yako: {mine} Unaweza pia: {also} {skip_line}"
        else:
            text = f"Your crops: {mine} What else can grow here: {also} {skip_line}"
        topic = "crops"
    elif rain_q:
        text = f"{plot['rainLine']} {plot['nextMove']}"
        topic = "rain"
    elif help_q:
        text = (
            "Msaada: ofisi ya kilimo ya Kaunti ya Kiambu / extension ya kata Juja. "
            "Si API hai ya KALRO. SOS ni nambari tofauti."
            if sw
            else "Help: Kiambu County agriculture / Juja ward extension. "
            "Seeded office, not a live KALRO API. SOS is a separate number."
        )
        topic = "help"
    else:
        text = f"{plot['nextMove']} {plot['soilLine']}"
        topic = "next"
    return {
        "ok": True,
        "topic": topic,
        "reply": " ".join(str(text).split()),
        "source": "plot_advice",
        "plot": plot,
    }
