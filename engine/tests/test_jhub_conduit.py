"""JHub Conduit parser + Juja weather fallback."""
from __future__ import annotations

import unittest
from unittest.mock import patch

from services.jhub_conduit import juja_plot_weather, summarize_rows
from services.prep_help import prep_help_card


class JhubConduitTests(unittest.TestCase):
    def test_summarize_rows_groups_daily_rain(self):
        rows = [
            {"date": "2026-12-10", "rainfall": 2.5},
            {"date": "2026-12-10T18:00:00", "rain_mm": 1.5},
            {"date": "2026-12-14", "precipitation": 0},
            {"Date": "2026-12-15", "Rainfall": "12.2"},
        ]
        out = summarize_rows(rows)
        self.assertTrue(out["ok"])
        self.assertEqual(out["rain_24h_mm"], 12.2)
        self.assertEqual(out["daily_mm"][0], 4.0)
        self.assertIn(out["climate_state"], ("dry_spell", "stable", "wet_trend"))

    def test_juja_prefers_jhub_over_open_meteo(self):
        jhub = {
            "ok": True,
            "source": "jhub_conduit",
            "daily_mm": [0, 0, 0, 0, 0, 0, 1.2],
            "rain_24h_mm": 1.2,
            "rain_7d_mm": 1.2,
            "climate_state": "dry_spell",
            "outlook_kind": "non_occurrence",
            "place": "Juja · JHub Conduit (JKUAT)",
        }
        with (
            patch("services.jhub_conduit._CACHE", {"at": 0.0, "data": None}),
            patch("services.jhub_conduit.fetch_jhub_range", return_value=jhub),
            patch("services.jhub_conduit.fetch_open_meteo_juja") as om,
        ):
            got = juja_plot_weather(force=True)
        self.assertEqual(got["source"], "jhub_conduit")
        om.assert_not_called()

    def test_juja_falls_back_to_open_meteo(self):
        miss = {"ok": False, "configured": False, "error": "not set", "source": "jhub_conduit"}
        om = {
            "ok": True,
            "source": "open_meteo_juja",
            "daily_mm": [3.0, 4.0],
            "rain_24h_mm": 4.0,
            "rain_7d_mm": 7.0,
            "climate_state": "stable",
            "outlook_kind": "watch_shift",
        }
        with (
            patch("services.jhub_conduit._CACHE", {"at": 0.0, "data": None}),
            patch("services.jhub_conduit.fetch_jhub_range", return_value=miss),
            patch("services.jhub_conduit.fetch_open_meteo_juja", return_value=om),
        ):
            got = juja_plot_weather(force=True)
        self.assertEqual(got["source"], "open_meteo_juja")
        self.assertEqual(got["jhub_error"], "not set")

    def test_juja_card_mentions_jhub_mm(self):
        card = prep_help_card(
            ward_id="juja",
            role="farmer",
            climate_state="dry_spell",
            rain_7d_mm=1.2,
            rain_24h_mm=0.4,
            rain_source="jhub_conduit",
            lang="en",
        )
        blob = f"{card['you_are']} {card['honesty']}".lower()
        self.assertIn("1.2 mm", blob)
        self.assertIn("jhub", blob)
        self.assertEqual(card["data_quality"], "jhub_conduit")
        self.assertNotIn("gibe", blob)

    def test_juja_swahili_card_body(self):
        card = prep_help_card(
            ward_id="juja",
            role="farmer",
            climate_state="dry_spell",
            lang="sw",
        )
        self.assertIn("Kipindi kavu", card["situation_label"])
        self.assertTrue(
            any(tok in card["you_are"].lower() for tok in ("mashamba", "juja", "kavu")),
            card["you_are"],
        )
        self.assertNotIn("Expected rains have not arrived", card["you_are"])


if __name__ == "__main__":
    unittest.main()
