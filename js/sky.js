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

  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const weekdayIndex = weekdays.indexOf(currentParts.weekday);
  return weekdays[(weekdayIndex + 6) % 7];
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
