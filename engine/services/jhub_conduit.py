"""
JHub Conduit weather for Juja (JKUAT) farmer Before/After copy.

POST https://conduit.jhubafrica.com/data.php
  apikey, email, fromdate, todate (YYYY-MM-DD)

Honesty:
  - Live only when JHUB_API_KEY and JHUB_EMAIL are set and Conduit answers.
  - If Conduit is missing or fails, Juja falls back to Open-Meteo at Juja coords
    — never the Omo/Gibe catchment used by the operator desk.
  - Help-office copy stays seeded. This module is rain on the plot, not KALRO.
"""
from __future__ import annotations

import os
import time
from datetime import date, timedelta
from typing import Any

import httpx

from services.forecast_outlook import parse_forecast_rainfall

JHUB_URL = os.getenv("JHUB_CONDUIT_URL", "https://conduit.jhubafrica.com/data.php").strip()
JUJA_LAT = float(os.getenv("JHUB_JUJA_LAT", "-1.1018"))
JUJA_LON = float(os.getenv("JHUB_JUJA_LON", "37.0144"))
_TIMEOUT_S = float(os.getenv("JHUB_TIMEOUT_S", "8.0"))
_CACHE_TTL_S = float(os.getenv("JHUB_CACHE_S", "300"))
_OPEN_METEO_TIMEOUT_S = float(os.getenv("ALMA_OPEN_METEO_TIMEOUT_S", "5.0"))

_CACHE: dict[str, Any] = {"at": 0.0, "data": None}

RAIN_KEYS = (
    "rainfall",
    "rain",
    "precip",
    "precipitation",
    "rain_mm",
    "rainfall_mm",
    "Rainfall",
    "PRECIP",
    "prcp",
    "value",
)
DATE_KEYS = ("date", "day", "timestamp", "Date", "datetime", "created_at", "obs_time", "time")


def _credentials() -> tuple[str, str]:
    return os.getenv("JHUB_API_KEY", "").strip(), os.getenv("JHUB_EMAIL", "").strip()


def configured() -> bool:
    key, email = _credentials()
    return bool(key and email)


def _as_rows(payload: Any) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return [r for r in payload if isinstance(r, dict)]
    if not isinstance(payload, dict):
        return []
    for key in ("data", "records", "rows", "result", "readings", "weather", "stations"):
        val = payload.get(key)
        if isinstance(val, list):
            return [r for r in val if isinstance(r, dict)]
        if isinstance(val, dict):
            nested = _as_rows(val)
            if nested:
                return nested
    return []


def _num(value: Any) -> float | None:
    if value is None or value is False:
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().replace(",", "")
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def _row_rain(row: dict[str, Any]) -> float | None:
    for key in RAIN_KEYS:
        if key in row:
            n = _num(row.get(key))
            if n is not None:
                return n
    nested = row.get("metrics") or row.get("values") or row.get("weather")
    if isinstance(nested, dict):
        return _row_rain(nested)
    return None


def _row_date(row: dict[str, Any]) -> str | None:
    for key in DATE_KEYS:
        raw = row.get(key)
        if raw is None:
            continue
        text = str(raw).strip()
        if not text:
            continue
        return text[:10]
    return None


def summarize_rows(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Group Conduit rows into daily rain for Juja farmer copy."""
    by_day: dict[str, float] = {}
    for row in rows:
        day = _row_date(row)
        rain = _row_rain(row)
        if not day or rain is None:
            continue
        by_day[day] = by_day.get(day, 0.0) + rain
    dates = sorted(by_day)
    daily = [round(by_day[d], 2) for d in dates]
    rain_24h = daily[-1] if daily else 0.0
    rain_7d = round(sum(daily[-7:]), 2) if daily else 0.0
    climate = _climate_from_daily(daily)
    return {
        "ok": True,
        "dates": dates,
        "daily_mm": daily,
        "rain_24h_mm": round(rain_24h, 2),
        "rain_7d_mm": rain_7d,
        "row_count": len(rows),
        **climate,
    }


def _climate_from_daily(daily_mm: list[float]) -> dict[str, Any]:
    last7 = daily_mm[-7:] if daily_mm else []
    dry_days = 0
    for mm in reversed(last7):
        if mm > 5:
            break
        dry_days += 1
    wet_streak = 0
    for mm in reversed(last7):
        if mm < 2:
            break
        wet_streak += 1
    if len(last7) >= 5 and all(mm <= 5 for mm in last7):
        state = "dry_spell"
        dry_days = max(dry_days, len(last7))
    elif wet_streak >= 3 or (last7 and sum(last7) >= 40):
        state = "wet_trend"
    else:
        state = "stable"
    if last7 and sum(last7) >= 80:
        outlook_kind = "in_season"
    elif state == "dry_spell":
        outlook_kind = "non_occurrence"
    else:
        outlook_kind = "watch_shift"
    return {
        "climate_state": state,
        "dry_days": dry_days,
        "wet_streak_days": wet_streak,
        "outlook_kind": outlook_kind,
    }


def fetch_jhub_range(*, fromdate: str, todate: str) -> dict[str, Any]:
    key, email = _credentials()
    if not key or not email:
        return {
            "ok": False,
            "configured": False,
            "source": "jhub_conduit",
            "error": "JHUB_API_KEY and JHUB_EMAIL are not set",
        }
    try:
        with httpx.Client(timeout=_TIMEOUT_S) as client:
            res = client.post(
                JHUB_URL,
                data={
                    "apikey": key,
                    "email": email,
                    "fromdate": fromdate,
                    "todate": todate,
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
        body: Any
        try:
            body = res.json()
        except Exception:
            body = {"raw": (res.text or "")[:400]}
        if res.status_code >= 400:
            message = ""
            if isinstance(body, dict):
                message = str(body.get("message") or body.get("error") or "")
            return {
                "ok": False,
                "configured": True,
                "source": "jhub_conduit",
                "error": message or f"HTTP {res.status_code}",
                "http_status": res.status_code,
            }
        if isinstance(body, dict) and str(body.get("status") or "").lower() == "error":
            return {
                "ok": False,
                "configured": True,
                "source": "jhub_conduit",
                "error": str(body.get("message") or "Conduit error"),
            }
        rows = _as_rows(body)
        summary = summarize_rows(rows)
        if not summary.get("daily_mm"):
            return {
                "ok": False,
                "configured": True,
                "source": "jhub_conduit",
                "error": "Conduit answered but no rainfall rows parsed",
                "row_count": len(rows),
            }
        return {
            **summary,
            "configured": True,
            "source": "jhub_conduit",
            "place": "Juja · JHub Conduit (JKUAT)",
        }
    except Exception as exc:
        return {
            "ok": False,
            "configured": True,
            "source": "jhub_conduit",
            "error": str(exc),
        }


def fetch_open_meteo_juja() -> dict[str, Any]:
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={JUJA_LAT}&longitude={JUJA_LON}"
        "&daily=precipitation_sum"
        "&past_days=7"
        "&forecast_days=3"
        "&timezone=Africa%2FNairobi"
    )
    try:
        with httpx.Client(timeout=_OPEN_METEO_TIMEOUT_S) as client:
            res = client.get(url)
            res.raise_for_status()
            payload = res.json()
        daily = payload.get("daily") or {}
        precip = [float(v or 0) for v in (daily.get("precipitation_sum") or [])]
        dates = [str(d) for d in (daily.get("time") or [])]
        # past_days=7 + today + 3 forecast. Treat last complete / today as 24h.
        past = precip[:8] if len(precip) >= 8 else precip
        rain_24h = float(past[-1] if past else 0)
        rain_7d = round(sum(past[-7:]), 2) if past else 0.0
        climate = _climate_from_daily(past)
        forecast = parse_forecast_rainfall(precip)
        return {
            "ok": True,
            "configured": True,
            "source": "open_meteo_juja",
            "place": "Juja · Open-Meteo (fallback)",
            "dates": dates,
            "daily_mm": [round(v, 2) for v in past],
            "rain_24h_mm": round(rain_24h, 2),
            "rain_7d_mm": rain_7d,
            "forecast_rainfall": forecast,
            **climate,
        }
    except Exception as exc:
        return {
            "ok": False,
            "configured": True,
            "source": "open_meteo_juja",
            "error": str(exc),
        }


def juja_plot_weather(*, force: bool = False) -> dict[str, Any]:
    """Preferred live rain for Juja farmers: JHub, else Open-Meteo at Juja."""
    now = time.time()
    cached = _CACHE.get("data")
    if not force and cached and now - float(_CACHE.get("at") or 0) < _CACHE_TTL_S:
        return cached
    today = date.today()
    jhub = fetch_jhub_range(
        fromdate=(today - timedelta(days=7)).isoformat(),
        todate=today.isoformat(),
    )
    if jhub.get("ok"):
        _CACHE["at"] = now
        _CACHE["data"] = jhub
        return jhub
    om = fetch_open_meteo_juja()
    if om.get("ok"):
        om["jhub_error"] = jhub.get("error")
        om["jhub_configured"] = jhub.get("configured")
        _CACHE["at"] = now
        _CACHE["data"] = om
        return om
    failed = {
        "ok": False,
        "source": "none",
        "configured": jhub.get("configured"),
        "error": jhub.get("error") or om.get("error") or "No Juja weather",
        "jhub_error": jhub.get("error"),
        "open_meteo_error": om.get("error"),
        "climate_state": "stable",
        "outlook_kind": "watch_shift",
        "rain_24h_mm": 0.0,
        "rain_7d_mm": 0.0,
        "daily_mm": [],
    }
    _CACHE["at"] = now
    _CACHE["data"] = failed
    return failed
