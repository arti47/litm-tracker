# Sources — what the app takes from which book

Every piece of rules or setting content in the app, with the book, the pages and the build file it lives in.
All books are **© Son of Oak Game Studio**. They were transcribed from the owner's own copies. Buyer names and
order numbers printed on the PDFs are **never** copied into the app (checked by grep on every upload).

**Keep this file current.** On every new upload, add a row here in the same commit (see CLAUDE.md).

## Legend in the Mist — Core Book, Vol. I (the player's book)

| Pages | What the app uses | Build file → `LITM_DATA` key |
|---|---|---|
| Rules chapters (via the NotebookLM notebook) | Power counting, burn, Might ±3/±6, outcome tiers, Rule of Minimum One, Effects and their costs, reactions, statuses (stacking, Limits), Hero development (Improve / Milestone / Abandon), Promise and Moments of Fulfillment, camping. Encoded in the app's code, not a data file | `_build/base.html` |
| Themebooks, theme kits, tropes, Fellowship kits, relationship tags (parsed from the NotebookLM text dump) | 20 themebooks · 113 theme kits · 28 tropes · 6 Fellowship kits · relationship tag examples | `litm-data.json` → `themebooks`, `themekits`, `tropes`, `fellowshipKits`, `relationship` |
| 115 (screenshot) | The 6 Relic theme kits and 5 Relic Special Improvements checked word for word; *Heirloom Longsword* corrected (its weakness tags and Quest had been merged) | `litm-data.json`, `inject.py` |
| Special Improvements | 20 theme types × 5 (5 types' 5th entry from NotebookLM) | `litm-data.json` + `specials-override.json` → `specials` |
| Quintessences | 18, with verbatim effects | `quintessences.json` → `quintessences` |
| Might examples table | Climb / Archery / … at Origin, Adventure, Greatness | `might-table.json` → `mightTable` |
| Worked examples ("Climbing up a ledge", …) | Action Grimoire worked examples | `grimoire.json` → `grimoire` |
| Gerrin deer-stalker tutorial | 11 steps | `tutorial.json` → `tutorial` |
| General Store | **Not the book's table.** A curated list of ~217 suggestions in 17 categories | `general-store.json` → `generalStore` |

**Not uploaded yet:** the full Vol. I PDF (needed to check the rules page by page and add missing page numbers).

## Legend in the Mist — Core Book, Vol. II (The Narrator)

| Pages | What the app uses | Build file |
|---|---|---|
| 8–100 | **Uploaded 2026-12-23, being added** — Narrator chapters: game loop, scenes, Challenges, Consequences, rewards & treasures, difficulty, adventure & series design (The Mountain, The Crossroads), making your own Magic | (pending) |
| 112–193 (ch. V Challenges) | 72 ready-made Challenges · 15 Journeys | `core-challenges.json` → `challenges`, `journeys` |
| 175 (screenshot) | Noble Banquet's 7 vignettes | `core-challenges.json` |
| 194–207 | 3 Undertakings (Crafting, Provisioning, Ritual) · 5 vignette sets (Chance Encounters, Environmental Conditions, Mishaps, Locks & Traps, Poignant Moments) · 6 Challenge Add-ons | `core-challenges.json` |
| 208–225 | *The Heap-Thing of Skunk Glen* starter adventure: full text in Lore (read-aloud boxes, sidebars, ⚠ spoiler marks) · 4 Challenges (Cursed Bonfire, Enchanted Villagers, Animated Effigy, The Heap-Thing) · 2 Journeys (Ceremony Preparations chores, Skunk Glen with 6 vignettes) | `core-narrator.json` → `challenges`, `journeys`, `supLore` |
| 227 | Adventure Ideas (44, in 4 groups) | `core-narrator.json` → `supLore` |
| 228–229 | Mountain / Crossroads series maps — blank worksheets, not added | — |
| 230–240 | The Oracle — the app already has these tables from the Oracle supplement; **not yet compared entry by entry** with this printing | `oracle.json` |
| 241 | Challenge-by-Rating index — not added (each Challenge already shows its rating) | — |

## Hearts of Ravensdale (setting book)

| Pages | What the app uses | Build file |
|---|---|---|
| 18–139 | **Uploaded 2026-12-23, being added** — introduction, the Dales, people, creatures, Dalish life, Bands & Brotherhoods, valley-by-valley guide, Making a Dalish Hero (8 Dalish tropes pp. 110–117, theme kits pp. 118–125), General Stores, cooking & recipes, crafting | (pending) |
| 140–243 | 59 theme kits (with Special Improvements) · 12 Companions · 2 Quintessences (Budding / Great Thaumaturge) · *One More Step* · 8 Lore chapters (Crafting Designs, Oldways Magic, Past the Bounds, Of Spirit & Stars, Winds of Change, Secrets of the Dales, Making an Uncanny Hero, The Unseen Magic) | `ravensdale-kits.json`, `ravensdale-lore.json` |
| 244–307 (ch. II The Dales) | 55 Challenges · 8 Add-ons · Speaking Beasts template · 7 Journeys | `ravensdale-challenges.json` |

| 310–419 | **Uploaded 2026-12-23, being added** — *Wake of the Oldways* campaign: 7 adventures (A Shadow in the Barley, An Important Letter, A Fox in the Dales, The Green Maiden, The Painted Beast, The Barleytown Fair, The Lost Hermitage) with their Challenges (Waken Sentry, Sorrowbalm, Mireling, Azeria, Ashenepitaph, The Green Maiden, The Painted Beast, …), campaign aftermath, Revelations Oracle, Lore Revelations, Hearts of Ravensdale Premade Profile Oracle, Challenge by Rating | (pending) |

**Not uploaded yet:** pp. 1–17 and pp. 308–309.

## Supplements (separate books)

| Book | What the app uses | Build file |
|---|---|---|
| **Action Grimoire** | Full action catalog: 19 sections, 101 entries + Common Consequences, General Considerations | `action-grimoire.json` → `actionGrimoire` |
| **The Oracle** (solo & co-op) | Question, Conflict, Premade Profile, Profile Builder, Challenge Action, Consequences, Revelations tables | `oracle.json` → `oracle` |
| **Character Pack** | 20 ready-made Heroes | `premades.json` → `premades` |
| **Beaver Kin** (faction for Hearts of Ravensdale) | 4 theme kits · faction lore · 5 Challenges | `beaver-kin.json` |

**Not uploaded yet:** Winter Creature Pack · any 5E crossover document · any other supplement.

## Not from a book

App-only helpers (no rules content): the Run-a-game guide, the "Play with me" coach, the guided tour script, the
Welcome screen and the per-tab help text. They describe the rules above in plain words.
