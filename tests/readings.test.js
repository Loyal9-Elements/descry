import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildMoodDialogue,
  buildRotatingDailyCopy,
  buildWeatherInvitation,
  interpolateReading,
  selectMoodReason,
  shouldMentionWeather
} from "../js/readings.js";

const data = JSON.parse(readFileSync(new URL("../data/app-data.json", import.meta.url), "utf8"));

test("mood reasons prefer applicable live conditions and fall back to the default", () => {
  const heavy = data.moods.find((mood) => mood.mood_key === "heavy");
  assert.equal(selectMoodReason(heavy, {
    timeBucket: "pre_sunrise",
    moonPhaseBucket: "waning-crescent",
    weatherBucket: "gray"
  }).key, "reason_waning_or_new");

  const foggy = data.moods.find((mood) => mood.mood_key === "foggy");
  assert.equal(selectMoodReason(foggy, {
    timeBucket: "pre_sunrise",
    moonPhaseBucket: "full"
  }).key, "reason_pre_sunrise");

  const restless = data.moods.find((mood) => mood.mood_key === "restless");
  assert.equal(selectMoodReason(restless, {
    weekdayRuler: "Mars",
    weatherBucket: "wind"
  }).key, "reason_high_energy_ruler");

  const bright = data.moods.find((mood) => mood.mood_key === "bright");
  assert.equal(selectMoodReason(bright, {
    moonPhaseBucket: "waxing-gibbous",
    elementRelation: "match",
    weatherBucket: "clear"
  }).key, "reason_waxing_or_full");

  for (const mood of data.moods) {
    assert.equal(selectMoodReason(mood).key, "reason_default");
  }
  assert.match(restless.reason_full_moon, /Some traditions/);
  assert.match(restless.reason_full_moon, /doesn't explain how you're feeling/);
  assert.match(heavy.reason_weather_gray, /If that is affecting your energy/);
});

test("selected reasons interpolate current sky details and never leave placeholders", () => {
  const heavy = data.moods.find((mood) => mood.mood_key === "heavy");
  const selected = selectMoodReason(heavy, { moonPhaseBucket: "new" });
  const copy = interpolateReading(selected.text, {
    weekday_ruler: "Venus",
    moon_phase: "New Moon",
    moon_sign: "Taurus",
    sun_sign: "Libra"
  });

  assert.match(copy, /New Moon/);
  assert.doesNotMatch(copy, /\{[^}]+\}/);
  assert.throws(() => interpolateReading("Hello {missing}", {}), /unavailable: missing/i);
});

test("daily Mad Libs copy is stable within a local day and rotates across days", () => {
  const sunday = data.correspondences.find((item) => item.day === "Sunday");
  const firstDate = new Date("2026-06-21T12:00:00Z");
  const first = buildRotatingDailyCopy(sunday, "waxing-crescent", firstDate, "UTC");
  const repeated = buildRotatingDailyCopy(sunday, "waxing-crescent", firstDate, "UTC");
  const nextDay = buildRotatingDailyCopy(
    sunday,
    "waxing-crescent",
    new Date("2026-06-22T12:00:00Z"),
    "UTC"
  );

  assert.equal(first, repeated);
  assert.notEqual(first, nextDay);
  assert.ok(first.includes(sunday.moon_framing_waxing));
  assert.doesNotMatch(first, /\{[^}]+\}/);
});

test("daily copy uses the matching Moon-phase frame", () => {
  const monday = data.correspondences.find((item) => item.day === "Monday");
  const cases = [
    ["new", "new"],
    ["waxing-gibbous", "waxing"],
    ["full", "full"],
    ["waning-crescent", "waning"]
  ];

  for (const [phase, frame] of cases) {
    const copy = buildRotatingDailyCopy(monday, phase, new Date("2026-06-21T12:00:00Z"), "UTC");
    assert.ok(copy.includes(monday[`moon_framing_${frame}`]), `Missing ${frame} frame for ${phase}`);
  }
});

test("every weekday has usable rotating copy for each Moon-phase family", () => {
  const phases = ["new", "waxing-crescent", "full", "waning-gibbous"];
  for (const correspondence of data.correspondences) {
    for (const phase of phases) {
      const copy = buildRotatingDailyCopy(
        correspondence,
        phase,
        new Date("2026-06-21T12:00:00Z"),
        "UTC"
      );
      assert.ok(copy.length > 0, `Missing ${phase} copy for ${correspondence.day}`);
    }
  }
});

test("mood dialogue rotates predictably and uses an optional preferred name sparingly", () => {
  const options = {
    date: new Date("2026-06-21T12:00:00Z"),
    timeZone: "UTC",
    preferredName: "Sam"
  };
  const first = buildMoodDialogue("bright", options);
  const repeated = buildMoodDialogue("bright", options);
  const nextDay = buildMoodDialogue("bright", {
    ...options,
    date: new Date("2026-06-22T12:00:00Z")
  });

  assert.deepEqual(first, repeated);
  assert.notEqual(first.variantIndex, nextDay.variantIndex);
  assert.equal(first.variantIndex, 0);
  assert.match(first.opening, /^Hey Sam,/);
  assert.doesNotMatch(nextDay.opening, /Sam/);
  assert.ok(first.question.endsWith("?"));
});

test("weather is an occasional invitation, with a specific warm-clear Bright option", () => {
  assert.equal(shouldMentionWeather("bright", "clear", 75, 2), true);
  assert.equal(shouldMentionWeather("heavy", "gray", 60, 0), true);
  assert.equal(shouldMentionWeather("steady", "clear", 75, 1), false);

  const copy = buildWeatherInvitation({
    moodKey: "bright",
    weatherBucket: "clear",
    temperatureF: 75,
    temperatureLabel: "75°F",
    weatherPlace: "your area",
    variantIndex: 2
  });
  assert.match(copy, /75°F/);
  assert.match(copy, /feels comfortable/i);
});
