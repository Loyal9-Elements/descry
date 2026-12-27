import csv
import hashlib
import json
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

from timezonefinder import TimezoneFinder


ROOT = Path(__file__).resolve().parents[1]
SOURCE_PATH = ROOT / "data" / "hospitals-from-2025.csv"
OUTPUT_PATH = ROOT / "data" / "hospitals-us.json"
SNAPSHOT_DATE = "2025-08-22"


def build_hospital_index():
    source_bytes = SOURCE_PATH.read_bytes()
    source_hash = hashlib.sha256(source_bytes).hexdigest()
    hospitals = []

    with SOURCE_PATH.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        required_fields = {"COUNTRY", "ID", "NAME", "CITY", "STATE", "LATITUDE", "LONGITUDE"}
        if not required_fields.issubset(reader.fieldnames or []):
            raise ValueError(f"{SOURCE_PATH} is missing required columns.")

        with TimezoneFinder() as timezone_finder:
            for record_number, row in enumerate(reader, start=2):
                if row["COUNTRY"] != "USA":
                    continue
                try:
                    latitude = float(row["LATITUDE"])
                    longitude = float(row["LONGITUDE"])
                except (TypeError, ValueError) as error:
                    raise ValueError(
                        f"Hospital CSV record {record_number} has invalid coordinates."
                    ) from error
                if (
                    not -90 <= latitude <= 90
                    or not -180 <= longitude <= 180
                    or not row["ID"]
                    or not row["NAME"]
                    or not row["CITY"]
                    or not row["STATE"]
                ):
                    raise ValueError(
                        f"Hospital CSV record {record_number} is missing valid location data."
                    )

                time_zone = timezone_finder.timezone_at(lng=longitude, lat=latitude)
                if not time_zone:
                    raise ValueError(
                        "No IANA time zone found for "
                        f"{row['NAME']} ({row['CITY']}, {row['STATE']}) "
                        f"at {latitude}, {longitude}."
                    )

                hospitals.append(
                    {
                        "id": row["ID"],
                        "name": row["NAME"].strip(),
                        "city": row["CITY"].strip(),
                        "state": row["STATE"].strip(),
                        "address": (
                            ""
                            if row["ADDRESS"] == "NOT AVAILABLE"
                            else row["ADDRESS"].strip()
                        ),
                        "status": row["STATUS"],
                        "type": "" if row["TYPE"] == "NOT AVAILABLE" else row["TYPE"],
                        "latitude": latitude,
                        "longitude": longitude,
                        "timeZone": time_zone,
                    }
                )

    if not hospitals:
        raise ValueError("No U.S. hospitals were found in the HIFLD CSV.")
    hospitals.sort(
        key=lambda hospital: (
            hospital["state"],
            hospital["city"],
            hospital["name"],
            hospital["id"],
        )
    )
    return {
        "source": "HIFLD Open Hospitals (Archived)",
        "sourceFile": str(SOURCE_PATH.relative_to(ROOT)).replace("\\", "/"),
        "sourceSha256": source_hash,
        "sourceSnapshotDate": SNAPSHOT_DATE,
        "timeZoneLookup": "timezonefinder.timezone_at using hospital coordinates",
        "timezonefinderVersion": version("timezonefinder"),
        "timezonefinderDataVersion": version("timezonefinder-data"),
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "hospitals": hospitals,
    }


def main():
    output = build_hospital_index()
    OUTPUT_PATH.write_text(
        f"{json.dumps(output, separators=(',', ':'))}\n",
        encoding="utf-8",
    )
    print(f"Built {OUTPUT_PATH} with {len(output['hospitals'])} U.S. hospitals.")


if __name__ == "__main__":
    main()
