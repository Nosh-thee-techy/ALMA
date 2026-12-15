"""Farmer ELMA stays Juja/Kiambu, seeded, and unknown-honest."""
from __future__ import annotations

import unittest

from services import farmer_elma, farmer_readiness, rieraa_catalog, session_store


class FarmerElmaTests(unittest.TestCase):
    def setUp(self) -> None:
        rieraa_catalog.policy_projects.cache_clear()

    def test_keeps_juja_drops_omo_and_dam(self) -> None:
        card = farmer_elma.for_farmer_plot(community="Juja", crops=["maize"], lang="en")
        ids = {p["id"] for p in card["projects"]}
        wards = {p["ward_id"] for p in card["projects"]}
        blob = " ".join(
            f"{p.get('title')} {p.get('description')}" for p in card["projects"]
        ).lower()
        self.assertTrue(card.get("seeded"))
        self.assertTrue(card.get("not_ifmis"))
        self.assertIn("proj-juja-drain", ids)
        self.assertIn("juja", wards)
        self.assertNotIn("kalokol", wards)
        self.assertNotIn("todonyang", wards)
        self.assertNotIn("gibe", blob)
        self.assertNotIn("turkana", blob)
        self.assertNotIn("omo", blob)
        self.assertIn("ifmis", (card.get("honesty") or "").lower())
        self.assertIn("unknown", (card.get("honesty") or "").lower())

    def test_unknown_field_stays_unknown(self) -> None:
        card = farmer_elma.for_farmer_plot(community="Juja", lang="en")
        furrow = next(p for p in card["projects"] if p["id"] == "proj-juja-furrow")
        self.assertTrue(furrow["unknown"])
        self.assertEqual(furrow["fieldLabel"].lower(), "unknown")
        self.assertIn("unknown", furrow["plotHelp"].lower())
        self.assertNotIn("ifmis paid", furrow["plotHelp"].lower())

    def test_plot_help_is_plain_and_local(self) -> None:
        card = farmer_elma.for_farmer_plot(community="Juja", crops=["maize", "vegetables"], lang="en")
        drain = next(p for p in card["projects"] if p["id"] == "proj-juja-drain")
        self.assertIn("maize", drain["plotHelp"].lower())
        self.assertIn("unknown", drain["plotHelp"].lower())
        sw = farmer_elma.for_farmer_plot(community="Juja", lang="sw")
        self.assertIn("hatujui", (sw.get("honesty") or "").lower())

    def test_profile_attaches_elma(self) -> None:
        session_store.init_db()
        farmer_readiness.ensure_juja_demo_farmers()
        got = farmer_readiness.get_public_by_phone("+254700001101", lang="en")
        self.assertTrue(got.get("ok"))
        elma = (got.get("profile") or {}).get("elma") or {}
        self.assertTrue(elma.get("not_ifmis"))
        ids = {p["id"] for p in elma.get("projects") or []}
        self.assertIn("proj-juja-drain", ids)
        self.assertNotIn("proj-kalokol-drain", ids)
        score = (got.get("profile") or {}).get("readiness") or {}
        self.assertTrue(score.get("notCreditScore") or "credit" not in str(elma).lower())


if __name__ == "__main__":
    unittest.main()
