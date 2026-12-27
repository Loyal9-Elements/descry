import assert from "node:assert/strict";
import test from "node:test";
import { getMoodMatchedHerbs } from "../js/herbs.js";

const herbs = [
  {
    herb_slug: "calendula",
    herb: "Calendula",
    category: "botanical",
    intentions: "Peace, Healing, Protection",
    day: "Sunday",
    toxic_to: "Cats",
    pet_caution: "TRUE",
    reason_to_swap: "Potential pet toxicity.",
    conservation_status: "",
    water_safe: "",
    smoke_free: "TRUE",
    same_vibe_pipe_separated: "marigold | yarrow",
    kitchen_swap_pipe_separated: ""
  },
  {
    herb_slug: "bay",
    herb: "Bay",
    category: "botanical",
    intentions: "Peace",
    day: "Sunday",
    toxic_to: "",
    pet_caution: "",
    reason_to_swap: "",
    conservation_status: "",
    water_safe: "FALSE",
    smoke_free: "",
    same_vibe_pipe_separated: "",
    kitchen_swap_pipe_separated: "thyme"
  },
  {
    herb_slug: "amethyst",
    herb: "Amethyst",
    category: "crystal",
    intentions: "Peace, Healing",
    day: "Sunday",
    toxic_to: "",
    pet_caution: "",
    reason_to_swap: "",
    conservation_status: "",
    water_safe: "",
    smoke_free: "",
    same_vibe_pipe_separated: "",
    kitchen_swap_pipe_separated: ""
  },
  {
    herb_slug: "mugwort",
    herb: "Mugwort",
    category: "botanical",
    intentions: "Peace, Healing",
    day: "Monday",
    toxic_to: "",
    pet_caution: "",
    reason_to_swap: "",
    conservation_status: "",
    water_safe: "",
    smoke_free: "",
    same_vibe_pipe_separated: "",
    kitchen_swap_pipe_separated: ""
  }
];
const intentionRows = [
  { intention: "Peace", heavy: "TRUE", bright: "FALSE" },
  { intention: "Healing", heavy: "TRUE", bright: "FALSE" },
  { intention: "Protection", heavy: "FALSE", bright: "TRUE" }
];

test("herb suggestions match both selected mood intentions and weekday", () => {
  const matches = getMoodMatchedHerbs(herbs, intentionRows, "heavy", "Sunday");
  assert.deepEqual(matches.map(({ herb, intentions }) => ({ herb, intentions })), [
    { herb: "Calendula", intentions: ["Peace", "Healing"] },
    { herb: "Bay", intentions: ["Peace"] }
  ]);
  assert.equal(matches[0].toxic_to, "Cats");
  assert.equal(matches[0].reason_to_swap, "Potential pet toxicity.");
  assert.equal(matches[0].water_safe, "");
  assert.deepEqual(matches[0].same_vibe_candidates, ["marigold", "yarrow"]);
  assert.deepEqual(matches[1].kitchen_swap_candidates, ["thyme"]);
});

test("herb matching ranks overlaps, honors limits, and rejects invalid mood mappings", () => {
  const matches = getMoodMatchedHerbs(herbs, intentionRows, "heavy", "Sunday", 1);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].herb, "Calendula");
  assert.throws(
    () => getMoodMatchedHerbs(herbs, intentionRows, "unknown", "Sunday"),
    /No intention mapping/
  );
  assert.throws(
    () => getMoodMatchedHerbs(herbs, intentionRows, "heavy", "Sunday", 0),
    /positive integer/
  );
});
