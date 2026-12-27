# Third-Party Notices

The root [MIT License](./LICENSE) applies only to original Descry software
code created for Loyal9 LLC. It does not relicense third-party software,
datasets, assets, or other project content. Keep the notices and licenses
below with copies or redistributions of the relevant materials.

## Data and services

### GeoNames

`data/cities-us.json` is derived from the [GeoNames U.S. country
export](https://download.geonames.org/export/dump/US.zip), filtered and
reformatted by `scripts/build-city-index.py`.

Attribution: This work is based on data from GeoNames
([geonames.org](https://www.geonames.org/)). The dataset is distributed under
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).
The changes made are described in the generated file's `changes` field.

### SimpleMaps U.S. ZIP-code data

`data/source/uszips.csv` and its accompanying `data/source/license.pdf` are
subject to SimpleMaps' terms. The current birthplace lookup uses GeoNames, not
this ZIP-code file. The supplied license states that production use of the
free database requires a link to
[SimpleMaps U.S. ZIP Codes](https://simplemaps.com/data/us-zips). Review the
accompanying license before using or redistributing this dataset.

### HIFLD Open Hospitals (Archived)

`data/hospitals-from-2025.csv` is an archived copy of **HIFLD Open Hospitals**.
The original provider was the U.S. Department of Homeland Security's Homeland
Infrastructure Foundation-Level Data (HIFLD) program. The archive is hosted by
[SeerAI, Inc. via Source Cooperative](https://source.coop/seerai/hifld).

The snapshot is dated August 22, 2025; the original DHS portal was
decommissioned on August 25, 2025. The data is a U.S. government work and is
public domain. Individual state records cited in the CSV's `SOURCE` column may
carry their own state-level disclaimers. The generated `data/hospitals-us.json`
keeps U.S. records and assigns IANA time zones using each hospital's
coordinates; see the timezonefinder notice below.

### Timezonefinder

The hospital index's time-zone assignments are generated offline with
[`timezonefinder`](https://github.com/jannikmi/timezonefinder), distributed
under its [MIT License](https://github.com/jannikmi/timezonefinder/blob/master/LICENSE),
and its separately versioned
[`timezonefinder-data`](https://pypi.org/project/timezonefinder-data/) boundary
dataset. That boundary dataset is built from
[Timezone Boundary Builder](https://github.com/evansiroky/timezone-boundary-builder)
data based on OpenStreetMap and licensed under the
[Open Database License (ODbL) v1.0](https://github.com/evansiroky/timezone-boundary-builder/blob/master/DATA_LICENSE).
The exact package and boundary-data versions used for the generated index are
recorded in `data/hospitals-us.json` and pinned in `requirements.txt`.

### Crystal reference data

`data/crystals-cheat-sheet.csv` and `data/intention-to-arrive.csv` were
curated for this project by Loyal9 LLC from source research, including the
[Wicca Academy crystal reference](https://wiccaacademy.com/witchs-cabinet/crystals/cheat-sheet/).
These files are not relicensed by the root MIT License. Descry's runtime
recommendations use crystal names and matched intention tags, not the source's
meaning prose. Confirm the source's terms before redistributing derived
material.

### Open-Meteo

Weather forecasts are requested from the [Open-Meteo API](https://open-meteo.com/).
The service is not bundled with this project; its service and data terms apply
to its use. Descry links to Open-Meteo in the app.

## Software and assets

### Astronomy Engine

The vendored `js/vendor/astronomy.js` library is Astronomy Engine 2.1.19,
licensed under MIT by its upstream authors. See
[`js/vendor/ASTRONOMY-ENGINE-LICENSE.txt`](./js/vendor/ASTRONOMY-ENGINE-LICENSE.txt)
and [`js/vendor/README.txt`](./js/vendor/README.txt).

### Tabler Icons

The selected Tabler SVG icons are licensed under MIT. Their provenance and
file list are documented in [`img/TABLER-ATTRIBUTION.txt`](./img/TABLER-ATTRIBUTION.txt);
the upstream license is preserved in
[`img/TABLER-MIT-LICENSE.txt`](./img/TABLER-MIT-LICENSE.txt).

### Weather Icons

The copied Weather Icons SVG assets are licensed under the SIL Open Font
License, Version 1.1. See [`img/WEATHER-ICONS-ATTRIBUTION.txt`](./img/WEATHER-ICONS-ATTRIBUTION.txt)
and [`img/OFL.txt`](./img/OFL.txt).

Other bundled artwork and assets may have separate terms. Check the
attribution and license files in `img/` before reusing them.
