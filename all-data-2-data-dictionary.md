# Data Dictionary — `all-data_2.csv` (45 Columns)

Complete header definitions for the **233-row, 45-column** botanical correspondence, safety, and substitution reference table.

> **Safety Rule:** For `water_safe`, `smoke_free`, `pantry_ok`, and `pet_caution`, a **blank cell means unknown—never safe**. Only `fallback_ruler` and `fallback_element` may be used as symbolic fallbacks.

---

## 1. Identity & Core Correspondence

| Column | Format / Allowed Values | Populated | Role | Definition |
|---|---|---:|---|---|
| `herb_slug` | string (kebab-case) | 233/233 | Primary Key / Join ID | URL- and code-safe unique slug identifying the entry (e.g., `calendula`, `lemon-verbena`). Used to join across CSVs, lookup tables, and app JSON. |
| `herb` | string | 233/233 | Display Name | Human-readable common name of the herb, plant, or ritual ingredient (e.g., `Calendula`, `Wolfsbane`). |
| `meaning` | string | 233/233 | Editorial Copy | Short folkloric or symbolic summary describing what the entry represents in practice. |
| `intentions` | string (comma-separated) | 233/233 | Multi-tag List | Associated ritual/reflective themes (e.g., `Protection, Sleep and Dreams, Healing, Confidence`). |
| `element` | enum (`Fire`, `Water`, `Air`, `Earth`, or blank) | 231/233 | Correspondence | Traditional classical element associated with the entry. Two rows are currently blank. |
| `planet` | string (e.g., `The Sun`, `Saturn`, `Mercury`, or blank) | 230/233 | Correspondence | Traditional planetary ruler using display phrasing. Three rows are currently blank. |
| `day` | enum (weekday name or blank) | 231/233 | Correspondence | Traditional weekday aligned with the planetary ruler (`Sunday`–`Saturday`). Two rows are currently blank. |

## 2. Substitutes & Toxicity Cross-Checks

| Column | Format / Allowed Values | Populated | Role | Definition |
|---|---|---:|---|---|
| `substitute` | string (comma-separated or blank) | 62/233 | Draft Candidates | Comma-separated list of candidate substitute names (62 populated, 171 blank). Currently unreviewed candidates. |
| `toxic_to` | string (comma-separated or blank) | 46/233 | Pet Safety | Species flagged for potential toxicity of the primary herb (e.g., `Dogs, Cats, Horses`). Blank means not listed or unverified—never assume safe. |
| `substitute_toxic_to_name_01` | string or blank | 14/233 | Pet Safety (Sub 1) | Name of the first candidate substitute that carries a pet toxicity listing. |
| `substitute_toxic_to_01` | string or blank | 14/233 | Pet Safety (Sub 1) | Species flagged as potentially affected by `substitute_toxic_to_name_01`. |
| `substitute_toxic_to_name_02` | string or blank | 3/233 | Pet Safety (Sub 2) | Name of the second candidate substitute that carries a pet toxicity listing. |
| `substitute_toxic_to_02` | string or blank | 3/233 | Pet Safety (Sub 2) | Species flagged as potentially affected by `substitute_toxic_to_name_02`. |
| `toxic_to_source_url` | URL or blank | 57/233 | Provenance | Source URL supporting the toxicity listing (e.g., ASPCA Toxic and Non-Toxic Plants). |

## 3. Normalized Keys, Classification & Aliases

| Column | Format / Allowed Values | Populated | Role | Definition |
|---|---|---:|---|---|
| `entry_key` | string (kebab-case) | 233/233 | Normalized Key | Normalized lookup key mirroring `herb_slug` for matching user input and app JSON records. |
| `canonical` | string | 233/233 | Display Name | Canonical standardized name for the entry (mirrors `herb` in the draft table). |
| `category` | enum (`botanical`, `fermented_product`, `animal_product`, `fungus`) | 233/233 | Classification | Provisional material category used to decide which safety and kitchen-swap rules apply. |
| `aliases_pipe_separated` | string (`|`-separated or blank) | 12/233 | Search Synonyms | Alternate common or spelling variants (e.g., `Lemon Grass`, `St Johns Wort`) so search doesn't miss synonyms. |

## 4. Safety, Access & Substitution Tier Flags

| Column | Format / Allowed Values | Populated | Role | Definition |
|---|---|---:|---|---|
| `water_safe` | boolean / blank (`null`) | 20/233 | Safety Flag | Whether the item is considered safe for water contact/infusion. 16 rows are `True`, 4 are `False`; blank means **unknown**, not safe. |
| `smoke_free` | boolean / blank (`null`) | 9/233 | Usage Flag | Whether the recommended use avoids indoor smoke/burning. 6 rows are `True`, 3 are `False`; blank means **unknown**. |
| `pet_caution` | boolean (`True`) / blank | 46/233 | Pet Safety Flag | `True` when a potential pet toxicity match exists (46 rows). Blank means unverified/not listed—never treat as safe. |
| `pantry_ok` | boolean / blank (`null`) | 39/233 | Access Flag | Whether the item is a standard, widely available culinary/food-grade pantry staple. `True` is recorded for 39 rows; blank means unknown, not unsuitable or unsafe. |
| `pet_caution_status` | enum (`unverified_or_not_listed`, `ASPCA_lists_potential_toxicity`) | 233/233 | Status Enum | Explicit verification state for `pet_caution` so UI code never confuses missing data with verified safety. |
| `reason_to_swap` | string or blank | 53/233 | Editorial / Safety | Plain-language explanation of why a user should swap this item (e.g., pet toxicity or conservation status). |
| `same_vibe_pipe_separated` | string (`|`-separated or blank) | 200/233 | Swap Tier 1 | Up to three alternative botanicals/items with a similar symbolic vibe. Candidate additions use at least two overlapping intentions and guide-use tags; they are not direct substitutions stated by the guide. |
| `kitchen_swap_pipe_separated` | string (`|`-separated or blank) | 130/233 | Swap Tier 2 | Up to three everyday kitchen/spice-rack alternatives, with at least two overlapping intentions. Candidates must be marked `pantry_ok=True`; known toxic/baneful targets are left blank. |
| `zero_prop_pipe_separated` | string (`|`-separated) | 232/233 | Swap Tier 3 | No-object, habit, or reflection prompts (breathwork, journaling, boundary-setting); blank means not yet drafted. |
| `zero_prop_review_status` | enum (`DRAFT_REVIEW_COPY`) or blank | 232/233 | Review State | Tracks editorial review status of the generated `zero_prop_pipe_separated` copy. |

## 5. Symbolic Fallbacks & Conservation

| Column | Format / Allowed Values | Populated | Role | Definition |
|---|---|---:|---|---|
| `fallback_ruler` | string (e.g., `Sun`, `Moon`, `Saturn`, or blank) | 230/233 | Symbolic Fallback | Short planetary ruler name used when an exact substitute is unavailable. Never infer safety from this field. |
| `fallback_element` | enum (`Fire`, `Water`, `Air`, `Earth`, or blank) | 231/233 | Symbolic Fallback | Classical element used as a last-resort symbolic fallback. Never infer safety from this field. |
| `conservation_status` | string (`At-Risk`, `In Review`, or blank) | 8/233 | Sustainability | United Plant Savers conservation status where listed (8 rows populated). |

## 6. Reference & Provenance URLs

| Column | Format / Allowed Values | Populated | Role | Definition |
|---|---|---:|---|---|
| `taxonomy_lookup_url` | URL | 233/233 | Lookup Link | Kew Plants of the World Online (POWO) search link for verifying botanical taxonomy. |
| `human_safety_lookup_url` | URL | 233/233 | Lookup Link | General NIH NCCIH Herbs at a Glance reference link. |
| `human_safety_source_url` | URL or blank | 22/233 | Specific Source | Specific NCCIH herb monograph URL where checked (22 rows populated). |
| `pet_safety_lookup_url` | URL | 233/233 | Lookup Link | General ASPCA Toxic and Non-Toxic Plants lookup link. |
| `herb_pet_safety_source_url` | URL or blank | 46/233 | Specific Source | ASPCA source URL recorded for rows with positive pet toxicity matches (46 rows populated). |
| `conservation_lookup_url` | URL | 233/233 | Lookup Link | General United Plant Savers Species-at-Risk list link. |
| `conservation_source_url` | URL or blank | 8/233 | Specific Source | United Plant Savers source URL recorded for rows with a conservation status (8 rows populated). |
| `correspondence_source_url` | URL | 233/233 | Provenance | Reference URL supporting the row's traditional or symbolic correspondences. |
| `reference_pages_checked_on` | ISO date (`YYYY-MM-DD`) or blank | 232/233 | Audit Date | Date the row's reference pages were checked; blank means not checked. |

## 7. Dataset Metadata & Review Controls

| Column | Format / Allowed Values | Populated | Role | Definition |
|---|---|---:|---|---|
| `meta_version` | integer (`2`) | 233/233 | Global Config | Schema/dataset version number repeated on every row. |
| `meta_description` | string | 233/233 | Global Config | Short description of the dataset and its source-limited draft status. |
| `fallback_policy` | string | 233/233 | Global Rule | Policy reminding code and editors never to infer safety from `fallback_ruler` or `fallback_element`. |
| `review_status` | enum (`DRAFT_NEEDS_HUMAN_REVIEW`, `REVIEWED-BY-HUMAN`) | 233/233 | Review Status | Records human review completion; it does not make blank safety fields equivalent to verified safe. |
| `review_notes` | string | 233/233 | Audit Notes | Plain-text caveats covering provisional categories, lookup-only URLs, and unknown-vs-safe semantics. |

---

## Quick Schema Maintenance Notes
* **Columns awaiting curation:** `same_vibe_pipe_separated` is populated for 200/233 rows and `kitchen_swap_pipe_separated` for 130/233. `water_safe` is populated for 20/233 rows, `smoke_free` for 9/233, and `pantry_ok` for 39/233; blanks remain unknown.
* **Repeated global metadata:** `meta_version`, `meta_description`, `fallback_policy`, `review_status`, `review_notes`, and the `*_lookup_url` columns repeat across all rows and can be moved into a single `meta.json` config file during app compilation. `reference_pages_checked_on` is blank for Mint pending source review.
* **Blank symbolic cells:** `element` (2 blank), `day` (2 blank), `planet` (3 blank), `fallback_element` (2 blank), and `fallback_ruler` (3 blank) can be filled deterministically from your weekday correspondence table.

---

- site https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-182/subpart-A/section-182.10 for data\section-182-10.csv
- Uses in `data/magical-herbs-guide.csv` from https://www.sagedshop.com/blogs/magic/magical-herbs-guide suggest candidates only when at least two controlled intentions overlap; these are not direct substitutions or safety claims. Source entries with explicit caution notes were excluded. `Mint` is now a draft row, and `Sage (garden)` is an alias on the existing Garden Sage row. Neither was used to regenerate the current substitution candidates pending review.

- site https://wildwitchherbs.com/never-burn-herbs

- site https://www.botanicalblueprint.com/post/best-herbs-for-smoke-cleansing

- https://www.nccih.nih.gov/health/herbsataglance
