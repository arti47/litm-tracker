# Sources — what the app takes from which book

Every piece of rules or setting content in the app, with the book, the pages and the build file it lives in.
All books are **© Son of Oak Game Studio**. They were transcribed from the owner's own copies. Buyer names and
order numbers printed on the PDFs are **never** copied into the app (checked by grep on every upload).

**Keep this file current.** On every new upload, add a row here in the same commit (see CLAUDE.md).

## Already scanned — do not ask for these again

The full text of every page below is saved, page by page, in the owner's **private** archive: a claude.ai Artifact titled
**"Mist book archive"** (searchable; `core1` / `core2` / `ravensdale` / `beaver-kin` / `twilight-deck` / `peddlers-cart` / `winter-pack` / `halloween-pack` / `5e-crossover` as `.txt` and `.json`; it also holds the
finished book pack `mist-books.json`). A new session finds it with
the Artifact tool (`list`, then `read` with `path`). **This repo is public, so book text must not be committed here** beyond
what the app already ships; ask the owner first.

| Book | Pages saved | Not in the scans |
|---|---|---|
| Core Book Vol. I | 7–236 | 1–6, 70, 71, 142, 143, 174, 196, 197, 226, 230 |
| Core Book Vol. II | 6–256 | 14–16, 43, 63, 79, 101–103, 175 (in the app from a screenshot), 230–237 |
| Hearts of Ravensdale | 1–419 (1–17 = opening pages, unnumbered) | 22, 23, 31, 308, 309, 376 |
| Beaver Kin | all | — |
| The Peddler's Cart | 5–61 (complete, `peddlers-cart`) | — |
| Winter Creature Pack | 1, 3, 5, 6, 7 (`winter-pack`) | — (2 and 4 are pictures only) |
| Halloween Creature Pack | 1–7 (`halloween-pack`) | — (6 is a picture only) |
| 5e Crossover Tool | 3–24 (`5e-crossover`) | — (1–2 are cover pages) |
| The Twilight Deck | all 40 cards (`twilight-deck`, page = card number) | — (art not saved) |
| Action Grimoire, The Oracle, Character Pack | complete in the app (see *Supplements*) | — |

21 pages (comic and list pages) use a font that can't be read directly; their text was read from the page picture and may have small errors.
`_build/extract/` holds the tools: `extract_all.py <pdf folder>` then `merge.py` (needs `pip install pymupdf`); `prof.py` turns Challenge
pages into data.

**Checked 2026-12-23 against the Vol. I PDF:** every tag, Quest, question and effect text of the app's 113 theme kits, 100 Special Improvements,
18 Quintessences, 20 themebooks and 6 Fellowship kits in the app was found word for word in the book. **Gaps found and
filled in the private pack:** 7 of the book's 120 themebook kits (*Forged in War*, *Mastermind General*, and five Prodigious Ability kits) and 32 Ways of Magic kits.
Three kits had one tag split in two (*Skirmisher*, *Dockmaster*, *Archfiend of Bedlam*): fixed.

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

**In the private book pack** (`mist-books.json`, added 2026-12-24): full text pp. 54–236 (without the comic, themebooks and trope pages), the 7 theme kits the public data lacks, 32 Ways of Magic kits, the General Store list.

## Legend in the Mist — Core Book, Vol. II (The Narrator)

| Pages | What the app uses | Build file |
|---|---|---|
| 8–100 | **In the private book pack** — Narrator chapters: game loop, scenes, Challenges, Consequences, rewards & treasures, difficulty, adventure & series design (The Mountain, The Crossroads), making your own Magic | `mist-books.json` (private) |
| 104–111 | **In the private book pack** — how Challenges, Journeys and roles work | `mist-books.json` |
| 112–193 (ch. V Challenges) | 72 ready-made Challenges · 15 Journeys | `core-challenges.json` → `challenges`, `journeys` |
| 175 (screenshot) | Noble Banquet's 7 vignettes | `core-challenges.json` |
| 194–207 | 3 Undertakings (Crafting, Provisioning, Ritual) · 5 vignette sets (Chance Encounters, Environmental Conditions, Mishaps, Locks & Traps, Poignant Moments) · 6 Challenge Add-ons | `core-challenges.json` |
| 208–225 | *The Heap-Thing of Skunk Glen* starter adventure: full text in Lore (read-aloud boxes, sidebars, ⚠ spoiler marks) · 4 Challenges (Cursed Bonfire, Enchanted Villagers, Animated Effigy, The Heap-Thing) · 2 Journeys (Ceremony Preparations chores, Skunk Glen with 6 vignettes) | `core-narrator.json` → `challenges`, `journeys`, `supLore` |
| 227 | Adventure Ideas (44, in 4 groups) | `core-narrator.json` → `supLore` |
| 228–229 | Mountain / Crossroads series maps — blank worksheets, not added | — |
| 238–255 | The Oracle — the app already has these tables from the Oracle supplement; compared row by row on 2026-12-24, see `RULES-CHECK.md` | `oracle.json` |
| 256 | Challenge-by-Rating index — not added (each Challenge already shows its rating) | — |

## Hearts of Ravensdale (setting book)

| Pages | What the app uses | Build file |
|---|---|---|
| 18–139 | **In the private book pack** — introduction, the Dales, people, creatures, Dalish life, Bands & Brotherhoods, valley-by-valley guide, Making a Dalish Hero (24 Dalish tropes pp. 110–117, 48 theme kits pp. 118–125, 12 valley People kits pp. 77–100), General Stores, cooking & recipes, crafting | `mist-books.json` (private) |
| 140–243 | 59 theme kits (with Special Improvements) · 12 Companions · 2 Quintessences (Budding / Great Thaumaturge) · *One More Step* · 8 Lore chapters (Crafting Designs, Oldways Magic, Past the Bounds, Of Spirit & Stars, Winds of Change, Secrets of the Dales, Making an Uncanny Hero, The Unseen Magic) | `ravensdale-kits.json`, `ravensdale-lore.json` |
| 244–307 (ch. II The Dales) | 55 Challenges · 8 Add-ons · Speaking Beasts template · 7 Journeys | `ravensdale-challenges.json` |

| 310–419 | **In the private book pack** — *Wake of the Oldways* campaign: 7 adventures (A Shadow in the Barley, An Important Letter, A Fox in the Dales, The Green Maiden, The Painted Beast, The Barleytown Fair, The Lost Hermitage) with their Challenges (Waken Sentry, Sorrowbalm, Mireling, Azeria, Ashenepitaph, The Green Maiden, The Painted Beast, …), campaign aftermath, Revelations Oracle, Lore Revelations, Hearts of Ravensdale Premade Profile Oracle, Challenge by Rating | `mist-books.json` (private) |



## Supplements (separate books)

| Book | What the app uses | Build file |
|---|---|---|
| **Action Grimoire** | Full action catalog: 19 sections, 101 entries + Common Consequences, General Considerations | `action-grimoire.json` → `actionGrimoire` |
| **The Oracle** (solo & co-op) | Question, Conflict, Premade Profile, Profile Builder, Challenge Action, Consequences, Revelations tables | `oracle.json` → `oracle` |
| **Character Pack** | 20 ready-made Heroes | `premades.json` → `premades` |
| **Beaver Kin** (faction for Hearts of Ravensdale) | 4 theme kits · faction lore · 5 Challenges | `beaver-kin.json` |

**Winter Creature Pack** — received 2026-12-24, **in the private book pack**: 5 Challenges (Ice Crossing p. 3, Mylings and Wintershade p. 5, The Gift of Painted Boulders p. 6,
Visit of the Merry Magician p. 7), typed from page photos (obvious misprints corrected) + the introduction. Complete: pages 2 and 4 are only pictures. The typed text
(`winter.py`) is in the private archive zip, not in this public repo.

**The Twilight Deck** (received 2026-12-23, saved in the archive; *Harvest Hag* is in the private pack, now in its full Halloween Creature Pack version) compared with the books: only *Harvest Hag* (card 11) is a new
Challenge. The Limits match the books except **Hexia** (book p. 292: harm 4, banish 4, dark ritual 4; card: 4, 3, 5); the ratings match except **Shrine** and
**Waken Sentry** (book ✤✤, card ✤✤✤). About 15 cards reword some Consequences. The app keeps the book versions.

**The Peddler's Cart** — complete, pp. 5–61 (8 weeks), received 2026-12-24, **in the private book pack** (tropes, kits, Challenges, Journeys, recipes, full text).

**5e Crossover Tool** — received 2026-12-24, **in the private book pack**: 37 theme kits (12 classes pp. 7–15, 8 … Spellcasting Themes, 7 races p. 16,
6 abilities p. 18, 4 backgrounds p. 19) + full text of pp. 3–24 in Lore (rotes, tag alternatives, Ki & Spellcasting as Ways of Magic, 3 sample Heroes).
The book gives a spell list no title tag and **three** spells (p. 4); the kits carry `pick:3` + `note` so the wizard does that.

**Halloween Creature Pack (2025)** — received 2026-12-24, **in the private book pack**: 5 Challenges (Black Cat p. 3, Corn Maze and Haunting Lantern p. 4, Witch Trial
p. 5, Harvest Hag p. 7; obvious misprints corrected) + the introduction (p. 2).

**Nothing left to upload:** the owner confirmed on 2026-12-24 that these are all their books.

## Not from a book

App-only helpers (no rules content): the Run-a-game guide, the "Play with me" coach, the guided tour script, the
Welcome screen and the per-tab help text. They describe the rules above in plain words.
