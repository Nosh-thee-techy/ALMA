"""SOS voice sim hits /api/voice/sos. AT make_call stays demo unless opted in."""
from __future__ import annotations

import os
import unittest
from unittest.mock import patch

from services import africastalking, phone_simulator, session_store


class VoiceSimTests(unittest.TestCase):
    def setUp(self) -> None:
        session_store.init_db()

    @patch("services.sos_lifecycle.sos_dispatch.notify_sos_responders")
    @patch("services.sos_lifecycle.africastalking.send_sms")
    def test_sos_voice_hits_sos_webhook(self, send_sms, notify):
        send_sms.return_value = {"mode": "demo"}
        notify.return_value = {"ok": True}
        with patch("services.tts.synthesize", return_value={"ok": False, "mode": "demo"}):
            out = phone_simulator.simulate_voice_sos(phone="+254700000099")
        self.assertTrue(out.get("ok"))
        self.assertEqual(out.get("endpoint"), "/api/voice/sos")
        self.assertEqual(out.get("line"), "sos")
        self.assertIn("not live", (out.get("honesty") or "").lower())
        parsed = out.get("parsed") or {}
        self.assertTrue(parsed.get("needs_record") or parsed.get("text"))

    def test_helpline_sim_does_not_claim_sos(self):
        with patch("services.tts.synthesize", return_value={"ok": False, "mode": "demo"}):
            out = phone_simulator.simulate_voice(phone="+254700000088", ward="kalokol")
        self.assertEqual(out.get("endpoint"), "/api/voice")
        self.assertEqual(out.get("line"), "helpline")

    def test_make_call_is_demo_without_live_flag(self):
        with patch.dict(
            os.environ,
            {
                "AT_API_KEY": "x",
                "AT_USERNAME": "sandbox",
                "AT_VOICE_NUMBER": "+254700000000",
                "ALMA_VOICE_LIVE_CALLS": "",
            },
            clear=False,
        ):
            # Re-read module-level constants by calling after env is set —
            # africastalking.AT_API_KEY was loaded at import. Stub via missing live flag
            # is still demo when live_flag is off even if constants exist.
            call = africastalking.make_call("+254700000001", client_request_id="sim-1")
        self.assertEqual(call.get("mode"), "demo")
        self.assertNotEqual(call.get("mode"), "live")
        self.assertIn("not live", (call.get("note") or "").lower())


if __name__ == "__main__":
    unittest.main()
