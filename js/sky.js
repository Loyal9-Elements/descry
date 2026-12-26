import * as Astronomy from "./vendor/astronomy.js";

const ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces"
];

const MOON_PHASES = [
  ["New Moon", "new"],
  ["Waxing Crescent", "waxing-crescent"],
  ["First Quarter", "first-quarter"],
  ["Waxing Gibbous", "waxing-gibbous"],
  ["Full Moon", "full"],
  ["Waning Gibbous", "waning-gibbous"],
  ["Third Quarter", "third-quarter"],
  ["Waning Crescent", "waning-crescent"]
];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAY_RULERS = {
  Sunday: "Sun",
  Monday: "Moon",
  Tuesday: "Mars",
  Wednesday: "Mercury",
  Thursday: "Jupiter",
  Friday: "Venus",
  Saturday: "Saturn"
};
const CHALDEAN_ORDER = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"];

function normalizeDegrees(angle) {
  return ((angle % 360) + 360) % 360;
}

function phaseIcon(name, illumination) {
  if (name.includes("Crescent")) {
    const direction = name.startsWith("Waxing") ? "waxing" : "waning";
    const maxVariant = direction === "waxing" ? 5 : 6;
    const variant = Math.max(1, Math.min(maxVariant, Math.round(illumination / 50 * 5)));
    return `moon-${direction}-crescent-${String(variant).padStart(2, "0")}`;
  }
  if (name.includes("Gibbous")) {
    const variant = Math.max(1, Math.min(6, Math.round((illumination - 50) / 50 * 5) + 1));
    const direction = name.startsWith("Waxing") ? "waxing" : "waning";
    return `moon-${direction}-gibbous-${String(variant).padStart(2, "0")}`;
  }
  return name === "New Moon" ? "moon-new"
    : name === "Full Moon" ? "moon-full"
      : name === "First Quarter" ? "moon-first-quarter"
        : name === "Third Quarter" ? "moon-third-quarter"
          : "moon-new";
}

export function getMoonReading(date = new Date()) {
  const phaseAngle = normalizeDegrees(Astronomy.MoonPhase(date));
  const phaseIndex = Math.floor((phaseAngle + 22.5) / 45) % 8;
  const [name, bucket] = MOON_PHASES[phaseIndex];
  const illumination = Math.round(Astronomy.Illumination(Astronomy.Body.Moon, date).phase_fraction * 100);
  const longitude = normalizeDegrees(Astronomy.Libration(date).mlon);
  const lastNewMoon = Astronomy.SearchMoonPhase(0, date, -40);

  if (!lastNewMoon) {
    throw new Error("Astronomy Engine could not find the previous new Moon.");
  }

  return {
    name,
    bucket,
    phaseAngle,
    illumination,
    ageDays: (date.getTime() - lastNewMoon.date.getTime()) / 86400000,
    sign: ZODIAC_SIGNS[Math.floor(longitude / 30)],
    longitude,
    icon: phaseIcon(name, illumination)
  };
}

export function getSolarEvents(latitude, longitude, date = new Date()) {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new RangeError("Latitude must be between -90 and 90 degrees.");
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new RangeError("Longitude must be between -180 and 180 degrees.");
  }

  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const sunrise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, 1, date, 2);
  const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, date, 2);
  return {
    sunrise: sunrise?.date ?? null,
    sunset: sunset?.date ?? null
  };
}

export function getPlanetaryHour(latitude, longitude, date = new Date(), timeZone = "UTC") {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new RangeError("Latitude must be between -90 and 90 degrees.");
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new RangeError("Longitude must be between -180 and 180 degrees.");
  }

  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const events = [
    { type: "sunrise", date: Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, 1, date, -2)?.date },
    { type: "sunset", date: Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, date, -2)?.date },
    { type: "sunrise", date: Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, 1, date, 2)?.date },
    { type: "sunset", date: Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, date, 2)?.date }
  ].filter((event) => event.date);
  const previousEvents = events
    .filter((event) => event.date <= date)
    .sort((a, b) => b.date - a.date);
  const nextEvents = events
    .filter((event) => event.date > date)
    .sort((a, b) => a.date - b.date);
  const lastEvent = previousEvents[0];
  const nextEvent = lastEvent?.type === "sunrise"
    ? nextEvents.find((event) => event.type === "sunset")
    : nextEvents.find((event) => event.type === "sunrise");
  const lastSunrise = previousEvents.find((event) => event.type === "sunrise");

  if (!lastEvent || !nextEvent || !lastSunrise) return null;

  const durationMs = nextEvent.date.getTime() - lastEvent.date.getTime();
  if (durationMs <= 0) return null;

  const elapsedMs = date.getTime() - lastEvent.date.getTime();
  const hourOffset = Math.min(11, Math.floor(elapsedMs / durationMs * 12));
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long"
  }).format(lastSunrise.date);
  const dayRuler = WEEKDAY_RULERS[weekday];
  if (!dayRuler) return null;

  const dayRulerIndex = CHALDEAN_ORDER.indexOf(dayRuler);
  const period = lastEvent.type === "sunrise" ? "daylight" : "night";
  const sequenceOffset = (period === "daylight" ? 0 : 12) + hourOffset;
  const hourDurationMs = durationMs / 12;

  return {
    planet: CHALDEAN_ORDER[(dayRulerIndex + sequenceOffset) % CHALDEAN_ORDER.length],
    hourNumber: hourOffset + 1,
    period,
    weekday,
    start: new Date(lastEvent.date.getTime() + hourOffset * hourDurationMs),
    end: new Date(lastEvent.date.getTime() + (hourOffset + 1) * hourDurationMs)
  };
}

export function getEffectiveWeekday(date, sunrise, timeZone) {
  const options = { timeZone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "long" };
  const currentParts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", options).formatToParts(date).map(({ type, value }) => [type, value])
  );
  const sunriseParts = sunrise
    ? Object.fromEntries(new Intl.DateTimeFormat("en-US", options).formatToParts(sunrise).map(({ type, value }) => [type, value]))
    : null;
  const beforeLocalSunrise =
    sunrise &&
    currentParts.year === sunriseParts.year &&
    currentParts.month === sunriseParts.month &&
    currentParts.day === sunriseParts.day &&
    date < sunrise;

  if (!beforeLocalSunrise) return currentParts.weekday;

  const weekdayIndex = WEEKDAYS.indexOf(currentParts.weekday);
  return WEEKDAYS[(weekdayIndex + 6) % WEEKDAYS.length];
}

export function formatZonedDateTime(date, timeZone, locale) {
  if (!date) return null;
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "short",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

export function formatZonedDate(date, timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}
