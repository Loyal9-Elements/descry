const ZODIAC_SIGNS = [
  { sign: "Aquarius", month: 1, day: 20 },
  { sign: "Pisces", month: 2, day: 19 },
  { sign: "Aries", month: 3, day: 21 },
  { sign: "Taurus", month: 4, day: 20 },
  { sign: "Gemini", month: 5, day: 21 },
  { sign: "Cancer", month: 6, day: 21 },
  { sign: "Leo", month: 7, day: 23 },
  { sign: "Virgo", month: 8, day: 23 },
  { sign: "Libra", month: 9, day: 23 },
  { sign: "Scorpio", month: 10, day: 23 },
  { sign: "Sagittarius", month: 11, day: 22 },
  { sign: "Capricorn", month: 12, day: 22 }
];

const ELEMENTS = {
  Aries: "Fire",
  Leo: "Fire",
  Sagittarius: "Fire",
  Taurus: "Earth",
  Virgo: "Earth",
  Capricorn: "Earth",
  Gemini: "Air",
  Libra: "Air",
  Aquarius: "Air",
  Cancer: "Water",
  Scorpio: "Water",
  Pisces: "Water"
};

function reduceNumber(value) {
  let number = value;
  while (number > 9 && ![11, 22, 33].includes(number)) {
    number = String(number).split("").reduce((sum, digit) => sum + Number(digit), 0);
  }
  return number;
}

function letterValue(letter) {
  return (letter.charCodeAt(0) - 65) % 9 + 1;
}

function normalizedLetters(name) {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().match(/[A-Z]/g) || [];
}

export function getExpressionNumber(name) {
  const letters = normalizedLetters(name);
  if (!letters.length) return null;
  return reduceNumber(letters.reduce((sum, letter) => sum + letterValue(letter), 0));
}

export function getSoulUrgeNumber(name) {
  const vowels = normalizedLetters(name).filter((letter) => "AEIOU".includes(letter));
  if (!vowels.length) return null;
  return reduceNumber(vowels.reduce((sum, letter) => sum + letterValue(letter), 0));
}

export function getLifePathNumber(birthDate) {
  if (!isValidBirthDate(birthDate)) return null;
  const digits = birthDate.replaceAll("-", "");
  return reduceNumber([...digits].reduce((sum, digit) => sum + Number(digit), 0));
}

export function getSunSign(birthDate) {
  if (!isValidBirthDate(birthDate)) return null;
  const [, month, day] = birthDate.split("-").map(Number);
  const currentDate = month * 100 + day;
  return [...ZODIAC_SIGNS].reverse()
    .find(({ month: startMonth, day: startDay }) => currentDate >= startMonth * 100 + startDay)
    ?.sign || "Capricorn";
}

export function getElementForSign(sign) {
  return ELEMENTS[sign] || null;
}

export function getBirthReading(name, birthDate) {
  return {
    expression: getExpressionNumber(name),
    soulUrge: getSoulUrgeNumber(name),
    lifePath: getLifePathNumber(birthDate),
    sunSign: getSunSign(birthDate)
  };
}

function isValidBirthDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
