import assert from "node:assert/strict";
import test from "node:test";
import * as Astronomy from "../js/vendor/astronomy.js";
import {
  getEffectiveWeekday,
  getMoonReading,
  getPlanetaryHour,
  getSolarEvents
} from "../js/sky.js";

test("moon reading agrees with an exact full-moon event", () => {
  const fullMoon = Astronomy.SearchMoonPhase(180, new Date("2026-01-01T00:00:00Z"), 40);
  assert.ok(fullMoon);

  const reading = getMoonReading(fullMoon.date);
  assert.equal(reading.name, "Full Moon");
  assert.ok(reading.illumination >= 99);
  assert.ok(reading.ageDays >= 13 && reading.ageDays <= 16);
  assert.ok(reading.sign);
});

test("solar events are returned as ordered instants for a known location", () => {
  const events = getSolarEvents(34.05, -118.25, new Date("2026-06-21T07:00:00Z"));
  assert.ok(events.sunrise instanceof Date);
  assert.ok(events.sunset instanceof Date);
  assert.ok(events.sunset > events.sunrise);
});

test("weekday rolls back only before the local sunrise", () => {
  const sunrise = new Date("2026-12-26T14:00:00Z");
  assert.equal(getEffectiveWeekday(new Date("2026-12-26T13:00:00Z"), sunrise, "America/Los_Angeles"), "Friday");
  assert.equal(getEffectiveWeekday(new Date("2026-12-26T14:30:00Z"), sunrise, "America/Los_Angeles"), "Saturday");
});

test("planetary day and night hours follow the weekday and Chaldean sequence", () => {
  const latitude = 34.05;
  const longitude = -118.25;
  const timeZone = "America/Los_Angeles";
  const solar = getSolarEvents(latitude, longitude, new Date("2026-06-21T08:00:00Z"));
  assert.ok(solar.sunrise);
  assert.ok(solar.sunset);

  const firstDaylightHour = getPlanetaryHour(
    latitude,
    longitude,
    new Date(solar.sunrise.getTime() + 60_000),
    timeZone
  );
  assert.equal(firstDaylightHour.weekday, "Sunday");
  assert.equal(firstDaylightHour.planet, "Sun");
  assert.equal(firstDaylightHour.hourNumber, 1);
  assert.equal(firstDaylightHour.period, "daylight");
  assert.ok(firstDaylightHour.start <= new Date(solar.sunrise.getTime() + 60_000));
  assert.ok(firstDaylightHour.end > new Date(solar.sunrise.getTime() + 60_000));

  const firstNightHour = getPlanetaryHour(
    latitude,
    longitude,
    new Date(solar.sunset.getTime() + 60_000),
    timeZone
  );
  assert.equal(firstNightHour.weekday, "Sunday");
  assert.equal(firstNightHour.planet, "Jupiter");
  assert.equal(firstNightHour.hourNumber, 1);
  assert.equal(firstNightHour.period, "night");
});

test("planetary hours are unavailable when local solar events cannot be found", () => {
  assert.equal(
    getPlanetaryHour(89, 0, new Date("2026-12-21T12:00:00Z"), "UTC"),
    null
  );
});

test("solar event coordinates are range checked", () => {
  assert.throws(() => getSolarEvents(91, 0), RangeError);
  assert.throws(() => getSolarEvents(0, 181), RangeError);
});
