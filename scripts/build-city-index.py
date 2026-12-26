import hashlib
import json
import tempfile
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE_ARCHIVE = ROOT / "data" / "source" / "geonames-US.zip"
SOURCE_URL = "https://download.geonames.org/export/dump/US.zip"
GEONAMES_URL = "https://www.geonames.org/"
OUTPUT_PATH = ROOT / "data" / "cities-us.json"
PLACE_CODES = {"PPL", "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPLC", "PPLL", "PPLS"}
ADMIN_SEAT_CODES = {"PPLA", "PPLA2", "PPLA3", "PPLA4", "PPLC"}
MIN_POPULATION = 100


def hash_file(path):
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def stream_download(path):
    digest = hashlib.sha256()
    request = urllib.request.Request(SOURCE_URL, headers={"User-Agent": "Descry city-index builder"})
    with urllib.request.urlopen(request, timeout=120) as response, path.open("wb") as target:
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            target.write(chunk)
            digest.update(chunk)
    return digest.hexdigest()


def load_cities(archive_path):
    cities = []
    with zipfile.ZipFile(archive_path) as archive:
        with archive.open("US.txt") as source:
            for line_number, raw_line in enumerate(source, start=1):
                row = raw_line.decode("utf-8").rstrip("\r\n").split("\t")
                if len(row) != 19:
                    if len(row) == 1 and not row[0]:
                        continue
                    raise ValueError(f"GeoNames US.txt row {line_number} has {len(row)} fields, expected 19.")
                if row[6] != "P" or row[7] not in PLACE_CODES or row[8] != "US":
                    continue
                population = int(row[14] or 0)
                if population < MIN_POPULATION and row[7] not in ADMIN_SEAT_CODES:
                    continue
                if not row[1] or not row[17]:
                    continue

                latitude = float(row[4])
                longitude = float(row[5])
                if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
                    raise ValueError(f"GeoNames place {row[0]} has invalid coordinates.")

                cities.append({
                    "id": row[0],
                    "name": row[1],
                    "asciiName": row[2],
                    "state": row[10],
                    "county": row[11],
                    "latitude": latitude,
                    "longitude": longitude,
                    "timeZone": row[17],
                    "population": population
                })

    cities.sort(key=lambda city: (city["name"].casefold(), city["state"], city["county"], -city["population"], city["id"]))
    if not cities:
        raise ValueError("No matching GeoNames US populated places were found.")
    return cities


def main():
    if SOURCE_ARCHIVE.is_file():
        archive_path = SOURCE_ARCHIVE
        source_hash = hash_file(archive_path)
        temporary_directory = None
    else:
        temporary_directory = tempfile.TemporaryDirectory(prefix="descry-geonames-")
        archive_path = Path(temporary_directory.name) / "US.zip"
        source_hash = stream_download(archive_path)

    try:
        cities = load_cities(archive_path)
        output = {
            "source": "GeoNames US country extract",
            "sourceUrl": SOURCE_URL,
            "attribution": "This work is based on data from GeoNames.",
            "attributionUrl": GEONAMES_URL,
            "license": "CC BY 4.0",
            "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
            "changes": f"Filtered to current US populated-place records with population >= {MIN_POPULATION}, plus administrative seats.",
            "sourceSha256": source_hash,
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "cities": cities
        }
        OUTPUT_PATH.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"Built {OUTPUT_PATH} with {len(cities)} places.")
    finally:
        if temporary_directory:
            temporary_directory.cleanup()


if __name__ == "__main__":
    main()
