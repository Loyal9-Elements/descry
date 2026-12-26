import assert from "node:assert/strict";
import test from "node:test";
import {
  getBirthReading,
  getElementForSign,
  getExpressionNumber,
  getLifePathNumber,
  getSoulUrgeNumber,
  getSunSign
} from "../js/numerology.js";

test("Pythagorean name numbers handle full names and accented letters", () => {
  assert.equal(getExpressionNumber("John Doe"), 8);
  assert.equal(getSoulUrgeNumber("John Doe"), 8);
  assert.equal(getExpressionNumber("José"), getExpressionNumber("Jose"));
  assert.equal(getSoulUrgeNumber("Rhythm"), null);
});

test("birth date provides Life Path and approximate tropical Sun sign", () => {
  assert.equal(getLifePathNumber("1990-01-01"), 3);
  assert.equal(getSunSign("1990-01-01"), "Capricorn");
  assert.equal(getSunSign("2000-03-21"), "Aries");
  assert.equal(getLifePathNumber("2001-02-29"), null);
  assert.equal(getBirthReading("A", "").sunSign, null);
});

test("zodiac signs map to their symbolic elements", () => {
  assert.equal(getElementForSign("Aquarius"), "Air");
  assert.equal(getElementForSign("Cancer"), "Water");
  assert.equal(getElementForSign("unknown"), null);
});
