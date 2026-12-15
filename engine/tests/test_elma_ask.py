"""ELMA Ask stays seeded — never invents IFMIS."""
from __future__ import annotations

import unittest

from services.alma_agent import _platform_snapshot, _rule_reply


class ElmaAskTests(unittest.TestCase):
    def test_snapshot_has_seeded_elma(self):
        snap = _platform_snapshot()
        elma = snap.get("elma") or {}
        self.assertTrue(elma.get("not_ifmis") or elma.get("seeded"))
        self.assertTrue(elma.get("projects") or elma.get("honesty"))

    def test_government_question_does_not_invent_ifmis(self):
        snap = {
            "tier": "watch",
            "rain_24h_mm": 3,
            "dam_release_m3s": 100,
            "t_rain_arrival_h": 12,
            "t_dam_arrival_h": 20,
            "elma": {"projects": [], "not_ifmis": True},
        }
        reply = _rule_reply("What is government doing in my ward?", snap, "en")
        lower = reply.lower()
        self.assertIn("unknown", lower)
        self.assertNotIn("ifmis paid", lower)
        self.assertIn("ifmis", lower)

    def test_snapshot_includes_prep_help_catalog(self):
        snap = _platform_snapshot(ward_id="kalokol", role="farmer")
        help_card = snap.get("prep_help") or {}
        self.assertEqual(help_card.get("data_quality"), "seeded")
        self.assertTrue(help_card.get("not_live_api"))


if __name__ == "__main__":
    unittest.main()
