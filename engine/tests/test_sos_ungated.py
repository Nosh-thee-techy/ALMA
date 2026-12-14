"""SOS ingest does not require a farmer profile."""
from __future__ import annotations

import unittest
from unittest.mock import patch

from services import session_store, sos_lifecycle


class SosUngatedTests(unittest.TestCase):
    def setUp(self) -> None:
        session_store.init_db()

    @patch("services.sos_lifecycle.sos_dispatch.notify_sos_responders")
    @patch("services.sos_lifecycle.africastalking.send_sms")
    def test_web_sos_without_profile(self, send_sms, notify):
        send_sms.return_value = {"ok": True, "demo": True}
        notify.return_value = {"ok": True}
        out = sos_lifecycle.ingest_sos(
            "web-demo-1",
            channel="SMS",
            message_body="SOS flooding",
            category="flooding",
            community="Kalokol",
            ward_id="kalokol",
            send_confirm_sms=False,
        )
        self.assertTrue(out.get("ok"))
        self.assertTrue((out.get("entry") or {}).get("id"))
        send_sms.assert_not_called()
