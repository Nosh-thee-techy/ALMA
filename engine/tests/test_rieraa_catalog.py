"""Rieraa seeded catalogs stay honest and load."""
from __future__ import annotations

import unittest

from services import rieraa_catalog


class CatalogTests(unittest.TestCase):
    def test_policy_is_seeded_demo(self):
        blob = rieraa_catalog.policy_projects()
        self.assertEqual(blob.get("data_quality"), "seeded_demo")
        self.assertTrue(blob.get("projects"))

    def test_aetheris_is_sandbox(self):
        blob = rieraa_catalog.aetheris_agreement()
        self.assertTrue(blob.get("sandbox"))
        self.assertTrue(blob.get("not_payment"))
        self.assertTrue(blob.get("rule", {}).get("rainfall_alone_cannot_open"))

    def test_why_no_rains_non_occurrence(self):
        out = rieraa_catalog.why_no_rains(outlook="Falling", rain_24h_mm=2, rain_3d_mm=4)
        self.assertEqual(out["kind"], "non_occurrence")
        self.assertTrue(out["does_not_override_tier"])

    def test_sign_gloss_for_severe(self):
        out = rieraa_catalog.sign_for_tier("severe")
        self.assertIn("MOVE", out["gloss"])


if __name__ == "__main__":
    unittest.main()
