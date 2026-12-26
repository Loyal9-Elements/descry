import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateRisingSign,
  getRisingReading,
  resolveLocalBirthTime
} from "../js/birthchart.js";

const losAngeles = {
  latitude: 34.05,
  longitude: -118.25,
  timeZone: "America/Los_Angeles"
};

test("local birth time resolves with the IANA zone's historical offset", () => {
  const result = resolveLocalBirthTime("1990-01-01", "09:30", losAngeles.timeZone);

  assert.equal(result.status, "unique");
  assert.equal(result.candidates[0].toISOString(), "1990-01-01T17:30:00.000Z");
});

test("daylight-saving gaps are rejected and repeated times require a choice", () => {
  assert.equal(
    resolveLocalBirthTime("2026-03-08", "02:30", losAngeles.timeZone).status,
    "nonexistent"
  );
  const repeated = resolveLocalBirthTime("2026-11-01", "01:30", losAngeles.timeZone);

  assert.equal(repeated.status, "ambiguous");
  assert.deepEqual(
    repeated.candidates.map((candidate) => candidate.toISOString()),
    ["2026-11-01T08:30:00.000Z", "2026-11-01T09:30:00.000Z"]
  );
});

test("invalid local date/time and time zones are reported", () => {
  assert.equal(resolveLocalBirthTime("2001-02-29", "12:00", losAngeles.timeZone).status, "invalid");
  assert.equal(resolveLocalBirthTime("2000-01-01", "25:00", losAngeles.timeZone).status, "invalid");
  assert.equal(resolveLocalBirthTime("2000-01-01", "12:00", "Not/AZone").status, "invalid-time-zone");
});

test("incomplete Rising readings identify which profile details are missing", () => {
  assert.deepEqual(
    getRisingReading("1990-01-01", "09:30", null),
    { status: "incomplete", missing: ["birthLocation"] }
  );
  assert.deepEqual(
    getRisingReading("1990-01-01", "", losAngeles),
    { status: "incomplete", missing: ["birthTime"] }
  );
});

test("Ascendant matches a separately calculated Los Angeles fixture", () => {
  const result = getRisingReading("1990-01-01", "09:30", losAngeles);

  assert.equal(result.status, "ready");
  assert.equal(result.sign, "Aquarius");
  assert.ok(Math.abs(result.longitude - 323.575) < 0.02);
});

test("ambiguous time choice changes the selected instant and bad coordinates are rejected", () => {
  const earlier = getRisingReading("2026-11-01", "01:30", losAngeles, "earlier");
  const later = getRisingReading("2026-11-01", "01:30", losAngeles, "later");

  assert.equal(earlier.sign, "Leo");
  assert.equal(later.sign, "Virgo");
  assert.equal(
    getRisingReading("1990-01-01", "09:30", { ...losAngeles, latitude: 91 }).status,
    "invalid-location"
  );
  assert.throws(() => calculateRisingSign(new Date(), 91, -118), /latitude/i);
});
