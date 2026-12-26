import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCatchUpCopy,
  deleteSnapshot,
  diffCheckIn,
  formatElapsed,
  getSnapshotKey,
  loadSnapshot,
  saveSnapshot
} from "../js/checkin.js";

function useMemoryStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
}

test("check-in snapshots are per-profile and round location coordinates", () => {
  useMemoryStorage();
  const snapshot = saveSnapshot("friend-1", {
    mood: "steady",
    tempF: 62.4,
    coords: { lat: 33.812, lon: -117.91 }
  });
  assert.equal(snapshot.tempF, 62);
  assert.deepEqual(snapshot.coordsRounded, { lat: 33.8, lon: -117.9 });
  assert.equal(loadSnapshot("friend-1").mood, "steady");
  assert.equal(loadSnapshot("friend-2"), null);
  deleteSnapshot("friend-1");
  assert.equal(loadSnapshot("friend-1"), null);
});

test("elapsed time and temperature thresholds produce meaningful catch-up", () => {
  assert.equal(formatElapsed(0, 38 * 60000), "38 min");
  assert.equal(formatElapsed(0, (4 * 60 + 12) * 60000), "4 hours and 12 min");
  const previous = {
    timestamp: 0,
    planetaryDay: "Friday / Venus",
    moonSign: "Leo",
    moonPhaseBucket: "full",
    timeBucket: "morning",
    planetaryHour: null,
    weatherBucket: "clear",
    tempF: 60,
    mood: "steady",
    coordsRounded: { lat: 34, lon: -118 }
  };
  const current = {
    ...previous,
    timestamp: 60000,
    tempF: 66,
    coords: { lat: 34, lon: -118 }
  };
  const diff = diffCheckIn(previous, current, 60000);
  assert.ok(diff.changed.some((item) => item.key === "temp"));
  assert.ok(buildCatchUpCopy(diff, current).pills.some((pill) => pill.target === "weather"));
});

test("clearing or changing a saved location is included in the catch-up diff", () => {
  const previous = {
    timestamp: 0,
    coordsRounded: { lat: 34, lon: -118 }
  };
  const cleared = diffCheckIn(previous, { timestamp: 60000, coords: null }, 60000);
  const moved = diffCheckIn(previous, {
    timestamp: 60000,
    coords: { lat: 35, lon: -118 }
  }, 60000);

  assert.ok(cleared.changed.some((item) => item.key === "location"));
  assert.ok(moved.changed.some((item) => item.key === "location"));
});

test("same-day weather and time-bucket changes remain catch-up layers", () => {
  const previous = {
    timestamp: 0,
    planetaryDay: "Friday / Venus",
    moonSign: "Leo",
    moonPhaseBucket: "full",
    timeBucket: "morning",
    weatherBucket: "clear",
    mood: "steady"
  };
  const current = {
    ...previous,
    timestamp: 60000,
    timeBucket: "afternoon",
    weatherBucket: "wet"
  };
  const diff = diffCheckIn(previous, current, 60000);
  assert.deepEqual(diff.changed.map((item) => item.key), ["timeBucket", "weatherBucket"]);
  assert.ok(buildCatchUpCopy(diff, current).pills.some((pill) => pill.target === "weather"));
});

test("planetary-hour changes appear as a catch-up action", () => {
  const previous = {
    timestamp: 0,
    planetaryHour: "Sun · 1st daylight hour",
    mood: "steady"
  };
  const current = {
    ...previous,
    timestamp: 60000,
    planetaryHour: "Venus · 2nd daylight hour"
  };
  const diff = diffCheckIn(previous, current, 60000);

  assert.deepEqual(diff.changed.map((item) => item.key), ["planetaryHour"]);
  assert.ok(buildCatchUpCopy(diff, current).pills.some((pill) => pill.target === "hour"));
});

test("snapshot corruption is surfaced instead of silently ignored", () => {
  useMemoryStorage();
  localStorage.setItem(getSnapshotKey("broken"), "{");
  assert.throws(() => loadSnapshot("broken"), /invalid/i);
});
