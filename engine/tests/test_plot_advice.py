"""Juja plot advice + Alma no longer repeats one farmer line."""
from __future__ import annotations

import unittest
from unittest.mock import patch

from services.alma_agent import chat
from services.plot_advice import advise, answer_question, soil_feel_from_m3


OBS = {
    "ok": True,
    "source": "jhub_conduit",
    "rain_24h_mm": 0.4,
    "rain_7d_mm": 1.2,
    "climate_state": "dry_spell",
}
FC_DRY = {
    "ok": True,
    "source": "open_meteo_juja",
    "rain_next48_mm": 12.0,
    "rain_next7_mm": 18.0,
    "soil_m3": 0.11,
    "soil_feel": "dry",
}


class PlotAdviceTests(unittest.TestCase):
    def test_soil_bands(self):
        self.assertEqual(soil_feel_from_m3(0.10), "dry")
        self.assertEqual(soil_feel_from_m3(0.22), "just_right")
        self.assertEqual(soil_feel_from_m3(0.40), "too_wet")

    def test_next_move_uses_forecast_not_generic_drain(self):
        plot = advise(
            crops=["maize", "vegetables"],
            lang="en",
            observed=OBS,
            forecast=FC_DRY,
        )
        self.assertEqual(plot["soilFeel"], "dry")
        self.assertIn("12", plot["rainLine"])
        self.assertIn("jhub", plot["rainLine"].lower())
        self.assertIn("hoe", plot["nextMove"].lower())
        self.assertNotIn("gibe", plot["nextMove"].lower())
        self.assertTrue(any(c["name"] == "maize" for c in plot["crops"]))
        self.assertTrue(any(not c["ok"] for c in plot["alsoPlant"]))

    def test_swahili_next_move(self):
        plot = advise(crops=["maize"], lang="sw", observed=OBS, forecast=FC_DRY)
        self.assertIn("udongo", plot["nextMove"].lower())
        self.assertNotIn("Expected rains have not arrived", plot["nextMove"])

    def test_questions_are_not_the_same_reply(self):
        plot = advise(crops=["maize"], lang="en", observed=OBS, forecast=FC_DRY)
        soil = answer_question("How is my soil?", plot=plot, lang="en")
        rain = answer_question("Is rain coming?", plot=plot, lang="en")
        plant = answer_question("What else can I plant?", plot=plot, lang="en")
        nxt = answer_question("Hello Alma", plot=plot, lang="en")
        self.assertEqual(soil["topic"], "soil")
        self.assertEqual(rain["topic"], "rain")
        self.assertEqual(plant["topic"], "crops")
        self.assertEqual(nxt["topic"], "next")
        texts = {soil["reply"], rain["reply"], plant["reply"], nxt["reply"]}
        self.assertEqual(len(texts), 4)
        self.assertIn("rice", plant["reply"].lower())

    def test_chat_readiness_does_not_repeat_catalog_line(self):
        with (
            patch("services.plot_advice.juja_plot_weather", return_value=OBS),
            patch("services.plot_advice.fetch_plot_forecast", return_value=FC_DRY),
        ):
            a = chat("How is my soil?", include_audio=False, mode="readiness", community="Juja")
            b = chat("Is rain coming this week?", include_audio=False, mode="readiness", community="Juja")
            c = chat("What else can I plant in Juja?", include_audio=False, mode="readiness", community="Juja")
        self.assertEqual(a.get("source"), "plot_advice")
        self.assertEqual(b.get("source"), "plot_advice")
        self.assertEqual(c.get("source"), "plot_advice")
        self.assertNotEqual(a.get("reply"), b.get("reply"))
        self.assertNotEqual(b.get("reply"), c.get("reply"))
        self.assertNotEqual(a.get("plot_topic"), b.get("plot_topic"))
        self.assertIn("soil", (a.get("reply") or "").lower())
        self.assertIn("mm", (b.get("reply") or "").lower())

    def test_december_maize_is_flower_not_planting_date(self):
        with patch("services.plot_advice._month", return_value=12):
            plot = advise(crops=["maize", "sukuma"], lang="en", observed=OBS, forecast=FC_DRY)
        maize = next(c for c in plot["crops"] if c["name"] == "maize")
        self.assertEqual(maize["stage"], "flower")
        self.assertTrue(plot["notPlantingDate"])
        self.assertIn("typical", (maize.get("nowLine") or "").lower())
        self.assertIn("planting date", (plot.get("calendarHonesty") or "").lower())
        cal = next(m for m in maize["months"] if m["month"] == 12)
        self.assertTrue(cal["now"])
        plant_months = [m["month"] for m in maize["months"] if m["mark"] in ("plant", "both")]
        self.assertEqual(plant_months, [3, 4, 10, 11])

    def test_rain_coming_skips_irrigation(self):
        with patch("services.plot_advice._month", return_value=12):
            plot = advise(crops=["maize"], lang="en", observed=OBS, forecast=FC_DRY)
        irr = plot["irrigation"]
        self.assertEqual(irr["action"], "skip_rain")
        self.assertIn("rain", (irr["title"] or "").lower())
        self.assertIn("not a pump", (irr["honesty"] or "").lower())

    def test_calendar_and_irrigation_questions_differ(self):
        with patch("services.plot_advice._month", return_value=12):
            plot = advise(crops=["maize"], lang="en", observed=OBS, forecast=FC_DRY)
        cal = answer_question("When should I plant? Show the crop calendar.", plot=plot, lang="en")
        irr = answer_question("What is my irrigation schedule this week?", plot=plot, lang="en")
        life = answer_question("What stage is the maize lifecycle now?", plot=plot, lang="en")
        self.assertEqual(cal["topic"], "calendar")
        self.assertEqual(irr["topic"], "irrigate")
        self.assertEqual(life["topic"], "lifecycle")
        texts = {cal["reply"], irr["reply"], life["reply"]}
        self.assertEqual(len(texts), 3)
        self.assertIn("typical", (cal["reply"] or "").lower() + (life["reply"] or "").lower())


if __name__ == "__main__":
    unittest.main()
