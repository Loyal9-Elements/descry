const HIGH_ENERGY_RULERS = new Set(["Jupiter", "Mars", "Sun"]);
const MOOD_DIALOGUE = {
  heavy: [
    { opening: "Heavy is welcome here. You don't have to explain it.", question: "Would it help to let one thing wait until later?" },
    { opening: "I'm glad you checked in. No bright side required.", question: "What would make the next hour a little gentler?" },
    { opening: "We can meet today where it is; no forcing a smile.", question: "Want to choose one small thing for now and leave the rest for later?" }
  ],
  restless: [
    { opening: "Restless can be a lot to hold.", question: "Want to get one thought out of your head and onto paper?" },
    { opening: "That too-many-tabs feeling is exhausting; no need to untangle it all at once.", question: "What can wait until tomorrow?" },
    { opening: "We don't have to solve the whole week in one sitting.", question: "Would a short reset help, or would you rather just name it and move on?" }
  ],
  foggy: [
    { opening: "Foggy counts as an answer. You don't need to force a big start.", question: "What's the easiest next step you can see?" },
    { opening: "A slow start is still a start.", question: "Want to pick one small win—or leave the list alone for now?" },
    { opening: "Let's keep the bar kind today.", question: "What would make the next ten minutes easier?" }
  ],
  steady: [
    { opening: "Steady sounds like a good place to meet yourself.", question: "Anything you want to keep simple today?" },
    { opening: "Nothing needs fixing just because you checked in.", question: "What would you like to give your attention to?" },
    { opening: "Ordinary and enough can be lovely.", question: "Want to protect a little space for what's working?" }
  ],
  bright: [
    { opening: "Bright—I'm glad there's a little lift here today.", question: "What do you want to spend a little of it on?" },
    { opening: "That hopeful energy is yours; you don't owe all of it away.", question: "What sounds fun or meaningful today?" },
    { opening: "A little lightness can be lovely.", question: "What would you enjoy before the day fills up?" }
  ]
};

const WEATHER_INVITATIONS = {
  clear: [
    "It's clear and {temperature} in {place}. If you're nearby and fresh air sounds good, you could enjoy a few minutes of it.",
    "The forecast for {place} is clear at {temperature}; if you're there and that's your kind of day, maybe take a little time in the daylight."
  ],
  cloudy: [
    "It's cloudy outside. If a little daylight sounds good, a window-side pause is an option.",
    "Clouds are around today; you could find a cozy spot or step out for a moment, whichever sounds better."
  ],
  gray: [
    "It's gray outside. If that changes what sounds good, a cozy indoor moment is there for you.",
    "Fog or snow is in the forecast; take the day at your own pace and choose what feels comfortable."
  ],
  wet: [
    "It's wet outside; an indoor pause or a little rain-watching are both options, if either appeals.",
    "Rain is around. If you're heading out, you may want a layer or umbrella; otherwise, no need to make plans around it."
  ],
  wind: [
    "It's breezy outside. If you head out, a layer might feel good; if not, let the wind stay outside.",
    "There's some wind around. Fresh air is an option, but so is staying cozy."
  ],
  cold: [
    "It's {temperature} in {place}. If you're heading out there, an extra layer may be welcome.",
    "The forecast for {place} is {temperature}; a warm layer could be useful if you're there and heading out."
  ]
};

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

function getProfileOffset(profileId) {
  let hash = 0;
  for (const character of profileId || "") {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function positiveModulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

export function buildMoodDialogue(moodKey, {
  date = new Date(),
  timeZone = "UTC",
  profileId = "",
  preferredName = ""
} = {}) {
  const variants = MOOD_DIALOGUE[moodKey];
  if (!variants) throw new Error(`No mood dialogue is available for ${moodKey}.`);

  const variantIndex = positiveModulo(
    getLocalDayOrdinal(date, timeZone) + getProfileOffset(profileId),
    variants.length
  );
  const variant = variants[variantIndex];
  const name = typeof preferredName === "string" ? preferredName.trim() : "";
  const opening = name && variantIndex === 0
    ? `Hey ${name}, ${variant.opening[0].toLowerCase()}${variant.opening.slice(1)}`
    : variant.opening;
  return { opening, question: variant.question, variantIndex };
}

export function shouldMentionWeather(moodKey, weatherBucket, temperatureF, variantIndex) {
  if (!weatherBucket) return false;
  if (
    moodKey === "bright" &&
    weatherBucket === "clear" &&
    Number.isFinite(temperatureF) &&
    temperatureF >= 70 &&
    temperatureF <= 82
  ) {
    return true;
  }
  return variantIndex === 0;
}

export function buildWeatherInvitation({
  moodKey,
  weatherBucket,
  temperatureF,
  temperatureLabel,
  weatherPlace,
  variantIndex
}) {
  if (!weatherBucket) return "";
  const place = typeof weatherPlace === "string" && weatherPlace.trim()
    ? weatherPlace.trim()
    : "your saved weather location";
  if (
    moodKey === "bright" &&
    weatherBucket === "clear" &&
    Number.isFinite(temperatureF) &&
    temperatureF >= 70 &&
    temperatureF <= 82 &&
    temperatureLabel
  ) {
    return variantIndex % 2 === 0
      ? `It's clear and around ${temperatureLabel} in ${place}—if that feels comfortable where you are, maybe enjoy a little of the warmth.`
      : `Clear skies and ${temperatureLabel} in ${place}; if the warmth sounds good, take a little time with it.`;
  }

  const templates = WEATHER_INVITATIONS[weatherBucket];
  if (!templates) return "";
  const template = templates[positiveModulo(variantIndex, templates.length)];
  if (template.includes("{temperature}")) {
    if (!temperatureLabel) return "";
    return interpolateReading(template, {
      temperature: temperatureLabel,
      place
    });
  }
  return template;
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
