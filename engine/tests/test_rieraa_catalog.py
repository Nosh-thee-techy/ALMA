"""Rieraa seeded catalogs stay honest and load."""
from __future__ import annotations

import unittest

from services import rieraa_catalog, session_store
from services.playbook_loader import get_playbook_line
from services.ussd_locale import localize_action, main_menu


class CatalogTests(unittest.TestCase):
    def setUp(self) -> None:
        rieraa_catalog.sign_glosses.cache_clear()
        rieraa_catalog.sign_poses.cache_clear()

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
        self.assertTrue(out.get("drought"))

    def test_why_no_rains_watch_shift(self):
        out = rieraa_catalog.why_no_rains(outlook="Rising", rain_24h_mm=20, rain_3d_mm=40)
        self.assertEqual(out["kind"], "watch_shift")
        self.assertIsNone(out.get("drought"))

    def test_prep_trader_has_lift(self):
        out = rieraa_catalog.prep_for_role("trader")
        ids = [t["id"] for t in out["tasks"]]
        self.assertIn("trader:lift", ids)
        self.assertIn("stock", (out.get("playbook_line") or "").lower())

    def test_prep_unknown_falls_to_general(self):
        out = rieraa_catalog.prep_for_role("astronaut")
        ids = [t["id"] for t in out["tasks"]]
        self.assertIn("all:ussd", ids)

    def test_policy_covers_more_wards(self):
        wards = {p["ward_id"] for p in rieraa_catalog.policy_projects()["projects"]}
        self.assertGreaterEqual(len(wards), 7)
        self.assertIn("kalam", wards)
        self.assertIn("mathare", wards)
        self.assertIn("kibera", wards)

    def test_trader_and_student_playbooks(self):
        self.assertIn("stock", get_playbook_line("trader", "safe", "en").lower())
        self.assertIn("books", get_playbook_line("student", "watch", "en").lower())

    def test_sign_gloss_for_severe(self):
        out = rieraa_catalog.sign_for_tier("severe")
        self.assertIn("MOVE", out["gloss"])
        self.assertTrue(out.get("pose"))
        self.assertEqual(out.get("data_quality"), "catalog_mapped_not_extracted")
        self.assertTrue((out.get("avatar") or {}).get("not_neural_asl"))
        self.assertTrue(out.get("pose_frames"))
        cites = {c["id"] for c in (out.get("citations") or [])}
        self.assertTrue({"how2sign", "asl_citizen", "wlasl", "openasl", "asl_lex"}.issubset(cites))

    def test_sign_intents_cover_before_during_after(self):
        blob = rieraa_catalog.sign_intents()
        phases = {i["phase"] for i in blob["intents"]}
        self.assertGreaterEqual(len(blob["intents"]), 28)
        self.assertTrue({"alert", "prep", "sos", "policy", "shelter", "recover", "help"}.issubset(phases))
        spec = blob["spectrum"]
        self.assertGreaterEqual(spec["before"]["count"], 8)
        self.assertGreaterEqual(spec["during"]["count"], 10)
        self.assertGreaterEqual(spec["after"]["count"], 8)
        sos = rieraa_catalog.sign_for_intent("sos.need_help")
        self.assertTrue(sos.get("ok"))
        self.assertIn("HELP", sos["gloss"])
        for needed in (
            "prep.where_help",
            "alert.dual_trigger",
            "shelter.go_named",
            "recover.eligibility_not_pay",
            "recover.where_help",
            "recover.plan",
            "recover.replant",
        ):
            self.assertTrue(rieraa_catalog.sign_for_intent(needed).get("ok"), needed)

    def test_sign_phase_defaults_to_prep_not_watch(self):
        out = rieraa_catalog.sign_for_tier("watch", phase="prep")
        self.assertEqual(out.get("intent_id"), "prep.this_week")

    def test_sign_poses_follow_openpose_schema(self):
        poses = rieraa_catalog.sign_poses()
        self.assertEqual(poses["schema"]["name"], "openpose_body25_upper8")
        help_pose = poses["poses"]["help"]
        kpts = help_pose["frames"][0]["kpts"]
        self.assertEqual(len(kpts), 8)
        self.assertIn("joints", help_pose)
        self.assertIn("not extracted", (poses.get("honesty") or "").lower())

    def test_sign_lexicon_does_not_mint_ussd(self):
        lex = rieraa_catalog.sign_glosses()["lexicon"]
        self.assertTrue(lex["USSD"]["fingerspell"])
        self.assertIsNone(lex["USSD"]["how2sign"])

    def test_sign_match_does_not_invent(self):
        hit = rieraa_catalog.sign_match("I need SOS help now")
        self.assertTrue(hit.get("matched"))
        self.assertEqual(hit.get("intent_id") or hit.get("id"), "sos.need_help")
        miss = rieraa_catalog.sign_match("quantum entanglement recipe")
        self.assertFalse(miss.get("matched"))
        self.assertTrue(miss.get("refused"))
        self.assertIn("do not invent", (miss.get("note") or "").lower())

    def test_nearest_shelter_prefers_open(self):
        session_store.init_db()
        row = rieraa_catalog.nearest_shelter("kalokol")
        self.assertIsNotNone(row)
        self.assertEqual(row["ward_id"], "kalokol")
        self.assertNotEqual(str(row.get("status") or "").upper(), "FULL")

    def test_eligibility_preview_is_not_payment(self):
        out = rieraa_catalog.demo_eligibility(
            overlap_hours=2, compound_active=False, tier="watch"
        )
        self.assertFalse(out["recovery_eligibility_flag"])
        self.assertTrue(out["not_payment"])
        self.assertIn("presence_not_verified", out["deny_reasons"])

    def test_ussd_risk_names_shelter_and_sos(self):
        text = localize_action(
            "en",
            "risk",
            {"ward": "Kalokol", "tier": "watch", "shelter": "Kalokol primary", "why": ""},
        )
        self.assertIn("Kalokol primary", text)
        self.assertIn("96429", text)
        self.assertLessEqual(len(text), 160)

    def test_ussd_menu_says_rieraa(self):
        self.assertIn("Rieraa", main_menu("en"))


if __name__ == "__main__":
    unittest.main()
