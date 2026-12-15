"""Shared prep/help catalog — one product for app, USSD, voice, Telegram."""
from __future__ import annotations

import unittest

from services.alma_agent import _platform_snapshot, _rule_reply, chat
from services.prep_help import (
    HELP_SOURCES,
    card_from_live,
    prep_help_card,
    resolve_location,
)
from services.rieraa_catalog import why_no_rains
from services.telegram_bridge import _mode_for, handle_inbound
from services.ussd_locale import localize_action


class PrepHelpCatalogTests(unittest.TestCase):
    def test_sources_are_seeded_named_offices(self):
        names = {s["name"] for s in HELP_SOURCES.values()}
        self.assertIn("KALRO", names)
        self.assertIn("NDMA", names)
        self.assertIn("Kenya Met", names)
        self.assertIn("Ward agricultural extension", names)

    def test_location_changes_card(self):
        omo = prep_help_card(
            ward_id="kalokol",
            role="pastoralist",
            climate_state="dry_spell",
        )
        nbo = prep_help_card(
            ward_id="mathare",
            area_id="nairobi",
            role="farmer",
            climate_state="dry_spell",
        )
        self.assertEqual(omo["location_id"], "omo-turkana")
        self.assertEqual(omo["hazard_mode"], "rain_dam")
        self.assertEqual(nbo["location_id"], "nairobi")
        self.assertEqual(nbo["hazard_mode"], "rain_drainage")
        self.assertNotIn("gibe", (nbo.get("alma_line") or "").lower())
        nbo_blob = " ".join(nbo["next_moves"]).lower() + nbo["location_plain"].lower()
        self.assertIn("drain", nbo_blob)
        juja = prep_help_card(
            ward_id="juja",
            role="farmer",
            climate_state="wet_trend",
        )
        self.assertEqual(juja["location_id"], "nairobi")
        self.assertEqual(juja["hazard_mode"], "rain_drainage")
        self.assertNotIn("gibe", (juja.get("alma_line") or "").lower())
        self.assertNotIn("kalokol", (juja.get("alma_line") or "").lower())
        self.assertEqual(omo["data_quality"], "seeded")
        self.assertEqual(nbo["data_quality"], "seeded")
        self.assertTrue(omo["not_live_api"])
        self.assertTrue(omo["not_yield_model"])

    def test_nairobi_resolves_from_ward(self):
        self.assertEqual(resolve_location(ward_id="kibera"), "nairobi")
        self.assertEqual(resolve_location(community="Juja"), "nairobi")
        self.assertEqual(resolve_location(ward_id="juja"), "nairobi")
        self.assertEqual(resolve_location(community="Omorate"), "omo-turkana")

    def test_honesty_rejects_fake_api(self):
        card = prep_help_card(ward_id="kalokol", role="farmer", outlook_kind="non_occurrence")
        blob = f"{card['honesty']} {card['alma_line']}".lower()
        self.assertIn("seeded", blob)
        self.assertIn("not a live kalro api", blob)
        self.assertNotIn("calling kalro.org", blob)

    def test_ussd_line_stays_short(self):
        card = prep_help_card(ward_id="kalokol", role="farmer", climate_state="dry_spell")
        self.assertLessEqual(len(card["ussd_line"]), 90)
        self.assertLessEqual(len(card["ussd_help_line"]), 90)

    def test_why_no_rains_attaches_help(self):
        out = why_no_rains(
            outlook="Falling",
            rain_24h_mm=2,
            rain_3d_mm=4,
            ward_id="kalokol",
            role="farmer",
        )
        self.assertEqual(out["kind"], "non_occurrence")
        self.assertTrue(out.get("prep_help"))
        self.assertEqual(out["prep_help"]["data_quality"], "seeded")
        self.assertTrue(out["prep_help"]["where_to_get_help"]["name"])

    def test_alma_answers_do_and_help(self):
        snap = _platform_snapshot(ward_id="kalokol", role="farmer")
        do = _rule_reply("What should I do this week as a farmer?", snap, "en")
        help_r = _rule_reply("Where do I get help?", snap, "en")
        self.assertNotIn(" millimet", do.lower()[:40])
        self.assertTrue(do)
        self.assertIn("kalro", help_r.lower() + str(snap.get("prep_help")).lower())
        self.assertIn("seeded", help_r.lower())
        self.assertNotIn("ifmis paid", help_r.lower())

    def test_chat_catalog_source(self):
        out = chat(
            "Where do I get help?",
            include_audio=False,
            mode="readiness",
            ward_id="mathare",
            area_id="nairobi",
            role="farmer",
        )
        self.assertEqual(out.get("source"), "prep_help_catalog")
        self.assertIn("help", (out.get("reply") or "").lower())

    def test_telegram_uses_same_handler(self):
        self.assertEqual(_mode_for("Where do I get help?"), "readiness")
        got = handle_inbound("What should I do this week?", chat_id="sim-test", send=False)
        self.assertTrue(got.get("ok"))
        self.assertTrue(got.get("reply"))
        self.assertEqual((got.get("alma") or {}).get("source"), "prep_help_catalog")

    def test_ussd_risk_points_at_help_under_limit(self):
        text = localize_action(
            "en",
            "risk",
            {
                "ward": "Kalokol",
                "tier": "watch",
                "shelter": "Kalokol primary",
                "why": "",
                "situation": "Dry spell",
                "help": "Help NDMA.",
            },
        )
        self.assertIn("Dry spell", text)
        self.assertIn("NDMA", text)
        self.assertIn("96429", text)
        self.assertLessEqual(len(text), 140)

    def test_card_from_live_does_not_crash(self):
        card = card_from_live(ward_id="kalokol", role="fisher")
        self.assertTrue(card.get("ok"))
        self.assertEqual(card.get("data_quality"), "seeded")
        self.assertTrue(card.get("voice_line"))


if __name__ == "__main__":
    unittest.main()
