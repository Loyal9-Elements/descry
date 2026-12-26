// js/checkin.js
// Per-profile check-in snapshot storage, elapsed-time formatting, diffing,
// and warm-friend catch-up copy for Descry.

const SNAPSHOT_PREFIX = "msg_snapshot_v1_";

export function getSnapshotKey(profileId = "default") {
  return `${SNAPSHOT_PREFIX}${profileId}`;
}

export function loadSnapshot(profileId = "default") {
  const raw = localStorage.getItem(getSnapshotKey(profileId));
  if (!raw) return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Saved check-in for ${profileId} is invalid: ${error.message}`);
  }
  if (!parsed || typeof parsed.timestamp !== "number") {
    throw new Error(`Saved check-in for ${profileId} has an unexpected format.`);
  }
  return parsed;
}

export function saveSnapshot(profileId = "default", snapshot) {
  const payload = {
    timestamp: Date.now(),
    planetaryDay: snapshot.planetaryDay ?? null,
    planetaryHour: snapshot.planetaryHour ?? null,
    moonPhaseBucket: snapshot.moonPhaseBucket ?? null,
    moonSign: snapshot.moonSign ?? null,
    weatherBucket: snapshot.weatherBucket ?? null,
    tempF: typeof snapshot.tempF === "number" ? Math.round(snapshot.tempF) : null,
    timeBucket: snapshot.timeBucket ?? null,
    mood: snapshot.mood ?? null,
    coordsRounded: roundCoords(snapshot.coords)
  };
  localStorage.setItem(getSnapshotKey(profileId), JSON.stringify(payload));
  return payload;
}

export function deleteSnapshot(profileId = "default") {
  localStorage.removeItem(getSnapshotKey(profileId));
}

export function roundCoords(coords) {
  if (!coords || typeof coords.lat !== "number" || typeof coords.lon !== "number") {
    return null;
  }
  return {
    lat: Math.round(coords.lat * 10) / 10,
    lon: Math.round(coords.lon * 10) / 10
  };
}

export function formatElapsed(prevTs, nowMs = Date.now()) {
  const diffMs = Math.max(0, nowMs - prevTs);
  const totalMins = Math.max(1, Math.round(diffMs / 60000));
  if (totalMins < 60) {
    return `${totalMins} min`;
  }
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const hLabel = `${hours} hour${hours === 1 ? "" : "s"}`;
  if (mins === 0) return hLabel;
  return `${hLabel} and ${mins} min`;
}

export function diffCheckIn(prev, curr, nowMs = Date.now()) {
  if (!prev || !curr) return null;

  const elapsed = formatElapsed(prev.timestamp, nowMs);
  const crossedPlanetaryDay =
    Boolean(prev.planetaryDay && curr.planetaryDay) &&
    prev.planetaryDay !== curr.planetaryDay;

  const checks = [
    { key: "planetaryDay", label: "Planetary day", retappable: false, target: "sky" },
    { key: "moonSign", label: "Moon sign", retappable: false, target: "moon" },
    { key: "moonPhaseBucket", label: "Moon phase", retappable: false, target: "moon" },
    { key: "timeBucket", label: "Time of day", retappable: true, target: "time" },
    { key: "planetaryHour", label: "Planetary hour", retappable: true, target: "hour" },
    { key: "weatherBucket", label: "Weather", retappable: true, target: "weather" },
    { key: "mood", label: "Your mood", retappable: true, target: "mood" }
  ];

  const changed = [];
  const steady = [];

  for (const item of checks) {
    const before = prev[item.key];
    const after = curr[item.key];
    if (before !== after) {
      changed.push({ ...item, before, after });
    } else {
      steady.push({ ...item, value: after });
    }
  }

  if (
    typeof prev.tempF === "number" &&
    typeof curr.tempF === "number" &&
    Math.abs(curr.tempF - prev.tempF) >= 6 &&
    !changed.some((c) => c.key === "weatherBucket")
  ) {
    changed.push({
      key: "temp",
      label: `Temp (${prev.tempF}° → ${curr.tempF}°)`,
      retappable: true,
      target: "weather",
      before: prev.tempF,
      after: curr.tempF
    });
  }

  const prevCoords = prev.coordsRounded;
  const currCoords = roundCoords(curr.coords);
  const movedLocation =
    Boolean(prevCoords || currCoords) &&
    (!prevCoords ||
      !currCoords ||
      Math.abs(prevCoords.lat - currCoords.lat) >= 0.2 ||
      Math.abs(prevCoords.lon - currCoords.lon) >= 0.2);

  if (movedLocation) {
    changed.push({
      key: "location",
      label: "Your spot",
      retappable: true,
      target: "weather"
    });
  }

  return {
    elapsed,
    crossedPlanetaryDay,
    changed,
    steady,
    prevMood: prev.mood ?? null,
    currMood: curr.mood ?? null
  };
}

export function buildCatchUpCopy(diff, curr = {}) {
  if (!diff) return null;

  const opener = diff.crossedPlanetaryDay
    ? `It's been ${diff.elapsed}—and a brand-new planetary day (${curr.planetaryDay || "just rolled in"}) just clocked in.`
    : `It's been ${diff.elapsed} since your last check-in.`;

  if (diff.changed.length === 0) {
    return {
      headline: opener,
      body: "Nothing has really shifted in the sky or weather yet—tap a mood chip if your head is in a different spot.",
      pills: [{ key: "mood", label: "Check your mood", target: "mood" }]
    };
  }

  const onlyMoodChanged =
    diff.changed.length === 1 && diff.changed[0].key === "mood";

  if (onlyMoodChanged) {
    return {
      headline: opener,
      body: "The sky and weather haven't budged, which is totally normal—tap how you feel right now and we'll re-read the moment.",
      pills: [{ key: "mood", label: "Pick your mood", target: "mood" }]
    };
  }

  const skyOnlyChanged = diff.changed.every((c) => c.key !== "mood");
  const sameMood = diff.prevMood && diff.currMood && diff.prevMood === diff.currMood;

  const steadyLabels = diff.steady
    .filter((s) => s.key === "planetaryDay" || s.key === "moonSign")
    .map((s) => s.label);

  const changedLabels = diff.changed.map((c) => c.label);

  const steadySentence = steadyLabels.length
    ? `${steadyLabels.join(" and ")} ${steadyLabels.length === 1 ? "is" : "are"} still holding steady, `
    : "";

  let tailSentence = `while ${joinNatural(changedLabels)} shifted.`;
  if (skyOnlyChanged && sameMood) {
    tailSentence = `while ${joinNatural(changedLabels)} shifted—still holding your ${diff.currMood} check-in unless you want to tap a fresh one.`;
  }

  return {
    headline: opener,
    body: `${steadySentence}${tailSentence}`,
    pills: diff.changed
      .filter((c) => c.retappable)
      .map((c) => ({ key: c.key, label: c.label, target: c.target }))
  };
}

function joinNatural(items) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}
