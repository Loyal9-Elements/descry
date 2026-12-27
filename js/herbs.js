function normalize(value) {
  return value.trim().toLocaleLowerCase();
}

function splitIntentions(value) {
  return value.split(",").map((intention) => intention.trim()).filter(Boolean);
}

function splitCandidates(value) {
  return value.split("|").map((candidate) => candidate.trim()).filter(Boolean);
}

export function getMoodMatchedHerbs(herbs, intentionRows, moodKey, day, limit = 3) {
  if (!Array.isArray(herbs) || !Array.isArray(intentionRows)) {
    throw new TypeError("Herb and intention data must be arrays.");
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("Herb suggestion limit must be a positive integer.");
  }

  const mappedMood = intentionRows.some((row) =>
    Object.prototype.hasOwnProperty.call(row, moodKey)
  );
  if (!mappedMood) throw new Error(`No intention mapping exists for mood "${moodKey}".`);

  const matchingIntentions = new Set(intentionRows
    .filter((row) => row[moodKey].trim().toUpperCase() === "TRUE")
    .map((row) => normalize(row.intention)));
  if (!matchingIntentions.size) return [];

  return herbs
    .filter((herb) =>
      normalize(herb.category || "") === "botanical" &&
      normalize(herb.day || "") === normalize(day)
    )
    .map((herb) => {
      const intentions = splitIntentions(herb.intentions)
        .filter((intention) => matchingIntentions.has(normalize(intention)));
      return {
        herb_slug: herb.herb_slug,
        herb: herb.herb.trim(),
        intentions,
        toxic_to: herb.toxic_to.trim(),
        pet_caution: herb.pet_caution.trim(),
        reason_to_swap: herb.reason_to_swap.trim(),
        conservation_status: herb.conservation_status.trim(),
        water_safe: herb.water_safe.trim(),
        smoke_free: herb.smoke_free.trim(),
        same_vibe_pipe_separated: herb.same_vibe_pipe_separated.trim(),
        kitchen_swap_pipe_separated: herb.kitchen_swap_pipe_separated.trim()
      };
    })
    .filter((herb) => herb.herb && herb.intentions.length)
    .sort((left, right) =>
      right.intentions.length - left.intentions.length ||
      left.herb.localeCompare(right.herb)
    )
    .slice(0, limit)
    .map((herb) => ({
      ...herb,
      same_vibe_candidates: splitCandidates(herb.same_vibe_pipe_separated),
      kitchen_swap_candidates: splitCandidates(herb.kitchen_swap_pipe_separated)
    }));
}
