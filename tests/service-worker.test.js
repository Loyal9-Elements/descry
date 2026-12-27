import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import vm from "node:vm";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerSource = readFileSync(resolve(projectRoot, "sw.js"), "utf8");

function loadWorker(cacheNames = []) {
  const listeners = new Map();
  const deletedCaches = [];
  let precachedFiles = [];
  const caches = {
    open: async () => ({
      addAll: async (files) => {
        precachedFiles = files;
      }
    }),
    keys: async () => cacheNames,
    delete: async (name) => {
      deletedCaches.push(name);
      return true;
    },
    match: async () => null
  };
  const self = {
    addEventListener: (name, handler) => listeners.set(name, handler),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
    location: { origin: "http://localhost" }
  };

  vm.runInNewContext(workerSource, { self, caches, URL, Promise, fetch: async () => ({}) });
  return { listeners, deletedCaches, caches, get precachedFiles() { return precachedFiles; } };
}

test("service-worker install precaches existing shell, modules, and dynamic icons", async () => {
  const worker = loadWorker();
  let installation;
  worker.listeners.get("install")({ waitUntil: (promise) => { installation = promise; } });
  await installation;

  for (const file of worker.precachedFiles) {
    const relativePath = new URL(file, "http://localhost/").pathname.slice(1);
    assert.ok(existsSync(resolve(projectRoot, relativePath)), `Missing precache file: ${file}`);
  }
  for (const required of [
    "./css/styles.css",
    "./js/app.js",
    "./js/sky.js",
    "./js/readings.js",
    "./js/weather.js",
    "./js/checkin.js",
    "./js/numerology.js",
    "./js/birthplace.js",
    "./js/birthchart.js",
    "./js/vendor/astronomy.js",
    "./data/cities-us.json",
    "./data/hospitals-us.json",
    "./privacy.html",
    "./THIRD_PARTY_NOTICES.md",
    "./img/moon/moon-waxing-crescent-05.svg",
    "./img/moon/moon-waning-gibbous-06.svg",
    "./img/weather/weather-clear-night.svg",
    "./img/weather/weather-thunderstorm-night.svg",
    "./img/animals/tabler-cat.svg",
    "./img/animals/tabler-dog.svg",
    "./img/animals/tabler-horse.svg",
    "./img/safety/smoke-free.svg",
    "./img/safety/smoke-caution.svg",
    "./img/safety/source-book.svg",
    "./img/safety/water-safe.svg",
    "./img/safety/water-caution.svg",
    "./img/preview.png"
  ]) {
    assert.ok(worker.precachedFiles.includes(required), `Not precached: ${required}`);
  }
});

test("service-worker activation leaves unrelated origin caches alone", async () => {
  const worker = loadWorker([
    "unrelated-app-cache",
    "descry-preview-v2",
    "descry-preview-v3",
    "descry-preview-v4",
    "descry-preview-v5",
    "descry-preview-v6",
    "descry-preview-v7",
    "descry-preview-v8",
    "descry-preview-v9",
    "descry-preview-v10",
    "descry-preview-v11",
    "descry-preview-v12",
    "descry-preview-v13",
    "descry-preview-v14",
    "descry-preview-v15",
    "descry-preview-v16",
    "descry-preview-v17",
    "descry-preview-v18",
    "descry-preview-v19",
    "descry-preview-v20",
    "descry-other-cache"
  ]);
  let activation;
  worker.listeners.get("activate")({ waitUntil: (promise) => { activation = promise; } });
  await activation;

  assert.deepEqual(worker.deletedCaches, [
    "descry-preview-v2",
    "descry-preview-v3",
    "descry-preview-v4",
    "descry-preview-v5",
    "descry-preview-v6",
    "descry-preview-v7",
    "descry-preview-v8",
    "descry-preview-v9",
    "descry-preview-v10",
    "descry-preview-v11",
    "descry-preview-v12",
    "descry-preview-v13",
    "descry-preview-v14",
    "descry-preview-v15",
    "descry-preview-v16",
    "descry-preview-v17",
    "descry-preview-v18",
    "descry-preview-v19",
    "descry-preview-v20"
  ]);
});
