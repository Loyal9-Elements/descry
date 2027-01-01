# Descry

### A gentle daily sky reading.

Descry is a small, local-first companion for checking in with yourself and noticing the sky around you. It brings together a self-chosen mood, local Moon and solar readings, optional weather, and gentle prompts—without treating astrology or weather as a verdict about how you feel.

**[Open Descry](https://loyal9-elements.github.io/descry/)**

![Descry: a gold crescent moon beside the words “a gentle daily sky reading.”](img/preview.png)

> The sky is a backdrop, not a verdict. Take what feels useful and leave the rest.

## What you can do

- **Check in on your own terms.** Choose Heavy, Restless, Foggy, Steady, or Bright. Your choice guides the reflection; Descry does not infer your mood from the sky or weather.
- **Get a reading that feels personal, not prescriptive.** Authored dialogue varies by profile and local date. Optional name greetings and context-aware prompts add warmth without claiming that a Moon phase or forecast caused a feeling.
- **Explore the local sky.** See Moon phase, illumination, lunar age, tropical zodiac sign, sunrise and sunset, and—when a location is available—the traditional planetary day and hour.
- **Add personal birth details if you want.** Full name and birth date support local numerology and an approximate tropical Sun sign. Optional birth time and birthplace can produce an **approximate Rising sign**.
- **Find a small way to arrive.** A mood can match its intention tags to crystals and symbolic herb correspondences associated with the effective weekday. Descry offers up to three suggestions and their matching tags.
- **Notice what changed since your last visit.** A catch-up strip can surface shifts in time of day, weather, temperature, planetary hour, location, and mood.
- **Use the app offline.** The installable PWA caches its app shell and data. Weather forecasts still need a network connection.

## Thoughtful by design

Descry is a reflection tool, not a diagnostic, predictive, or medical app.

- You choose the mood; the app does not tell you how you feel.
- Weather is an occasional observation or invitation—not an explanation for your mood. Forecasts older than 20 minutes are excluded from mood copy.
- Astrology and planetary hours are presented as cultural or symbolic correspondences, not scientific predictions.
- Rising-sign results are labeled approximate. Birthplace lookup is limited to the bundled U.S. city index; historical timezone rules, especially before 1970, may limit accuracy. This is not a full natal chart.
- Plant safety information is not medical or pet-safety advice. Blank safety fields mean **unknown**, not safe.
- Herb suggestions are symbolic prompts, not medical guidance. Safety indicators show only recorded data; swap ideas are candidates and are not safety-checked.

## Privacy at a glance

Profiles, birth details, mood selections, preferences, and return-visit snapshots are saved in this browser's `localStorage`. They are not encrypted, synced, or backed up. Anyone with access to this browser profile may be able to read them.

Descry uses Google Analytics to understand site usage. Google receives analytics data about visits and interactions. We do not sell personal information. See [Privacy & Analytics](./privacy.html) for the data flows and [Third-Party Notices](./THIRD_PARTY_NOTICES.md) for sources and licenses.

Descry does not request your location automatically. If you ask for local weather:

- You can choose browser location or search for a weather city.
- Approximate coordinates are rounded to 0.01° before being sent to Open-Meteo or saved on this device.
- Weather requests go to [Open-Meteo](https://open-meteo.com/); searched city names go to its geocoding service.
- Birth details and birthplace searches are processed locally and are not sent to a lookup service.

Clearing this site's browser data removes locally saved profiles and readings.

## Run it locally

You need Node.js 18 or newer to build data and run tests. Python 3 is needed to rebuild the city or hospital index, or to serve the app with Python's simple web server. Rebuilding the hospital index also requires the pinned packages in `requirements.txt`; the app itself has no package-install step.

```powershell
python -m pip install -r requirements.txt
npm run data:build
npm test
python -m http.server 8765 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8765/>. Serve the app from localhost or HTTPS; opening `index.html` directly as a `file:` URL will not work correctly with its ES modules and service worker.

### Data commands

```powershell
python -m pip install -r requirements.txt
npm run data:build
```

Rebuilds `data/app-data.json` from the reviewed CSV inputs and
`data/hospitals-us.json` from the archived HIFLD CSV. This uses the pinned
offline timezone lookup and boundary data:

Hospital IANA time zones are resolved directly from facility coordinates.
The build stops with an error if a record has invalid coordinates or no zone.
**Do not edit generated JSON by hand.**

```powershell
npm run cities:build
```

Downloads or uses a local GeoNames U.S. export, filters populated places, and regenerates `data/cities-us.json`. The city index is bundled for offline birthplace search after installation.

```powershell
npm test
```

Runs the Node.js built-in test suite. No third-party test runner is required.

## How the readings work

### Sky and time

Moon, solar-event, weekday, and planetary-hour calculations run locally with the vendored [Astronomy Engine](https://github.com/cosinekitty/astronomy). Planetary hours divide daylight and nighttime into 12 spans each, so their clock lengths change with the seasons. They require a location with calculable sunrise and sunset.

The zodiac labels use the tropical zodiac. The pre-sunrise correspondence follows the app's effective-day convention and is labeled accordingly.

### Mood, weather, and return visits

Mood reasons use authored source copy and available context such as time of day, Moon phase, symbolic Sun/Moon element relation, weekday ruler, and fresh weather. The copy is deterministic for the current profile and local date, so it remains stable when the screen rerenders and can rotate on a later day.

Weather is optional. A clear, mild day may prompt a Bright check-in with an invitation to enjoy the warmth; other weather mentions are occasional and phrased without assuming how the user feels. A stale forecast can remain visible in the weather card with a stale label, but it does not influence mood copy.

Return-visit snapshots are stored per profile. When the reading changes, tappable catch-up actions lead back to the relevant dashboard controls or details.

### Birth details

Full-name numerology uses local Pythagorean calculations. Birth date supplies a Life Path number and approximate date-based tropical Sun sign. Birth time and a selected city can be used to calculate an approximate Rising sign; local time is resolved with the city's IANA timezone. Ambiguous daylight-saving times require a choice, and nonexistent local times are rejected rather than guessed.

Birthplace suggestions come from an offline, filtered U.S. city index. Type a place and choose the matching city and state; the lookup does not send the birth details to a service.

## Project map

```text
index.html                 App shell, metadata, and dialogs
css/styles.css             Responsive dashboard and dialog styles
js/app.js                  UI, profile, weather, and storage coordination
js/readings.js             Mood dialogue, live reasons, and rotating copy
js/sky.js                  Moon, solar events, weekday, and planetary hours
js/weather.js              Open-Meteo forecast helpers and freshness checks
js/checkin.js              Per-profile snapshots and return-visit comparisons
js/numerology.js           Pythagorean name numbers and date-based Sun sign
js/birthplace.js           Offline birthplace search
js/birthchart.js           Local birth-time resolution and approximate Rising
js/crystals.js             Mood-intention and weekday crystal matching
js/herbs.js                Mood-intention and weekday herb matching
js/vendor/                 Vendored Astronomy Engine and license
data/*.csv                 Human-reviewable source datasets
data/app-data.json         Generated runtime data
data/cities-us.json        Generated offline U.S. city index
data/hospitals-us.json     Generated offline HIFLD hospital index
scripts/                   Data and location-index build scripts
tests/                     Node.js built-in tests
img/                       App artwork, icons, and preview image
sw.js                      Versioned service-worker app cache
LICENSE                    MIT grant for original software code only
THIRD_PARTY_NOTICES.md      Third-party data, code, and asset terms
privacy.html               Privacy and analytics disclosure
```

The app-data build currently reads `moods.csv`, `correspondences.csv`, `all-data.csv`, `intention-to-arrive.csv`, and `crystals-cheat-sheet.csv`. It generates mood/day crystal and herb suggestions from matching intention tags; source meanings are not copied into the reflection.

## License

Original Descry software code created for Loyal9 LLC is licensed under the
[MIT License](./LICENSE), copyright © 2026 Loyal9 LLC. This grant is limited to
original software code; it does not cover project datasets, third-party code,
artwork, icons, fonts, or other separately licensed content.

See [Third-Party Notices](./THIRD_PARTY_NOTICES.md) for the applicable
attributions, licenses, and exclusions. In particular, the GeoNames city
index, SimpleMaps ZIP-code source file, crystal reference data, Astronomy
Engine, and icon sets are not relicensed under Descry's MIT grant.

## Data sources and acknowledgements

- **Project concept and direction — Uthin.** The project vision, original roadmap, product priorities, review, and final UX decisions came from the project maintainer.
- **Data curation — Uthin.** The project maintainer assembled the crystal reference and intention datasets, including `data/crystals-cheat-sheet.csv` and `data/intention-to-arrive.csv`, from their source research. Descry uses names and matching intention tags rather than reproducing the source's meaning prose. See [Third-Party Notices](./THIRD_PARTY_NOTICES.md) before reusing these files.
- **Hospital location data — HIFLD Open.** `data/hospitals-from-2025.csv` is an August 22, 2025 archived snapshot hosted by SeerAI, Inc. via Source Cooperative. See [Third-Party Notices](./THIRD_PARTY_NOTICES.md) for attribution and status.
- **AI-assisted implementation and technical collaboration — Copilot SDK in VS Code.** The AI assistant helped turn the roadmap into the working PWA: application architecture and JavaScript modules; responsive UI and interaction refinements; local profile, sky, numerology, weather, and return-visit behavior; data-building and city-index tooling; authored check-in dialogue; tests; and project documentation. The maintainer directed the work, supplied and reviewed source data, and made the final product decisions.
- **Data, libraries, and assets.** GeoNames, SimpleMaps, Astronomy Engine, Open-Meteo, Tabler Icons, Weather Icons, and the crystal reference each have their own terms and attribution requirements. See [Third-Party Notices](./THIRD_PARTY_NOTICES.md) and the notices distributed beside the relevant files.

## Current boundaries

Descry does not have accounts, cloud sync, a complete natal chart, worldwide birthplace search, or individualized medical guidance. Herb-safety data still needs human review. The project is an evolving preview; review the data, attribution, privacy language, and target-device behavior before treating it as a finished public product.

## Future data-completion work

One long-term goal is to revisit and complete the herb, substitution, plant-safety,
crystal, and correspondence datasets. This should be a source-led, human-reviewed
project rather than a claim that the data is complete or universally safe.

- **Herbs and substitutions:** Review every row against specific, cited sources;
  distinguish culinary use, topical use, ingestion, essential oils, allergies,
  medication interactions, pregnancy/breastfeeding, children, and animal safety.
  Keep blank fields as unknown, never as safe.
- **Plant safety:** Review human poisoning and pet toxicity separately. A plant
  may be non-toxic to one species, harmful to another, or dangerous only in a
  particular part or preparation.
- **Crystals:** Keep mineral identity and cultural symbolism separate. Mineral
  identity should be checked against mineralogical references; correspondences
  should retain their cultural or historical provenance and should not be
  presented as scientific effects.
- **Substitutions:** Recheck candidate swaps for safety, accessibility,
  availability, allergens, pet exposure, and whether the proposed substitution
  actually preserves the intended symbolic role.

Useful resources to revisit:

- [NIH NCCIH: Herbs at a Glance](https://www.nccih.nih.gov/health/herbsataglance)
- [NLM MedlinePlus: Herbs and Supplements](https://medlineplus.gov/druginfo/herb_All.html)
- [NIH Office of Dietary Supplements](https://ods.od.nih.gov/)
- [National Poison Control: poisonous and non-poisonous plants](https://www.poison.org/articles/plant)
- [ASPCA: toxic and non-toxic plants](https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants)
- [USDA PLANTS Database](https://plants.usda.gov/)
- [PubMed](https://pubmed.ncbi.nlm.nih.gov/)
- [Smithsonian National Museum of Natural History: gem and mineral collection](https://naturalhistory.si.edu/explore/collections/gem-mineral)
- [USGS Mineral Resources Program](https://www.usgs.gov/programs/mineral-resources-program)
- [RRUFF Project mineral database](https://rruff.info/)
- [Mindat mineral database](https://www.mindat.org/)
- [The Metropolitan Museum of Art collection](https://www.metmuseum.org/art/collection)
- [British Museum collection](https://www.britishmuseum.org/collection)
- [Google Scholar](https://scholar.google.com/)

For correspondence data, use published historical, archaeological, ethnographic,
and museum sources with a clear date and cultural provenance. A modern
occult-tradition source may be useful for documenting a contemporary belief,
but it should not be presented as proof that the belief is ancient or universal.
