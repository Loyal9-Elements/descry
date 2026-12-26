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
