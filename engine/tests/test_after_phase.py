"""After-phase maize recovery: trigger, prototype payout, steps, verification."""
from __future__ import annotations

import tempfile
import unittest
from pathlib import Path


class FireLoopTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        db = Path(self._tmp.name) / "after.sqlite3"
        import services.session_store as store

        self._old = store.DB_PATH
        store.DB_PATH = db
        store.init_db()

    def tearDown(self):
        import services.session_store as store

        store.DB_PATH = self._old
        self._tmp.cleanup()

    def test_fire_creates_alert_payout_plan(self):
        from services import after_phase as ap

        fired = ap.fire_trigger("juja", "test")
        self.assertTrue(fired["ok"])
        self.assertTrue(fired["not_credit"])
        self.assertEqual(fired["farmers"], 3)
        payload = ap.farmer_payload("+254700001101", "en")
        self.assertTrue(payload["ok"])
        self.assertTrue(payload["not_credit"])
        self.assertNotIn("score", payload)
        self.assertEqual(len(payload["steps"]), 5)
        self.assertEqual(payload["payout"]["status"], "pending")
        self.assertEqual(payload["progress"]["done"], 0)

    def test_self_then_verify(self):
        from services import after_phase as ap

        ap.fire_trigger("juja", "test")
        before = ap.farmer_payload("+254700001103", "en")
        step = next(s for s in before["steps"] if s["code"] == "replant")
        after_self = ap.complete_self("+254700001103", step["id"])
        replant = next(s for s in after_self["steps"] if s["code"] == "replant")
        self.assertEqual(replant["state"], "self")
        self.assertEqual(after_self["progress"]["done"], 1)
        verified = ap.verify_action(
            farmer_id="demo-mz-3",
            action_id=step["id"],
            verifier_role="field_officer",
            verifier_id="test",
        )
        replant_v = next(s for s in verified["steps"] if s["code"] == "replant")
        self.assertEqual(replant_v["state"], "verified")
        self.assertEqual(verified["progress"]["verified"], 1)

    def test_loan_relief_is_lender_only(self):
        from services import after_phase as ap

        ap.fire_trigger("juja", "test")
        payload = ap.farmer_payload("+254700001101", "en")
        step = next(s for s in payload["steps"] if s["code"] == "loan_relief")
        blocked = ap.complete_self("+254700001101", step["id"])
        self.assertEqual(blocked.get("error"), "lender_only")
        bad_role = ap.verify_action(
            farmer_id="demo-mz-1",
            action_id=step["id"],
            verifier_role="field_officer",
            verifier_id="test",
        )
        self.assertEqual(bad_role.get("error"), "lender_only")
        ok = ap.verify_action(
            farmer_id="demo-mz-1",
            action_id=step["id"],
            verifier_role="lender",
            verifier_id="demo-lender",
        )
        loan = next(s for s in ok["steps"] if s["code"] == "loan_relief")
        self.assertEqual(loan["state"], "verified")

    def test_swahili_copy(self):
        from services import after_phase as ap

        ap.fire_trigger("juja", "test")
        sw = ap.farmer_payload("+254700001102", "sw")
        self.assertTrue(any("Panda" in s["title"] or "Tengeneza" in s["title"] for s in sw["steps"]))
        self.assertIn("Baada", sw["ussd"]["head"])

    def test_extension_roster_logs_farmer_work(self):
        from services import after_phase as ap

        ap.fire_trigger("juja", "test")
        before = ap.farmer_payload("+254700001101", "en")
        step = next(s for s in before["steps"] if s["code"] == "replant")
        ap.complete_self("+254700001101", step["id"])
        roster = ap.extension_roster("juja")
        self.assertTrue(roster["ok"])
        amina = next(f for f in roster["farmers"] if f["id"] == "demo-mz-1")
        self.assertIn("maize", amina["crops"])
        self.assertIn("vegetables", amina["crops"])
        self.assertTrue(any(row["kind"] == "self" and row["who"] == "farmer" for row in amina["log"]))


if __name__ == "__main__":
    unittest.main()
