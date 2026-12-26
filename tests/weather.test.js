import assert from "node:assert/strict";
import test from "node:test";
import {
  buildForecastUrl,
  convertForecastUnits,
  findNextForecastHour,
  formatApiTime,
  formatTemperature,
  getWeatherBucket,
  getWeatherCondition,
  isWeatherFresh,
  WEATHER_STALE_AFTER_MS
} from "../js/weather.js";

test("forecast URL requests the selected units and local timezone", () => {
  const url = new URL(buildForecastUrl({ latitude: 34.05, longitude: -118.25 }, "C"));
  assert.equal(url.searchParams.get("temperature_unit"), "celsius");
  assert.equal(url.searchParams.get("wind_speed_unit"), "kmh");
  assert.equal(url.searchParams.get("timezone"), "auto");
  assert.match(url.searchParams.get("current"), /is_day/);
});

test("weather conditions select day and night icons and bucket severe changes", () => {
  assert.equal(getWeatherCondition(0, true).icon, "weather-clear-day");
  assert.equal(getWeatherCondition(0, false).icon, "weather-clear-night");
  assert.equal(getWeatherBucket({ current: { weather_code: 61, wind_speed_10m: 4, temperature_2m: 60 } }), "wet");
  assert.equal(getWeatherBucket({ current: { weather_code: 0, wind_speed_10m: 28, temperature_2m: 60 } }), "wind");
});

test("temperature conversion preserves the source forecast and formats units", () => {
  const source = {
    current: { temperature_2m: 68, apparent_temperature: 66, wind_speed_10m: 10 },
    hourly: { temperature_2m: [68, 50], time: [] }
  };
  const converted = convertForecastUnits(source, "F", "C");
  assert.equal(Math.round(converted.current.temperature_2m), 20);
  assert.equal(source.current.temperature_2m, 68);
  assert.equal(formatTemperature(20.2, "C"), "20°C");
});

test("weather is fresh only within its age window and never when timestamped in the future", () => {
  const savedAt = 1_000_000;
  assert.equal(isWeatherFresh(savedAt, savedAt), true);
  assert.equal(isWeatherFresh(savedAt, savedAt + WEATHER_STALE_AFTER_MS), true);
  assert.equal(isWeatherFresh(savedAt, savedAt + WEATHER_STALE_AFTER_MS + 1), false);
  assert.equal(isWeatherFresh(savedAt + 1, savedAt), false);
  assert.equal(isWeatherFresh(Number.NaN, savedAt), false);
});

test("next-hour forecast and local wall-clock formatter use API time strings", () => {
  const next = findNextForecastHour({
    current: { time: "2026-12-25T17:25" },
    hourly: {
      time: ["2026-12-25T17:00", "2026-12-25T18:00"],
      temperature_2m: [62, 54],
      precipitation_probability: [10, 20]
    }
  });
  assert.equal(next.temperature, 54);
  assert.equal(next.precipitationProbability, 20);
  assert.equal(formatApiTime("2026-12-25T18:00", "en-US"), "6:00 PM");
});
