# Descry — a gentle daily sky reading

## What this preview is

Descry is a local-first daily companion for a small household. It pairs a lightweight mood check-in with symbolic weekday correspondences, a locally calculated Moon reading, and optional local weather. It is a preview, not a medical, safety, or astronomical-observation tool.

## Project layout

```text
index.html                 App shell and accessible dialogs
css/styles.css             Responsive dashboard styling
js/app.js                  UI, profile, weather, and storage coordination
js/checkin.js              Per-profile snapshots and return-visit summaries
js/sky.js                  Moon, sunrise/sunset, and local weekday calculations
js/weather.js              Open-Meteo URL, condition, unit, and forecast helpers
js/vendor/astronomy.js     Vendored Astronomy Engine ESM library
js/vendor/                  Upstream license and provenance
data/*.csv                 Editable source data
data/app-data.json         Generated browser data; do not hand-edit
scripts/build-data.mjs     Rebuilds app-data.json from the source CSVs
img/                       App artwork and selected, attributed SVG assets
sw.js                      Versioned offline app-shell cache
tests/                     Node built-in tests
```

## Run and verify

Requirements: Node.js 18 or newer and Python 3 (for the local preview server). No npm packages are required.

```powershell
npm run data:build
npm test
python -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`. The app is an ES-module PWA and should be served from localhost or HTTPS, not opened as a `file:` URL. The service worker caches the app shell and the icons the dashboard uses. When its asset list changes, increment `CACHE_NAME` in `sw.js`; activation only removes older caches whose names begin with `descry-preview-`.

## Data workflow and safety

The reviewed CSVs remain the authoring source. Run `npm run data:build` after editing the source datasets; the generated `data/app-data.json` is consumed by the app. `data/all-data.csv` is preserved for the user's review and is not rewritten by the build script. Other source and review files have also been left in place.

Blank herb safety fields mean **unknown**, not safe. The app labels symbolic plant correspondences as cultural associations and does not present them as medical or pet-safety advice. Do not turn unknown values into safety claims without a human review and reliable sources.

## Current behavior

- Multiple named profiles and their mood selections are stored in this browser. Users can rename or delete a profile; deleting the last one creates a fresh “My sky” profile.
- Mood check-ins and return-visit snapshots are stored per profile in `localStorage`. They are not encrypted, synced, or backed up.
- No location is requested until the user chooses “Use my location for weather” or searches for a city. Coordinates are rounded to 0.01° before being sent to Open-Meteo or saved. City names are sent to Open-Meteo's geocoding service.
- A location explicitly saved by the user is refreshed on a later app open without asking for geolocation again. A saved forecast is shown when refresh fails and labeled as potentially stale. Temperature display supports Fahrenheit and Celsius.
- Astronomy Engine runs locally for Moon phase, illumination, lunar age, tropical zodiac sign, and solar rise/set. Sunrise and sunset require a chosen location. Before local sunrise, the symbolic weekday uses the previous weekday and is labeled “before sunrise.” These are informational/cultural readings, not predictions.
- Open-Meteo provides the weather forecast. The footer links to its service; review its attribution and usage terms before publishing or materially changing distribution.
- The service worker supports an offline app shell after its initial successful install. Weather and city search still require a network connection.
- Return-visit copy compares the saved profile snapshot with the current reading. Weather pills refresh weather; mood pills lead to the mood controls; moon and time-related pills navigate to their relevant dashboard sections. Planetary-hour calculations and a dedicated hour popup are not implemented.

## Privacy and limitations

All profile and check-in data stays in this browser's local storage unless the user chooses to send approximate coordinates or a city query to Open-Meteo. Anyone with access to the same browser profile may be able to read local data. Clearing site data removes profiles and snapshots. Weather data can be stale, and forecasts are model output rather than personal-station observations.

The current dashboard does not implement accounts, cross-device sync, birth-chart calculations, numerology, herb substitution recommendations, or personalized medical guidance. Those are future scope, not available features.

## Asset and dependency licenses

- Astronomy Engine is vendored locally; its license and provenance are in `js/vendor/`.
- Weather Icons and Tabler asset attribution/license notes are in `img/`.
- Preserve those notices when distributing the project. Re-check upstream terms if assets or library versions are changed.

## Before sharing as a finished product

1. Review `data/all-data.csv` and resolve its outstanding human-review/safety fields.
2. Test the app on the target phones and browsers, including offline first install, keyboard navigation, and screen readers.
3. Review the Open-Meteo terms, asset attributions, and privacy wording for the intended audience and distribution.
4. Create the Git repository and make a backup before deciding whether any source/reference files are redundant. No files have been deleted as part of this finish pass.
