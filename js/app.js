import {
  deleteSnapshot,
  diffCheckIn,
  buildCatchUpCopy,
  getSnapshotKey,
  loadSnapshot,
  saveSnapshot
} from "./checkin.js";
import {
  getEffectiveWeekday,
  getMoonReading,
  getPlanetaryHour,
  getSolarEvents,
  formatZonedDate,
  formatZonedDateTime
} from "./sky.js";
import {
  buildMoodDialogue,
  buildRotatingDailyCopy,
  buildWeatherInvitation,
  interpolateReading,
  selectMoodReason,
  shouldMentionWeather
} from "./readings.js";
import { getBirthReading, getElementForSign } from "./numerology.js";
import { getRisingReading, resolveLocalBirthTime } from "./birthchart.js";
import {
  makeBirthHospitalLabel,
  makeBirthPlaceLabel,
  searchBirthCities,
  searchBirthHospitals
} from "./birthplace.js";
import {
  buildForecastUrl,
  buildGeocodingUrl,
  convertForecastUnits,
  findNextForecastHour,
  formatApiTime,
  formatTemperature,
  getWeatherBucket,
  getWeatherCondition,
  isWeatherFresh
} from "./weather.js";

const PROFILE_STORAGE_KEY = "descry_profiles_v1";
const LOCATION_STORAGE_KEY = "descry_shared_location_v1";
const WEATHER_CACHE_KEY = "descry_weather_cache_v1";
const PREFERENCES_KEY = "descry_preferences_v1";
const PROFILE_KEY = "descry_active_profile_v1";
const profileSelect = document.querySelector("#profile-select");
const profileDialog = document.querySelector("#profile-dialog");
const profileForm = document.querySelector("#profile-form");
const profileNameInput = document.querySelector("#profile-name");
const profilePreferredNameInput = document.querySelector("#profile-preferred-name");
const profileBirthDateInput = document.querySelector("#profile-birth-date");
const profileBirthTimeInput = document.querySelector("#profile-birth-time");
const profileBirthPlaceInput = document.querySelector("#profile-birth-place");
const profileBirthPlaceLabel = document.querySelector("#birth-place-label");
const profileBirthPlaceResults = document.querySelector("#birth-place-results");
const profileBirthPlaceStatus = document.querySelector("#birthplace-status");
const birthPlaceCityModeButton = document.querySelector("#birth-place-city-mode");
const birthPlaceHospitalModeButton = document.querySelector("#birth-place-hospital-mode");
const profileBirthTimeOccurrenceInput = document.querySelector("#birth-time-occurrence");
const profileBirthTimeOccurrenceLabel = document.querySelector("#birth-time-occurrence-label");
const profileBirthTimeStatus = document.querySelector("#birth-time-status");
const profileStatus = document.querySelector("#profile-status");
const detailDialog = document.querySelector("#detail-dialog");
const locationDialog = document.querySelector("#location-dialog");
const locationForm = document.querySelector("#location-form");
const locationQuery = document.querySelector("#location-query");
const locationStatus = document.querySelector("#location-status");
const locationResults = document.querySelector("#location-results");
const toast = document.querySelector("#toast");

let appData;
let profiles = [];
let activeProfileId;
let currentWeather = null;
let currentWeatherUnit = "F";
let weatherCache = null;
let preferences = { temperatureUnit: "F" };
let savedLocation = null;
let activeLocation = null;
let currentSky = null;
let currentCorrespondence = null;
let birthCities = null;
let birthCitiesPromise = null;
let birthHospitals = null;
let birthHospitalsPromise = null;
let birthPlaceMode = "city";
let selectedBirthPlace = null;
let toastTimer;
let planetaryHourTimer;

const weekdayIcons = {
  Sunday: "img/weather/sunrise.svg",
  Monday: "img/moon/moon-full.svg",
  Tuesday: "img/planets/mars.svg",
  Wednesday: "img/planets/mercury.svg",
  Thursday: "img/planets/jupiter.svg",
  Friday: "img/planets/venus.svg",
  Saturday: "img/planets/saturn.svg"
};

const moodIcons = {
  heavy: "img/moods/mood-heavy.svg",
  restless: "img/elements/fire.svg",
  foggy: "img/moods/mood-foggy.svg",
  steady: "img/elements/earth.svg",
  bright: "img/moods/mood-bright.svg"
};

function readStoredJson(key, fallback) {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`Saved app data could not be read (${key}): ${error.message}`);
  }
}

function writeStoredJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatLocalDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4600);
}

function currentProfile() {
  return profiles.find((profile) => profile.id === activeProfileId);
}

function renderProfiles() {
  profileSelect.replaceChildren();
  for (const profile of profiles) {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.name;
    option.selected = profile.id === activeProfileId;
    profileSelect.append(option);
  }
}

function renderGreeting() {
  const profile = currentProfile();
  const displayName = profile?.preferredName || profile?.name;
  document.querySelector("#greeting").textContent =
    displayName ? `A little room to arrive, ${displayName}.` : "A little room to arrive.";
  renderPersonalReading();
}

function renderPersonalReading() {
  const profile = currentProfile();
  const card = document.querySelector("#personal-card");
  const numbers = document.querySelector("#personal-numbers");
  const note = document.querySelector("#personal-note");
  numbers.replaceChildren();
  if (!profile) {
    card.hidden = true;
    return;
  }

  const fullName = profile.name === "My sky" ? "" : profile.name;
  const reading = getBirthReading(fullName, profile.birthDate || "");
  const rising = getRisingReading(
    profile.birthDate,
    profile.birthTime,
    profile.birthLocation,
    profile.birthTimeOccurrence
  );
  const entries = [
    ...(reading.expression !== null ? [["Expression", reading.expression], ["Soul Urge", reading.soulUrge]] : []),
    ["Life Path", reading.lifePath],
    ["Sun sign", reading.sunSign],
    ["Approx. Rising", rising.status === "ready" ? rising.sign : null]
  ].filter(([, value]) => value !== null);
  if (!entries.length && !profile.birthTime && !profile.birthPlace) {
    card.hidden = true;
    return;
  }
  for (const [label, value] of entries) {
    const item = document.createElement("div");
    item.className = "personal-number";
    const valueElement = document.createElement("strong");
    valueElement.textContent = value ?? "—";
    const labelElement = document.createElement("span");
    labelElement.textContent = label;
    item.append(valueElement, labelElement);
    numbers.append(item);
  }

  const birthDetails = [
    profile.birthTime ? `Birth time: ${profile.birthTime}` : "",
    profile.birthLocation
      ? `Birthplace matched: ${profile.birthLocation.kind === "hospital"
          ? makeBirthHospitalLabel(profile.birthLocation)
          : makeBirthPlaceLabel(profile.birthLocation)}`
      : profile.birthPlace
        ? `Birthplace entered but not matched: ${profile.birthPlace}`
        : ""
  ].filter(Boolean);
  const sunNote = reading.sunSign
    ? `Your approximate tropical Sun sign is ${reading.sunSign}. ${getElementMatchCopy(reading.sunSign)}`
    : "Add a birth date for a Life Path number and approximate tropical Sun sign.";
  const risingNote = getRisingStatusCopy(rising, profile);
  note.textContent = [
    "Pythagorean numerology is a symbolic reflection prompt, not a prediction.",
    reading.expression === null ? "Add a full name for Expression and Soul Urge numbers." : "",
    sunNote,
    ...birthDetails,
    profile.birthDate
      ? "Sun-sign boundaries can vary near transition dates. The Sun sign estimate uses your birth date; birth time and place are used separately for Approx. Rising."
      : "",
    risingNote
  ].filter(Boolean).join(" ");
  card.hidden = false;
}

function getRisingStatusCopy(rising, profile) {
  if (rising.status === "ready") {
    return "Rising uses the selected birthplace coordinates and IANA time zone; historical results are approximate.";
  }
  if (rising.status === "incomplete") {
    const missing = new Set(rising.missing);
    if (missing.has("birthDate")) {
      return "Add your birth date to calculate Approx. Rising.";
    }
    if (missing.has("birthTime") && missing.has("birthLocation")) {
      return profile.birthPlace
        ? `Add your birth time and choose the matching U.S. city or hospital for “${profile.birthPlace}” from the local suggestions to calculate Approx. Rising.`
        : "Add your birth time and choose a matching U.S. city or hospital from the local suggestions to calculate Approx. Rising.";
    }
    if (missing.has("birthTime")) {
      return "Add your birth time to calculate Approx. Rising.";
    }
    if (missing.has("birthLocation")) {
      return profile.birthPlace
        ? `“${profile.birthPlace}” is saved as text only. Choose the matching U.S. city or hospital from the local suggestions; that selection provides the coordinates and time zone needed for Approx. Rising.`
        : "Enter your birthplace and choose a matching U.S. city or hospital from the local suggestions to calculate Approx. Rising.";
    }
  }
  if (rising.status === "ambiguous") {
    return "This birth time happened twice during a clock change. Choose the correct occurrence in profile settings, or leave Rising blank.";
  }
  if (rising.status === "nonexistent") {
    return "This local birth time did not occur because clocks changed. Check the recorded date and time.";
  }
  if (rising.status === "invalid-time-zone") {
    return "The selected birthplace's time zone is unavailable, so Rising could not be calculated.";
  }
  if (rising.status === "invalid-location") {
    return "The selected birthplace is missing usable coordinates or an IANA time zone. Re-select the matching city or hospital.";
  }
  if (rising.status === "unavailable") {
    return "Rising could not be resolved for this place and time.";
  }
  if (profile.birthDate && (!profile.birthTime || !profile.birthLocation)) {
    return "Add a birth time and choose a matching U.S. city or hospital to calculate Approx. Rising.";
  }
  if (profile.birthPlace && !profile.birthLocation) {
    return "Choose a matching U.S. city or hospital from the local results to calculate Approx. Rising.";
  }
  return "";
}

function getElementMatchCopy(sunSign) {
  const sunElement = getElementForSign(sunSign);
  const moonElement = getElementForSign(currentSky?.moon.sign);
  if (!sunElement || !moonElement) return "Today's Moon element is not available.";
  return sunElement === moonElement
    ? `Today's Moon is also in ${moonElement}, a symbolic element match.`
    : `Today's Moon is in ${moonElement}; notice the contrast if it feels useful.`;
}

function getFreshWeather() {
  return currentWeather && weatherCache && isWeatherFresh(weatherCache.savedAt)
    ? currentWeather
    : null;
}

function getWeatherPlaceLabel() {
  const label = activeLocation?.label;
  return !label || label === "Your approximate location" ? "your approximate area" : label;
}

function getSelectedMoodReason(mood, profile, weather) {
  const sunSign = profile?.birthDate
    ? getBirthReading(profile.name, profile.birthDate).sunSign
    : null;
  const sunElement = getElementForSign(sunSign);
  const moonElement = getElementForSign(currentSky?.moon.sign);
  const temperature = weather?.current?.temperature_2m;
  const temperatureF = Number.isFinite(temperature)
    ? currentWeatherUnit === "C" ? temperature * 9 / 5 + 32 : temperature
    : null;
  const weatherBucket = Number.isFinite(temperature)
    ? getWeatherBucket(weather, currentWeatherUnit)
    : null;
  const warmBrightClear = mood.mood_key === "bright" &&
    weatherBucket === "clear" &&
    temperatureF >= 70 &&
    temperatureF <= 82;
  const elementRelation = !sunElement || !moonElement
    ? null
    : sunElement === moonElement ? "match" : "contrast";
  const selected = selectMoodReason(mood, {
    timeBucket: getTimeBucket(new Date(), getTimeZone()),
    moonPhaseBucket: currentSky?.moon.bucket,
    elementRelation,
    weatherBucket: warmBrightClear ? null : weatherBucket,
    weekdayRuler: currentCorrespondence?.ruler
  });

  return {
    ...selected,
    text: interpolateReading(selected.text, {
      weekday_ruler: currentCorrespondence?.ruler || "current",
      moon_phase: currentSky?.moon.name || "current",
      moon_sign: currentSky?.moon.sign || "Moon",
      sun_sign: sunSign || "Sun sign",
      weather_place: getWeatherPlaceLabel(),
      temperature: Number.isFinite(weather?.current?.temperature_2m)
        ? formatTemperature(weather.current.temperature_2m, currentWeatherUnit)
        : ""
    })
  };
}

function renderMoodChoices() {
  const profile = currentProfile();
  const moodList = document.querySelector("#mood-list");
  moodList.replaceChildren();

  for (const mood of appData.moods) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mood-chip";
    button.setAttribute("aria-pressed", String(profile?.mood === mood.mood_key));
    button.dataset.mood = mood.mood_key;
    button.style.setProperty("--mood-color", mood.color);

    const icon = document.createElement("img");
    icon.src = moodIcons[mood.mood_key] || "img/elements/earth.svg";
    icon.alt = "";
    icon.width = 18;
    icon.height = 18;

    const label = document.createElement("strong");
    label.textContent = mood.label;
    const subtext = document.createElement("span");
    subtext.textContent = mood.subtext;
    const row = document.createElement("span");
    row.className = "mood-chip-label";
    row.append(icon, label);
    button.append(row, subtext);
    button.addEventListener("click", () => selectMood(mood.mood_key));
    moodList.append(button);
  }
  renderReflection();
}

function renderReflection() {
  const reflection = document.querySelector("#reflection");
  const profile = currentProfile();
  const mood = appData.moods.find((item) => item.mood_key === profile?.mood);
  if (!mood) {
    reflection.replaceChildren();
    const title = document.createElement("p");
    title.className = "reflection-title";
    title.textContent = "No right answer here.";
    const copy = document.createElement("p");
    copy.textContent = "Choose a word if one fits. You can change it whenever you like.";
    reflection.append(title, copy);
    return;
  }

  const now = new Date();
  const dialogue = buildMoodDialogue(mood.mood_key, {
    date: now,
    timeZone: getTimeZone(),
    profileId: profile.id,
    preferredName: profile.preferredName
  });
  const weather = getFreshWeather();
  const reason = getSelectedMoodReason(mood, profile, weather);
  const temperature = weather?.current?.temperature_2m;
  const temperatureF = Number.isFinite(temperature)
    ? currentWeatherUnit === "C" ? temperature * 9 / 5 + 32 : temperature
    : null;
  const weatherContext = reason.key.startsWith("reason_weather_") ||
    !shouldMentionWeather(
      mood.mood_key,
      weather ? getWeatherBucket(weather, currentWeatherUnit) : null,
      temperatureF,
      dialogue.variantIndex
    )
    ? ""
    : buildWeatherInvitation({
        moodKey: mood.mood_key,
        weatherBucket: getWeatherBucket(weather, currentWeatherUnit),
        temperatureF,
        temperatureLabel: Number.isFinite(temperature)
          ? formatTemperature(temperature, currentWeatherUnit)
          : "",
        weatherPlace: getWeatherPlaceLabel(),
        variantIndex: dialogue.variantIndex
      });
  const day = currentCorrespondence?.day;
  const crystalSuggestions = day
    ? appData.crystal_recommendations?.[mood.mood_key]?.[day] || []
    : [];
  reflection.classList.add("is-updating");
  requestAnimationFrame(() => {
    reflection.replaceChildren();
    const title = document.createElement("p");
    title.className = "reflection-title";
    title.textContent = dialogue.opening;
    reflection.append(title);
    if (reason.key !== "reason_default") {
      const reasonCopy = document.createElement("p");
      reasonCopy.className = "reflection-reason";
      reasonCopy.textContent = reason.text;
      reflection.append(reasonCopy);
    }
    if (weatherContext) {
      const contextParagraph = document.createElement("p");
      contextParagraph.className = "reflection-context";
      contextParagraph.textContent = weatherContext;
      reflection.append(contextParagraph);
    }
    const prompt = document.createElement("p");
    prompt.className = "reflection-nudge";
    prompt.textContent = dialogue.question;
    reflection.append(prompt);
    if (crystalSuggestions.length) {
      reflection.append(createCrystalArrival(mood, day, crystalSuggestions));
    }
    const herbSuggestions = day
      ? appData.herb_recommendations?.[mood.mood_key]?.[day] || []
      : [];
    if (herbSuggestions.length) {
      reflection.append(createHerbArrival(mood, day, herbSuggestions));
    }
    reflection.classList.remove("is-updating");
  });
}

function createCrystalArrival(mood, day, suggestions) {
  const section = document.createElement("div");
  section.className = "crystal-arrival";
  const heading = document.createElement("p");
  heading.className = "crystal-arrival-title";
  heading.textContent = `Crystal ideas for ${mood.label} on ${day}`;

  const list = document.createElement("ul");
  list.className = "crystal-suggestion-list";
  for (const suggestion of suggestions) {
    const item = document.createElement("li");
    const crystal = document.createElement("strong");
    crystal.textContent = suggestion.crystal;
    const intentions = document.createElement("span");
    intentions.textContent = `Traditionally associated with ${suggestion.intentions.join(", ")}`;
    item.append(crystal, intentions);
    list.append(item);
  }

  const note = document.createElement("p");
  note.className = "crystal-arrival-note";
  note.textContent = "Optional: use a matching intention as a prompt; no crystal is needed.";
  section.append(heading, list, note);
  return section;
}

function createHerbArrival(mood, day, suggestions) {
  const section = document.createElement("div");
  section.className = "herb-arrival";
  const heading = document.createElement("p");
  heading.className = "herb-arrival-title";
  heading.textContent = `Herb ideas for ${mood.label} on ${day}`;

  const list = document.createElement("ul");
  list.className = "herb-suggestion-list";
  for (const suggestion of suggestions) {
    const item = document.createElement("li");
    const herb = document.createElement("strong");
    herb.textContent = suggestion.herb;
    const intentions = document.createElement("span");
    intentions.textContent = `Traditionally associated with ${suggestion.intentions.join(", ")}`;
    item.append(herb, intentions);

    const safety = createHerbSafetyIndicators(suggestion);
    if (safety.childElementCount) item.append(safety);

    const swaps = [
      ...suggestion.same_vibe_candidates,
      ...suggestion.kitchen_swap_candidates
    ];
    if (swaps.length) {
      const swapCopy = document.createElement("span");
      swapCopy.className = "herb-swap-copy";
      swapCopy.textContent = `Swap ideas: ${[...new Set(swaps)].join(", ")}`;
      item.append(swapCopy);
    }
    list.append(item);
  }

  const note = document.createElement("p");
  note.className = "herb-arrival-note";
  note.textContent = "Symbolic ideas only—not for ingestion or burning. Icons show recorded cautions; no icon means unknown. Swap ideas are unverified.";
  section.append(heading, list, note);
  return section;
}

function createHerbSafetyIndicators(herb) {
  const indicators = document.createElement("span");
  indicators.className = "herb-safety-indicators";
  indicators.setAttribute("aria-label", "Known safety information");

  const petSpecies = [
    ["Cats", "img/animals/tabler-cat.svg"],
    ["Dogs", "img/animals/tabler-dog.svg"],
    ["Horses", "img/animals/tabler-horse.svg"]
  ];
  const listedSpecies = new Set(
    herb.toxic_to.split(",").map((species) => species.trim().toLocaleLowerCase()).filter(Boolean)
  );
  for (const [species, icon] of petSpecies) {
    if (!listedSpecies.has(species.toLocaleLowerCase())) continue;
    indicators.append(createHerbSafetyIndicator(
      icon,
      `Potential toxicity to ${species.toLocaleLowerCase()}; the listing may be incomplete.`,
      true
    ));
  }
  if (!listedSpecies.size && herb.pet_caution.trim().toUpperCase() === "TRUE") {
    indicators.append(createHerbSafetyIndicator(
      "img/animals/tabler-paw.svg",
      "Pet caution recorded; species details are unavailable and the listing may be incomplete.",
      true
    ));
  }

  const waterSafe = herb.water_safe.trim().toUpperCase();
  if (waterSafe === "TRUE" || waterSafe === "FALSE") {
    indicators.append(createHerbSafetyIndicator(
      waterSafe === "TRUE" ? "img/safety/water-safe.svg" : "img/safety/water-caution.svg",
      waterSafe === "TRUE"
        ? "Water-safe flag: yes (source-limited)."
        : "Water-safe flag: no; avoid water contact or infusion.",
      waterSafe === "FALSE"
    ));
  }

  const smokeFree = herb.smoke_free.trim().toUpperCase();
  if (smokeFree === "TRUE" || smokeFree === "FALSE") {
    indicators.append(createHerbSafetyIndicator(
      smokeFree === "TRUE" ? "img/safety/smoke-free.svg" : "img/safety/smoke-caution.svg",
      smokeFree === "TRUE"
        ? "Smoke-free use indicated in the source data."
        : "Not marked smoke-free; avoid burning.",
      smokeFree === "FALSE"
    ));
  }

  const sourceNotes = [
    herb.reason_to_swap,
    herb.conservation_status ? `Conservation status: ${herb.conservation_status}.` : ""
  ].filter(Boolean);
  if (sourceNotes.length) {
    indicators.append(createHerbSafetyIndicator(
      "img/safety/source-book.svg",
      `Source notes: ${sourceNotes.join(" ")}`,
      false
    ));
  }

  return indicators;
}

function createHerbSafetyIndicator(icon, description, caution) {
  const indicator = document.createElement("span");
  indicator.className = `herb-safety-indicator${caution ? " is-caution" : ""}`;
  indicator.setAttribute("role", "img");
  indicator.setAttribute("tabindex", "0");
  indicator.setAttribute("aria-label", description);
  indicator.setAttribute("data-tooltip", description);
  indicator.title = description;
  const image = document.createElement("img");
  image.src = icon;
  image.alt = "";
  image.setAttribute("aria-hidden", "true");
  indicator.append(image);
  return indicator;
}

function selectMood(moodKey) {
  const profile = currentProfile();
  if (!profile) return;
  profile.mood = moodKey;
  try {
    writeStoredJson(PROFILE_STORAGE_KEY, profiles);
    renderMoodChoices();
    recordCurrentSnapshot();
  } catch (error) {
    showToast(`Couldn't save that check-in: ${error.message}`);
  }
}

function renderCatchUp(copy) {
  const card = document.querySelector("#catch-up");
  const actions = document.querySelector("#catch-up-actions");
  actions.replaceChildren();
  if (!copy) {
    card.hidden = true;
    return;
  }

  document.querySelector("#catch-up-title").textContent = copy.headline;
  document.querySelector("#catch-up-copy").textContent = copy.body;
  card.hidden = false;
  for (const pill of copy.pills) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "catch-up-pill";
    button.textContent = pill.label;
    button.addEventListener("click", () => {
      if (pill.target === "weather") {
        loadWeather();
        return;
      }
      const target = pill.target === "mood" ? document.querySelector("#mood-list")
        : pill.target === "moon" ? document.querySelector(".moon-card")
          : document.querySelector(".daily-card");
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (pill.target === "mood") target.querySelector("button")?.focus();
    });
    actions.append(button);
  }
}

function getTimeBucket(date, timeZone) {
  const hourText = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23"
  }).format(date);
  const hour = Number(hourText);
  if (currentSky?.solar.sunrise && formatZonedDate(date, timeZone) === formatZonedDate(currentSky.solar.sunrise, timeZone) && date < currentSky.solar.sunrise) {
    return "pre_sunrise";
  }
  if (hour < 5) return "night";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 21) return "evening";
  return "night";
}

function recordCurrentSnapshot(showCatchUp = false) {
  const profile = currentProfile();
  if (!profile) return;
  try {
    const previous = loadSnapshot(profile.id);
    const temperature = currentWeather?.current?.temperature_2m;
    const tempF = typeof temperature === "number"
      ? (currentWeatherUnit === "C" ? temperature * 9 / 5 + 32 : temperature)
      : previous?.tempF ?? null;
    const snapshot = {
      planetaryDay: currentCorrespondence ? `${currentCorrespondence.day} / ${currentCorrespondence.ruler}` : previous?.planetaryDay ?? null,
      planetaryHour: currentSky?.planetaryHour ? getPlanetaryHourLabel(currentSky.planetaryHour) : null,
      moonPhaseBucket: currentSky?.moon.bucket ?? previous?.moonPhaseBucket ?? null,
      moonSign: currentSky?.moon.sign ?? previous?.moonSign ?? null,
      weatherBucket: currentWeather ? getWeatherBucket(currentWeather, currentWeatherUnit) : previous?.weatherBucket ?? null,
      tempF,
      timeBucket: getTimeBucket(new Date(), getTimeZone()),
      mood: profile.mood ?? null,
      coords: activeLocation
        ? { lat: activeLocation.latitude, lon: activeLocation.longitude }
        : null
    };
    const diff = previous ? diffCheckIn(previous, snapshot) : null;
    renderCatchUp(showCatchUp && diff ? buildCatchUpCopy(diff, snapshot) : null);
    saveSnapshot(profile.id, snapshot);
  } catch (error) {
    showToast(`Couldn't save this check-in: ${error.message}`);
  }
}

function getTimeZone() {
  return activeLocation?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function updateSky(date = new Date()) {
  clearTimeout(planetaryHourTimer);
  planetaryHourTimer = null;
  const moon = getMoonReading(date);
  const solar = activeLocation
    ? getSolarEvents(activeLocation.latitude, activeLocation.longitude, date)
    : { sunrise: null, sunset: null };
  const timeZone = getTimeZone();
  const effectiveWeekday = getEffectiveWeekday(date, solar.sunrise, timeZone);
  const planetaryHour = activeLocation
    ? getPlanetaryHour(activeLocation.latitude, activeLocation.longitude, date, timeZone)
    : null;
  currentSky = { moon, solar, timeZone, effectiveWeekday, planetaryHour };
  renderMoon();
  renderSolarTimes();
  renderPlanetaryHour();
  renderDailyCorrespondence(date);
  renderPersonalReading();
  renderReflection();

  if (planetaryHour) {
    const delay = Math.max(1000, planetaryHour.end.getTime() - Date.now() + 250);
    planetaryHourTimer = setTimeout(() => updateSky(), delay);
  }
}

function renderMoon() {
  if (!currentSky) return;
  const moon = currentSky.moon;
  document.querySelector("#moon-phase").textContent = moon.name;
  document.querySelector("#moon-illumination").textContent = `${moon.illumination}% illuminated`;
  document.querySelector("#moon-sign").textContent = `${moon.sign} · tropical zodiac`;
  document.querySelector("#moon-icon").src = `img/moon/${moon.icon}.svg`;
}

function renderSolarTimes() {
  const element = document.querySelector("#solar-times");
  if (!activeLocation) {
    element.textContent = "Choose a location to see local sunrise and sunset.";
    return;
  }

  const { sunrise, sunset } = currentSky.solar;
  if (!sunrise && !sunset) {
    element.textContent = "Sunrise and sunset are not available in the next two days at this latitude.";
    return;
  }
  const sunriseText = sunrise ? `Next sunrise · ${formatZonedDateTime(sunrise, currentSky.timeZone)}` : "No sunrise in the next two days";
  const sunsetText = sunset ? `Next sunset · ${formatZonedDateTime(sunset, currentSky.timeZone)}` : "No sunset in the next two days";
  element.textContent = `${sunriseText}  ·  ${sunsetText}`;
}

function getPlanetaryHourLabel(hour) {
  const period = hour.period === "daylight" ? "daylight" : "night";
  return `${hour.planet} · ${hour.hourNumber}${getOrdinalSuffix(hour.hourNumber)} ${period} hour`;
}

function getOrdinalSuffix(number) {
  const lastTwoDigits = number % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) return "th";
  return number % 10 === 1 ? "st" : number % 10 === 2 ? "nd" : number % 10 === 3 ? "rd" : "th";
}

function formatClockTime(date, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function renderPlanetaryHour() {
  const element = document.querySelector("#planetary-hour");
  if (!activeLocation) {
    element.textContent = "Choose a location to see the current planetary hour.";
    return;
  }
  const hour = currentSky?.planetaryHour;
  if (!hour) {
    element.textContent = "Planetary hours aren't available here when sunrise or sunset can't be determined.";
    return;
  }

  const start = formatClockTime(hour.start, currentSky.timeZone);
  const end = formatClockTime(hour.end, currentSky.timeZone);
  element.textContent = `Current planetary hour · ${getPlanetaryHourLabel(hour)} (${start}–${end})`;
}

function renderDailyCorrespondence(date = new Date()) {
  const weekday = currentSky?.effectiveWeekday ||
    new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(date);
  const calendarWeekday = new Intl.DateTimeFormat("en-US", {
    timeZone: getTimeZone(),
    weekday: "long"
  }).format(date);
  currentCorrespondence = appData.correspondences.find((item) => item.day === weekday) || null;
  document.querySelector("#today-label").textContent =
    new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", timeZone: getTimeZone() })
      .format(date)
      .toUpperCase();

  if (!currentCorrespondence) {
    document.querySelector("#daily-invitation").textContent = "Take one quiet minute and notice what would feel kind today.";
    return;
  }

  const correspondence = currentCorrespondence;
  const sunriseNote = weekday === calendarWeekday ? "" : " · before sunrise";
  document.querySelector("#day-ruler").textContent =
    `${correspondence.day} · ${correspondence.ruler}${sunriseNote}`;
  document.querySelector("#ruler-icon").src = weekdayIcons[correspondence.day] || "img/weather/sunrise.svg";
  document.querySelector("#daily-theme").textContent = correspondence.theme;
  document.querySelector("#daily-invitation").textContent = buildRotatingDailyCopy(
    correspondence,
    currentSky.moon.bucket,
    date,
    getTimeZone()
  );
  document.querySelector("#daily-away-option").textContent =
    `A simple alternative: ${correspondence.away_option}`;

  const details = document.querySelector("#correspondence-copy");
  details.replaceChildren();
  const planetaryHour = currentSky?.planetaryHour;
  const lines = [
    ["Ruler", correspondence.ruler],
    ["Theme", correspondence.theme],
    ["Symbolic herb association", correspondence.ideal_herb],
    ["Everyday alternatives", correspondence.backup_label],
    ["Current planetary hour", planetaryHour ? getPlanetaryHourLabel(planetaryHour) : null],
    ["Clock span", planetaryHour
      ? `${formatClockTime(planetaryHour.start, currentSky.timeZone)}–${formatClockTime(planetaryHour.end, currentSky.timeZone)}`
      : null],
    ["Safety note", correspondence.safety_note]
  ];
  for (const [label, value] of lines) {
    if (!value) continue;
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    paragraph.append(strong, document.createTextNode(value));
    details.append(paragraph);
  }
  const disclaimer = document.createElement("p");
  disclaimer.textContent = "These are cultural correspondences, not medical or safety advice. Plant safety is still under review; blank fields mean unknown, not safe.";
  details.append(disclaimer);
  const hourNote = document.createElement("p");
  hourNote.textContent = "Traditional planetary hours divide local daylight and nighttime into 12 equal spans each. Their clock lengths change with the seasons.";
  details.append(hourNote);
}

function renderWeather(weather, location, { savedAt = Date.now(), fresh = false } = {}) {
  currentWeather = weather;
  currentWeatherUnit = preferences.temperatureUnit;
  const current = weather.current;
  const condition = getWeatherCondition(current.weather_code, Boolean(current.is_day));
  document.querySelector("#weather-icon").src = `img/weather/${condition.icon}.svg`;
  document.querySelector("#temperature").textContent = formatTemperature(current.temperature_2m, currentWeatherUnit);
  document.querySelector("#weather-description").textContent = condition.description;

  const nextHour = findNextForecastHour(weather);
  const extra = document.querySelector("#weather-extra");
  if (nextHour) {
    const difference = Math.round(nextHour.temperature - current.temperature_2m);
    const threshold = currentWeatherUnit === "C" ? 3.3 : 6;
    const shift = Math.abs(difference) >= threshold
      ? ` A ${Math.abs(difference)}°${currentWeatherUnit} change is expected.`
      : "";
    const rain = typeof nextHour.precipitationProbability === "number"
      ? ` · ${Math.round(nextHour.precipitationProbability)}% chance of precipitation`
      : "";
    extra.textContent = `Around ${formatApiTime(nextHour.time)}: ${formatTemperature(nextHour.temperature, currentWeatherUnit)}${rain}.${shift}`;
  } else {
    const windUnit = currentWeatherUnit === "C" ? "km/h" : "mph";
    extra.textContent = `Feels like ${formatTemperature(current.apparent_temperature, currentWeatherUnit)} · wind ${Math.round(current.wind_speed_10m)} ${windUnit}.`;
  }

  const fetchedAt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(savedAt));
  const modelTime = formatApiTime(current.time);
  const zone = location.timezoneAbbreviation ? ` ${location.timezoneAbbreviation}` : "";
  const stale = !fresh && !isWeatherFresh(savedAt);
  const cacheLabel = fresh ? "Updated" : stale ? "Saved forecast · may be stale" : "Saved forecast";
  document.querySelector("#weather-status").textContent =
    `Open-Meteo · ${cacheLabel} ${fetchedAt} · model time ${modelTime}${zone} · ${location.label}`;
}

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location isn't available in this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) => {
        const messages = {
          1: "Location permission was not granted. You can try again whenever you like.",
          2: "Your location couldn't be determined. Please try again.",
          3: "Location took too long to load. Please try again."
        };
        reject(new Error(messages[error.code] || "Couldn't read your location."));
      },
      { enableHighAccuracy: false, maximumAge: 0, timeout: 15000 }
    );
  });
}

async function loadWeather() {
  const button = document.querySelector("#weather-action");
  const buttonLabel = button.querySelector("span");
  button.disabled = true;
  buttonLabel.textContent = savedLocation ? "Refreshing local forecast…" : "Finding your local forecast…";
  document.querySelector("#weather-status").textContent = savedLocation
    ? "Refreshing the forecast for your saved place."
    : "Waiting for your location permission.";

  try {
    const location = savedLocation || await (async () => {
      const position = await getPosition();
      return {
        latitude: Number(position.coords.latitude.toFixed(2)),
        longitude: Number(position.coords.longitude.toFixed(2)),
        label: "Your approximate location",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
      };
    })();
    await fetchWeatherForLocation(location);
  } catch (error) {
    handleWeatherFailure(error);
  } finally {
    button.disabled = false;
    buttonLabel.textContent = savedLocation ? "Refresh local weather" : "Use my location for weather";
  }
}

async function fetchWeatherForLocation(location, { showCatchUp = false } = {}) {
  const response = await fetch(buildForecastUrl(location, preferences.temperatureUnit));
  if (!response.ok) throw new Error(`Weather service returned ${response.status}.`);
  const data = await response.json();
  if (
    !data.current ||
    typeof data.current.temperature_2m !== "number" ||
    !Array.isArray(data.hourly?.time) ||
    !Array.isArray(data.hourly?.temperature_2m)
  ) {
    throw new Error("Weather service returned an incomplete forecast.");
  }

  const resolvedLocation = {
    ...location,
    timezone: data.timezone || location.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    timezoneAbbreviation: data.timezone_abbreviation || location.timezoneAbbreviation || ""
  };
  activeLocation = resolvedLocation;
  savedLocation = resolvedLocation;
  currentWeatherUnit = preferences.temperatureUnit;
  weatherCache = { savedAt: Date.now(), unit: currentWeatherUnit, location: resolvedLocation, weather: data };
  renderWeather(data, resolvedLocation, { savedAt: weatherCache.savedAt, fresh: true });
  updateSky();
  recordCurrentSnapshot(showCatchUp);

  try {
    writeStoredJson(LOCATION_STORAGE_KEY, savedLocation);
    writeStoredJson(WEATHER_CACHE_KEY, weatherCache);
  } catch (error) {
    showToast(`Forecast loaded, but this device couldn't save it: ${error.message}`);
  }
}

function handleWeatherFailure(error, { showCatchUp = false } = {}) {
  if (weatherCache) {
    activeLocation = savedLocation || weatherCache.location;
    const savedWeather = convertForecastUnits(weatherCache.weather, weatherCache.unit, preferences.temperatureUnit);
    renderWeather(savedWeather, weatherCache.location, { savedAt: weatherCache.savedAt, fresh: false });
    updateSky();
    document.querySelector("#weather-status").textContent =
      `Couldn't refresh. Showing the saved forecast from ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(weatherCache.savedAt))}; it may be stale.`;
    if (showCatchUp) recordCurrentSnapshot(true);
  } else {
    document.querySelector("#weather-status").textContent = "No forecast is available. Try again or choose a city instead.";
    if (showCatchUp) recordCurrentSnapshot(true);
  }
  showToast(error.message);
}

async function setTemperatureUnit(unit) {
  const previousUnit = preferences.temperatureUnit;
  preferences.temperatureUnit = unit === "C" ? "C" : "F";
  try {
    writeStoredJson(PREFERENCES_KEY, preferences);
  } catch (error) {
    preferences.temperatureUnit = previousUnit;
    document.querySelector("#temperature-unit").value = previousUnit;
    showToast(`Couldn't save that setting: ${error.message}`);
    return;
  }

  if (weatherCache) {
    const converted = convertForecastUnits(weatherCache.weather, weatherCache.unit, preferences.temperatureUnit);
    activeLocation = savedLocation || weatherCache.location;
    renderWeather(converted, weatherCache.location, { savedAt: weatherCache.savedAt, fresh: false });
    updateSky();
  }
  if (savedLocation) {
    try {
      await fetchWeatherForLocation(savedLocation);
    } catch (error) {
      handleWeatherFailure(error);
    }
  }
}

function openLocationDialog() {
  locationStatus.textContent = "";
  locationResults.replaceChildren();
  locationDialog.showModal();
  locationQuery.focus();
}

async function searchLocations(query) {
  const response = await fetch(buildGeocodingUrl(query));
  if (!response.ok) throw new Error(`Place search returned ${response.status}.`);
  const data = await response.json();
  return Array.isArray(data.results) ? data.results : [];
}

function renderLocationResults(results) {
  locationResults.replaceChildren();
  for (const result of results) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "location-result";
    const name = document.createElement("strong");
    name.textContent = result.name;
    const detail = document.createElement("span");
    detail.textContent = [result.admin1, result.country].filter(Boolean).join(", ");
    button.append(name, detail);
    button.addEventListener("click", async () => {
      const location = {
        latitude: Number(result.latitude.toFixed(2)),
        longitude: Number(result.longitude.toFixed(2)),
        label: [result.name, result.admin1, result.country].filter(Boolean).join(", "),
        timezone: result.timezone || "UTC"
      };
      locationStatus.textContent = "Loading the local forecast…";
      try {
        await fetchWeatherForLocation(location);
        locationDialog.close();
      } catch (error) {
        locationStatus.textContent = error.message;
      }
    });
    locationResults.append(button);
  }
  if (!results.length) locationStatus.textContent = "No places found. Try a nearby city or town name.";
}

async function loadBirthCities() {
  if (birthCities) return birthCities;
  if (!birthCitiesPromise) {
    birthCitiesPromise = (async () => {
      const response = await fetch("data/cities-us.json");
      if (!response.ok) throw new Error(`Couldn't load the offline birthplace list (${response.status}).`);
      const data = await response.json();
      if (!Array.isArray(data.cities) || data.cities.some((city) =>
        !city.id ||
        !city.name ||
        !city.state ||
        !Number.isFinite(city.latitude) ||
        !Number.isFinite(city.longitude) ||
        !city.timeZone
      )) {
        throw new Error("The offline birthplace list has an unexpected format.");
      }
      birthCities = data.cities;
      return birthCities;
    })();
  }
  try {
    return await birthCitiesPromise;
  } catch (error) {
    birthCitiesPromise = null;
    throw error;
  }
}

async function loadBirthHospitals() {
  if (birthHospitals) return birthHospitals;
  if (!birthHospitalsPromise) {
    birthHospitalsPromise = (async () => {
      const response = await fetch("data/hospitals-us.json");
      if (!response.ok) throw new Error(`Couldn't load the offline hospital list (${response.status}).`);
      const data = await response.json();
      if (!Array.isArray(data.hospitals) || data.hospitals.some((hospital) =>
        !hospital.id ||
        !hospital.name ||
        !hospital.city ||
        !hospital.state ||
        !Number.isFinite(hospital.latitude) ||
        !Number.isFinite(hospital.longitude) ||
        !hospital.timeZone
      )) {
        throw new Error("The offline hospital list has an unexpected format.");
      }
      birthHospitals = data.hospitals;
      return birthHospitals;
    })();
  }
  try {
    return await birthHospitalsPromise;
  } catch (error) {
    birthHospitalsPromise = null;
    throw error;
  }
}

function setBirthPlaceMode(mode) {
  birthPlaceMode = mode;
  const isCityMode = mode === "city";
  birthPlaceCityModeButton.setAttribute("aria-pressed", String(isCityMode));
  birthPlaceHospitalModeButton.setAttribute("aria-pressed", String(!isCityMode));
  profileBirthPlaceLabel.textContent = isCityMode
    ? "Birthplace (optional; select a U.S. city or town)"
    : "Birthplace (optional; select a U.S. hospital)";
  profileBirthPlaceInput.placeholder = isCityMode ? "Search city or town" : "Search hospital, city, or state";
}

function renderBirthPlaceResults(query) {
  profileBirthPlaceResults.replaceChildren();
  if (selectedBirthPlace && query === selectedBirthPlace.label) {
    profileBirthPlaceResults.hidden = true;
    profileBirthPlaceStatus.textContent = `Selected ${selectedBirthPlace.label}.`;
    return;
  }
  if (query.trim().length < 2) {
    profileBirthPlaceResults.hidden = true;
    profileBirthPlaceStatus.textContent = `Type at least two characters to search the offline U.S. ${birthPlaceMode === "city" ? "city list" : "hospital list"}.`;
    return;
  }
  const loadedPlaces = birthPlaceMode === "city" ? birthCities : birthHospitals;
  if (!loadedPlaces) {
    profileBirthPlaceResults.hidden = true;
    profileBirthPlaceStatus.textContent = birthPlaceMode === "city"
      ? "The offline city list is still loading."
      : "The offline hospital list is still loading.";
    return;
  }

  const matches = birthPlaceMode === "city"
    ? searchBirthCities(loadedPlaces, query)
    : searchBirthHospitals(loadedPlaces, query);
  profileBirthPlaceResults.hidden = matches.length === 0;
  for (const place of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "location-result";
    const name = document.createElement("strong");
    name.textContent = birthPlaceMode === "city"
      ? makeBirthPlaceLabel(place)
      : makeBirthHospitalLabel(place);
    const detail = document.createElement("span");
    detail.textContent = birthPlaceMode === "city"
      ? `Population ${place.population.toLocaleString()} · GeoNames place`
      : [
          place.address,
          place.type,
          place.status,
          `IANA time zone ${place.timeZone}`
        ].filter(Boolean).join(" · ");
    button.append(name, detail);
    button.addEventListener("click", () => {
      selectedBirthPlace = birthPlaceMode === "city"
        ? {
            kind: "city",
            id: place.id,
            name: place.name,
            state: place.state,
            latitude: place.latitude,
            longitude: place.longitude,
            timeZone: place.timeZone,
            label: makeBirthPlaceLabel(place)
          }
        : {
            kind: "hospital",
            id: place.id,
            name: place.name,
            city: place.city,
            state: place.state,
            address: place.address,
            latitude: place.latitude,
            longitude: place.longitude,
            timeZone: place.timeZone,
            label: makeBirthHospitalLabel(place)
          };
      profileBirthPlaceInput.value = selectedBirthPlace.label;
      profileBirthPlaceResults.replaceChildren();
      profileBirthPlaceResults.hidden = true;
      profileBirthPlaceStatus.textContent = `Selected ${selectedBirthPlace.label}.`;
      profileBirthTimeOccurrenceInput.value = "";
      updateBirthTimeChoice();
    });
    profileBirthPlaceResults.append(button);
  }
  profileBirthPlaceStatus.textContent = matches.length
    ? `${matches.length} local match${matches.length === 1 ? "" : "es"}; choose the ${birthPlaceMode === "city" ? "city or town" : "hospital"} that matches the birthplace.`
    : birthPlaceMode === "city"
      ? "No local U.S. city matches. Check the spelling or use the city and state abbreviation."
      : "No local U.S. hospital matches. Try the hospital name, city, or state abbreviation.";
}

function formatUtcOffset(date, timeZone) {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "shortOffset"
  }).formatToParts(date).find((part) => part.type === "timeZoneName")?.value;
  return name || "UTC offset unavailable";
}

function updateBirthTimeChoice() {
  const place = selectedBirthPlace;
  const date = profileBirthDateInput.value;
  const time = profileBirthTimeInput.value;
  profileBirthTimeOccurrenceLabel.hidden = true;
  profileBirthTimeOccurrenceInput.hidden = true;
  if (!place || !date || !time) {
    profileBirthTimeStatus.textContent = "";
    return;
  }

  const result = resolveLocalBirthTime(date, time, place.timeZone);
  if (result.status === "ambiguous") {
    const [first, second] = result.candidates;
    profileBirthTimeOccurrenceInput.options[1].textContent =
      `First occurrence (${formatUtcOffset(first, place.timeZone)})`;
    profileBirthTimeOccurrenceInput.options[2].textContent =
      `Second occurrence (${formatUtcOffset(second, place.timeZone)})`;
    profileBirthTimeOccurrenceLabel.hidden = false;
    profileBirthTimeOccurrenceInput.hidden = false;
    profileBirthTimeStatus.textContent =
      "Daylight-saving time made this local time occur twice. Choose the recorded occurrence, or leave it unselected to skip Rising.";
  } else if (result.status === "nonexistent") {
    profileBirthTimeStatus.textContent =
      "That local time did not occur because clocks changed. Check the birth record; Rising will be left blank.";
  } else if (result.status === "unique") {
    profileBirthTimeStatus.textContent = "";
  } else if (result.status === "invalid-time-zone") {
    profileBirthTimeStatus.textContent = "This place's time-zone identifier could not be resolved on this device.";
  } else {
    profileBirthTimeStatus.textContent = "Enter a valid birth date and time to calculate Rising.";
  }
}

function showDetails(kind) {
  const title = document.querySelector("#detail-title");
  const eyebrow = document.querySelector("#detail-eyebrow");
  const copy = document.querySelector("#detail-copy");
  copy.replaceChildren();
  if (kind === "weather") {
    eyebrow.textContent = "LOCAL FORECAST";
    title.textContent = "Weather, right now";
    const lines = currentWeather
      ? [
          `Temperature: ${formatTemperature(currentWeather.current.temperature_2m, currentWeatherUnit)}`,
          `Feels like: ${formatTemperature(currentWeather.current.apparent_temperature, currentWeatherUnit)}`,
          `Wind: ${Math.round(currentWeather.current.wind_speed_10m)} ${currentWeatherUnit === "C" ? "km/h" : "mph"}`,
          `Model time: ${currentWeather.current.time} ${activeLocation?.timezoneAbbreviation || ""}`,
          `Saved location: ${activeLocation?.label || "not set"}`,
          "Open-Meteo forecasts are model-based, not readings from a personal weather station."
        ]
      : ["No weather has been requested. Use your location or choose a city to load a forecast."];
    for (const line of lines) {
      const paragraph = document.createElement("p");
      paragraph.textContent = line;
      copy.append(paragraph);
    }
  } else {
    if (!currentSky) throw new Error("The sky reading is not ready yet.");
    const moon = currentSky.moon;
    eyebrow.textContent = "LOCAL ASTRONOMY";
    title.textContent = moon.name;
    const lines = [
      `Illuminated: ${moon.illumination}%`,
      `Lunar age: ${moon.ageDays.toFixed(2)} days since the last new Moon`,
      `Tropical zodiac sign: ${moon.sign} (${moon.longitude.toFixed(1)}° ecliptic longitude)`,
      "Calculated locally with Astronomy Engine. The zodiac label is a tropical astrological correspondence, not an astronomical constellation."
    ];
    for (const line of lines) {
      const paragraph = document.createElement("p");
      paragraph.textContent = line;
      copy.append(paragraph);
    }
  }
  detailDialog.showModal();
}

function openProfileDialog() {
  const profile = currentProfile();
  profileStatus.textContent = "";
  profileForm.dataset.mode = "edit";
  document.querySelector("#profile-delete-confirm").hidden = true;
  document.querySelector("#delete-profile").textContent = profiles.length === 1
    ? "Reset this profile"
    : "Delete this profile";
  profileNameInput.value = profile?.name || "";
  profilePreferredNameInput.value = profile?.preferredName || "";
  profileBirthDateInput.value = profile?.birthDate || "";
  profileBirthTimeInput.value = profile?.birthTime || "";
  setBirthPlaceMode(profile?.birthLocation?.kind === "hospital" ? "hospital" : "city");
  selectedBirthPlace = profile?.birthLocation
    ? {
        ...profile.birthLocation,
        kind: profile.birthLocation.kind || "city",
        label: profile.birthLocation.kind === "hospital"
          ? makeBirthHospitalLabel(profile.birthLocation)
          : makeBirthPlaceLabel(profile.birthLocation)
      }
    : null;
  profileBirthPlaceInput.value = profile?.birthPlace || selectedBirthPlace?.label || "";
  profileBirthPlaceResults.replaceChildren();
  profileBirthPlaceResults.hidden = true;
  profileBirthTimeOccurrenceInput.value = profile?.birthTimeOccurrence || "";
  profileBirthPlaceStatus.textContent = selectedBirthPlace
    ? `Selected ${selectedBirthPlace.label}.`
    : "Search the offline city list or archived hospital list. No location lookup is sent over the network.";
  updateBirthTimeChoice();
  profileDialog.showModal();
  profileNameInput.focus();
  const loadBirthPlaceIndex = birthPlaceMode === "city" ? loadBirthCities : loadBirthHospitals;
  loadBirthPlaceIndex()
    .then(() => renderBirthPlaceResults(profileBirthPlaceInput.value))
    .catch((error) => {
      profileBirthPlaceStatus.textContent = error.message;
    });
}

function addProfile(name, preferredName, birthDate, birthTime, birthPlace, birthLocation, birthTimeOccurrence) {
  const profile = {
    id: crypto.randomUUID(),
    name,
    preferredName,
    birthDate,
    birthTime,
    birthPlace,
    birthLocation,
    birthTimeOccurrence,
    mood: null
  };
  const nextProfiles = [...profiles, profile];
  writeStoredJson(PROFILE_STORAGE_KEY, nextProfiles);
  writeStoredJson(PROFILE_KEY, profile.id);
  profiles = nextProfiles;
  activeProfileId = profile.id;
  renderProfiles();
  renderGreeting();
  renderMoodChoices();
  renderReflection();
  recordCurrentSnapshot();
}

function requestProfileDeletion() {
  const profile = currentProfile();
  if (!profile) return;
  document.querySelector("#profile-delete-copy").textContent =
    profiles.length === 1
      ? `Reset ${profile.name}'s profile? Its saved birth details, mood, and check-in history will be removed from this device, then a fresh “My sky” profile will be created.`
      : `Delete ${profile.name}'s profile? Its saved birth details, mood, and check-in history will be removed from this device. Shared weather location will stay.`;
  document.querySelector("#profile-delete-confirm").hidden = false;
  document.querySelector("#confirm-profile-delete").focus();
}

function deleteCurrentProfile() {
  const profile = currentProfile();
  if (!profile) throw new Error("The selected profile is unavailable.");
  const remaining = profiles.filter((item) => item.id !== profile.id);
  const nextProfiles = remaining.length
    ? remaining
    : [{ id: crypto.randomUUID(), name: "My sky", mood: null }];
  const nextActiveId = remaining.length ? remaining[0].id : nextProfiles[0].id;
  writeStoredJson(PROFILE_STORAGE_KEY, nextProfiles);
  writeStoredJson(PROFILE_KEY, nextActiveId);
  deleteSnapshot(profile.id);
  profiles = nextProfiles;
  activeProfileId = nextActiveId;
  renderProfiles();
  renderGreeting();
  renderMoodChoices();
  renderCatchUp(null);
  recordCurrentSnapshot(true);
}

async function start() {
  try {
    const response = await fetch("data/app-data.json");
    if (!response.ok) throw new Error(`Couldn't load app data (${response.status}).`);
    appData = await response.json();

    preferences = readStoredJson(PREFERENCES_KEY, { temperatureUnit: "F" });
    if (!preferences || !["F", "C"].includes(preferences.temperatureUnit)) {
      throw new Error("Saved temperature preferences have an unexpected format.");
    }
    document.querySelector("#temperature-unit").value = preferences.temperatureUnit;

    profiles = readStoredJson(PROFILE_STORAGE_KEY, []);
    if (!Array.isArray(profiles) || profiles.some((profile) => !profile.id || !profile.name)) {
      throw new Error("Saved profiles are in an unexpected format.");
    }
    if (profiles.some((profile) =>
      profile.preferredName != null &&
      (typeof profile.preferredName !== "string" || profile.preferredName.length > 40)
    )) {
      throw new Error("Saved preferred-name data has an unexpected format.");
    }
    if (profiles.some((profile) => {
      const place = profile.birthLocation;
      return place != null && (
        typeof place !== "object" ||
        (place.kind != null && !["city", "hospital"].includes(place.kind)) ||
        !place.id ||
        !place.name ||
        !place.state ||
        (place.kind === "hospital" && !place.city) ||
        !Number.isFinite(place.latitude) ||
        place.latitude < -90 ||
        place.latitude > 90 ||
        !Number.isFinite(place.longitude) ||
        place.longitude < -180 ||
        place.longitude > 180 ||
        typeof place.timeZone !== "string" ||
        !place.timeZone
      );
    })) {
      throw new Error("Saved birthplace data has an unexpected format.");
    }
    if (!profiles.length) {
      profiles = [{ id: crypto.randomUUID(), name: "My sky", mood: null }];
      writeStoredJson(PROFILE_STORAGE_KEY, profiles);
    }
    profileBirthDateInput.max = formatLocalDate();
    activeProfileId = readStoredJson(PROFILE_KEY, profiles[0].id);
    if (!profiles.some((profile) => profile.id === activeProfileId)) activeProfileId = profiles[0].id;
    savedLocation = readStoredJson(LOCATION_STORAGE_KEY, null);
    weatherCache = readStoredJson(WEATHER_CACHE_KEY, null);
    if (savedLocation && (!Number.isFinite(savedLocation.latitude) || !Number.isFinite(savedLocation.longitude))) {
      throw new Error("Saved weather location has an unexpected format.");
    }
    if (weatherCache) {
      if (
        !weatherCache.weather?.current ||
        !weatherCache.location ||
        !["F", "C"].includes(weatherCache.unit) ||
        !Number.isFinite(weatherCache.savedAt)
      ) {
        throw new Error("Saved weather forecast has an unexpected format.");
      }
      savedLocation = savedLocation || weatherCache.location;
      currentWeather = convertForecastUnits(weatherCache.weather, weatherCache.unit, preferences.temperatureUnit);
      currentWeatherUnit = preferences.temperatureUnit;
      activeLocation = savedLocation;
      renderWeather(currentWeather, activeLocation, { savedAt: weatherCache.savedAt, fresh: false });
    } else {
      activeLocation = savedLocation;
    }

    renderProfiles();
    renderGreeting();
    renderMoodChoices();
    updateSky();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch((error) => {
        showToast(`Offline install isn't available: ${error.message}`);
      });
    }
    if (savedLocation) {
      fetchWeatherForLocation(savedLocation, { showCatchUp: true })
        .catch((error) => handleWeatherFailure(error, { showCatchUp: true }));
    } else {
      recordCurrentSnapshot(true);
    }
  } catch (error) {
    document.querySelector("#greeting").textContent = "We couldn't open this reading.";
    showToast(error.message);
    throw error;
  }
}

profileSelect.addEventListener("change", () => {
  activeProfileId = profileSelect.value;
  try {
    writeStoredJson(PROFILE_KEY, activeProfileId);
    renderGreeting();
    renderMoodChoices();
    recordCurrentSnapshot(true);
  } catch (error) {
    showToast(`Couldn't switch profiles: ${error.message}`);
  }
});

document.querySelector("#manage-profiles").addEventListener("click", openProfileDialog);
document.querySelector("#weather-action").addEventListener("click", loadWeather);
document.querySelector("#city-action").addEventListener("click", openLocationDialog);
document.querySelector("#temperature-unit").addEventListener("change", (event) => {
  setTemperatureUnit(event.target.value);
});
document.querySelectorAll(".detail-trigger").forEach((button) => {
  button.addEventListener("click", () => showDetails(button.dataset.detail));
});
document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
function chooseBirthPlaceMode(mode) {
  if (selectedBirthPlace && (selectedBirthPlace.kind || "city") !== mode) {
    selectedBirthPlace = null;
    profileBirthTimeOccurrenceInput.value = "";
  }
  setBirthPlaceMode(mode);
  updateBirthTimeChoice();
  const loadBirthPlaceIndex = mode === "city" ? loadBirthCities : loadBirthHospitals;
  loadBirthPlaceIndex()
    .then(() => renderBirthPlaceResults(profileBirthPlaceInput.value))
    .catch((error) => {
      profileBirthPlaceStatus.textContent = error.message;
    });
}
birthPlaceCityModeButton.addEventListener("click", () => chooseBirthPlaceMode("city"));
birthPlaceHospitalModeButton.addEventListener("click", () => chooseBirthPlaceMode("hospital"));
document.querySelector("#new-profile").addEventListener("click", () => {
  profileForm.dataset.mode = "new";
  document.querySelector("#profile-delete-confirm").hidden = true;
  profileNameInput.value = "";
  profilePreferredNameInput.value = "";
  profileBirthDateInput.value = "";
  profileBirthTimeInput.value = "";
  profileBirthPlaceInput.value = "";
  profileBirthPlaceResults.replaceChildren();
  profileBirthPlaceResults.hidden = true;
  profileBirthTimeOccurrenceInput.value = "";
  profileBirthTimeOccurrenceLabel.hidden = true;
  profileBirthTimeOccurrenceInput.hidden = true;
  profileBirthTimeStatus.textContent = "";
  selectedBirthPlace = null;
  setBirthPlaceMode("city");
  profileBirthPlaceStatus.textContent = "Search the offline city list or archived hospital list. No location lookup is sent over the network.";
  loadBirthCities()
    .then(() => renderBirthPlaceResults(profileBirthPlaceInput.value))
    .catch((error) => {
      profileBirthPlaceStatus.textContent = error.message;
    });
  profileStatus.textContent = "Add a name and optional birth details, then save the profile.";
  profileNameInput.focus();
});
profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = profileNameInput.value.trim();
  const preferredName = profilePreferredNameInput.value.trim();
  const birthDate = profileBirthDateInput.value;
  const birthTime = profileBirthTimeInput.value;
  const birthPlace = profileBirthPlaceInput.value.trim();
  const birthLocation = selectedBirthPlace ? {
    kind: selectedBirthPlace.kind || "city",
    id: selectedBirthPlace.id,
    name: selectedBirthPlace.name,
    state: selectedBirthPlace.state,
    ...(selectedBirthPlace.city ? { city: selectedBirthPlace.city } : {}),
    ...(selectedBirthPlace.address ? { address: selectedBirthPlace.address } : {}),
    latitude: selectedBirthPlace.latitude,
    longitude: selectedBirthPlace.longitude,
    timeZone: selectedBirthPlace.timeZone
  } : null;
  const birthTimeOccurrence = profileBirthTimeOccurrenceInput.value;
  if (!name) {
    profileStatus.textContent = "Please enter a name.";
    return;
  }
  if (preferredName.length > 40) {
    profileStatus.textContent = "Preferred name must be 40 characters or fewer.";
    return;
  }
  if (birthDate && birthDate > formatLocalDate()) {
    profileStatus.textContent = "Birth date cannot be in the future.";
    return;
  }
  try {
    if (profileForm.dataset.mode === "new") {
      addProfile(name, preferredName, birthDate, birthTime, birthPlace, birthLocation, birthTimeOccurrence);
      profileForm.dataset.mode = "edit";
    } else {
      const profile = currentProfile();
      if (!profile) throw new Error("The selected profile is unavailable.");
      profile.name = name;
      profile.preferredName = preferredName;
      profile.birthDate = birthDate;
      profile.birthTime = birthTime;
      profile.birthPlace = birthPlace;
      profile.birthLocation = birthLocation;
      profile.birthTimeOccurrence = birthTimeOccurrence;
      writeStoredJson(PROFILE_STORAGE_KEY, profiles);
      renderProfiles();
      renderGreeting();
      renderReflection();
    }
    profileDialog.close();
  } catch (error) {
    profileStatus.textContent = `Couldn't save the profile: ${error.message}`;
  }
});
profileBirthPlaceInput.addEventListener("input", () => {
  if (selectedBirthPlace && profileBirthPlaceInput.value !== selectedBirthPlace.label) {
    selectedBirthPlace = null;
    profileBirthTimeOccurrenceInput.value = "";
  }
  updateBirthTimeChoice();
  const loadedPlaces = birthPlaceMode === "city" ? birthCities : birthHospitals;
  if (loadedPlaces) {
    renderBirthPlaceResults(profileBirthPlaceInput.value);
  } else {
    const loadBirthPlaceIndex = birthPlaceMode === "city" ? loadBirthCities : loadBirthHospitals;
    loadBirthPlaceIndex()
      .then(() => renderBirthPlaceResults(profileBirthPlaceInput.value))
      .catch((error) => {
        profileBirthPlaceStatus.textContent = error.message;
      });
  }
});
profileBirthDateInput.addEventListener("input", () => {
  profileBirthTimeOccurrenceInput.value = "";
  updateBirthTimeChoice();
});
profileBirthTimeInput.addEventListener("input", () => {
  profileBirthTimeOccurrenceInput.value = "";
  updateBirthTimeChoice();
});
document.querySelector("#delete-profile").addEventListener("click", requestProfileDeletion);
document.querySelector("#cancel-profile-delete").addEventListener("click", () => {
  document.querySelector("#profile-delete-confirm").hidden = true;
  document.querySelector("#delete-profile").focus();
});
document.querySelector("#confirm-profile-delete").addEventListener("click", () => {
  try {
    deleteCurrentProfile();
    profileDialog.close();
  } catch (error) {
    profileStatus.textContent = `Couldn't delete this profile: ${error.message}`;
  }
});
locationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = locationQuery.value.trim();
  if (query.length < 2) {
    locationStatus.textContent = "Enter at least two characters to search.";
    return;
  }
  locationStatus.textContent = "Searching nearby places…";
  locationResults.replaceChildren();
  try {
    renderLocationResults(await searchLocations(query));
  } catch (error) {
    locationStatus.textContent = error.message;
  }
});
document.querySelector("#clear-location").addEventListener("click", () => {
  try {
    localStorage.removeItem(LOCATION_STORAGE_KEY);
    localStorage.removeItem(WEATHER_CACHE_KEY);
    savedLocation = null;
    activeLocation = null;
    weatherCache = null;
    currentWeather = null;
    document.querySelector("#temperature").textContent = "—";
    document.querySelector("#weather-description").textContent = "Weather is waiting for you";
    document.querySelector("#weather-icon").src = "img/weather/weather-temperature.svg";
    document.querySelector("#weather-extra").textContent = "No location is saved. Nothing is shared until you ask.";
    document.querySelector("#weather-status").textContent =
      "Tapping sends your approximate location to Open-Meteo for a forecast; the location is saved on this device.";
    document.querySelector("#weather-action span").textContent = "Use my location for weather";
    updateSky();
    recordCurrentSnapshot();
    locationDialog.close();
  } catch (error) {
    locationStatus.textContent = `Couldn't clear the saved location: ${error.message}`;
  }
});
detailDialog.addEventListener("click", (event) => {
  if (event.target === detailDialog) detailDialog.close();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  updateSky();
  recordCurrentSnapshot(true);
});

start().catch((error) => console.error(error));
