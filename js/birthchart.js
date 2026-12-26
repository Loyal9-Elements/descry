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

function normalizeDegrees(angle) {
  return ((angle % 360) + 360) % 360;
}

function signedDegrees(angle) {
  return ((angle + 180) % 360 + 360) % 360 - 180;
}

function makeUtcMilliseconds(year, month, day, hour, minute, second = 0) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date.getTime();
}

function getZonedParts(timestamp, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date(timestamp));
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function getOffsetMilliseconds(timestamp, timeZone) {
  const roundedTimestamp = Math.floor(timestamp / 1000) * 1000;
  const parts = getZonedParts(roundedTimestamp, timeZone);
  const localAsUtc = makeUtcMilliseconds(
    Number(parts.year),
    Number(parts.month),
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );
  return localAsUtc - roundedTimestamp;
}

function parseLocalDateTime(dateText, timeText) {
  if (typeof dateText !== "string" || typeof timeText !== "string") return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText);
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeText);
  if (!dateMatch || !timeMatch) return null;

  const [, yearText, monthText, dayText] = dateMatch;
  const [, hourText, minuteText, secondText = "00"] = timeMatch;
  const fields = {
    year: Number(yearText),
    month: Number(monthText),
    day: Number(dayText),
    hour: Number(hourText),
    minute: Number(minuteText),
    second: Number(secondText)
  };
  if (
    fields.year < 1 ||
    fields.month < 1 ||
    fields.month > 12 ||
    fields.day < 1 ||
    fields.hour > 23 ||
    fields.minute > 59 ||
    fields.second > 59
  ) return null;

  const wallTime = makeUtcMilliseconds(
    fields.year,
    fields.month,
    fields.day,
    fields.hour,
    fields.minute,
    fields.second
  );
  const check = new Date(wallTime);
  if (
    check.getUTCFullYear() !== fields.year ||
    check.getUTCMonth() + 1 !== fields.month ||
    check.getUTCDate() !== fields.day ||
    check.getUTCHours() !== fields.hour ||
    check.getUTCMinutes() !== fields.minute ||
    check.getUTCSeconds() !== fields.second
  ) return null;
  return { ...fields, wallTime };
}

function sameWallTime(parts, expected) {
  return Number(parts.year) === expected.year &&
    Number(parts.month) === expected.month &&
    Number(parts.day) === expected.day &&
    Number(parts.hour) === expected.hour &&
    Number(parts.minute) === expected.minute &&
    Number(parts.second) === expected.second;
}

export function resolveLocalBirthTime(dateText, timeText, timeZone) {
  const local = parseLocalDateTime(dateText, timeText);
  if (!local) return { status: "invalid" };
  if (typeof timeZone !== "string" || !timeZone) return { status: "invalid-time-zone" };

  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date(local.wallTime));
  } catch {
    return { status: "invalid-time-zone" };
  }

  const offsets = new Set();
  const sampleHours = 48;
  for (let hour = -sampleHours; hour <= sampleHours; hour += 3) {
    offsets.add(getOffsetMilliseconds(local.wallTime + hour * 3600000, timeZone));
  }

  const candidates = [...offsets]
    .map((offset) => new Date(local.wallTime - offset))
    .filter((candidate) => sameWallTime(getZonedParts(candidate.getTime(), timeZone), local))
    .sort((left, right) => left - right);
  const uniqueCandidates = candidates.filter((candidate, index) =>
    index === 0 || candidate.getTime() !== candidates[index - 1].getTime()
  );

  if (uniqueCandidates.length === 0) return { status: "nonexistent" };
  if (uniqueCandidates.length > 1) return { status: "ambiguous", candidates: uniqueCandidates };
  return { status: "unique", candidates: uniqueCandidates };
}

function julianCenturies(date) {
  const julianDate = date.getTime() / 86400000 + 2440587.5;
  return (julianDate - 2451545) / 36525;
}

function eclipticAltitudeSine(longitudeRadians, latitudeRadians, obliquityRadians, localSiderealRadians) {
  const rightAscension = Math.atan2(
    Math.sin(longitudeRadians) * Math.cos(obliquityRadians),
    Math.cos(longitudeRadians)
  );
  const declination = Math.asin(Math.sin(longitudeRadians) * Math.sin(obliquityRadians));
  const hourAngle = localSiderealRadians - rightAscension;
  return {
    altitudeSine:
      Math.sin(latitudeRadians) * Math.sin(declination) +
      Math.cos(latitudeRadians) * Math.cos(declination) * Math.cos(hourAngle),
    hourAngle
  };
}

function bisectHorizonCrossing(low, high, lowValue, latitude, obliquity, localSidereal) {
  for (let iteration = 0; iteration < 45; iteration += 1) {
    const midpoint = (low + high) / 2;
    const midpointValue = eclipticAltitudeSine(midpoint, latitude, obliquity, localSidereal).altitudeSine;
    if (Math.sign(midpointValue) === Math.sign(lowValue)) {
      low = midpoint;
      lowValue = midpointValue;
    } else {
      high = midpoint;
    }
  }
  return (low + high) / 2;
}

export function calculateRisingSign(utcDate, latitude, longitude) {
  if (!(utcDate instanceof Date) || !Number.isFinite(utcDate.getTime())) {
    throw new TypeError("Rising sign calculation requires a valid UTC date.");
  }
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new RangeError("Latitude must be between -90 and 90 degrees.");
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new RangeError("Longitude must be between -180 and 180 degrees.");
  }

  const centuries = julianCenturies(utcDate);
  const obliquityDegrees = 23.439291111 -
    0.013004167 * centuries -
    0.000000164 * centuries ** 2 +
    0.000000504 * centuries ** 3;
  const localSiderealDegrees = normalizeDegrees(Astronomy.SiderealTime(utcDate) * 15 + longitude);
  const latitudeRadians = latitude * Math.PI / 180;
  const obliquityRadians = obliquityDegrees * Math.PI / 180;
  const localSiderealRadians = localSiderealDegrees * Math.PI / 180;
  const steps = 720;
  const stepRadians = 2 * Math.PI / steps;
  const roots = [];
  let previousLongitude = 0;
  let previousValue = eclipticAltitudeSine(
    previousLongitude,
    latitudeRadians,
    obliquityRadians,
    localSiderealRadians
  ).altitudeSine;

  for (let index = 1; index <= steps; index += 1) {
    const longitudeRadians = index * stepRadians;
    const currentValue = eclipticAltitudeSine(
      longitudeRadians,
      latitudeRadians,
      obliquityRadians,
      localSiderealRadians
    ).altitudeSine;
    if (Math.abs(previousValue) < 1e-12) {
      roots.push(normalizeDegrees(previousLongitude * 180 / Math.PI));
    } else if (previousValue * currentValue < 0) {
      const root = bisectHorizonCrossing(
        previousLongitude,
        longitudeRadians,
        previousValue,
        latitudeRadians,
        obliquityRadians,
        localSiderealRadians
      );
      roots.push(normalizeDegrees(root * 180 / Math.PI));
    }
    previousLongitude = longitudeRadians;
    previousValue = currentValue;
  }

  const distinctRoots = roots.filter((root, index) =>
    roots.findIndex((candidate) => Math.abs(signedDegrees(candidate - root)) < 0.001) === index
  );
  const risingRoot = distinctRoots.find((longitudeDegrees) => {
    const position = eclipticAltitudeSine(
      longitudeDegrees * Math.PI / 180,
      latitudeRadians,
      obliquityRadians,
      localSiderealRadians
    );
    return signedDegrees(position.hourAngle * 180 / Math.PI) < -0.000001;
  });
  if (risingRoot === undefined) return null;

  return {
    longitude: risingRoot,
    sign: ZODIAC_SIGNS[Math.floor(risingRoot / 30)]
  };
}

export function getRisingReading(birthDate, birthTime, birthLocation, occurrence = "") {
  if (!birthDate || !birthTime || !birthLocation) {
    const missing = [];
    if (!birthDate) missing.push("birthDate");
    if (!birthTime) missing.push("birthTime");
    if (!birthLocation) missing.push("birthLocation");
    return { status: "incomplete", missing };
  }
  if (
    !Number.isFinite(birthLocation.latitude) ||
    birthLocation.latitude < -90 ||
    birthLocation.latitude > 90 ||
    !Number.isFinite(birthLocation.longitude) ||
    birthLocation.longitude < -180 ||
    birthLocation.longitude > 180 ||
    typeof birthLocation.timeZone !== "string"
  ) return { status: "invalid-location" };
  const resolution = resolveLocalBirthTime(birthDate, birthTime, birthLocation.timeZone);
  if (resolution.status !== "unique" && resolution.status !== "ambiguous") return resolution;

  let utcDate;
  if (resolution.status === "ambiguous") {
    if (!["earlier", "later"].includes(occurrence)) return resolution;
    utcDate = occurrence === "earlier"
      ? resolution.candidates[0]
      : resolution.candidates[resolution.candidates.length - 1];
  } else {
    utcDate = resolution.candidates[0];
  }

  const rising = calculateRisingSign(utcDate, birthLocation.latitude, birthLocation.longitude);
  return rising
    ? { status: "ready", ...rising }
    : { status: "unavailable" };
}
