# Descry — a gentle daily sky reading

## What this preview is

Descry is a local-first daily companion for a small household. It pairs a lightweight mood check-in with symbolic weekday correspondences, a locally calculated Moon reading, and optional local weather. It is a preview, not a medical, safety, or astronomical-observation tool.

## Project layout

```text
index.html                 App shell and accessible dialogs
css/styles.css             Responsive dashboard styling
js/app.js                  UI, profile, weather, and storage coordination
js/checkin.js              Per-profile snapshots and return-visit summaries
js/numerology.js           Local Pythagorean numbers and date-based Sun sign
js/crystals.js             Mood/day matching for crystal arrival prompts
js/birthplace.js           Local city search for entered birthplaces
js/birthchart.js           Historical local-time resolution and approximate Rising
js/readings.js             Live mood-reason selection and rotating daily copy
js/sky.js                  Moon, solar events, weekday, and planetary-hour calculations
js/weather.js              Open-Meteo URL, condition, unit, and forecast helpers
js/vendor/astronomy.js     Vendored Astronomy Engine ESM library
js/vendor/                  Upstream license and provenance
data/*.csv                 Editable source data
data/app-data.json         Generated browser data; do not hand-edit
data/cities-us.json        Generated, filtered GeoNames birthplace index
scripts/build-data.mjs     Rebuilds app-data.json from the source CSVs
scripts/build-city-index.py Downloads/filters the GeoNames US index
img/                       App artwork and selected, attributed SVG assets
sw.js                      Versioned offline app-shell cache
tests/                     Node built-in tests
```

## Run and verify

Requirements: Node.js 18 or newer and Python 3 (for the local preview server). No npm packages are required.

```powershell
npm run data:build
npm run cities:build
npm test
python -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`. The app is an ES-module PWA and should be served from localhost or HTTPS, not opened as a `file:` URL. The service worker caches the app shell and the icons the dashboard uses. When its asset list changes, increment `CACHE_NAME` in `sw.js`; activation only removes older caches whose names begin with `descry-preview-`.

## Data workflow and safety

The reviewed CSVs remain the authoring source. Run `npm run data:build` after editing the source datasets; the generated `data/app-data.json` is consumed by the app. `data/all-data.csv` is preserved for the user's review and is not rewritten by the build script. Other source and review files have also been left in place.

Blank herb safety fields mean **unknown**, not safe. The app labels symbolic plant correspondences as cultural associations and does not present them as medical or pet-safety advice. Do not turn unknown values into safety claims without a human review and reliable sources.

## Current behavior

- Multiple named profiles and their mood selections are stored in this browser. Users can rename or delete a profile; deleting the last one creates a fresh “My sky” profile.
- Profiles may also store a full name, optional preferred name, birth date, birth time, and birthplace in this browser. Pythagorean Expression, Soul Urge, and Life Path numbers plus an approximate date-based tropical Sun sign are calculated locally. The preferred name is used occasionally in mood check-in greetings; the full name is used for numerology. Birthplace type-ahead searches a bundled, filtered GeoNames US index; the user must select the matching city and state, and birth details are never sent to a lookup service. An approximate Rising sign is calculated locally with the selected place's coordinates and IANA time zone. Repeated daylight-saving times require a user choice, skipped local times are rejected, and results before 1970 are especially approximate.
- Mood check-ins and return-visit snapshots are stored per profile in `localStorage`. They are not encrypted, synced, or backed up.
- Mood reflections use authored, mood-specific dialogue that rotates deterministically by local date and profile. A matching reason from `data/moods.csv` may add live time, Moon phase, optional Sun/Moon element, weekday ruler, or weather context. Weather is an occasional, optional observation or invitation—not an explanation for the user's mood—and only forecasts fetched within the last 20 minutes are used in check-in copy. A Bright check-in on a clear 70–82°F day can receive a specific, optional warm-weather invitation.
- The daily invitation rotates deterministically from the local date and effective weekday among the friendly/Mad Libs templates, fills in a phase-specific Moon frame, and keeps the original no-prop option visible below it.
- No location is requested until the user chooses “Use my location for weather” or searches for a city. Coordinates are rounded to 0.01° before being sent to Open-Meteo or saved. City names are sent to Open-Meteo's geocoding service.
- A location explicitly saved by the user is refreshed on a later app open without asking for geolocation again. A saved forecast is shown when refresh fails and labeled as potentially stale. Temperature display supports Fahrenheit and Celsius.
- Astronomy Engine runs locally for Moon phase, illumination, lunar age, tropical zodiac sign, solar rise/set, and traditional planetary hours. Planetary hours require a chosen location; local daylight and nighttime are each divided into 12 unequal clock spans, and the current planet/hour and interval appear in the daily reading. The display refreshes at the next hour boundary; return-visit snapshots can surface hour changes. Before local sunrise, the symbolic weekday uses the previous weekday and is labeled “before sunrise.” These are informational/cultural readings, not predictions.
- Choosing a mood matches its `intention-to-arrive.csv` tags against crystals assigned to the effective weekday, then shows up to three crystal names and their matching intention tags. The app supplies an original, optional reflection prompt instead of reproducing the source's meaning text; the [Wicca Academy crystal reference](https://wiccaacademy.com/witchs-cabinet/crystals/cheat-sheet/) is linked in the footer.
- Mood check-ins also show up to three symbolic botanical entries assigned to the effective weekday and matched against the selected mood's intention tags. Known pet, water, and smoke cautions appear as focusable safety icons; absent icons mean unverified, not safe. Swap candidates are labeled as not safety-checked, and the section advises against ingesting or burning herbs based on the list.
- Open-Meteo provides the weather forecast. The footer links to its service; review its attribution and usage terms before publishing or materially changing distribution.
- The service worker precaches the profile city index for offline birthplace search after its initial successful install. Weather search and forecasts still require a network connection.
- Return-visit copy compares the saved profile snapshot with the current reading. Weather pills refresh weather; mood pills lead to the mood controls; moon and time-related pills navigate to their relevant dashboard sections. Planetary-hour details are inline in the daily correspondence card rather than a separate popup.
- Mood reasons and rotating daily copy are deterministic for the current live context, local date, and effective weekday. A known weather bucket overrides the time-of-day context unless the selected reason already uses that same weather or pre-sunrise signal. Prompts are symbolic invitations, not claims about how weather affects a person's mood. Stale forecasts remain labeled in the weather card but are excluded from mood copy. Same-day weather and time changes appear in the catch-up strip when a new snapshot is recorded.

## Privacy and limitations

All profile, birth, and check-in data stays in this browser's local storage unless the user chooses to send approximate coordinates or a city query to Open-Meteo. Anyone with access to the same browser profile may be able to read local data. Clearing site data removes profiles and snapshots. Weather data can be stale, and forecasts are model output rather than personal-station observations.

The current dashboard does not implement accounts, cross-device sync, a complete birth chart, verified herb-safety guidance, or personalized medical guidance. Herb matches and swap candidates are symbolic and source-limited. Rising is approximate rather than a complete natal chart. Name/date numerology and the date-based Sun sign are lightweight cultural reflection features.

## Asset and dependency licenses

- Astronomy Engine is vendored locally; its license and provenance are in `js/vendor/`.
- The birthplace index is derived from GeoNames' US export, filtered to populated places with population at least 100 plus administrative seats, and redistributed under CC BY 4.0. The profile dialog and footer identify GeoNames and link to the license; rebuild it with `npm run cities:build`. Birthplace lookup currently covers U.S. places only.
- Weather Icons and Tabler asset attribution/license notes are in `img/`.
- Preserve those notices when distributing the project. Re-check upstream terms if assets or library versions are changed.

## Before sharing as a finished product

1. Review `data/all-data.csv` and resolve its outstanding human-review/safety fields.
2. Test the app on the target phones and browsers, including offline first install, birthplace search and profile save/reopen, daylight-saving gaps/folds, keyboard navigation, and screen readers.
3. Review the Open-Meteo terms, asset attributions, and privacy wording for the intended audience and distribution.
4. Create the Git repository and make a backup before deciding whether any source/reference files are redundant. No files have been deleted as part of this finish pass.
