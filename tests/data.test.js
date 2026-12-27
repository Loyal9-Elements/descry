import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const data = JSON.parse(readFileSync(new URL("../data/app-data.json", import.meta.url), "utf8"));

test("generated app data contains all current mood, weekday, and herb records", () => {
  assert.equal(data.moods.length, 5);
  assert.equal(data.correspondences.length, 7);
  assert.equal(data.herbs.length, 233);
});

test("human-reviewed records keep unknown safety cells blank", () => {
  const mint = data.herbs.find((herb) => herb.herb_slug === "mint");
  assert.ok(mint);
  assert.equal(mint.review_status, "REVIEWED-BY-HUMAN");
  assert.equal(mint.water_safe, "");
  assert.equal(mint.smoke_free, "");
  assert.equal(mint.pet_caution, "");
  assert.equal(mint.pantry_ok, "");
});

test("generated app data includes draft substitution candidate fields", () => {
  const agrimony = data.herbs.find((herb) => herb.herb_slug === "agrimony");
  assert.ok(agrimony);
  assert.equal(agrimony.same_vibe_pipe_separated, "black-pepper | thyme");
  assert.equal(agrimony.kitchen_swap_pipe_separated, "black-pepper | thyme");
});

test("Mint is included without inferring unknown safety or pantry flags", () => {
  const mint = data.herbs.find((herb) => herb.herb_slug === "mint");
  assert.ok(mint);
  assert.equal(mint.intentions, "Prosperity");
  assert.equal(mint.water_safe, "");
  assert.equal(mint.smoke_free, "");
  assert.equal(mint.pet_caution, "");
  assert.equal(mint.pantry_ok, "");
  assert.equal(mint.same_vibe_pipe_separated, "");
  assert.equal(mint.kitchen_swap_pipe_separated, "");
});

test("the guide's garden sage name resolves to the existing Garden Sage entry", () => {
  const sage = data.herbs.find((herb) => herb.herb_slug === "garden-sage");
  assert.ok(sage);
  assert.equal(sage.aliases_pipe_separated, "sage");
});

test("crystal recommendations are limited to mood intentions and weekdays", () => {
  const suggestions = data.crystal_recommendations.heavy.Saturday;
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.every((item) =>
    item.crystal && item.intentions.length > 0 && !Object.hasOwn(item, "meaning")
  ));
});

test("herb recommendations match mood and weekday while preserving unknown safety fields", () => {
  const suggestions = data.herb_recommendations.heavy.Thursday;
  assert.ok(suggestions.length > 0 && suggestions.length <= 3);
  assert.ok(suggestions.every((item) =>
    item.herb &&
    item.intentions.length > 0 &&
    ["", "TRUE", "FALSE"].includes(item.water_safe) &&
    ["", "TRUE", "FALSE"].includes(item.smoke_free)
  ));
});
