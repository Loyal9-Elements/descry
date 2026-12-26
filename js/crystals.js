function normalize(value) {
  return value.trim().toLocaleLowerCase();
}

function splitIntentions(value) {
  return value.split(",").map((intention) => intention.trim()).filter(Boolean);
}

export function getMoodMatchedCrystals(crystals, intentionRows, moodKey, day, limit = 3) {
  if (!Array.isArray(crystals) || !Array.isArray(intentionRows)) {
    throw new TypeError("Crystal and intention data must be arrays.");
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("Crystal suggestion limit must be a positive integer.");
  }

  const mappedMood = intentionRows.some((row) =>
    Object.prototype.hasOwnProperty.call(row, moodKey)
  );
  if (!mappedMood) throw new Error(`No intention mapping exists for mood "${moodKey}".`);

  const matchingIntentions = new Set(intentionRows
    .filter((row) => row[moodKey].trim().toUpperCase() === "TRUE")
    .map((row) => normalize(row.intention)));
  if (!matchingIntentions.size) return [];

  return crystals
    .filter((crystal) => normalize(crystal.day || "") === normalize(day))
    .map((crystal) => ({
      crystal: crystal.crystal.trim(),
      intentions: splitIntentions(crystal.intentions)
        .filter((intention) => matchingIntentions.has(normalize(intention)))
    }))
    .filter((crystal) => crystal.crystal && crystal.intentions.length)
    .sort((left, right) =>
      right.intentions.length - left.intentions.length ||
      left.crystal.localeCompare(right.crystal)
    )
    .slice(0, limit);
}
