const HIGH_ENERGY_RULERS = new Set(["Jupiter", "Mars", "Sun"]);

function isWaningOrNew(phase) {
  return phase === "new" || phase === "third-quarter" ||
    (typeof phase === "string" && phase.startsWith("waning-"));
}

function isWaxingOrFull(phase) {
  return phase === "full" || phase === "first-quarter" ||
    (typeof phase === "string" && phase.startsWith("waxing-"));
}

export function selectMoodReason(mood, context = {}) {
  const candidates = [];
  const phase = context.moonPhaseBucket || "";
  const weather = context.weatherBucket;

  if (context.timeBucket === "pre_sunrise") candidates.push("reason_pre_sunrise");
  if (phase === "full") candidates.push("reason_full_moon");
  if (isWaningOrNew(phase)) candidates.push("reason_waning_or_new");
  if (isWaxingOrFull(phase)) candidates.push("reason_waxing_or_full");
  if (context.elementRelation === "match") candidates.push("reason_element_match");
  if (context.elementRelation === "contrast") candidates.push("reason_element_contrast");
  if (HIGH_ENERGY_RULERS.has(context.weekdayRuler)) candidates.push("reason_high_energy_ruler");
  if (weather === "clear") candidates.push("reason_weather_clear");
  if (weather === "wind") candidates.push("reason_weather_wind");
  if (["gray", "cloudy", "wet"].includes(weather)) candidates.push("reason_weather_gray");
  candidates.push("reason_default");

  for (const key of candidates) {
    const text = mood[key];
    if (typeof text === "string" && text.trim()) return { key, text };
  }

  throw new Error(`Mood ${mood.mood_key || "(unknown)"} has no usable reading reason.`);
}

export function interpolateReading(template, values) {
  if (typeof template !== "string" || !template.trim()) {
    throw new Error("Reading template must be a non-empty string.");
  }

  return template.replace(/\{([^{}]+)\}/g, (placeholder, key) => {
    const value = values[key];
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`Reading template value is unavailable: ${key}.`);
    }
    return value.trim();
  });
}

function getMoonFrame(correspondence, moonPhaseBucket) {
  const frameKey = moonPhaseBucket === "new"
    ? "new"
    : moonPhaseBucket === "full"
      ? "full"
      : isWaningOrNew(moonPhaseBucket)
        ? "waning"
        : isWaxingOrFull(moonPhaseBucket)
          ? "waxing"
          : null;
  if (!frameKey) throw new Error(`Unknown Moon phase bucket: ${moonPhaseBucket || "(missing)"}.`);

  const frame = correspondence[`moon_framing_${frameKey}`];
  if (typeof frame !== "string" || !frame.trim()) {
    throw new Error(`Missing ${frameKey} Moon framing for ${correspondence.day}.`);
  }
  return frame.trim();
}

function getLocalDayOrdinal(date, timeZone) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new RangeError("A valid date is required to rotate daily reading copy.");
  }

  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  const dayStart = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  return Math.floor(dayStart / 86400000);
}

function splitPipeList(value, field, day) {
  if (typeof value !== "string") {
    throw new Error(`Missing ${field} for ${day}.`);
  }
  const items = value.split("|").map((item) => item.trim()).filter(Boolean);
  if (!items.length) throw new Error(`No usable ${field} for ${day}.`);
  return items;
}

export function buildRotatingDailyCopy(correspondence, moonPhaseBucket, date = new Date(), timeZone = "UTC") {
  const templates = [
    correspondence.mad_libs_template_1,
    correspondence.mad_libs_template_2,
    correspondence.mad_libs_template_3
  ].filter((template) => typeof template === "string" && template.trim());
  if (!templates.length) throw new Error(`No daily reading templates are available for ${correspondence.day}.`);

  const friendlyLines = splitPipeList(
    correspondence.friendly_lines_pipe_separated,
    "friendly lines",
    correspondence.day
  );
  const weekdayNumber = Number(correspondence.weekday_number);
  if (!Number.isInteger(weekdayNumber) || weekdayNumber < 0 || weekdayNumber > 6) {
    throw new Error(`Invalid weekday number for ${correspondence.day}.`);
  }

  const rotation = getLocalDayOrdinal(date, timeZone) + weekdayNumber;
  const templateIndex = ((rotation % templates.length) + templates.length) % templates.length;
  const friendlyIndex = ((rotation + 1) % friendlyLines.length + friendlyLines.length) % friendlyLines.length;
  const moonFrame = getMoonFrame(correspondence, moonPhaseBucket);
  return interpolateReading(templates[templateIndex], {
    day: correspondence.day,
    ideal_label: correspondence.ideal_label,
    backup_label: correspondence.backup_label,
    friendly_line: friendlyLines[friendlyIndex],
    moon_frame: moonFrame
  });
}
