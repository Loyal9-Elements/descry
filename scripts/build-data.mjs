import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getMoodMatchedCrystals } from "../js/crystals.js";
import { getMoodMatchedHerbs } from "../js/herbs.js";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

function parseCsv(text, filePath) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error(`Unclosed quoted field in ${filePath}.`);
  if (field.length || row.length) {
    row.push(field);
    if (row.some((value) => value !== "")) rows.push(row);
  }
  if (rows.length < 2) throw new Error(`Expected a header and at least one record in ${filePath}.`);

  const headers = rows[0].map((header, index) => index === 0 ? header.replace(/^\uFEFF/, "").trim() : header.trim());
  return rows.slice(1).map((values, rowIndex) => {
    if (values.length !== headers.length) {
      throw new Error(`Row ${rowIndex + 2} in ${filePath} has ${values.length} fields; expected ${headers.length}.`);
    }
    return Object.fromEntries(headers.map((header, index) => [header, values[index]]));
  });
}

async function readCsv(relativePath) {
  const path = resolve(projectRoot, relativePath);
  const text = await readFile(path, "utf8");
  return parseCsv(text, relativePath);
}

const [moods, correspondences, herbRows, arrivalRows, crystalRows] = await Promise.all([
  readCsv("data/moods.csv"),
  readCsv("data/correspondences.csv"),
  readCsv("data/all-data.csv"),
  readCsv("data/intention-to-arrive.csv"),
  readCsv("data/crystals-cheat-sheet.csv")
]);

const herbs = herbRows.map((row) => ({
  herb_slug: row.herb_slug,
  herb: row.herb,
  meaning: row.meaning,
  intentions: row.intentions,
  aliases_pipe_separated: row.aliases_pipe_separated,
  element: row.element,
  planet: row.planet,
  day: row.day,
  substitute: row.substitute,
  toxic_to: row.toxic_to,
  water_safe: row.water_safe,
  smoke_free: row.smoke_free,
  pet_caution: row.pet_caution,
  pantry_ok: row.pantry_ok,
  same_vibe_pipe_separated: row.same_vibe_pipe_separated,
  kitchen_swap_pipe_separated: row.kitchen_swap_pipe_separated,
  review_status: row.review_status,
  review_notes: row.review_notes
}));

const crystalRecommendations = Object.fromEntries(moods.map((mood) => [
  mood.mood_key,
  Object.fromEntries(correspondences.map((correspondence) => [
    correspondence.day,
    getMoodMatchedCrystals(crystalRows, arrivalRows, mood.mood_key, correspondence.day)
  ]))
]));

const herbRecommendations = Object.fromEntries(moods.map((mood) => [
  mood.mood_key,
  Object.fromEntries(correspondences.map((correspondence) => [
    correspondence.day,
    getMoodMatchedHerbs(herbRows, arrivalRows, mood.mood_key, correspondence.day)
  ]))
]));

const output = {
  generated_from: [
    "data/moods.csv",
    "data/correspondences.csv",
    "data/all-data.csv",
    "data/intention-to-arrive.csv",
    "data/crystals-cheat-sheet.csv"
  ],
  generated_at: new Date().toISOString(),
  moods,
  correspondences,
  herbs,
  crystal_recommendations: crystalRecommendations,
  herb_recommendations: herbRecommendations
};
const outputPath = resolve(projectRoot, "data/app-data.json");
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, "utf8");
console.log(`Built ${outputPath} (${moods.length} moods, ${correspondences.length} correspondences, ${herbs.length} herbs).`);
