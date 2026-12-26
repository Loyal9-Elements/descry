import assert from "node:assert/strict";
import test from "node:test";
import { getMoodMatchedCrystals } from "../js/crystals.js";

const crystals = [
  { crystal: "Carnelian", intentions: "Confidence, Creativity, Protection", day: "Tuesday" },
  { crystal: "Rose Quartz", intentions: "Love, Healing, Peace", day: "Friday" },
  { crystal: "Clear Quartz", intentions: "Cleansing, Healing, Wisdom", day: "Friday" },
  { crystal: "Moonstone", intentions: "Peace, New Beginnings", day: "Monday" }
];
const intentionRows = [
  { intention: "Peace", heavy: "TRUE", bright: "FALSE" },
  { intention: "Healing", heavy: "TRUE", bright: "FALSE" },
  { intention: "Confidence", heavy: "FALSE", bright: "TRUE" }
];

test("crystal suggestions must match both selected mood intentions and weekday", () => {
  const matches = getMoodMatchedCrystals(crystals, intentionRows, "heavy", "Friday");

  assert.deepEqual(matches, [
    { crystal: "Rose Quartz", intentions: ["Healing", "Peace"] },
    { crystal: "Clear Quartz", intentions: ["Healing"] }
  ]);
});

test("crystal matching ranks stronger intention overlaps and honors the result limit", () => {
  const matches = getMoodMatchedCrystals(crystals, intentionRows, "heavy", "Friday", 1);

  assert.deepEqual(matches, [
    { crystal: "Rose Quartz", intentions: ["Healing", "Peace"] }
  ]);
});

test("unknown mood mappings and invalid suggestion limits are explicit errors", () => {
  assert.throws(
    () => getMoodMatchedCrystals(crystals, intentionRows, "unknown", "Friday"),
    /No intention mapping/
  );
  assert.throws(
    () => getMoodMatchedCrystals(crystals, intentionRows, "heavy", "Friday", 0),
    /positive integer/
  );
});
