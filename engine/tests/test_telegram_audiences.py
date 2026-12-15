"""Telegram last-mile: farmer Readiness vs first-responder desk."""
from __future__ import annotations

import unittest
from unittest.mock import patch

from services import session_store, telegram_bridge


class TelegramAudienceTests(unittest.TestCase):
    def setUp(self) -> None:
        session_store.init_db()
        session_store.set_app_setting("telegram_chats", {"chats": {}})

    def test_start_asks_who(self):
        got = telegram_bridge.handle_inbound("/start", chat_id="sim-a", send=False)
        self.assertTrue(got.get("ok"))
        self.assertIn("Farmer", got.get("reply") or "")
        self.assertIn("First responder", got.get("reply") or "")
        self.assertEqual(got.get("kind"), "start")

    def test_farmer_path_uses_readiness_catalog(self):
        telegram_bridge.handle_inbound("Farmer", chat_id="sim-farm", send=False)
        got = telegram_bridge.handle_inbound(
            "Prep this week", chat_id="sim-farm", send=False
        )
        self.assertEqual(got.get("audience"), "farmer")
        self.assertEqual((got.get("alma") or {}).get("source"), "plot_advice")
        self.assertTrue(got.get("reply"))
        self.assertNotIn("gibe", (got.get("reply") or "").lower())

    def test_farmer_help_is_seeded_not_ifmis(self):
        telegram_bridge.handle_inbound("/farmer", chat_id="sim-farm2", send=False)
        got = telegram_bridge.handle_inbound(
            "Where to get help", chat_id="sim-farm2", send=False
        )
        blob = (got.get("reply") or "").lower()
        self.assertIn("kalro", blob)
        self.assertIn("seeded", blob)
        self.assertNotIn("ifmis paid", blob)

    def test_responder_path_is_desk_not_farmer_checklist(self):
        pick = telegram_bridge.handle_inbound(
            "First responder", chat_id="sim-desk", send=False
        )
        self.assertEqual(pick.get("audience"), "responder")
        self.assertIn("desk", (pick.get("reply") or "").lower())
        now = telegram_bridge.handle_inbound(
            "Situation now", chat_id="sim-desk", send=False
        )
        self.assertEqual(now.get("kind"), "desk_now")
        self.assertIn("sos", (now.get("reply") or "").lower())

    def test_responder_queue_empty_is_honest(self):
        telegram_bridge.handle_inbound("/desk", chat_id="sim-desk2", send=False)
        got = telegram_bridge.handle_inbound("/queue", chat_id="sim-desk2", send=False)
        self.assertEqual(got.get("kind"), "sos_queue")
        self.assertIn("open sos", (got.get("reply") or "").lower())

    @patch("services.sos_lifecycle.sos_dispatch.notify_sos_responders")
    @patch("services.sos_lifecycle.africastalking.send_sms")
    def test_sos_ungated_no_sms_to_telegram_id(self, send_sms, notify):
        notify.return_value = [{"ok": True}]
        telegram_bridge.handle_inbound("/farmer", chat_id="99", send=False)
        got = telegram_bridge.handle_inbound("SOS water rising", chat_id="99", send=False)
        self.assertEqual(got.get("kind"), "sos")
        self.assertIn("responders notified", (got.get("reply") or "").lower())
        send_sms.assert_not_called()

    def test_unpicked_prep_question_uses_plot_advice(self):
        got = telegram_bridge.handle_inbound(
            "What should I do this week?", chat_id="sim-legacy", send=False
        )
        self.assertEqual((got.get("alma") or {}).get("source"), "plot_advice")
        self.assertTrue(got.get("reply"))

    def test_notify_skips_farmers(self):
        telegram_bridge.handle_inbound("/farmer", chat_id="f1", send=False)
        telegram_bridge.handle_inbound("/desk", chat_id="r1", send=False)
        with patch.object(
            telegram_bridge, "send_message", return_value={"sent": True, "mode": "live"}
        ) as send:
            with patch.object(telegram_bridge, "bot_token", return_value="x"):
                out = telegram_bridge.notify_subscribed_responders("ALMA SOS")
        targets = {row.get("to") for row in out}
        self.assertIn("r1", targets)
        self.assertNotIn("f1", targets)
        send.assert_called()


if __name__ == "__main__":
    unittest.main()
