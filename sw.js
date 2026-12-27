const CACHE_NAME = "descry-preview-v20";
const MOON_ICONS = [
  "moon-new",
  "moon-first-quarter",
  "moon-full",
  "moon-third-quarter",
  ...Array.from({ length: 5 }, (_, index) => `moon-waxing-crescent-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 6 }, (_, index) => `moon-waning-crescent-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 6 }, (_, index) => `moon-waxing-gibbous-${String(index + 1).padStart(2, "0")}`),
  ...Array.from({ length: 6 }, (_, index) => `moon-waning-gibbous-${String(index + 1).padStart(2, "0")}`)
].map((name) => `./img/moon/${name}.svg`);
const WEATHER_ICONS = [
  "weather-temperature",
  "weather-clear-day",
  "weather-clear-night",
  "weather-partly-cloudy-day",
  "weather-partly-cloudy-night",
  "weather-cloudy",
  "weather-fog-day",
  "weather-fog-night",
  "weather-drizzle",
  "weather-rain-day",
  "weather-rain-night",
  "weather-snow-day",
  "weather-snow-night",
  "weather-snow",
  "weather-showers-day",
  "weather-showers-night",
  "weather-thunderstorm-day",
  "weather-thunderstorm-night"
].map((name) => `./img/weather/${name}.svg`);
const APP_FILES = [
  "./",
  "./index.html",
  "./privacy.html",
  "./THIRD_PARTY_NOTICES.md",
  "./css/styles.css",
  "./js/app.js",
  "./js/sky.js",
  "./js/readings.js",
  "./js/weather.js",
  "./js/checkin.js",
  "./js/numerology.js",
  "./js/birthplace.js",
  "./js/birthchart.js",
  "./js/vendor/astronomy.js",
  "./data/app-data.json",
  "./data/cities-us.json",
  "./data/hospitals-us.json",
  "./manifest.json",
  "./img/launcher-icon.png",
  "./img/launcher-icon-192.png",
  "./img/launcher-icon-512.png",
  "./img/apple-touch-icon.png",
  "./img/preview.png",
  "./img/ui/profile-edit.svg",
  "./img/ui/info.svg",
  "./img/ui/location-pin.svg",
  "./img/ui/offline.svg",
  "./img/animals/tabler-cat.svg",
  "./img/animals/tabler-dog.svg",
  "./img/animals/tabler-horse.svg",
  "./img/animals/tabler-paw.svg",
  "./img/safety/smoke-free.svg",
  "./img/safety/smoke-caution.svg",
  "./img/safety/source-book.svg",
  "./img/safety/water-safe.svg",
  "./img/safety/water-caution.svg",
  "./img/elements/earth.svg",
  "./img/elements/fire.svg",
  "./img/weather/sunrise.svg",
  "./img/moon/moon-full.svg",
  "./img/planets/mars.svg",
  "./img/planets/mercury.svg",
  "./img/planets/jupiter.svg",
  "./img/planets/venus.svg",
  "./img/planets/saturn.svg",
  "./img/moods/mood-heavy.svg",
  "./img/moods/mood-foggy.svg",
  "./img/moods/mood-bright.svg",
  ...MOON_ICONS,
  ...WEATHER_ICONS
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("descry-preview-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);
  if (event.request.method !== "GET" || requestUrl.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch((error) => {
        if (event.request.mode === "navigate") return caches.match("./index.html");
        throw error;
      });
    })
  );
});
