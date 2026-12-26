import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { makeBirthPlaceLabel, searchBirthCities } from "../js/birthplace.js";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const cityIndex = JSON.parse(readFileSync(resolve(projectRoot, "data/cities-us.json"), "utf8"));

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
