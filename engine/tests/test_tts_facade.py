"""TTS facade prefers Msingi, then ElevenLabs, then <Say>. Never leaks keys."""
from __future__ import annotations

import unittest
from unittest.mock import patch

from services import tts


class TtsFacadeTests(unittest.TestCase):
    def test_msingi_primary_when_ok(self):
        msingi = {
            "ok": True,
            "mode": "live",
            "provider": "msingi",
            "url": "http://engine/media/audio/a.wav",
            "desk_url": "http://engine/media/audio/a.wav",
        }
        with (
            patch("services.msingi_tts.configured", return_value=True),
            patch("services.msingi_tts.synthesize", return_value=msingi) as syn,
            patch("services.elevenlabs_tts.synthesize") as el,
        ):
            out = tts.synthesize("Habari.")
        self.assertEqual(out["provider"], "msingi")
        self.assertTrue(out["ok"])
        syn.assert_called_once()
        el.assert_not_called()

    def test_falls_to_elevenlabs_when_msingi_fails(self):
        with (
            patch("services.msingi_tts.configured", return_value=True),
            patch(
                "services.msingi_tts.synthesize",
                return_value={"ok": False, "mode": "error", "note": "credit"},
            ),
            patch(
                "services.elevenlabs_tts.synthesize",
                return_value={
                    "ok": True,
                    "mode": "live",
                    "url": "http://engine/media/audio/b.mp3",
                    "desk_url": "http://engine/media/audio/b.mp3",
                },
            ),
        ):
            out = tts.synthesize("Hello.")
        self.assertEqual(out["provider"], "elevenlabs")
        self.assertEqual(out.get("fallback_from"), "msingi")

    def test_say_when_both_fail(self):
        with (
            patch("services.msingi_tts.configured", return_value=False),
            patch(
                "services.elevenlabs_tts.synthesize",
                return_value={"ok": False, "mode": "demo", "note": "missing"},
            ),
        ):
            out = tts.synthesize("Hello.")
        self.assertFalse(out["ok"])
        self.assertEqual(out["provider"], "say")

    def test_health_does_not_echo_key(self):
        with (
            patch(
                "services.msingi_tts.health",
                return_value={"ok": True, "configured": True, "mode": "live", "note": "ready"},
            ),
            patch(
                "services.elevenlabs_tts.health",
                return_value={"ok": False, "configured": False, "mode": "demo"},
            ),
        ):
            h = tts.health()
        blob = str(h)
        self.assertNotIn("msk_", blob)
        self.assertEqual(h["primary"], "msingi")
        self.assertTrue(h["voice_ready"])


if __name__ == "__main__":
    unittest.main()
