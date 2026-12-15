"""Public Before/After checklist is the same farmer_readiness engine."""
from __future__ import annotations

import unittest

from services.farmer_readiness import generate_checklist, tick_public_item
from services import session_store
from services.readiness_score import sms_status_line, ussd_status_head
from services.telegram_bridge import status as telegram_status
from services.ussd_locale import main_menu, readiness_sector_menu


class PublicChecklistTests(unittest.TestCase):
    def test_farmer_before_has_drain(self):
        items = generate_checklist(
            crop_types=["maize"],
            livestock_types=[],
            climate_state="wet_trend",
            tier="warning",
            compound_active=False,
            rain_eta_h=12,
            event_phase="pre_risk",
            sector_roles=["farmer"],
        )
        ids = " ".join(i["id"] for i in items)
        self.assertIn("farmer:drain", ids)

    def test_nairobi_checklist_uses_drainage_not_dam(self):
        items = generate_checklist(
            crop_types=["maize"],
            livestock_types=[],
            climate_state="wet_trend",
            tier="watch",
            compound_active=False,
            rain_eta_h=12,
            event_phase="pre_risk",
            sector_roles=["farmer"],
            location_id="nairobi",
        )
        blob = " ".join(i["task"] for i in items).lower()
        self.assertIn("drain", blob)
        self.assertNotIn("gibe", blob)

    def test_juja_checklist_is_farm_drainage(self):
        items = generate_checklist(
            crop_types=["maize", "vegetables"],
            livestock_types=[],
            climate_state="wet_trend",
            tier="watch",
            compound_active=False,
            rain_eta_h=12,
            event_phase="pre_risk",
            sector_roles=["farmer"],
            location_id="juja",
        )
        blob = " ".join(i["task"] for i in items).lower()
        self.assertIn("drain", blob)
        self.assertNotIn("gibe", blob)
        self.assertNotIn("dam pulse", blob)

    def test_anonymous_ticks_roundtrip(self):
        session_store.init_db()
        out = tick_public_item("test-session", "farmer:drain:before:wet_trend", True)
        self.assertTrue(out.get("ok"))
        ticks = session_store.list_public_ticks("test-session")
        self.assertTrue(ticks.get("farmer:drain:before:wet_trend"))

    def test_sms_line_follows_phase(self):
        before = sms_status_line(
            {"preparednessState": "MODERATE", "scorePercent": 40, "hazardLevel": "WATCH", "eventPhase": "pre_risk"},
            "Clear drains.",
        )
        after = sms_status_line(
            {"preparednessState": "MODERATE", "scorePercent": 40, "hazardLevel": "WATCH", "eventPhase": "post_risk"},
            "Inspect crops.",
        )
        self.assertTrue(before.startswith("ALMA Before:"))
        self.assertTrue(after.startswith("ALMA After:"))
        self.assertLessEqual(len(before), 160)

    def test_ussd_head_names_phase(self):
        head = ussd_status_head(
            {
                "preparednessState": "UNPREPARED",
                "scorePercent": 10,
                "hazardLevel": "WATCH",
                "eventPhase": "pre_risk",
            },
            0,
            3,
        )
        self.assertIn("Before", head)

    def test_ussd_menu_says_readiness(self):
        self.assertIn("Readiness", main_menu("en"))
        self.assertIn("Farmer", readiness_sector_menu("en"))

    def test_telegram_is_env_gated(self):
        st = telegram_status()
        self.assertTrue(st.get("ok"))
        self.assertIn("configured", st)
        if not st.get("configured"):
            self.assertEqual(st.get("mode"), "simulator")
            self.assertIn("TELEGRAM_BOT_TOKEN", st.get("honesty") or "")


if __name__ == "__main__":
    unittest.main()
