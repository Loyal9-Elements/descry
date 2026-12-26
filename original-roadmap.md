# Morning Sky & Grimoire — Complete Build Guide (Start to Finish)

A single-file reference capturing the entire **Morning Sky & Grimoire** PWA design, data sources, warm-friend voice, two-way mood reflection, return-visit check-in diffing, ethical herb/stone substitutions, and starter data/code payloads.

---

## 1. Product Vision & Voice
* **Audience:** Designed as a personal, zero-pressure morning companion—warm enough for a 21-year-old and her mom (plus multi-profile support for anyone else).
* **Voice:** A grounded best friend texting over morning coffee—validating, practical, never gatekeeping or overly didactic.
* **Core Philosophy:** Show the **unbiased sky & correspondence note first**, then let the user choose her own mood so interpretation stays personal.

---

## 2. Architecture & File Layout (PWA)

```text
morning-sky-grimoire/
├── index.html                  # Main shell + cached-fade-to-live dashboard
├── manifest.json               # PWA metadata & icons
├── sw.js                       # Offline precache + stale-while-revalidate for assets
├── css/
│   └── styles.css              # Locked layout, cross-fade states, mood chips
├── js/
│   ├── app.js                  # Boot flow, static/live split, selective retap wiring
│   ├── sky.js                  # astronomy-engine wrapper (sunrise rollover, moon phase/sign)
│   ├── weather.js              # Open-Meteo client + timeBucket/weatherBucket mappers
│   ├── numerology.js           # Local Pythagorean calculations & element checks
│   ├── checkin.js              # Snapshot storage, elapsed time, diffCheckIn, catch-up copy
│   └── substitutions.js        # Alias lookup, safety flags, planetary/elemental fallback
└── data/
    ├── correspondences_v2.json   # Weekday rulers, ideal picks, backups, away_option, moon_framing
    ├── moods.json              # 5 nuanced mood chips + live-data reasons + nudges
    └── substitutions.json      # Ethical/accessible herb & stone replacements
```

---

## 3. Data Sources & Accuracy Plan

| Layer | Source / Tool | Cost / Auth | Notes |
|---|---|---|---|
| **Sky, Moon & Planetary Math** | `astronomy-engine` (local JS) | Free / MIT, no API key | Sun/Moon/planet positions, rise/set, phase angles, offline-ready |
| **Current Location** | Browser Geolocation API | Consent-based | Use `maximumAge: 0` on fresh check-ins; round coords for diffing |
| **Live Weather** | Open-Meteo Forecast API | Free (CC BY attribution) | Temp, weather codes, wind, DST-aware timezone handling |
| **Birthplace Lookup** | GeoNames / Simplemaps CSV | Free / tiered | Needed for historical/IANA timezone context on birth times |
| **Personal & Lore Data** | Local JSON + `localStorage` | Local-first | Never requires backend accounts |

### Accuracy Guardrails
* Label birth-time/rising calculations as **approximate** unless backed by historical timezone/house-system tables.
* Bundle JSON files + `astronomy-engine` into `sw.js` precache so offline mornings still render.
* Include attribution notes for Open-Meteo and any shipped city dataset.

---

## 4. Local-First State: Static vs. Live

### Static (`localStorage` — stays put)
* Name & numerology numbers (Expression, Soul Urge)
* Birth date, optional birth time & city (Sun sign, Life Path, Rising)
* Saved profiles (multi-user switcher)
* Last known GPS coordinates & last reading snapshot (used only as the fading visual placeholder)

### Live (refreshed on open / selective retap)
1. Previous reading fades down softly while keeping layout dimensions locked.
2. Shimmer/shift as each feed resolves: GPS -> `astronomy-engine` -> Open-Meteo -> `timeBucket` & `weatherBucket`.
3. Icons lock into place; new Mad Libs note cross-fades in.

---

## 5. Time-of-Day & Weather Modifiers (Folk / White Witchcraft)
* **Time buckets:** `pre_sunrise` (quiet reset), `morning` (activation/tea), `afternoon` (momentum), `evening` / `night` (release/rest).
* **Weather buckets:** `clear` (window/outdoor light), `gray` (cozy/contained), `wind` (grounding/breath), `cold` (warmth/layers).
* **Rule:** Treat time and weather as **slot overrides**, never rigid prescriptions.

---

## 6. Two-Way Mood Check-In (Better Mood Words)
Instead of flat labels, use **5 grounded chips**:
* **Heavy** (*weighed down or low*)
* **Restless** (*wired, tense, or scattered*)
* **Foggy** (*tired, unmotivated, or meh*)
* **Steady** (*calm, neutral, or grounded*)
* **Bright** (*hopeful, light, or energized*)

**UI behavior:** Tapping a chip leaves the top icon bar and unbiased note untouched; only the reflection card cross-fades to connect live sky/weather/element data with a zero-prop nudge.

---

## 7. Return-Visit Catch-Up Diff & Selective Retap
On reopen, `checkin.js` compares the saved per-profile snapshot (`msg_snapshot_v1_<profileId>`) against fresh data:
* Formats elapsed time naturally (`"38 min"`, `"4 hours and 12 min"`).
* Separates **steady anchors** (`planetaryDay`, `moonSign`) from **changed layers** (`timeBucket`, `planetaryHour`, `weatherBucket`, `temp >= 6°F`, `location`, `mood`).
* Renders interactive pills in the Catch-Up Strip so she can retap **only** what shifted.

---

## 8. Ethical Herb & Stone Substitutions
* **Why swap:** Sourcing ethics, toxicity/water solubility, pet safety, cost, and being away from home.
* **Lookup pipeline:** Normalize aliases -> check `water_safe`, `smoke_free`, `pet_caution`, `pantry_ok` -> return tiered swaps (`same_vibe`, `kitchen_swap`, `zero_prop`) -> fall back to planetary/elemental correspondence.

---

## 9. Starter Code: `js/checkin.js`

```javascript
// js/checkin.js
const SNAPSHOT_PREFIX = "msg_snapshot_v1_";

export function getSnapshotKey(profileId = "default") {
  return `${SNAPSHOT_PREFIX}${profileId}`;
}

export function loadSnapshot(profileId = "default") {
  try {
    const raw = localStorage.getItem(getSnapshotKey(profileId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.timestamp === "number" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSnapshot(profileId = "default", snapshot) {
  try {
    const payload = {
      timestamp: Date.now(),
      planetaryDay: snapshot.planetaryDay ?? null,
      planetaryHour: snapshot.planetaryHour ?? null,
      moonPhaseBucket: snapshot.moonPhaseBucket ?? null,
      moonSign: snapshot.moonSign ?? null,
      weatherBucket: snapshot.weatherBucket ?? null,
      tempF: typeof snapshot.tempF === "number" ? Math.round(snapshot.tempF) : null,
      timeBucket: snapshot.timeBucket ?? null,
      mood: snapshot.mood ?? null,
      coordsRounded: roundCoords(snapshot.coords)
    };
    localStorage.setItem(getSnapshotKey(profileId), JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function roundCoords(coords) {
  if (!coords || typeof coords.lat !== "number" || typeof coords.lon !== "number") return null;
  return {
    lat: Math.round(coords.lat * 10) / 10,
    lon: Math.round(coords.lon * 10) / 10
  };
}

export function formatElapsed(prevTs, nowMs = Date.now()) {
  const diffMs = Math.max(0, nowMs - prevTs);
  const totalMins = Math.max(1, Math.round(diffMs / 60000));
  if (totalMins < 60) return `${totalMins} min`;
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const hLabel = `${hours} hour${hours === 1 ? "" : "s"}`;
  return mins === 0 ? hLabel : `${hLabel} and ${mins} min`;
}

export function diffCheckIn(prev, curr, nowMs = Date.now()) {
  if (!prev || !curr) return null;
  const elapsed = formatElapsed(prev.timestamp, nowMs);
  const crossedPlanetaryDay =
    Boolean(prev.planetaryDay && curr.planetaryDay) && prev.planetaryDay !== curr.planetaryDay;

  const checks = [
    { key: "planetaryDay", label: "Planetary day", retappable: false, target: "sky" },
    { key: "moonSign", label: "Moon sign", retappable: false, target: "moon" },
    { key: "moonPhaseBucket", label: "Moon phase", retappable: false, target: "moon" },
    { key: "timeBucket", label: "Time of day", retappable: true, target: "time" },
    { key: "planetaryHour", label: "Planetary hour", retappable: true, target: "hour" },
    { key: "weatherBucket", label: "Weather", retappable: true, target: "weather" },
    { key: "mood", label: "Your mood", retappable: true, target: "mood" }
  ];

  const changed = [];
  const steady = [];
  for (const item of checks) {
    if (prev[item.key] !== curr[item.key]) {
      changed.push({ ...item, before: prev[item.key], after: curr[item.key] });
    } else {
      steady.push({ ...item, value: curr[item.key] });
    }
  }

  if (
    typeof prev.tempF === "number" &&
    typeof curr.tempF === "number" &&
    Math.abs(curr.tempF - prev.tempF) >= 6 &&
    !changed.some((c) => c.key === "weatherBucket")
  ) {
    changed.push({
      key: "temp",
      label: `Temp (${prev.tempF}° -> ${curr.tempF}°)`,
      retappable: true,
      target: "weather",
      before: prev.tempF,
      after: curr.tempF
    });
  }

  const prevCoords = prev.coordsRounded;
  const currCoords = roundCoords(curr.coords);
  if (
    prevCoords &&
    currCoords &&
    (Math.abs(prevCoords.lat - currCoords.lat) >= 0.2 || Math.abs(prevCoords.lon - currCoords.lon) >= 0.2)
  ) {
    changed.push({ key: "location", label: "Your spot", retappable: true, target: "weather" });
  }

  return {
    elapsed,
    crossedPlanetaryDay,
    changed,
    steady,
    prevMood: prev.mood ?? null,
    currMood: curr.mood ?? null
  };
}

export function buildCatchUpCopy(diff, curr = {}) {
  if (!diff) return null;
  const opener = diff.crossedPlanetaryDay
    ? `It's been ${diff.elapsed}—and a brand-new planetary day (${curr.planetaryDay || "just rolled in"}) just clocked in.`
    : `It's been ${diff.elapsed} since your last check-in.`;

  if (diff.changed.length === 0) {
    return {
      headline: opener,
      body: "Nothing has really shifted in the sky or weather yet—tap a mood chip if your head is in a different spot.",
      pills: [{ key: "mood", label: "Check your mood", target: "mood" }]
    };
  }
  if (diff.changed.length === 1 && diff.changed[0].key === "mood") {
    return {
      headline: opener,
      body: "The sky and weather haven't budged, which is totally normal—tap how you feel right now and we'll re-read the moment.",
      pills: [{ key: "mood", label: "Pick your mood", target: "mood" }]
    };
  }

  const steadyLabels = diff.steady
    .filter((s) => s.key === "planetaryDay" || s.key === "moonSign")
    .map((s) => s.label);
  const changedLabels = diff.changed.map((c) => c.label);
  const steadySentence = steadyLabels.length
    ? `${steadyLabels.join(" and ")} ${steadyLabels.length === 1 ? "is" : "are"} still holding steady, `
    : "";
  const skyOnlyChanged = diff.changed.every((c) => c.key !== "mood");
  const sameMood = diff.prevMood && diff.currMood && diff.prevMood === diff.currMood;
  const tailSentence =
    skyOnlyChanged && sameMood
      ? `while ${changedLabels.join(", ")} shifted—still holding your ${diff.currMood} check-in unless you want to tap a fresh one.`
      : `while ${changedLabels.join(", ")} shifted.`;

  return {
    headline: opener,
    body: `${steadySentence}${tailSentence}`,
    pills: diff.changed.filter((c) => c.retappable).map((c) => ({ key: c.key, label: c.label, target: c.target }))
  };
}
```

---

## 10. Starter Data: `data/correspondences_v2.json`

```json
{
  "meta": {
    "version": "2.0",
    "description": "Weekday planetary correspondences with ideal picks, kitchen backups, zero-prop away options, moon-phase framing, and rotating warm-friend morning lines.",
    "tone": "warm best friend over morning coffee \u2014 validating, grounded, zero pressure",
    "safety_note": "Everything listed under everyday backups is meant for sensory rituals, intention, or normal kitchen use\u2014skip anything you're allergic to, keep pets in mind, and never ingest essential oils or non-culinary herbs."
  },
  "moon_framing": {
    "waxing": "Lean into building, welcoming, and setting small intentions today.",
    "full": "Notice what's already full in your life and soak up the clarity before rushing ahead.",
    "waning": "Keep things light\u2014let go of what felt heavy this week and protect your energy.",
    "new": "Fresh slate energy. One quiet, honest wish is more than enough today."
  },
  "weekdays": {
    "0": {
      "day": "Sunday",
      "ruler": "Sun",
      "theme": "vitality, joy, clarity, warmth",
      "color": "gold or yellow",
      "ideal": {
        "herb": "Calendula",
        "crystal": "Sunstone",
        "label": "Calendula & Sunstone"
      },
      "backup": {
        "options": [
          "a bay leaf",
          "a slice of lemon in water",
          "two minutes in actual morning sunlight"
        ],
        "label": "Bay leaf, lemon water, or morning sunlight",
        "away_option": "step by a sunny window for two quiet minutes"
      },
      "friendly_lines": [
        "No sunstone needed\u2014two minutes in the actual morning light (or a slice of lemon in your water) is pure Sunday magic.",
        "Honestly, letting the sun hit your face while you sip your morning drink beats any crystal on a shelf today.",
        "If today feels slow, good. Pick one small thing that actually feels warm and bright to you and let that be enough."
      ]
    },
    "1": {
      "day": "Monday",
      "ruler": "Moon",
      "theme": "intuition, calm, rest, emotional flow",
      "color": "silver or white",
      "ideal": {
        "herb": "Mugwort",
        "crystal": "Moonstone",
        "label": "Mugwort & Moonstone"
      },
      "backup": {
        "options": [
          "chamomile tea",
          "a white candle",
          "a glass of cool water"
        ],
        "label": "Chamomile tea, a white candle, or cool water",
        "away_option": "take three slow breaths while washing your face with cool water"
      },
      "friendly_lines": [
        "If moonstone isn't handy, a quiet cup of chamomile tea holds the exact same calm lunar energy.",
        "Mondays don't need you at 100% right out of the gate. A glass of cool water and a slow start count as a ritual.",
        "Trust your first instinct today\u2014you already know what feels right, even before the coffee kicks in."
      ]
    },
    "2": {
      "day": "Tuesday",
      "ruler": "Mars",
      "theme": "courage, momentum, protection, energy",
      "color": "red or terracotta",
      "ideal": {
        "herb": "Basil",
        "crystal": "Carnelian",
        "label": "Basil & Carnelian"
      },
      "backup": {
        "options": [
          "black pepper",
          "ginger",
          "a dash of cinnamon"
        ],
        "label": "Black pepper, ginger, or cinnamon",
        "away_option": "play one song that makes you feel unstoppable while getting ready"
      },
      "friendly_lines": [
        "No carnelian on your nightstand? A dash of cinnamon or ginger in your morning drink brings the exact same spark.",
        "Today has good 'just get it done and protect your peace' energy. You've got more momentum than you think.",
        "Even shaking a little cinnamon into your coffee with intention wakes up that Tuesday fire."
      ]
    },
    "3": {
      "day": "Wednesday",
      "ruler": "Mercury",
      "theme": "communication, curiosity, focus, learning",
      "color": "yellow, orange, or light blue",
      "ideal": {
        "herb": "Lavender",
        "crystal": "Citrine",
        "label": "Lavender & Citrine"
      },
      "backup": {
        "options": [
          "peppermint",
          "dill",
          "your favorite yellow mug",
          "jotting one clear line in a notebook"
        ],
        "label": "Peppermint, dill, or a quick note in your journal",
        "away_option": "write down one clear intention in your phone's Notes app"
      },
      "friendly_lines": [
        "Even a sprig of mint or writing one clear line in a notebook tunes you right into Wednesday.",
        "If your brain feels loud today, dump the top three thoughts into your Notes app and let the rest wait.",
        "Clear words and honest texts go a long way today\u2014keep it simple and say what you actually mean."
      ]
    },
    "4": {
      "day": "Thursday",
      "ruler": "Jupiter",
      "theme": "abundance, gratitude, expansion, luck",
      "color": "purple, deep blue, or green",
      "ideal": {
        "herb": "Sage",
        "crystal": "Amethyst",
        "label": "Sage & Amethyst"
      },
      "backup": {
        "options": [
          "cinnamon",
          "nutmeg",
          "a bay leaf from the spice rack"
        ],
        "label": "Cinnamon, nutmeg, or a bay leaf",
        "away_option": "name one thing you're quietly grateful for before checking your messages"
      },
      "friendly_lines": [
        "Tuck a bay leaf from the spice rack into your pocket or jot a quick intention on one.",
        "No fancy apothecary needed\u2014a pinch of cinnamon and a second to appreciate what's already going right is pure Jupiter energy.",
        "Give yourself permission to think a little bigger today. Good things are allowed to come easy sometimes."
      ]
    },
    "5": {
      "day": "Friday",
      "ruler": "Venus",
      "theme": "love, harmony, beauty, self-care",
      "color": "pink, green, or soft rose",
      "ideal": {
        "herb": "Rose",
        "crystal": "Rose Quartz",
        "label": "Rose & Rose Quartz"
      },
      "backup": {
        "options": [
          "vanilla",
          "honey",
          "a dab of your favorite lotion"
        ],
        "label": "Vanilla, honey, or your favorite lotion",
        "away_option": "wear your favorite lip balm, scent, or cozy sweater on purpose today"
      },
      "friendly_lines": [
        "Don't have rose petals? A drop of vanilla or simply using your favorite lotion with care honors Venus today.",
        "Happy Friday\u2014treat yourself like someone you actually like today, even if it's just taking an extra minute on your skincare.",
        "Soft energy wins today. A little honey in your tea or your favorite perfume does the trick."
      ]
    },
    "6": {
      "day": "Saturday",
      "ruler": "Saturn",
      "theme": "grounding, boundaries, protection, release",
      "color": "black, dark grey, or deep indigo",
      "ideal": {
        "herb": "Rosemary",
        "crystal": "Black Tourmaline",
        "label": "Rosemary & Black Tourmaline"
      },
      "backup": {
        "options": [
          "sea salt",
          "cloves",
          "a dark stone from outside"
        ],
        "label": "Sea salt, cloves, or a dark stone",
        "away_option": "plant both feet flat on the floor for 30 seconds and exhale everything you don't need to carry"
      },
      "friendly_lines": [
        "A simple pinch of table or sea salt by the doorway grounds your space just as well.",
        "Saturday is great for saying no without a long explanation. Protect your space and keep your peace.",
        "No tourmaline? Even finding a smooth dark rock outside or taking 30 seconds to stand grounded helps reset your energy."
      ]
    }
  },
  "mad_libs_template": "For today's energy, {ideal_label} is a classic match\u2014and if you don't have it nearby, {backup_label} works beautifully too. {friendly_line} {moon_frame}"
}
```

---

## 11. Starter Data: `data/moods.json`

```json
{
  "meta": {
    "version": "1.0",
    "description": "Two-way mood check-in responses tied to live sky, moon phase, weather, and element match.",
    "tone": "warm best friend over morning coffee \u2014 validating, grounded, zero pressure"
  },
  "mood_order": [
    "heavy",
    "restless",
    "foggy",
    "steady",
    "bright"
  ],
  "moods": {
    "heavy": {
      "label": "Heavy",
      "subtext": "weighed down or low",
      "data_reasons": {
        "waning_or_new": "With the {moon_phase} Moon pulling energy inward, it makes total sense if things feel a little heavier than usual today.",
        "weather_gray": "Gray skies and damp air naturally slow everything down\u2014your body is just matching the weather outside.",
        "element_contrast": "Today's {moon_sign} Moon sits in a different element than your {sun_sign} Sun, which can feel like swimming slightly upstream.",
        "default": "Today's {weekday_ruler} energy is asking you to slow down and feel what's real instead of forcing a fake smile."
      },
      "nudge": "Skip the big to-do list for now. Wrap your hands around a warm mug, drop your shoulders, and give yourself permission to just take today one small hour at a time."
    },
    "restless": {
      "label": "Restless",
      "subtext": "wired, tense, or scattered",
      "data_reasons": {
        "high_energy_ruler": "{weekday_ruler} energy can make your brain feel like it has way too many tabs open before noon.",
        "full_moon": "A bright, full {moon_phase} Moon amplifies everything\u2014if you feel buzzing or on edge, you're not imagining it.",
        "weather_wind": "Shifting wind outside often shows up as restless, scattered energy inside.",
        "default": "There's a lot of moving energy in the sky today, and you're picking up on all of it."
      },
      "nudge": "Dump the top three thoughts rattling around in your head into your Notes app, then exhale longer than you inhale\u2014just three times. You don't have to solve the whole week today."
    },
    "foggy": {
      "label": "Foggy",
      "subtext": "tired, unmotivated, or meh",
      "data_reasons": {
        "pre_sunrise": "You're up before the sun\u2014of course your brain hasn't fully booted up yet.",
        "weather_gray": "Overcast skies and a {moon_phase} Moon make for classic low-battery weather.",
        "waning_or_new": "The {moon_phase} phase favors rest and quiet resets over high-output hustle.",
        "default": "Not every morning has to feel electric. Low-battery days are part of the cycle too."
      },
      "nudge": "Drink a full glass of water, open a curtain (or step by a bright window for 60 seconds), and pick just *one* easy win for the morning."
    },
    "steady": {
      "label": "Steady",
      "subtext": "calm, neutral, or grounded",
      "data_reasons": {
        "element_match": "Today's {moon_sign} Moon speaks the same element as your {sun_sign} Sun\u2014no wonder you feel centered.",
        "weather_clear": "Calm skies and {weekday_ruler} energy are giving you a really clean, balanced backdrop today.",
        "default": "You're right in sync with today's {moon_phase} Moon\u2014quietly grounded and steady."
      },
      "nudge": "Ride that quiet peace. Do one small thing today purely because it keeps your space and head feeling this clear."
    },
    "bright": {
      "label": "Bright",
      "subtext": "hopeful, light, or energized",
      "data_reasons": {
        "element_match": "Today's {moon_sign} Moon is backing up your {sun_sign} Sun right out of the gate\u2014that's real alignment.",
        "weather_clear": "Clear light outside + {weekday_ruler} energy is a great combo for feeling wide awake and hopeful.",
        "waxing_or_full": "The {moon_phase} Moon is building momentum, and you're catching the good wave of it.",
        "default": "Something about today's sky is clicking with you\u2014trust that good feeling."
      },
      "nudge": "Put a little of this bright energy toward something *you* actually want to do today\u2014before everybody else claims your time."
    }
  }
}
```

---

## 12. Starter Data: `data/substitutions.json`

```json
{
  "meta": {
    "version": "1.0",
    "description": "Starter substitution table normalizing traditional/hard-to-source herbs and crystals into ethical, accessible, and zero-prop alternatives.",
    "fallback_policy": "If an item is not found, fall back to planetary/elemental correspondence in correspondences_v2.json."
  },
  "entries": {
    "white_sage": {
      "canonical": "White Sage",
      "category": "herb",
      "aliases": [
        "salvia apiana",
        "smudge bundle",
        "smudge stick"
      ],
      "flags": {
        "water_safe": false,
        "smoke_free": false,
        "pet_caution": true,
        "pantry_ok": false
      },
      "reason_to_swap": "Overharvesting, conservation/cultural concerns, and smoke sensitivity.",
      "replacements": {
        "same_vibe": [
          "Garden rosemary",
          "Culinary sage"
        ],
        "kitchen_swap": [
          "Simmered citrus peel and rosemary water"
        ],
        "zero_prop": [
          "Open a window for 2 minutes and clear clutter on one surface"
        ]
      },
      "fallback": {
        "ruler": "Jupiter",
        "element": "Earth"
      }
    },
    "selenite": {
      "canonical": "Selenite / Satin Spar",
      "category": "crystal",
      "aliases": [
        "satin spar",
        "desert rose gypsum"
      ],
      "flags": {
        "water_safe": false,
        "smoke_free": true,
        "pet_caution": true,
        "pantry_ok": false
      },
      "reason_to_swap": "Soft/soluble mineral that dissolves in water and is frequently mislabeled.",
      "replacements": {
        "same_vibe": [
          "Clear quartz"
        ],
        "kitchen_swap": [
          "A bowl of cool water for visual reset (no soaking soft stones)"
        ],
        "zero_prop": [
          "Three slow exhales to reset the room"
        ]
      },
      "fallback": {
        "ruler": "Moon",
        "element": "Air"
      }
    },
    "malachite": {
      "canonical": "Malachite",
      "category": "crystal",
      "aliases": [
        "copper carbonate"
      ],
      "flags": {
        "water_safe": false,
        "smoke_free": true,
        "pet_caution": true,
        "pantry_ok": false
      },
      "reason_to_swap": "Copper toxicity if wet, raw, or ingested.",
      "replacements": {
        "same_vibe": [
          "Green aventurine",
          "Moss agate"
        ],
        "kitchen_swap": [
          "Fresh parsley or cucumber slices for cooling renewal"
        ],
        "zero_prop": [
          "Step onto grass or look at trees for 60 seconds"
        ]
      },
      "fallback": {
        "ruler": "Venus",
        "element": "Earth"
      }
    },
    "mugwort": {
      "canonical": "Mugwort",
      "category": "herb",
      "aliases": [
        "artemisia vulgaris",
        "crone wort"
      ],
      "flags": {
        "water_safe": false,
        "smoke_free": true,
        "pet_caution": true,
        "pantry_ok": false
      },
      "reason_to_swap": "Strong scent/effects; avoid during pregnancy or with sensitivities.",
      "replacements": {
        "same_vibe": [
          "Chamomile",
          "Lemon balm"
        ],
        "kitchen_swap": [
          "Warm chamomile tea"
        ],
        "zero_prop": [
          "Quiet 3-minute wind-down before sleep"
        ]
      },
      "fallback": {
        "ruler": "Moon",
        "element": "Water"
      }
    },
    "palo_santo": {
      "canonical": "Palo Santo",
      "category": "herb",
      "aliases": [
        "bursera graveolens",
        "holy wood"
      ],
      "flags": {
        "water_safe": false,
        "smoke_free": false,
        "pet_caution": true,
        "pantry_ok": false
      },
      "reason_to_swap": "Supply/harvesting debates and indoor smoke irritation.",
      "replacements": {
        "same_vibe": [
          "Cedar",
          "Sweet orange peel"
        ],
        "kitchen_swap": [
          "Cinnamon stick or clove simmer"
        ],
        "zero_prop": [
          "Light a clean unscented candle or reset your playlist"
        ]
      },
      "fallback": {
        "ruler": "Sun",
        "element": "Fire"
      }
    }
  }
}
```

---

## 13. Build & QA Checklist
* [ ] Precache `index.html`, `css/styles.css`, `js/*.js`, and `data/*.json` in `sw.js`.
* [ ] Verify `effectiveWeekday` pre-sunrise rollover matches `correspondences_v2.json` keys `"0"`–`"6"`.
* [ ] Confirm mood chip taps only cross-fade the reflection card without layout shift.
* [ ] Test return-visit diffs across `< 1h`, `4h 12m`, `>= 6°F` temp swings, location shifts, and sunrise rollovers.
* [ ] Test unknown herb/stone queries to ensure graceful fallback to planetary/elemental correspondence.
* [ ] Display safety note for kitchen/everyday backups (allergies, pets, no ingesting non-culinary oils/herbs).
