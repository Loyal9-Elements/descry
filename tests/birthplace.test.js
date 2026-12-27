import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  makeBirthHospitalLabel,
  makeBirthPlaceLabel,
  searchBirthCities,
  searchBirthHospitals
} from "../js/birthplace.js";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const cityIndex = JSON.parse(readFileSync(resolve(projectRoot, "data/cities-us.json"), "utf8"));
const hospitalIndex = JSON.parse(readFileSync(resolve(projectRoot, "data/hospitals-us.json"), "utf8"));

test("birthplace search normalizes accents and matches city plus state", () => {
  const fixture = [{
    id: "1",
    name: "San José",
    asciiName: "San Jose",
    state: "CA",
    latitude: 37.3382,
    longitude: -121.8863,
    timeZone: "America/Los_Angeles",
    population: 100
  }];
  const matches = searchBirthCities(fixture, "san jose ca");

  assert.equal(matches.length, 1);
  assert.equal(makeBirthPlaceLabel(matches[0]), "San José, CA, United States");
});

test("bundled birthplace index can resolve an entered city and state", () => {
  assert.equal(cityIndex.license, "CC BY 4.0");
  assert.equal(cityIndex.licenseUrl, "https://creativecommons.org/licenses/by/4.0/");
  assert.equal(cityIndex.attributionUrl, "https://www.geonames.org/");
  const [seattle] = searchBirthCities(cityIndex.cities, "Seattle, WA");

  assert.equal(seattle.name, "Seattle");
  assert.equal(seattle.state, "WA");
  assert.equal(seattle.timeZone, "America/Los_Angeles");
});

test("hospital birthplace search matches names and locations without replacing city search", () => {
  const fixture = [{
    id: "0001",
    name: "Hospital San José",
    city: "San José",
    state: "CA",
    address: "123 Main Street",
    latitude: 37.3382,
    longitude: -121.8863,
    timeZone: "America/Los_Angeles"
  }];
  const matches = searchBirthHospitals(fixture, "san jose ca");

  assert.equal(matches.length, 1);
  assert.equal(makeBirthHospitalLabel(matches[0]), "Hospital San José — San José, CA, United States");
  assert.equal(searchBirthHospitals(fixture, "main street")[0].id, "0001");
  assert.equal(searchBirthCities(cityIndex.cities, "Seattle, WA")[0].name, "Seattle");
});

test("bundled hospital index has location-derived zones, including a split-time-zone state", () => {
  assert.equal(hospitalIndex.sourceSnapshotDate, "2025-08-22");
  assert.ok(hospitalIndex.hospitals.length > 8000);
  const matches = searchBirthHospitals(hospitalIndex.hospitals, "Mayo Clinic Rochester MN");
  const mayo = matches.find((hospital) => hospital.name === "MAYO CLINIC HOSPITAL ROCHESTER");
  const hixson = searchBirthHospitals(hospitalIndex.hospitals, "CHI MEMORIAL HOSPITAL HIXSON")
    .find((hospital) => hospital.name === "CHI MEMORIAL HOSPITAL HIXSON");

  assert.ok(mayo);
  assert.equal(mayo.timeZone, "America/Chicago");
  assert.ok(hixson);
  assert.equal(hixson.timeZone, "America/New_York");
});
