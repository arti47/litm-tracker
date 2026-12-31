# Legend in the Mist — Hero Tracker

A single-file HTML5 **player companion app** for the *Legend in the Mist* RPG (Son of Oak
Game Studio), built as a Progressive Web App for iPhone/iPad and Android. It replaces the
paper Hero Card + Theme Cards + Tracking Cards with a touch-friendly sheet and a
rule-correct **2d6 + Power** dice roller.

> Unofficial fan tool. Rules © Son of Oak Game Studio. All rules content in this app is
> derived **solely from the Legend in the Mist Core Rulebook** (sourced via the project's
> NotebookLM notebook `Legend In The Mist: Core Rulebook`, id `ee1b1502-78a0-4b9e-9e26-a0662816ec0b`).

> ### 🗣️ Owner working preferences (standing)
> - **Report progress only as percentages** (5%, 10% … 100%) — don't narrate each step; a brief result at 100%.
> - **Always push to `main`** (also mirror to the session branch). Keep replies short and technical.
> - **Always keep the app faithful to the Core Rulebook** — UI changes must never alter rule mechanics.

> ### 📚 Sources
> Every book, page range and what the app took from it is listed in **`docs/SOURCES.md`**. Add a row there with every new upload.
> **Never ask the owner to re-upload a listed page**: the full text is in their private Artifact **"Mist book archive"**. This repo is public — don't commit book text
> to it without asking. PDF → text/Challenge tools: `_build/extract/`.

> ### ⚖️ Rules check
> App vs Core Book Vol. I, item by item with pages: **`docs/RULES-CHECK.md`** (2026-12-24: all mismatches fixed in v94–v95 and the 8 missing rules added in v95). The Oracle tables vs Vol. II pp. 242–255 are in the same file (O1–O7, all fixed in v97). Vol. II's Narrator rules: N1–N15, all fixed or added in v98.

> ### 📌 Standing rule: keep this file current
> **Every time an update is made to the app, this `CLAUDE.md` MUST be updated in the same
> change** — before the work is considered done. This includes new/changed features, the
> "Implemented Features" list, the Roadmap (move done items out, re-prioritise), the
> "Current state" stats (line count, `CACHE_VERSION`, localStorage keys), and the state model.
> Treat a code change without a matching `CLAUDE.md` update as incomplete.

---

## Project Overview

**Purpose**: Give a *player* (not the Narrator) everything they touch at the table — their
Hero, the Fellowship, live conditions, and dice — in one offline app that does the Power
math for them.

**Target devices**: iPhone, iPad, Android (Safari/Chrome → Add to Home Screen).

**Status**: **v1 shipped.** Full Hero/Theme/Fellowship sheet, status + story-tag tracking,
and a rule-faithful roller (Power counting, burn, Might, statuses, outcome tiers, Rule of
Minimum One, Push-your-luck hint). Character *creation aids* (tropes/theme kits/themebooks)
and *Narrator-side* content (Challenges, bestiary) are intentionally **not** in v1 — see Roadmap.

---

## Architecture

### Current state (verify before quoting — figures drift)

Last verified: **2026-12-24** (private book pack) (Hearts of Ravensdale pp.140–243: kits, magic, lore; Core Book pp.194–207: Undertakings, travel vignettes, Add-ons; ready-made Journeys; Hearts of Ravensdale + Core Book Challenges; play-bots 1.7.0 UI pass; UX-bots pass; Phase 2 + polish + Phase 5 play loop + Phase 3 Special
Improvements + Phase 4 development automation + Phase 6 scene board & camp/sojourn + Phase 7
searchable reference + the Oracle + the Character-Pack ready-made Heroes + Solo Play in-app guide + the UI refresh + Story mode + the play-bots port + the playtest rules pass). Re-run to refresh:

```bash
wc -lc character-tracker.html              # size + line count
grep CACHE_VERSION sw.js                    # service-worker cache version (bump on deploy)
grep -o "litm-[a-z0-9-]*" character-tracker.html | sort -u   # localStorage keys
```

As of last verification:
- **`character-tracker.html`**: ~7353 lines / ~2023 KB (includes the embedded Cinzel font + SVG icon sprite + UI-refresh CSS/JS, the embedded Phase-2 dataset +
  Quintessence list + Might table + Core-Book Action-Grimoire examples + the Gerrin tutorial +
  the Action Grimoire supplement catalog + the Oracle tables + the Character-Pack ready-made
  Heroes + the inline per-tab How-to-use help + the solo play-loop bridges + the interactive
  Profile Builder + the first-run Welcome onboarding + the Run-a-game guide + the "Play with me"
  coach, ~1142 KB of it `LITM_DATA`, incl. the 151 ready-made Challenges, 32 Journeys / vignette sets, 59 Hearts of Ravensdale theme kits and ~250 KB of its rules & lore chapters).
- **`sw.js` `CACHE_VERSION`**: `litm-v120` (bump on every deploy; `inject.py` copies the number into `APP_VERSION`)
- **SW strategy**: HTML/navigations **network-first** (fresh deploy on next online load),
  static assets cache-first. Mirrors the TOR2E Tracker SW pattern.
- **localStorage keys (11)**:
  - `litm-roster-v1` — array of all heroes (written through `putLS`: if storage is full, the tap recording is dropped first) (each hero is the full state object)
  - `litm-active-v1` — id of the currently open hero
  - `litm-rolls-v1` — last 400 dice rolls (`hid` = the Hero who rolled)
  - `litm-theme` — `'light'` / `'dark'` / unset = auto (`prefers-color-scheme`)
  - `litm-solo` — `'1'` when Solo Play Mode is on (reveals the 🔮 Oracle tab); app-level, not per-hero
  - `litm-seen` — `'1'` once the first-run **Welcome** overlay has been dismissed; app-level, not per-hero
  - `litm-ui` — Display settings JSON `{size:'s'|'m'|'l'|'xl', motion:'auto'|'reduce', haptics:bool}`; app-level
  - `litm-lore` — where you stopped reading in Lore `{src,title,y}`; app-level
  - `litm-taps` — *Record my taps* `{on, log:[{t,k,x,id?,h}]}`, last 500; absent until switched on
  - `litm-making` — the Hero being made in the wizard `{draft,path,stepIdx}`; removed when finished or thrown away
  - `litm-resume` — where you were (see below), with the time; older than 12 hours: only your typed words count
  - (`litm-hero` appears only as the default export filename stem, not a storage key)
  - **sessionStorage** `litm-splashed` — `'1'` once the launch splash has shown this browser session (UI only)
  - `litm-resume` (localStorage since v120) — `{hero, t, tab, act, intent, mods, burn, camp, spend, out, draft, wc, ns, nd}`: where you were (open camp, a roll outcome still being
    spent, the tab) so a reload in the same browser tab puts you back (`saveResume`/`restoreResume`); UI only

### Stack
- **Pure HTML5 + CSS + vanilla JS** — no frameworks, no runtime dependencies.
- **Single file at runtime**: `character-tracker.html`, mirrored verbatim to `index.html`.
  Still works offline from `file://` with zero config.
- **Storage**: `localStorage`; the optional private book pack uses IndexedDB (`litm-books`). No network calls at runtime.
- **A small build step now assembles the file** (Phase 2 added a large rules dataset). The
  shipped HTML is still one self-contained file — see **Build process** below.

### Build process (since Phase 2)
The creation-wizard data is too large to hand-edit inline, so the HTML is assembled from
three sources in `_build/` and injected:
- `_build/base.html` — the hand-written app shell (everything except the Phase-2 block).
- `_build/litm-data.json` — the rules dataset (themebooks, theme kits, special improvements,
  tropes, fellowship kits, relationship tags, general store), **parsed from the Core Book**.
- `_build/quintessences.json` — the **Quintessence** list (name + verbatim effect + a one-line
  `mechanical` note), sourced from the Core Book via NotebookLM (not the PDF parser).
  `inject.py` merges it into `LITM_DATA.quintessences`, so `parse_litm.py` can't clobber it.
- `_build/general-store.json` — the **General Store** backpack suggestions (17 categories, ~217
  items): an *expanded curated suggestions aid* (not a verbatim rules table — players can type
  their own). `inject.py` merges it into `LITM_DATA.generalStore`, replacing `parse_litm.py`'s
  smaller hardcoded list.
- `_build/specials-override.json` — authoritative **Special Improvements** for the five theme
  types whose 5th entry the parser drops (Personality, Influence, Destiny, Companion,
  Possessions). `inject.py` merges these over `LITM_DATA.specials`, so all 20 types have 5.
- `_build/might-table.json` — the **per-Might example-action table** (Climb/Archery/… at
  Origin/Adventure/Greatness), from the Core Book via NotebookLM. Merged into
  `LITM_DATA.mightTable`; rendered in the Reference tab's Might section (`renderMightRef`).
- `_build/grimoire.json` — the Core Book's **Action Grimoire** worked examples (verbatim
  cost+effect spends per scenario, action & reaction). Merged into `LITM_DATA.grimoire`;
  rendered in the Reference tab's Action-Grimoire section grouped by scenario (`renderGrimoireRef`).
- `_build/tutorial.json` — the Core Book's **Gerrin deer-stalker tutorial** (11 steps,
  title + verbatim text). Merged into `LITM_DATA.tutorial`; shown in the paginated tutorial
  overlay (`openTutorial`/`renderTutorial`, `#tutorialOverlay`).
- `_build/action-grimoire.json` — the **Action Grimoire supplement** catalog (a *separate book*
  from the Core Rulebook): sections of action entries, each with action examples, explanation,
  Power helps/hinders, Success effects, Extra Feats, Consequences, Might. Merged into
  `LITM_DATA.actionGrimoire`; shown in the searchable Action-Grimoire browser
  (`openAG`/`renderAG`, `#agOverlay`) and loadable into the roller (Phase B, `useAGAction`).
  **Complete** — 19 leaf action sections (101 entries) + 2 prose sections.
- `_build/oracle.json` — **The Oracle** (solo/co-op play) supplement: the Question (interpretive
  d66 + d66 sub-columns + yes/no bands), Conflict (7 columns), Premade Profile (areas +
  creatures/persons/places + vignettes), Profile Builder steps, Challenge Action (11 Roles),
  Consequences (d66), and Revelations (d66 × 3 acts) tables. Merged into `LITM_DATA.oracle`;
  rendered on the 🔮 Oracle tab (`renderOracle`/`drawOracle`).
- `_build/premades.json` — the **Character Pack** supplement (a *separate book*): **20 ready-made
  Heroes**, each with a tagline, flavor quote, tier (`dalesfolk`/`powerful`), 4 fully-built themes
  (type, title, 2 base power tags, weakness, 3 advancement power tags, quest, description, Special
  Improvement), a backpack, and example actions. Parsed from the pack markdown by
  `_build/parse_premades.py`. Merged into `LITM_DATA.premades`; consumed by the wizard's
  **📦 Ready-made Hero** path (`renderPremade`/`commitPremade` in `wizard.js`).
- `_build/beaver-kin.json` — the **Beaver Kin** supplement (*a new faction for Hearts of Ravensdale*, a separate book, transcribed
  from the owner's copy — no buyer details): **4 theme kits** (Skill or Trade *Beaver Kin Woodworker*, Devotion *Protect the Colony*,
  Personality *Industrious Beaver Kin*, Magic *Sanctuary Construction*), each with its own **Special Improvement**; the faction
  **lore** (intro, motifs, sections, Narrator-secret note); **5 ready-made Challenges** (Leaky Beaver Dam Site, Beaver Kin Defender,
  Crafty Werefox, Adventurous Little Kit, Indulgent Guests: rating, roles, Limits, tags & statuses, mighty aspect, secrets,
  threats → consequences). `inject.py` appends the kits to `LITM_DATA.themekits[type]` (`src:'Beaver Kin'`, `special`) and adds
  `LITM_DATA.factions`, `.challenges`, `.challengeNotes`. More supplements: add the file name to the `for sup in [...]` list.
- `_build/core-challenges.json` — the **Core Book Vol. II (The Narrator), ch. V Challenges** (pp. 112–193, transcribed from the
  owner's copy — no buyer details; pp.194–207 added from a second upload): **72 ready-made Challenges + 6 Challenge Add-ons** (Adapted,
  Ethereal, Desperate +✤✤, Fiery/Frozen/Thunderous, Mounted, Mysterious; threats may have only a `desc`) (same schema as Beaver Kin plus `page`, `area` (Homestead & Village,
  Outskirts & Fields, On the Trail, In the Wilds, Open Water, Forsaken Places, Town & City, The Castle, On the Battlefield, Blighted
  Badlands, Vaults of Darkness), `specials[]` ("Name: text" Special Features), immune Limits `{max:0, immune:true}` shown as "–", and
  Mighty aspects prefixed "Greatness:" where the book uses the crown icon) and **15 Journeys** (`journeys`: Landscape/Occasion, tags,
  general Consequences, Vignettes — injected into `LITM_DATA.journeys`) **+ 3 Undertakings** (Crafting, Provisioning, Ritual)
  **+ 5 vignette sets** (`kind:'Vignettes'`: Chance Encounters, Environmental Conditions, Mishaps, Locks & Traps, Poignant Moments). Listed first in the `for sup in [...]` loop.
  *Noble Banquet's p.175 vignettes were added from a later screenshot (7 vignettes).* The starter adventure *The Heap-Thing
  of Skunk Glen* (p.208+) is not included — the upload stops at p.210, before its Challenge profiles.
- `_build/core-narrator.json` — **Core Book Vol. II pp.208–227**: *The Heap-Thing of Skunk Glen* starter adventure — **4 Challenges** (The Cursed
  Bonfire, Enchanted Villagers incl. *The Last of Them* threats, Animated Effigy, The Heap-Thing; area "The Heap-Thing of Skunk Glen"), **2 Journeys** (Ceremony
  Preparations — the 5 chores as a vignette set; Skunk Glen Landscape + 6 vignettes + Others in the Procession), and `lore` (src "Core Book Vol. II") with the
  full adventure text (`read:1` read-aloud boxes, `warn:1` ⚠ spoiler headings, `note:1` pointers to where the profiles live, sidebars as `aside`) and
  **Adventure Ideas** (p.227, 44 ideas). A chapter's `secret` may be a string (custom Narrator warning).
- `_build/ravensdale-challenges.json` — **Hearts of Ravensdale ch. II Challenges — the Dales** (pp. 244–307, transcribed from the
  owner's copy — no buyer details): **55 Challenges + 8 Add-ons** (`addon:true`, shown "+✤ Add-on": Charms, Cold-Hearted,
  Hearthwitch, Herbalist, Invoker of Spells, Miasmic, Reclusive, Uncanny Awareness) **+ 1 template** (Speaking Beasts, `rating:0`),
  with `secrets[]` ("Label: text"), and **7 Journeys** (injected). Areas: Dalish Village, Across the Dale, Paths & Crossroads,
  Dalish Hills & Woodlands, Ruins of Gwyrdolin, Wetland & Lake, Remote Outland, Aldenweald, Craggen Highlands. Its `challengeNote`
  (Secrets + Add-ons) shows only on its own Challenges (`challengeNotes` are now `{src,text}`).
- `_build/ravensdale-kits.json` — **Hearts of Ravensdale theme kits** (pp.146–163, 216–220, 230–232, 241–243): **59 kits** — 28 Oldways/Dalish
  (Magic: Artful Stitching … Curse Eating, Crowling; People *Hexia-Blooded*; Trait *Incredible Hammerstroke*), 23 Uncanny Hero kits (Craggen
  Highlander, Stormhelm, Cold-Hearted, Twilight Emissary, Fallen Leaf, Wanehunger), 6 Craggen Folk Magic kits, 3 **Thaumaturgical Arts**
  (`art:true`; Angling, Shepherd, Veiling — the 9 constellation powers as power tags) — each with its Special Improvement and `page`; plus
  **12 Companions** (story themes, 2 power + 1 weakness → `LITM_DATA.companions`, shown in Lore, not the wizard). Parsed from the PDF's
  block layout (`kits.py`: type label → name, power, weakness, quest, Special Improvement blocks).
- `_build/ravensdale-lore.json` — **Hearts of Ravensdale pp.140–243 as Lore chapters** (`LITM_DATA.supLore[{src,chapters[{title,from,to,secret,
  items[{h,t}|{p}|{aside,p}]}]}]`): Crafting Designs; Oldways Magic & Other Spells; Past the Bounds; Of Spirit & Stars; Winds of Change;
  Secrets of the Dales (these four `secret:true`, the book's "Heroes, read no further!"); Making an Uncanny Hero (+ Companions); The Unseen
  Magic (Folk Magic & Thaumaturgy). Printed text from the PDF text layer (headings by font size); the 67 slanted handwritten sidebars were
  transcribed by hand (`aside`). Also **2 Quintessences** (Budding Thaumaturge, Great Thaumaturge — merged into `LITM_DATA.quintessences`
  with `src`) and `supSpecials` (**One More Step**, for a budding Thaumaturge's Art theme: `match:'^art of'`).
- `_build/fonts/cinzel-sub.woff2` — **Cinzel** display font (OFL, `_build/fonts/OFL-Cinzel.txt`), Latin subset,
  wght 600–700 (~21 KB). `inject.py` base64-embeds it at the `__CINZEL_WOFF2_B64__` marker in `base.html`'s
  `@font-face` (headings/titles only; body stays system sans). Offline-safe.
- `_build/icons.json` + `_build/icons/*.svg` — the **inline SVG icon set** (vendored **Lucide** subset, ISC,
  `_build/icons/LICENSE-lucide.txt`, plus hand-drawn `orb`/`antler` and rulebook-colour `dot-*`). `icons.json`
  maps emoji → icon name; `inject.py` builds a `<symbol>` sprite at `<!--__ICON_SPRITE__-->` and emits
  `const ICON_MAP` at `/*__ICON_MAP__*/`. Add an icon: drop the Lucide SVG in `_build/icons/`, map it in `icons.json`.
- `_build/wizard.js` — the self-contained creation-wizard module (injects its own CSS/DOM,
  hooks the "New Hero" buttons).
- `_build/parse_litm.py` — regenerates `litm-data.json` from the Core Book raw text (the
  NotebookLM `source_get_content` dump of *Legend In The Mist - Core Book.pdf*).
- `_build/parse_premades.py` — regenerates `premades.json` from the Character Pack markdown
  (`python3 _build/parse_premades.py <character_pack.md> _build/premades.json`).
- `_build/inject.py` — **idempotent**: `base.html` + `litm-data.json` + `quintessences.json` +
  `specials-override.json` + `general-store.json` + `might-table.json` + `grimoire.json` +
  `tutorial.json` + `action-grimoire.json` + `oracle.json` + `premades.json` + `wizard.js` →
  `character-tracker.html` **and** `index.html` (mirrors automatically).

```bash
python3 _build/inject.py     # rebuild character-tracker.html + index.html from sources
# (only if re-extracting data:)  python3 _build/parse_litm.py <corebook.txt> _build/litm-data.json
```

**Editing rules:** change the app shell in `_build/base.html`, the wizard in
`_build/wizard.js`, or the data in `_build/litm-data.json`, then run `inject.py`. Do **not**
hand-edit the injected Phase-2 block inside `character-tracker.html` — it will be overwritten.
(Small shell-only tweaks may still be made directly in the HTML, but keep `base.html` in sync.)

### Why single-file (same rationale as the TOR2E Tracker)
- Works offline from the iOS Files app / `file://` — no server needed.
- "Add to Home Screen" with zero config.
- One file to AirDrop / back up / sync via iCloud.

### ⚠️ Canonical file & mirror rule
`character-tracker.html` is the **canonical** file. After **every** edit, mirror it to
`index.html` (they must be byte-identical):

```bash
cp character-tracker.html index.html
```

The PWA `start_url` is `./index.html`; the dev/preview entry is also `index.html`.

### File layout (within `character-tracker.html`)
1. `<head>` — viewport, PWA meta, inline SVG app icon (data-URI), `manifest.json` link.
2. `<style>` — CSS variables for light/dark; rulebook tag palette (power=yellow,
   weakness=orange, status=green); teal/mist "rustic fantasy" theme.
3. `<header>` — sticky crest (hero switcher) + title + undo/redo + ❓ + ☰. Bottom nav (`#nav`):
   **Story** (`journal`, the default/main screen) · **Scene** (`track`) · **Hero** (`hero`) · **Lore** (`ref`) · **Oracle** (`oracle`, solo only).
4. `<section.panel>` — `panel-track` (Play, the default), `panel-hero` (sheet incl. Fellowship +
   relationships), `panel-journal`, `panel-ref`, `panel-oracle`, plus `panel-roll` (the ACT flow, opened by ACT/🎲,
   not in the nav) and the now-empty `panel-fellowship` (help text only; `showTab('fellowship')` → Hero + scroll).
5. Overlays — Menu sheet, Roster sheet, Tutorial sheet, hidden import `<input type=file>`, toast.
6. `<script>` — state model, render functions, roller, persistence, theme; then the injected
   **Phase-2 block** (`LITM_DATA` + the creation-wizard IIFE, which appends its own overlay
   DOM and CSS at runtime); then SW register.

### Supporting files
- `index.html` — byte-identical mirror of the canonical file (auto-written by `inject.py`).
- `manifest.json` — PWA manifest (`theme_color` `#2e5d52`, icons).
- `sw.js` — service worker (`CACHE_VERSION`).
- `icon.svg` + `icon-192.png` + `icon-512.png` — app icon (misty stag antlers + "LITM").
- `apple-touch-icon.png` (180, full-bleed — iOS ignores SVG touch icons) + `icon-maskable-192/512.png`
  (art scaled into the 80% safe zone) — referenced by `<link rel=apple-touch-icon>` / `manifest.json`, precached in `sw.js`.
- `_build/fonts/`, `_build/icons/`, `_build/icons.json` — UI-refresh assets (see Build process).
- `.claude/launch.json` — local preview server config (`python3 -m http.server`).
- `_build/` — build sources (see **Build process**): `base.html`, `wizard.js`,
  `litm-data.json`, `quintessences.json`, `specials-override.json`, `general-store.json`,
  `might-table.json`, `grimoire.json`, `tutorial.json`, `action-grimoire.json`, `oracle.json`,
  `premades.json`, `parse_litm.py`, `parse_premades.py`, `inject.py`.

### Data constants in `<script>`
- `THEME_TYPES` — all **20 theme types** grouped by Might:
  - **Origin**: Circumstance, Devotion, Past, People, Personality, Skill or Trade, Trait
  - **Adventure**: Duty, Influence, Knowledge, Prodigious Ability, Relic, Uncanny Being
  - **Greatness**: Destiny, Dominion, Mastery, Monstrosity
  - **Any Might**: Companion, Magic, Possessions
- `MIGHT_OF` — maps each type → `origin|adventure|greatness|any` for the Might badge.
- `LITM_DATA` (injected) — the Phase-2 rules dataset consumed by the wizard:
  - `themebooks` — 20 types × {concept, powerQ[], weakQ[], questIdeas[]}
  - `themekits` — 20 types × ~6 kits × {name, power[], weak[], quest, src?, special?}  (**113 Core kits + 59 Hearts of Ravensdale + 4 Beaver Kin**; `page?`, `art?`)
  - `factions` — supplement factions {id, name, src, secret, intro, motifs[], aside, sections[{h,p[]}]} (Beaver Kin)
  - `challenges` — ready-made Challenges {name, rating, roles, src, page?, area?, desc, notes[], limits[{name,max,then?,immune?}], tags[],
    statuses[], mighty[], specials[]?, secrets[], threats[{name,desc,cons[]}]} (**82 Core Book + 64 Hearts of Ravensdale + 5 Beaver Kin**), `addon?` (rating = number of ✤ it adds); `challengeNotes[{src,text}]`
  - `journeys` — **32** (25 Core Book incl. 5 vignette sets + 7 Hearts of Ravensdale) {name, kind (Landscape/Occasion/Undertaking/Vignettes),
    src, page, area, desc, notes?[], tags[], general[], vignettes[{name,desc,cons[]}]}; used by the Journey montage (`jrReadyHTML`)
  - `supLore` — supplement rules & lore chapters (Hearts of Ravensdale, see Build process); `companions` — 12 Companion story themes;
    `supSpecials` — supplement Special Improvements not tied to one kit (One More Step)
  - `specials` — 20 types × Special Improvements {name, desc}, **5 per type (complete)**. The
    PDF parser dropped the 5th for five types (Personality, Influence, Destiny, Companion,
    Possessions); those five are now supplied authoritatively by `_build/specials-override.json`
    (sourced via NotebookLM) and merged over the parsed data in `inject.py`.
  - `tropes` — 28 × {name, themes[3], fourth[3], backpack[]}
  - `fellowshipKits` — 6 × {name, power[], weak[], quest}
  - `relationship` — relationship-tag examples grouped in 4 categories
  - `generalStore` (merged from `_build/general-store.json`) — backpack item suggestions grouped
    in **17 categories** (~217 items); an expanded curated aid (players can type their own)
  - `quintessences` (merged from `_build/quintessences.json`) — **18** × {name, effect,
    mechanical}. Consumed by the Moment-of-Fulfillment picker (`litmQuintessences()`) and the
    searchable Reference tab; `hasQuintessence(name)` substring-matches the hero's free-text
    Quintessences field to drive roller encodings (currently **Beyond Luck**).
  - `oracle` (merged from `_build/oracle.json`) — **The Oracle** solo/co-op play tables (Question
    yes/no + interpretive d66, Conflict, Premade Profile, Profile Builder, Challenge Action,
    Consequences, Revelations). Consumed by the 🔮 Oracle tab (`litmOracle()`), rendered by
    `renderOracle`/`drawOracle`; the tab is gated by **Solo Play Mode** (`litm-solo`).
  - `premades` (merged from `_build/premades.json`) — **20** ready-made Heroes from the Character
    Pack, each {name, tagline, quote, tier(`dalesfolk`/`powerful`), themes[4]{type,title,power[2],
    weak,advance[3],quest,desc,special{name,desc}}, backpack[], examples[]}. Consumed by the
    wizard's **📦 Ready-made Hero** path (`renderPremade`/`commitPremade`).

### State model (one hero)
```
{ id, playerName, heroName, promise(0–5), fulfillments, quintessences, notes,
  backpack:[{text,type:'story'|'hindering',scratched}],
  themes:[{type,title,power:[{text,scratched}],weak:[{text}],quest,improve,abandon,milestone,
           special(free-text notes),specials:[{name,desc}],
           nascent?(Improve marks left that give a power tag, 2→0),grow?(power tags owed),owedImp?(improvements owed),might?(own Might, overrides the type's)}] ×4 (variable),
  fellowship:{…same shape as a theme…},
  relationships:[{name,tag,scratched}],
  statuses:[{name,boxes:[6×bool],limit:1–6,owner:'me'|'foe',target,polar?(name of its opposite),hurt?(1 = it hit you, shown red),deep?(1 = past the Limit, and you chose how it changed your Hero for good)}],   // limit defaults 5 (Hero)/4 (foe); legacy/unset → 5; owner defaults 'me'
  progress:[{name,goal,cur,max,boxes}],   // Limit 1–6 (older saves keep up to 10); boxes stack like a status, cur = highest marked; complete at cur≥max
  scene:[{text,type,scratched}],
  sceneBoard:{step:-1|0|1|2, stakes, threats},
  threats:[{id,text,from,cons[]}], foes:[{id,name,src,tags:[{id,text,type}],might[]}],   // open Threats; tracked Challenges (their statuses stay in `statuses`, target = name)
  storyThemes:[{id,name,used?,tags:[{id,text,type}]}], act(1–3), fronts:[{id,name,goal,max(3–6),cur,tiers:[{t,c}],notes}], grace:{tier,notes[]}, way:null|{name,rules,price,ptier,supply,scost,cap},
  sacOwe:null|{…Sacrifice whose price is unpaid}, hits:[{id,name,tier,cut,before,opp,after,seen}] (statuses that just hit you, until the next action); also: statuses[].grows, .lim, .kept, .ack (tier at which you read the "Limit reached" card); threats[].front; scene.carry; turn entries: owe, dg (that try was about a danger); oracle entries: dgr (a danger that happened, no dice); journey.vignettes[].failed; scene.askExp; turn entries: quick, magic, used[], ask[], weakHit, left (Power not spent yet); Consequence rolls: picks[] (what each choice did, so it can be undone), cqSkip; conseq entries: cq (id of its roll), off (1 = your Hero avoided it completely, so it is not offered as a known fact); note entries: end (closes its scene), ans + thr (how a danger ended), fin (the last line of the story)
  journey:{dest, max(1–6, older up to 10), cur, time, ready?:{name,src}, vignettes:[{text,done,ref?,from?:{name,src}}]},   // Journey montage (Phase 6); ready = loaded ready-made Journey/set, ref+from = the book vignette
  oracleLog:[{id,t,kind,result,note}],   // Oracle results + journal notes (solo/co-op), cap 400
  story:{chapters:[{id,title,t,scenes:[{id,title,stakes,t,entries:[
    {id,t,kind:'turn'|'oracle'|'note'|'conseq'|'milestone'|'camp', text(editable prose),
     intent?,reaction?,tier?,big?,dice?,power?,total?,tags?,effects?,crit?, okind?,result?,seal?,sealText?, icon?, items?}]}]}]} }
```

---

## Implemented Features

All of the following are **rule-grounded** in the Core Rulebook.

### Hero Creation Wizard (Phase 2) ✅
Opened by any **New Hero** button (menu + roster). Self-contained module in `_build/wizard.js`,
data in `LITM_DATA`. Full-screen stepper with progress bar, Back/Next, light/dark aware.
- **Path chooser** — three rulebook methods:
  - **⚡ Quickest** — pick one of **28 Tropes** (each = 3 themes + a suggested 4th). The wizard
    then walks all 4 themes; each shows its **Theme Kit** (type + kit selectors) with the kit's
    **power-tag** (choose 2) and **weakness-tag** (choose 1) options as tap-chips, plus an
    editable title and Quest (kit default). Trope's backpack suggestions feed the store step.
  - **📖 Detailed** — per theme, pick a type and answer its **Themebook**: the concept blurb,
    the lettered **Power Tag Questions** and **Weakness Tag Questions**, and **Quest Ideas**,
    with inputs to turn answers into the title/power/weakness tags + Quest. The type is chosen
    via a **visible themebook picker** — all **20** types shown as tap-chips grouped by Might
    (Origin/Adventure/Greatness/Any), the selected one highlighted (`themebookChipsHTML` in
    `wizard.js`). *(Replaced the easy-to-miss "Theme type" dropdown, which made it look like only
    the default Skill-or-Trade themebook existed.)* The themebook also surfaces its **Theme kits**
    (the ~6 kits for that type from `LITM_DATA.themekits`): a **kit selector** whose chosen kit
    shows its power/weakness tags as **tap-chips** that drop straight into your power/weakness
    inputs (`toggleDetailTag` fills an empty input first, else appends; re-tapping removes),
    **sets the theme title to the kit name** (when empty, or when it still holds the previous
    kit's name — a title you typed yourself is preserved), and prefills the Quest if empty — so
    you get ready-made tags *and* the themebook prompts together. (Switching the themebook type
    clears the selected kit; this mirrors the Quickest path, where the kit name is the title.)
  - **✍️ Simplest** — name + blank sheet (the original v1 behavior).
  - **📦 Ready-made** — pick one of **20 pre-built Heroes** from the **Character Pack** supplement
    (`LITM_DATA.premades`). The picker is **grouped by tier** — *Dalesfolk Heroes* (14 ordinary
    rustic starters) and *Uncanny & Powerful Beings* (6 high-power options: a Thaumaturge,
    revenant, fiendhunter, spriggan, Twilight emissary, and a dragon). Tap a Hero to see a full
    **preview** (flavor quote, all 4 themes with their power/weakness tags · Might, Quest, Special
    Improvement, and advancement tags; backpack; example actions), then **Create Hero ✓**.
    `commitPremade` builds a full-fidelity Hero: 4 themes (title + 2 base power tags + weakness +
    quest + Special Improvement on `theme.specials`), backpack items as story tags, each theme's
    description + advancement tags saved to its notes (`theme.special`), and the tagline + quote +
    example actions saved to the Hero's Notes. Bypasses the name/store/fellowship steps (single
    `premade` step); the Hero name defaults to the character's name and is editable on the sheet.
    Added no new localStorage key. (`renderPremade`/`commitPremade`/`mightLabel` in `wizard.js`.)
- **General Store** step — pick one starting **backpack** story tag from trope suggestions +
  6 curated categories (armor/weapons/shields/gear/valuables), or type your own.
- **Fellowship** step — choose one of **6 Fellowship kits** (or skip). Picking a kit opens a
  **builder**: the kit's ~9 power tags and 4 weakness tags as **tap-chips** (choose which you
  want — power toggles, weakness single-select), plus an editable **title** (defaults to the kit
  name) and **Quest** (defaults to the kit's). `commit` uses the chosen tags (falling back to the
  kit's first 3 power + first weakness only if none were picked) — *(previously it auto-took
  `power.slice(0,3)`/`weak[0]` with no way to choose)*. Also build a **per-fellow relationship
  table** (a row per fellow Hero: name + tag; suggestion chips from the rulebook's 4 categories
  fill the last row).
- **Origin-only nudge** — warns when a chosen theme type is Adventure/Greatness Might, since a
  typical rustic-fantasy start is mostly Origin.
- On finish, builds a full hero (normalising kit strings → sheet tag objects), adds it to the
  roster, opens the Hero tab.

> **Data quality:** the 112→**113** theme kits are parsed from the PDF. The power/weakness
> split is recovered by line-group (power and weakness are separate visual boxes, so a tag
> never wraps across the boundary), and quests are detected as the trailing prose/quoted-saying
> line. After the Phase-2 polish pass no known artifact remains: the last one (Relic → *Heirloom
> Longsword*, merged weakness/quest) was corrected from a photo of Core Book p.115 (2026-12-23; also re-applied in `inject.py`, so a
> re-parse can't bring it back). Themebooks (Detailed path) are clean. To tweak parsing, edit
> `_build/parse_litm.py` and re-run `inject.py`.

## Sheet & Play Features (v1)

### Hero Card
- Player name, Hero name (drives the header title).
- **Promise** track (5 circles). Hint explains Moments of Fulfillment.
- **Moments of Fulfillment** counter (+/−).
- **Quintessences** free-text (permanent rule-breaking qualities).
- **Backpack** story tags — start with one; flip helpful 🟡 / hindering 🟠; scratch ✓
  (single-use removal); add/remove.
- **Notes** free-text.

### Theme Cards (4 by default; add/remove supported for evolution/replacement)
- **Theme type** dropdown (all 20, grouped) with live **Might badge** (Origin/Adventure/Greatness/Any).
- **Title** (the theme's main power tag).
- **Power tags** — add/remove, scratch/recover (✓).
- **Weakness tags** — add/remove (orange; reminder that invoking them marks Improve).
- **Quest** text.
- **Improve / Abandon / Milestone** tracks (3 pips each), per the development rules. Filling a
  track (3rd mark) **auto-opens the matching development flow** (see Theme Development below); a
  **Resolve** button also appears under any track sitting at 3.
- **Special Improvements (Phase 3)** — a real **picker** (not free text): a 🔖 modal lists the
  improvements for the theme's type (from `LITM_DATA.specials`; **5 per type, all 20 complete**),
  each with its rulebook
  benefit; tap to add/remove (each once per theme). Chosen ones show as removable cards on the
  card; eligibility hint ("gain one when the Improve track fills"). A separate **Notes**
  free-text box preserves the old `special` field. Works the same on the Fellowship card.

### Theme Development automation (Phase 4) ✅
A single development overlay (`#devOverlay`, `openDev`/`renderDev`/`endDev`) auto-opens when a
theme fills a track, and resets the track on completion:
- **Improve (3 → improvement, p.187)** — the track resets and you choose one: a new **power tag**, **add or remove a
  weakness tag**, a **Special Improvement** (picker), **reset Abandon & Milestones**, or **mark Promise** (or reset only).
- **Milestone (3 → evolve)** — light **transformation editor** (revise title / type+Might /
  Quest; tags & Special Improvements carry over) → **marks Promise**.
- **Abandon (3 → replace, p.192–193)** — the theme is replaced by a **nascent** theme with only a new **title tag** (input;
  keeps its id so roller refs stay valid) → **marks Promise once, plus once for every** power tag beyond 3, weakness beyond 1
  and Special Improvement (automatic, listed — no longer an optional checklist).
- **Promise → Moment of Fulfillment** — reaching **5** Promise (via a development flow *or*
  manually tapping the pips) opens the **MoF prompt** (`openMoF`/`renderMoF`): increments
  Fulfillments, resets Promise carrying over the overflow, and offers the **six choices** of p.193 (`MOF_CHOICES`: Gain a
  Quintessence · Journey's End · Be Reforged · Shake the Foundations of Magic · Speak Words Eternal · Unearth Lost Truths —
  non-Quintessence choices are recorded in Notes + the story); **Gain a Quintessence** runs a **guided Quintessence
  picker** (Phase 3 ✅) — a scrollable list of the **18** Core-Book Quintessences (name +
  verbatim effect from `LITM_DATA.quintessences`); tap to choose (already-owned ones show
  "✓ have" and are disabled), plus a custom/notes box. Claiming appends "Name — effect" (and
  any note) to the Hero's Quintessences field. **Beyond Luck** is **encoded in the roller**:
  when the hero has it (`hasQuintessence`), double ones no longer auto-miss and the outcome
  shows a "✨ Beyond Luck" note.
- Helpers: `markPromise`, `tradeableParts`, `typeOptionsHTML`, `refreshSheet`. Uses only
  existing state fields (promise/fulfillments/quintessences + per-theme tracks) — no new keys.

### Fellowship
- A full shared theme card (type, title, single-use power tags, weakness, quest, tracks,
  special improvements).
- **Fellowship relationships** — name + single-use relationship tag per fellow Hero, scratchable.

### Tracking
- **Statuses** — named, with a **6-box tier track**. Tap to set/clear tier (clearing a box
  also clears boxes to its right). Highlights the current tier. A per-status **Limit selector
  (1–6)** sets when the target is taken out — a Hero defaults to **5** (overcome at 5,
  killed/transformed at 6); lower it for a Challenge/foe. The Limit box is dash-outlined; the
  warning fires at `tier ≥ limit` ("taken out", or "overcome"/"killed or transformed" at the
  Hero defaults). `statusLimit(st)` falls back to 5 for legacy/unset/out-of-range values.
- **Status owner — 🧍 Me vs 👹 Foe** (2026-06-09) — each status carries an **owner** (`'me'`/`'foe'`)
  and an optional **target**. A per-card **Me/Foe segmented toggle** flips ownership (switching to
  Foe defaults the Limit to **4** and reveals a **target** field). `renderStatuses` renders your
  statuses under a *🧍 Your statuses* header, then **foe statuses grouped by target** (a *👹 Bandits*
  header, a *👹 Wolf* header, …; `statusCard` builds each, target uses `oninput`-update +
  `onchange`-regroup to keep focus while typing). Two add buttons: **＋ Add status** (me, `addStatus`)
  and **👹 Add foe status** (`addFoeStatus`). `giveStatusTier(name,tier,owner,target)` matches on
  name **+ owner + (foe) target**, so your `wounded`, a foe's `wounded`, and two different foes'
  `wounded` stay distinct and stack independently. On the **Roll tab**, foe statuses appear marked
  **👹 name (target)** with a dashed chip (`.modchip.foe`) and a tooltip — like all statuses they
  **only count when tapped** (nothing auto-adds), pooling into the single highest helpful/highest
  hindering per the rules (a *hobbled* foe taps in as +tier to your attack). The **Spend panel**
  gains a **👹 Foe status** effect (name + tier + which-foe) that creates/stacks a tracked foe
  status via `giveStatusTier(...,'foe',target)`; Grimoire ATTACK/WEAKEN/DISRUPT/INFLUENCE/SET BACK
  keywords now seed this foe form (`AG_FX`→`type:'foe'`). No new localStorage key.
- **Progress & Limits (gap #4)** — a 🎯 card of named **progress tracks** toward a **Limit**
  (a project's *making-progress*, a chase's *catch/outrun*, *unlock*, *breakthrough*). Each has
  a box track (Limit 1–6 via selector), tap a box to mark / clear it, an optional "when filled" goal
  note, and a **✓ reached its Limit** flag at `cur ≥ max`. The roller's **▲ Advance** spend fills
  these. `renderProgress`/`addProgress`/`advanceProgress`; state `progress:[{name,goal,cur,max}]`.
- **Scene story tags** — environment/temporary tags; flip helpful/hindering; remove.
- **Scene board (Phase 6)** — a 🎬 card with the game-loop selector (Establish → Action →
  Consequences), a **stakes** field, and a **challenges/threats** note. Persisted per hero in
  `sceneBoard`. Includes the **Camp / Sojourn…** entry point.

### Camping & Sojourn (Phase 6) ✅
A guided overlay (`#campOverlay`, `openCamp`/`renderCamp`) that actually restores the sheet,
opened from the Scene card or the ☰ menu. Single scrolling sheet:
- **1 · Expire story tags** — checklist of scene tags (checked = expire); removes the chosen ones.
- **2 · Establish the place** — add a haven story tag to the scene.
- **1 · Expire** also lists **foes' statuses** (pre-checked, `#camp_foes`/`camp_expfoe`) — they expire at the start of a
  camp when they no longer make sense (Glossary p.240).
- **3 · Activities** — **2**; a **3rd** may be chosen *at the expense of Consequences* (p.180; toggle "Take a 3rd activity
  (accept Consequences)", logged). Activities past the limit are refused (`campFull`, buttons disabled).
  **Rest** (p.180) — a picker (`campRest` → `campCtx.restPick`, `restCandidates`, `campRestConfirm`): scratched **theme power
  tags/titles** that would naturally recover (pre-checked); each **own status** has a select **Expires** (default) /
  **Partly recovers (−1 tier)** / **Persists**; hindering backpack story tags can be ticked to expire. Scratched **story**
  tags are not offered (a scratched story tag is removed, p.154). Fellowship parts are *not* restored here.
  **Reflect** (marks Improve on a chosen theme). **Camp Action** (p.180, `campAction`/`campActHalf`/`campActRoll`): what you
  do + a **Power** stepper; **Spend ⌈P/2⌉ without rolling** (needs 1+ Power, no Consequences) opens the real Spend panel
  inside the camp sheet (`#campSpend`; `#spendBox` is moved in and back by `spendBoxHome`), or **🎲 Roll it** — pauses the
  camp (`_campPaused`), opens the ACT flow with the action as intent; the Story's next prompt then offers
  **🏕️ Back to camp** (`openCamp` resumes the same `campCtx`).
- **4 · Recover one Fellowship part** (Fellowship quality time — **one choice per camp**, `campCtx.fel`
  locks the step once used, `campFelDone`): un-scratch a chosen Fellowship power tag (or its scratched
  title) *or* renew a scratched relationship tag *or* **create / update a relationship tag** with a
  fellow Hero (pick an existing fellow or "＋ New fellow Hero…", write/rephrase the tag — `campSetRel`). **Reflect** filling Improve (3) opens the Improve
  development flow directly (`openDev`).
- A running "This camp" log; each action applies to the sheet immediately (`renderAll`).

### Journey montage (Phase 6) ✅
A guided overlay (`#journeyOverlay`, `openJourney`/`renderJourney`/`closeJourney`), opened from
the Scene card (**🧭 Journey montage…**) and the ☰ menu. Set a **destination** and a
**legs-to-arrival** box track (Limit 2–10, tap to set), a **⏳ time-passes** counter (the journey
clock), and a list of **Vignette Challenges** — each row has a **🎲** (closes the overlay and jumps
to the Roll tab for a Quick action) and a **✓** that clears the vignette and advances one leg
(strikes it through). Reaching the leg Limit shows **✓ Arrived at <dest>**. Persisted per hero in
`journey`; a **Reset journey** button clears it.

**Ready-made Journeys (2026-12-18, data only — no rule changes):** a **📖 Ready-made Journey** box at the top of the sheet
(`jrReadyHTML`/`jrReadyWire`, `litmJourneys`, transient `_jrOpen`) lists the 22 book Journeys grouped *source — area*. **Load** sets
`journey.ready` and the destination (switching asks first and restarts vignettes/legs/clock). The loaded card shows source/page, text,
the book's "1–6 steps, one Vignette per step" line, **🎲 Steps (d6)** (sets legs; the legs picker now allows 1), **＋ Scene tags**
(adds its story tags, skipping status-like ones), **🎲 Draw a vignette** (random unused) or tap a vignette chip, Tags, and General
Consequences. A vignette added from the book keeps `ref`; its row gets a *what can happen* fold with the description and consequences
(＋ status buttons / ✍ Write it via `chConsHTML`; writing closes the sheet and the Story offers *Back to the journey*).
**Vignette sets** (`kind:'Vignettes'`: the Core Book's General Travel Vignettes, Locks & Traps, Poignant Moments) load *on top of*
the current Journey — no reset, destination kept, no Steps/Tags buttons — so you can mix a trap or a storm into any road; each
added vignette remembers its own source (`from`), so its consequences still show after you load another set.

### Solo play-loop bridges (seamless flow) ✅
Cross-screen handoffs that close the solo loop without manual tab-hopping (all gated behind
**Solo Play Mode** where noted; no new state fields):
- **Roll → Consequence** — on a solo **7–9 / 6−** (action mode) the roll outcome shows a
  **🔮 Roll a Consequence** button that jumps to the Oracle's Consequences tool and pre-rolls
  (`oracleJump('conseq','or_cq')`).
- **Roll → journal** — the outcome shows **📓 Log to journal** (solo) that appends the dice
  result to the Oracle log (`logRollToJournal` → `oracleAdd`; `_lastRoll` holds the summary).
- **Oracle → Act** — the **Question** and **Conflict / Scene** tools carry an **⚔️ Act — go to
  Roll** button (`#or_toroll` → `showTab('roll')`).
- **Consequence → sheet** — the **Consequences** and **Challenge Action** results carry a
  **＋ Add as scene tag** button that pushes the specific line as a hindering scene story tag
  (`oracleApplyScene`, `_orLastApply`).
- **Scene board deep-links** — in solo, tapping **② Action** jumps to the Roll tab and
  **③ Consequences** jumps to the Oracle (the `#loopSeg` handler; passive/marker-only in normal play).

### The Oracle — solo & co-op play (supplement) ✅
A **🔮 Oracle tab** (`#panel-oracle`, `renderOracle`/`drawOracle`), gated behind a **Solo Play
Mode** ☰ menu toggle (`toggleSolo`, `litm-solo` localStorage key) — the tab is hidden in normal
play and revealed when solo mode is on. All seven oracles are interactive (the app rolls the
dice and shows the matching line, with a re-roll), driven by `LITM_DATA.oracle`:
- **Question** — Interpretive (roll d66 → symbol + meaning, plus the same roll's Attitude/Magical
  being/Terrain/Item sub-columns) and **Yes/No** (2d6 + a **± Power stepper** for tags swaying
  the answer; double-1/double-6 = Extreme No/Yes).
- **Conflict / Scene** — roll all 7 columns (Central Challenge, Role, Target, Location, Unfolding,
  Secondary, Story Tags) or re-roll any one; "Roll again" rows auto-reroll (loop-capped).
- **Premade Profile** — roll an area (d66) then a Creature/Person/Place (d6 → name + book page),
  plus a **Vignette** roller.
- **Profile Builder** — an **interactive worksheet** (`renderPB`/`pbAct`/`pbSummary`, transient
  `_or.pb`): Adventure/Greatness theme **steppers** → auto-computed Mighty-aspect count; **aspect
  tap-chips**; a start/middle/end **phase toggle** + **Roll CR** (d6; start=2-take-lower,
  end=2-take-higher, a 6 adds Might and rerolls); CR then auto-computes the **Limit caps**
  (hard CR+1 / medium CR / easy CR−1, each a type dropdown), **tags & status tiers** (= CR), and
  **Consequence tiers** (main = CR, lesser = ⌈CR/2⌉). A **Role** picker + **🎲 Roll a Threat**
  jump to the Challenge Action oracle. A live **📋 Profile** summary with **📓 Log to journal** and
  **👹 Add as foe status**. Each step's verbatim rules text is tucked into a collapsible **ℹ️ How
  this works** (`.pb-help`) so it's no longer a wall of text.
- **Challenge Action** — pick a Role (11) → roll d6 for its Threat/Consequence.
- **Consequences** — roll d66 → category + a d6 specific consequence. *"Roll again twice"* / *"Roll again and also …"*
  are resolved by the app (the book doesn't specify): the extra rolls are made and listed indented (capped), and only real
  results are offered as **＋ Add “…” as scene tag** buttons — an instruction is never pasted in as a tag.
- **Revelations** — pick Act I/II/III → roll d66 for the matching revelation.
Every roll is appended to a per-hero **Oracle log & journal** (`oracleLog`, `renderOracleLog`,
cap 80) with a free-text note box per entry; entries are deletable. Dice helpers `d6`/`d66` +
`d66idx`/`d66g12`/`d66g9` map rolls to the table groups.

### Roll (the headline feature) — rule-correct **2d6 + Power**
- Auto-collects every eligible tag from the sheet (theme titles, power tags, weakness tags,
  fellowship tags, backpack + scene story tags) and all active statuses.
- Tap a tag to count it: helpful (+1) → hindering (−1) → off. Weakness tags toggle as a −1.
- **Burn a tag** 🔥 — one helpful tag gives **+3** instead of +1 (and is flagged to scratch). **Single-use** tags (Fellowship
  power tags, relationship tags, single-use story tags) can't be burned (p.140, p.158, p.165) — no 🔥 is offered.
- **Status math** — only the single highest helpful and single highest hindering status count.
  **Foe statuses** (owner `'foe'`) show marked **👹** and count the same way *only when tapped*
  (helpful when a foe's condition works for your action, hindering when it's against you).
- **Might** segmented control: Extr. Imperiled −6 / Imperiled −3 / Matched / Favored +3 / Extr. Favored +6.
- **⚖️ Might helper (gap #2)** — a collapsible under the Might control: pick the **task's Might**
  (Origin/Adventure/Greatness) and the **Might you bring**, and the app computes the modifier
  (`(you−task)×3`, clamped ±6) and sets the dial. A manually-tapped Might clears the helper.
  When a Grimoire action with a Might note is loaded, the note is surfaced in the 🎬 panel.
- **Situational** ± stepper for any other foe/environment tags the Narrator invokes (incl. a
  group/Challenge's Might acting against you).
- **🤝 Help from other Heroes (Phase 5 — group/help)** — add ally-invoked tags that help or
  hinder your action; each row's value cycles **+1 → −1 → off** (a helping tag can't be burned, p.158) and feeds `computePower`
  (`helpTags` transient array, `renderHelp`/`addHelp`; cleared on hero switch).
- Live **Power** readout; animated dice; outcome banner:
  - **10+** Success (no Consequences) · **7–9** Success & Consequences · **6−** Consequences
  - Double 6 = guaranteed Success; double 1 = guaranteed Consequences (regardless of Power) —
    unless the hero has the **Beyond Luck** Quintessence, which removes the double-ones auto-miss.
  - On success: **Power to spend** with **Rule of Minimum One**; **Push-your-luck** hint on 10+.
  - **Weakness invoked → Improve marked automatically**, once per invoked weakness tag (p.186); a track reaching 3 offers
    the Improve flow from the outcome.
  - **🎲 Push your luck** button on a 10+ action (p.158): accept Consequences for **+1 Power** to spend (`spend._pushed`;
    the turn is flagged `pushed`, so the Story then prompts *Take the Consequence*).
- **Roll history** (last 20).

### Play loop (Phase 5) ✅ — closing the loop the roller opens
- **Action / Reaction toggle** at the top of the Roll tab. Reaction outcome follows the
  reaction rules (p.162): **10+** spend **Power+1** (min **2**) on any Effect · **7–9** spend Power only to lessen (min 1)
  · **6−** take the Consequences as-is. (Header/button/hint/dock button switch with the mode.)
- **Burn actually scratches** — confirming a roll with a burned tag scratches that tag in
  state (power/story tags; theme titles via `_titleScr`; scene tags removed) and notes it in
  the result. The sheet + roller re-render so the tag shows scratched.
- **Interactive Effect-spender** (`#spendBox`) appears after any successful roll (action or
  reaction) with a live **Power budget**. Effects deduct the rulebook costs and **apply to the
  sheet**:
  - **＋ Status** — give yourself a status at a chosen tier (rules-correct stacking: spills to
    the next free box). Cost = tier.
  - **− Status** — reduce one of your statuses by N (shifts marks left). Cost = N.
  - **＋ Backpack** — add a story tag to your backpack (cost 2; **1** as a single-use tag when
    only 1 Power is left — saved with `single:true`, scratched once invoked, can't be burned).
  - **Feat · 1** is disabled until at least 1 Power went on the action's main purpose (`spend._main`, p.154).
  - **Recover** — un-scratch one of your scratched tags. Cost 2.
  - **Reactions — Lessen Consequences (p.162):** 🛡 Avoid incoming status (1/tier) · 🛡 Keep existing status (1/tier) ·
    🛡 Block a new tag (2) · 🛡 Keep a tag (2). A **7–9 reaction** offers **only** these (`openSpend(...,lessenOnly)`); a
    **10+ reaction** offers them plus every Effect, with **minimum 2 Power** (Power+1).
  - A status reduced so all marks fall below 1 is **removed** (`reduceStatusByAmt`, p.168).
  - **Detail · 1**, **Feat · 1**, **Other…** (give a foe a status, etc. — logged, deducts a
    chosen cost). A running "Spent:" log is shown; "Done" closes the panel.
  - **Grimoire-seeded suggestions (gap #3):** when an action is loaded (Phase B), the panel
    parses the action's **Success** text into one-tap effect buttons (`parseSuccessEffects`/
    `AG_FX`/`seedEffect`): each effect keyword maps to the right spend form pre-filled with a
    suggested tag/status name (CREATE/BESTOW→Backpack, ENHANCE→Status, ADVANCE→Progress, RESTORE→Reduce,
    DISRUPT/INFLUENCE/ATTACK/WEAKEN/SET BACK→Other/target, DISCOVER→instant −1). The form shows
    the remaining suggestions as quick-pick chips (`spSuggChips`). The full Success text stays
    available under a "Full Success text" sub-accordion. Extra Feats remain one-tap −1 buttons.
  - Helpers: `giveStatusTier`, `reduceStatusByAmt`, `scratchTagById`/`recoverTagById`/
    `scratchedTags`, `openSpend`/`doSpend`/`renderSpend`/`drawSpForm`. Form inputs persist
    across stepper re-renders (values stored on the form-state object).

### Rules tab — core player rules, collapsible (Phase 7) ✅
The Rules tab (`#panel-ref`, titled **📖 Rules**) holds **core player rules only** — all Action
Grimoire content lives in the 📜 Action Grimoire browser (a launch button + ☰ menu item open it).
Each `.ref-sec` is a **collapsible accordion** (tap the `<h3>` to toggle; `attachRefAccordion`
wires the headers, `filterRef` manages open/collapsed state). Collapsed by default except the
one marked `data-open` (**Getting started**). A **search box** (`filterRef`) expands and shows
only matching sections (matching the heading or any `.ref-row`), with a "no rules match" note.
Sections: **Getting started** (onboarding + tutorial button), **Counting Power**, **Might ·
Favored & Imperiled** (mechanic + the per-Might example table from `LITM_DATA.mightTable` via
`renderMightRef`), **Roll 2d6 + Power**, **Spending Power on Effects** (the Effect costs the
spender enforces — worked examples moved to the Grimoire), **Reactions**, **Statuses**, **Hero
Development**, **Quintessences** (all 18, via `renderQuintRef`), **Camping**, **🔮 Solo Play —
how to use the Oracle** (step-by-step loop: frame scene → ask Oracle → roll → spend Power →
Oracle for consequence → log it → camp; all seven Oracle tools described; journaling guide). `renderRefData`
builds the data-driven sections (`renderQuintRef` + `renderMightRef`) at runtime, then
`attachRefAccordion` + `filterRef`. The Core-Book's verbatim **worked examples** (`LITM_DATA.grimoire`,
grouped by scenario via `grimoireExamplesHTML`) now render **inside the Action Grimoire browser**.
*(5E crossover: in the private book pack since 2026-12-24.)*

### Tutorial — interactive guided tour + Gerrin walkthrough (Phase 7, reworked 2026-06-08) ✅
Opening the tutorial (**📖 Tutorial** ☰ menu item / the Getting-started button) now shows an
**intro** (`openTutorial`→`renderTutorialIntro`) with two choices:
- **▶ Play the guided tour (hands-on)** — the headline. A **coach-mark tour over the live app**
  (`#tourLayer` = a dim backdrop with a spotlight `#tourHole` + a `#tourCard` callout;
  `startTour`/`tourShow`/`tourPlace`/`tourReposition`/`finishTour`, steps in `TOUR_STEPS`). It
  **spins up the Gerrin ready-made Hero** (`heroFromPremade` off `LITM_DATA.premades`, flagged
  `_tour`), switches to him, and walks **15 steps** through a real action loop, switching tabs and
  driving the actual UI: meet his themes/tags → backpack → establish a **scene tag** → invoke
  Gerrin's *Stealthy step* + *Keen senses* on the Roll tab (Power = 2) → **"Your turn — roll!"**
  (the one gated moment; `tourOnRoll`, hooked at the end of `rollDice`, auto-advances after the
  dice settle) → read the outcome tiers → the **Spend panel** → statuses (gives `hidden-2`) →
  stacking & Limits → a **Progress** track → weakness/Improve & reactions → Milestones & Promise →
  wrap-up. Each step's `setup` is **idempotent** (guarded adds) so Back/Next is safe. The model is
  **mostly auto-driven** (the tour performs the taps/adds and explains) with the **roll** handed to
  the player. On **Finish/Quit** it restores the Hero you had open and offers **Keep Gerrin** /
  discard (`finishTour(keep)`); the spotlight passes clicks through (`pointer-events:none`) so the
  real buttons stay tappable. **No new localStorage key.**
- **📖 Read the Core Book walkthrough** — the original paginated reader (`renderTutorial`, data in
  `LITM_DATA.tutorial`): the 11-step Gerrin intro, Back/Next/Finish, "Step N of 11"; Back on step 1
  returns to the intro.

### Action Grimoire browser (supplement) ✅ COMPLETE
A searchable **browser overlay** (`#agOverlay`, `openAG`/`renderAG`/`closeAG`, `litmActionGrimoire()`)
for the standalone **Action Grimoire** supplement (a *separate book* from the Core Rulebook). Data
in `LITM_DATA.actionGrimoire` (from `_build/action-grimoire.json`): **each section is a collapsible
`<details>` accordion** (collapsed by default — the browser opens to a tidy list of section names),
and inside, **each action entry is its own collapsible card**. All prose (section intros, entry **explanations**, **Success** text, and the tutorial) is run
through a shared **`fmtText`** formatter — reflows the PDF's hard-wrapped lines into 1–2-sentence
paragraphs, promotes embedded sub-headings (ALL-CAPS / Title-Case) to styled `.fmt-h` headers,
bolds `Label:` prefixes and the rules keywords (CREATE/ENHANCE/DISRUPT/…), and turns `•` lines
into bullet lists. Opening an entry shows its **explanation** + the
**🎲 Use in a roll** button; everything else (action examples, Power **helps**/**hinders**, **Success**
effects, **Extra Feats**, **Consequences**, **Might**) is tucked behind a nested **More details**
sub-accordion (`.ag-more`, collapsed by default; auto-opened when a search matches inside it). A search
box filters across all entry text and auto-expands matches. Opened from the **📜 Open the Action
Grimoire** button at the top of the Rules tab and the **📜 Action Grimoire** ☰ menu item. The
browser also hosts the Core-Book's **worked examples** (`LITM_DATA.grimoire` via
`grimoireExamplesHTML`, grouped by scenario) as a pinned "Core Rulebook — Worked Examples" block.
Each action card also has a **🎲 Use in a roll** button that loads it into the roller (Phase B).
Prose/reference sections (**Common Consequences**, **General Considerations**) carry an `intro`
+ grouped `lists` (heading + items) instead of action entries, rendered as bulleted lists.
**Complete dataset** — all **19 leaf action sections (101 entries)** ordered by page (Crafting →
Direct/Tactical Attacks → Support/Movement/Defense → Information Gathering → Thievery → Survival
→ Navigating Danger → Recovery & Healing → the four Magic sections → Commerce → Community →
Influence & Intrigue → Fellowship) + the 2 prose sections. No new localStorage key. *(Next:
Phase B — the action→roll bridge.)*

### First-run onboarding & idiot-proofing (for zero-knowledge newcomers) ✅
Makes the app usable by someone who has never read the rules or played a solo RPG:
- **Welcome overlay** (`#welcomeOverlay`, `maybeWelcome`/`welcomeGo`/`welcomeDismiss`) — shown once
  (gated by `litm-seen`). Three starting points — **▶ Guided tour** (`startTour`), **📦 Ready-made
  Hero** (`newHero` → wizard), **✍️ Explore myself** — plus a **"I'm playing solo (no GM)"**
  checkbox that turns on Solo Play (reveals the Oracle) with a plain-language explanation, and a
  one-paragraph "how a turn works" loop.
- **Auto-expand "🎲 How to play"** (`#howtoPlay`) on the first visit only (via `maybeWelcome`).
- **Beginner banner** (`#newbieBanner`, `heroIsUntouched`/`updateNewbieBanner`) — on the Hero tab
  while the hero is still blank: "New here? ▶ Guided tour · 📦 Ready-made Hero"; auto-hides once any
  field/tag/name is filled (re-checked every `renderAll`).
- **Point-of-use ⓘ jargon hints** (`.infodot`, `explain(k)`, `JARGON` dict) on the worst terms —
  Power, Might, Promise, Quintessences, Statuses, Fellowship — tap to toast a one-line plain
  explanation. No new per-hero state (`litm-seen` is app-level).
- **"Play with me" coach** (`#coachBar` + `#coachDot`, `startCoach`/`coachSet`/`coachRenderState`/
  `coachStates`/`coachClose`/`coachResume`, `_coach` state machine) — the answer for "I won't read;
  just play." A fixed bottom bar that is a **persistent companion beside your real game — it never
  steps aside.** On "Let's play" it **sets a game up for you** (`coachSetup` — spins up Gerrin only if
  the hero is untouched, turns on Solo, frames a starter Thornwood scene; all non-destructive), walks
  hero → scene, then drops into a **`hub` state that loops the play cycle forever**: your turn → *Ask
  the Oracle* or *Take an action* (roll-gated via `coachOnRoll`, hooked at the end of `rollDice`) →
  **outcome-aware `resolve`** (win/mixed/lose branch tells you the exact next tap) → **▶ Next turn**
  back to the hub, indefinitely. Endings are an **opt-in `Wrap up` menu** (end scene / session-via-Camp
  / story-via-Quest→MoF) that always returns to the hub — it does **not** terminate the coaching. Two
  anti-stranding guarantees: gated steps always offer **Skip**, and closing the bar (✕) leaves a
  floating **❓ What do I do now?** button (`#coachDot`) that re-opens the coach **straight back into
  the live loop** (`coachResume` → `hub`, not the intro). Highlights the control to tap (`.coach-spot`).
  Launched from the Welcome overlay's primary button, ☰ menu, and the beginner banner. No new
  localStorage key.
- **Run-a-game guide** (`#playGuideOverlay`, `openPlayGuide`/`closePlayGuide`) — a single plain,
  sequential walkthrough of the whole arc a newcomer was missing: **▶ Starting** (hero → solo →
  frame a scene → ask the Oracle), **🔁 Sustaining** (the action loop + the "end every journal note
  with a new question" momentum trick), and **⏹️ Ending well** at three scopes (end a scene / end a
  session via Camp / end a story via Quest→Milestone→Moment of Fulfillment). Opened from the Welcome
  overlay, the ☰ menu, and the beginner banner. `.guide-phase`/`.guide-list`/`.guide-tip` CSS; no new
  state.

### Inline "How to use" help (per-tab) ✅
Each play tab carries a collapsible **native `<details class="howto">`** help block at the top of
the panel (zero JS, no new localStorage key, collapsed by default): **Hero** (two — a **🎲 How to
play** game-loop overview + a **❓ How to use this tab**), **Fellowship**, **Tracking**, **Roll**,
and **Oracle**. Each lists step-by-step bullets grouped under `.howto-body h4` sub-headings. Styling
in the `.howto` CSS block (near `.ref-sec`); markup hand-written in `_build/base.html`. The 📖 Rules
tab keeps the deep reference (searchable accordions); these are the quick per-screen primers.

### UI refresh — rulebook-faithful look (2026-10-01) — *styling only, no content changes*
Driven by a UX/UI audit; delivered in phases. Direction: **rulebook-faithful** (parchment, card-like themes,
ink-line icons), auto light/dark.
- **Phase 1 ✅ — tokens, font, icons, a11y.** Design tokens on `:root` (`--r-*` radius, `--sp-*` spacing,
  `--font-display`/`--font-body`, `--focus`, `--mixed*`, `--burn`, `--spot`, `--m-*` Might-badge colours with
  dark variants — replaces hard-coded `#fff5e0`/`#e8821e`/`#ffd76a`). **Cinzel** display font for headings,
  header title, outcome + Power numerals. **Emoji → SVG icons** at runtime: `iconize`/`iconizeText`/
  `startIconizer` (TreeWalker + `MutationObserver`) swap any `ICON_MAP` emoji in rendered text for
  `<svg class="ico"><use href="#i-…">`; inputs/textarea/select/option/`[data-noicon]` are skipped and the
  underlying text/data is untouched. `:focus-visible` outlines, `prefers-reduced-motion` kill-switch,
  ≥44px **hit-area halos** (`::after{inset:-8px}`) on pips/status boxes/tag buttons/infodots without
  changing the visual grid, small-text floor raised. `applyTheme` now also syncs `meta[name=theme-color]`.
- **Phase 2 ✅ — layout & navigation.** **Bottom tab bar** (`#nav.bottomnav`, moved out of `<header>`; SVG icon +
  label per tab, pill highlight, `--nav-h` reserves space; toast/update banner/coach bar/coach dot sit above it).
  **Header**: gradient (stays dark teal in dark mode), antler emblem (`#i-antler`), 2-line-clamped title, grouped
  undo/redo pill, save-dot tucked under the title, new **❓ help button** (`#helpBtn`). **Per-tab help sheet**
  (`#helpOverlay`, `openHelp`/`closeHelp`/`panelHowtos`): the panels' inline `details.howto` blocks are hidden
  and their content is cloned into a bottom sheet (❓ hidden on tabs without help). `showTab` now sets
  `body[data-tab]` and calls `uiTabChanged`. **Collapsible theme cards** (`themeSummary`/`themeIsOpen`,
  transient `_themeOpen` by theme id; first theme open by default so the tour's target is expanded): summary
  row = chevron, title, type · tag counts, Might badge, mini I/A/M track dots. Theme cards get a **Might-coloured
  top band** (`.mt-origin|adventure|greatness|any`); title input gets its own full row; **Remove theme** is a
  subdued red text button. **Sticky roll dock** (`#rollDock`, `dockRoll`, `startRollDock` IntersectionObserver
  on `#rollBtn`; live Power via `#dockPow` from `computePower`) and a **floating 🎲 button** (`#rollFab`) on
  Hero/Fellowship/Tracking that hides on scroll-down / input focus (`startFabAutoHide`) and during the coach.
- **Phase 3 ✅ — play visuals.** **SVG pip dice** (`PIPS`/`dieSVG`/`setDie`; `#die1/#die2` hold an SVG face,
  `data-v` = value, blank "?" before first roll) with a 3D **tumble** keyframe; **double 6** gets a gold glow
  (`.crit-win`), auto-miss **double 1** a red shake (`.crit-lose`). **Outcome banner** gains a tier icon (trophy /
  scale / triangle-alert; shield for a reaction success) and a slide-in. **Power** numeral pulses on change and
  turns green/red (`.pos`/`.neg`, also on the dock). Roll button has a pressable 3D edge. **Might** is one
  **colour-graded bar** (`.might-bar`, red → neutral → green; each button = big number + same name text).
  **Status boxes** deepen in green by tier (`data-t`), the Limit box carries a red marker. **Promise** pips are
  **stars** that fill gold (`--promise`). Burning tag's flame flickers. **Roll history** rows show mini pip dice +
  a win/mixed/lose colour edge (tier derived from the stored `big` text — no new stored field).
- **Phase 4 ✅ — atmosphere & motion.** Light **parchment**: cream `--card-bg` (`#fffcf5`), an SVG-noise paper
  texture (`--paper-noise`) + top mist radial tint on `body` (dark keeps tint only), a faint treeline silhouette on
  the header's bottom edge, card sheen + soft drop shadow, **corner ornaments** on non-theme cards, a fading rule
  after each card `h2`, stamped hatch on scratched tags. **Illustrated empty states** (`emptyHTML(icon,text)` —
  same text, dashed-ring icon above) for roll history, statuses, progress, journey vignettes, Oracle log.
  **Sheets** fade/slide up with a grab handle; **swipe down to close** (`startSheetSwipe` — dispatches a backdrop
  click on the overlay, so only overlays that already close on backdrop tap close, via their own handler);
  centred dialogs ≥600px. Menu icons sit in tiles; toast slides with a shadow; buttons/chips press-scale; panels
  fade in on tab switch. Wizard headings use the display font. Untyped `<input>`s (e.g. Oracle question) now get the
  standard field styling.

- **Audit R1 ✅ —** **Roll chips grouped by source** (`availableTags` now tags each entry with `grp`/`gl`/`gm`/`gi`:
  one group per theme (Might-coloured edge), Fellowship, Backpack, Scene, Statuses; header shows "N invoked") and
  **kind-tinted outlines** before selection (`.k-power|k-weak|k-story|k-storyh|k-status`). **Generated hero crest**
  (`heroCrestSVG`/`heroMight`/`heroInitials`/`CREST_COL`): initials on an SVG shield tinted by the dominant theme Might,
  shown in the Hero Card heading (`#heroCrest`) and roster rows — derived, no new state. **Progress tracks** render as
  one connected bar with a ⚑ goal box (`.prog-card`, `.done` ring). Fellowship card h3s match theme cards. Camp step
  headings are accent pills; all accordions use a rotating CSS chevron. **Night-ink dark mode**: light-on-dark paper
  noise + a seeded SVG **starfield** (`body.dark::before`, masked fade). **≥900px tablet grid**: Hero (Hero Card |
  Backpack, themes 2-up), Tracking & Fellowship 2-up, Roll = tag builder left / sticky Power+dice + history right
  (`.rl-build`/`.rl-dice`/`.rl-hist`), dock hidden; sheets 560px.

- **Audit R2 ✅ —** Roll dock also hides while `#outcomeBox`/`#spendBox` are in view (`_dockVis`). **Oracle picker** =
  2-col icon **tile grid** (`.or-tile`, 4-up ≥640px). **Oracle journal**: per-kind icon + time, multi-part results
  (`' | '`-joined) shown as labelled rows (`.orl-parts`) — same text. **Journey trail** (`journeyTrailSVG`): legs as
  waypoints on a winding SVG path (done segment solid, destination ⚑, bobbing location pin), tap/Enter a waypoint
  sets the leg. **Celebration burst** (`celebrate(el)`: gold dot/star particles + haptic, skipped under reduced
  motion) on double 6, Moment of Fulfillment, a progress track reaching its Limit, and journey arrival. **Spend
  panel** effects are icon tiles (`.sp-tiles`, 3-col). Foe status cards tinted. Wizard header uses the header
  gradient + display font.

- **Audit R3 ✅ —** Toast/update banner on a fixed dark-teal (dark-mode contrast fix); banner wider, hides FAB/dock
  (`body.has-upd`). **Keyboard-aware chrome** (`startKeyboardChrome`, touch only): `body.kb` hides bottom nav/FAB/dock/
  coach dot while a text field is focused. **Phone landscape** (≤500px tall): icon-only nav, 1-line title, tighter header.
  **Action Grimoire** open-section heading is sticky in the sheet. **Clamped card hints** (`clampHints`/`startHintClamp`,
  session-only `_hintOpen`): card `p.hint` ≥130 chars clamp to 2 lines with a more/less toggle — same text.
  **Print / PDF sheet** (☰ → `printSheet()`; `@media print`): Hero + Fellowship on paper, all themes expanded 2-up,
  chrome/buttons/hints hidden, tag colours kept (`print-color-adjust: exact`), placeholders blank. Thin themed
  scrollbars, teal selection/caret, Cinzel stepper numerals, Promise ⓘ no longer wraps.

- **Audit R4 ✅ —** **Dark-mode contrast**: primary fills use `--btn` (`#2c6b5e` in dark, ≥4.5:1 with white) for `.btn`,
  selected seg/tiles, FAB, coach dot/bar, guide phases; dark `--power` pill retuned. **Theme identity**: roman-numeral
  seal (`.ts-num`, Might-tinted) in each summary + faint **theme-type watermark** icon (`THEME_ICON`: 20 types → Lucide
  icons) on every theme card; **Expand all / Collapse all** bar (`.themes-bar`) above the themes. **Hero glance strip**
  (`#heroGlance`, `updateGlance` — called from `renderAll` and `save`): Promise stars · Fulfillments · active own
  statuses · scratched tags, plus jump chips (Hero/Backpack/Themes/Notes); sticky under the header (`--hdr-h` from
  `syncHeaderH`), blurred backdrop. **Relationships**: fellow's name as a display-font heading line above the tag.
  **Haptics** (`startHaptics`): 6ms tick on chips/pips/boxes/tiles/tabs (Android). **Launch splash** (`#splash`,
  `endSplash`): emblem + title over a mist gradient, ~1s fade, once per session (`sessionStorage litm-splashed`),
  skipped under reduced motion.

- **Audit R5 ✅ —** **Wizard**: display-font titles (wizard CSS `Georgia` → `var(--font-display)`); Ready-made cards show
  a generated crest (`heroCrestSVG` from the premade's name/themes) + tier badge (`.wz-tier`, the group label); preview
  gets a crest header and a gold-ruled pull-quote (`.wz-quote`); Trope cards show theme types with `THEME_ICON` icons
  (`.wz-tt`); selected-card glow + press scale. **Collapsed theme summary** adds the Quest as an italic 1-line
  (`.ts-quest`); title clamps to 2 lines, meta single-line, compact watermark. **Oracle**: results fade in with a
  blur-to-sharp "mist clears" (`.or-reveal`); **Yes/No** gets a stamped seal (`.yn-seal.yn-0…4`, text = the band
  answer's lead phrase) and tier colour (`setRes(html, cls)`), Extreme Yes triggers `celebrate`. Gold accent on
  Quintessences + Fulfillments. **Tablet**: Oracle = tools | sticky scrollable journal (≥1000px); Rules capped at 880px.

- **Audit R6 ✅ —** Coach dot / FAB / dock hide while any sheet, the wizard or the tour is open (`body:has(...)`).
  **☰ menu grouped** under Heroes · Play · Learn · Data & sharing · Settings (`.menu-grp`; same items/labels; Delete last,
  red). **Coach bar**: glowing **lantern guide** avatar (`#i-lantern`, custom) + speech-bubble text, slide-in on each state
  (`coachSet` adds `.bump`); dark ghost-button contrast fixed. **Scene art headers** (inline SVG, theme-aware): Camp =
  tent + flickering campfire + rising embers; Journey = ridgelines, drifting mist, dotted road to a waving flag. Camp
  inline field rows keep the button compact. **Status box pop** on tap (`_popKey`). **Rules section icons**
  (`attachRefAccordion` keyword map). Header title is a **hero-switcher** (opens roster). **Swipe a tag row left**
  (>64px) to toggle scratch (`startTagSwipe`; buttons unchanged, delete stays button-only). `▶` mapped to the play icon.

- **Audit R7 ✅ —** axe-core (WCAG 2 A/AA) pass on all tabs, light+dark: track pips get `aria-label`/`aria-pressed`;
  theme-type/status-Limit/progress-Limit selects get `aria-label`; scratch/delete tag buttons named; dice `role=img`;
  hidden roll dock is `inert`; dark "Expand all" contrast fixed. *Only remaining axe item: `meta-viewport`
  (`user-scalable=no`) — kept by owner decision.* **Theme reorder**: Move up / Move down buttons in each expanded
  theme (`.theme-move`, glow on the moved card). **Tag drag-reorder**: grip (`.tag-grip`, pointer events) on theme
  power/weakness and Backpack rows — lists expose `_arr`/`_re`, `startTagDrag` splices the array on drop (undoable);
  grip hidden for single rows and non-reorderable lists. New empty tag rows slide in (`_freshIds`); scratching a tag
  throws embers (`emberAt`). **Display settings** sheet (☰ → Settings → Display settings, `#uiOverlay`,
  `openUISettings`/`renderUISettings`/`setUIPref`/`applyUIPrefs`, key `litm-ui`): text size S/M/L/XL (`body.style.zoom`
  .93/1/1.1/1.2), theme Auto/Light/Dark (uses `litm-theme`), motion Follow device/Reduce (`body.rm` kill-switch; also
  honoured by `celebrate`/`emberAt`/splash), haptics On/Off (`body.no-hap`; `navigator.vibrate` wrapped).

- **Cross-link & rules pass ✅ (2026-10-07)** — wired the missing sheet ↔ roller ↔ camp links:
  **relationship tags** now appear on the Roll tab (group *Relationships*, lazy `id` migration in `availableTags`);
  **Fellowship power tags and relationship tags are single-use** — invoking one as helpful scratches it on roll
  (`single:true` → `_single` → `scratchTagById`, noted "Single-use — scratched"); a burned **Fellowship title** now
  actually scratches (`S.fellowship._titleScr`, excluded from the roller, recoverable). **Weakness invoked** → the
  outcome offers one-tap **⚑ Mark Improve — <theme>** per invoking theme (`_weakThs`, `data-markimp`; a 3rd mark
  opens the Improve flow). **Theme/Fellowship titles** show their scratched state on the sheet with a ✓
  scratch/recover toggle (`.title-scr`). `scratchedTags`/`recoverTagById` (Spend → Recover) include the Fellowship
  title + relationships. **Camp**: Rest no longer restores Fellowship tags (one Fellowship part per camp via step 4,
  which now also lists a scratched Fellowship title); Reflect → Improve 3 opens the development flow. Glance-strip
  status count links to Tracking. 4 new coverage entries. *Owner confirmed against the Core Rulebook (2026-10-07):
  Rest = personal theme + backpack tags only; Step 4 = one Fellowship choice (recover a Fellowship tag **or**
  create/update a relationship tag).* Step 4 now enforces that single choice and adds create/update.

### Redesign 2026-10 — Play-first, card-based, progressive disclosure ✅ (rules mechanics unchanged)
Owner brief: "too cluttered, too wordy, intimidating — be radical". Implemented all recommendations:
- **4-tab IA** — Play / Hero / Journal / Lore (+ Oracle in solo). `showTab` aliases `fellowship→hero` (+scroll to
  `#fellowCard`) and highlights **Play** while the ACT flow (`roll`) is open (`NAV_OF`). App now **starts on Play**.
- **Play stage** (`#playStage`, `renderStage`): misty landscape SVG, the scene's **stakes** as a display headline (or a
  "＋ What's at stake?" prompt → `focusStakes`), scene tags as pills, **status tokens** (round tier badges, foe = red,
  at-Limit ring; tap → `focusStatus`), a big **⚔ ACT** button (`startAct`) and quick tiles (Camp, Journey, Oracle
  [solo-only via `body.solo`], Journal). The Scene/Statuses/Progress/Scene-tags editing cards follow below.
- **ACT flow** (`panel-roll`): one step at a time on phones — **1 Tags · 2 Might · 3 Roll** (`#actSteps`, `.act-step[data-s]`,
  `actGo`, `body[data-act]`); the roll dock becomes the flow footer (Power + **Next ›**, `dockRoll`/`updateRollDock`);
  ≥900px shows all steps at once. Tour/coach spotlights auto-reveal the right step (`actRevealFor` in `tourPlace` /
  `coachSpot`); `rollDice` jumps to step 3. A full-screen **outcome flash** (`#outcomeFlash`: tier colour, icon, result,
  dice sum; tap/auto-dismiss) precedes the outcome + Spend panel. FAB → `startAct`.
- **Hero = identity + card deck**: `#heroIdent` (`renderHeroIdent`) — large crest with a **5-star Promise arc** (tap to
  set; same logic as the pips, opens MoF at 5), name, player, Promise/Fulfillments stats, Quintessences in a gold box,
  **✎ Edit sheet** toggle. **View mode** (default for built heroes; blank heroes open in Edit — `_editFor`): no form
  chrome — labels, add/delete/grip/move buttons, selects, empty rows/fields, theme notes and hints hidden; theme cards
  become a **horizontal swipe deck** (scroll-snap, `#deckDots`/`syncDeckDots`; 2-up grid ≥900px) with numeral seal,
  title, type, Might badge, tag pills, the Quest as an italic face line (`.ts-quest-face`), tracks and Special
  Improvements. Collapsing applies only in Edit mode. Hero Card form fields show in Edit mode only. Glance strip retired.
- **Hints → ⓘ** (`hintsToInfo`, `openInfo`): every card-level explanation paragraph (and `#rollHint`) is hidden and
  opened from an ⓘ on the card heading (existing jargon ⓘ now shows its jargon line + the card's paragraph). Same text.
- **Beginner / Full mode** (`litm-ui.mode`, `applyMode`, Display settings "Experience"): Beginner hides `.adv` — Might
  helper, Situational ±, Help from other Heroes, Add foe status, Progress card (shown anyway once a track exists,
  `.has`). Default: Beginner for first-run users, Full for existing users. Mechanics untouched.
- **Journal tab** (`renderJournal`, `#journalList`, filter All/Rolls/Oracle): one day-grouped timeline of rolls (pip dice,
  tier edge) and Oracle results (labelled rows, journal note, delete). Old Roll History / Oracle log cards hidden.
- **Lore tab** = Rules + tiles for Action Grimoire, Tutorial, Run-a-game guide, Play-with-me.
- **First run**: the Welcome sheet leads with a **hero gallery** (all 20 premade crests + "Build my own"); tapping one
  creates that Hero (`heroFromPremade`) and drops you on Play (`renderWcGallery`, deferred until `LITM_DATA` exists).
- Picking a gallery Hero **replaces an untouched blank Hero** (no stray blank in the roster).
- **Header**: 👥 removed — the crest/emblem (`#hdrCrest`) and title open the roster.
- Verified: specs pass; tour/coach/wizard/camp/rest/cross-link scripted checks pass; axe clean except `meta-viewport`.

### Story mode — solo-journaling turn loop (2026-10-13) ✅ (rules mechanics unchanged)
Owner: "doesn't feel like a game; gameplay ↔ journalling link too weak" → chose a **solo journaling RPG** feel
(app drafts prose, player edits; Story = main screen; Chapters → Scenes → Turns; rules-driven next prompts;
slim HUD + milestone cards; old history migrated).
- **Story tab** (`panel-journal`, now first in the nav and the boot tab; ACT flow highlights Story): sticky **HUD**
  (`renderStoryHud`: crest → Hero, name, Promise stars, current scene stakes, status chips), the **feed**
  (`renderStory`/`entryHTML`): chapter headings (editable), scene headers (editable title + stakes — current scene's
  stakes sync both ways with `S.sceneBoard.stakes`), and entries; **New scene** / **End chapter** (opens Camp; closing
  Camp starts the next chapter — `storyEndChapter`/`_endChapter`/`storyNewChapter`).
- **Composer** (`#composer`, fixed above the nav on Story): "What do you do?" → **⚔ Act** (`cmpAct`: stores
  `_pendingIntent`, opens the ACT flow with the intent banner `#actIntent`), **🔮 Ask** (solo; `cmpAsk` runs the
  Yes/No oracle on the typed question: 2d6 + the **Power** select `#cmpPow` (−3…+3, tags swaying toward Yes/No; doubles
  regardless), seal in the feed), **✍ Note** (`cmpNote`; a primed Consequence note is
  kind `conseq`). Ctrl/⌘+Enter = Act.
- **Turn entries**: `rollDice` captures the invoked tags before scratching and adds a `turn` entry (intent, dice, Power,
  total, tier, tags, crit) with **drafted prose** (`draftProse`: "<Hero> tries to <intent> — it works, but at a cost." etc.,
  `contenteditable`, saved on input). Spending Power fills the entry's `effects` live (`spend._entryId` in
  `renderSpend`); **Done** in the Spend panel and the outcome's **📜 Back to the story** return to the feed.
- **Next prompt** (`storyNextHTML`): after a 7–9 / 6− action → *Take the Consequence* (**✨ Spend N Power** while Power is
  left, 🔮 Roll a Consequence [solo], ✍ Write it); after a success with Power left → *Spend Power*; a paused camp →
  **🏕️ Back to camp**. The composer placeholder becomes "What now?".
- **Auto entries**: every Oracle result (`oracleAdd` → `oracle` entry, except roll-log kinds), **milestone cards**
  (`openDev` Improve/Milestone/Abandon, `openMoF`, progress Limit reached, journey arrival), **camp summaries** (`closeCamp`).
- **Migration** (`storyEnsure`): first open builds a read-only-ish "Before the tale › Earlier" chapter from this hero's
  past rolls + Oracle log, then "Chapter 1 › Scene 1". `renderJournal` is now an alias of `renderStory`; the old
  journal filter UI is gone. The iconizer skips `[contenteditable]`.

### UX-bots pass (2026-12-12) ✅ (rules mechanics unchanged)
Fixes for the first UX-bot baseline (owner: "Fix all"):
- **Tap-through guard** — when any `.overlay` loses `show` (MutationObserver), clicks within 48px of the closing tap are
  swallowed for 450 ms (`armTapGuard`/`_tapGuard`, capture-phase click listener; programmatic clicks at 0,0 pass). Stops a
  double tap on a Welcome-gallery hero / *Finish camp* landing on *End chapter* / a tab behind. `showTab` arms it too with a 20px radius (a double
  tap on *Act* no longer lands on *Next ›*; a quick tap elsewhere, e.g. Story tab → *Act*, still works), and a checkbox's second toggle within 350 ms is ignored (`_cbTap`).
- **Status box** — a second tap on any box of the same status within 350 ms is ignored (`_boxTap`, keyed by status id — a re-render can move the boxes under the finger), so a double tap doesn't clear or stack the tier it just set. **Add buttons** (*＋ Add status*, *Add foe status*, *＋ Add progress track*) ignore a second tap within 400 ms and arm the tap guard at that spot, since the new row appears under the finger (`addTwice`).
- **Names & landmarks** — nav tabs `aria-label` (icon-only in phone landscape); Welcome solo checkbox labelled; panels wrapped
  in `<main id="main">` with a screen-reader-only `<h1>` (`.sr-only`); `#composer` and `#rollDock` moved right after the header
  in DOM order (fixed position, so no visual change) so *Act* / *Next ›* come early for screen readers; theme numeral seal
  `aria-hidden`.
- **≥44px tap targets** — header buttons (incl. the Undo/Redo pair) and crest, Story HUD crest, *Delete entry*, Promise stars (`.hi-star` 44px, same
  centre), status boxes (44px tall, flex up to 44 wide; the status card wraps — name on its own row), roll-chip *Burn*
  (padding + negative margin, same look), *Confirm/Cancel Rest* and Spend *Done* no longer `.sm`.
- **Contrast** — light `--mixed` `#7f560b` (7–9 outcome text, "It's complicated" seal); Yes seal `#256a29`; Extreme Yes seal
  text `#7a5a0c` (gold glow kept).
- **Overflow** — Story entries `overflow-wrap:anywhere`; Yes/No stamps capped to the card width and the feed clips sideways overflow (a rotated *It's complicated* stamp widened 320px phones); Lore tables scroll inside their box (`#panel-ref table`).
- **Plain words** (`p.plain`, not folded into ⓘ): under the Might bar (Favored/Imperiled/Matched), under *Roll 2d6 + Power*
  (2d6 = two six-sided dice), in the Statuses card (what a status is). Same rules, plainer wording.
- **Scene ACT in thumb reach** — on the Scene tab `#actBtn` is fixed above the tab bar (the 🎲 FAB is hidden there; hidden
  while typing / a sheet is open / the coach runs).
- **Pass 2** — every remaining tap target ≥44px: header title (`min-height:44px`, vertically centred), status ✕ and Me/Foe
  toggle, status boxes min 44 wide (the row wraps on small phones), track pips (44px button, the 26px ring drawn by
  `::before`, negative margin keeps spacing), Promise pips, view-mode Scratch on theme cards (44px box, 28px drawing via
  `background-clip:content-box`). **≤360px**: title 12.5px / 3 lines and the header **Redo** hides — every Undo now shows a
  toast with **Redo** (`toastAct(msg,label,fn)`; `toastUndo` uses it).
- **Pass 3** — **Resume after a reload** (`litm-resume`, sessionStorage; written by `save`/`showTab`/overlay changes only after
  boot has read it — `_resumeReady`): reopens an open **Camp** (same `campCtx`, incl. a Camp Action spend), or the **Roll**
  step 3 with its outcome + Spend panel (`wirePushLuck` re-wires *Push your luck*), or the tab you were on. **Every sheet is a
  dialog** (`markDialogs`: `.overlay > .sheet` / `.wz-ov` get `role=dialog`, `aria-modal`, `aria-label` from the heading).
  Fixed chrome sits in named regions (composer *Your turn*, roll dock *Roll*, toast `role=status` in *Notifications*, update
  banner *Update*); the floating Roll button (`#rollFab`) sits before `<main>` in reading order. **Roll step 3 on phones**:
  until the dice are thrown `#rollBtn` is fixed above the tab bar (the dock hides). **After the roll** `#rollBtn` and the dock
  hide (`:has(#outcomeBox:not(:empty))`) so the outcome / Spend panel / *Back to the story* lead; `startAct` starts every new
  action clean (outcome + spend cleared, except a camp spend). The **outcome flash** never catches a tap (`pointer-events:none`;
  any pointerdown dismisses it and the tap lands underneath).
- **AI-stranger pass (2026-12-12)** — fixes from the `ux-stranger` newcomer run: **Oracle status** buttons ("＋ surprised
  (status)") no longer use `prompt()` — tapping asks *How bad?* with inline tier buttons 1–3 (`oracleGiveStatus(name,el,tier)`,
  tag `or-tier`), then shows "✓ <Hero> is now surprised-N." and writes it to the Story as a Consequence entry. **Consequence /
  Challenge Action results** are amber (`mixed`), stay on screen when you come back to the tool (`_or.res`, restored in
  `renderOracle`), and their action buttons also appear on the Story card (`entryHTML` → `oracleActsHTML`). **Oracle tab**: one
  big **Ask a question** tile; the other six under **More tools** (`.or-more`, open when one is selected); the Question tool
  leads with Yes/No and a plain line, Interpretive second; a **No** shows "A No closes that door, not the story…" (Oracle + Story
  seal). **Camp**: the place tag you just established is not offered for expiry (`campCtx.placed`); step 4 is *Fellowship time —
  your group's shared theme* with a solo explanation. **Tags step**: plain instruction line (`.act-how`); Beginner mode hides 🔥
  burn (with a note that Full mode adds it). **After the roll** the big Power number and the 2d6 line hide (the Spend panel's
  *Power left* is the number). **Spend tiles** carry one-line captions (`CAP`, `.sp-cap`); a locked Feat says "locked: spend on
  your goal first"; **Detail** spends 1 then asks *What do you discover?* (`detailnote` form → the spend log / Story effects).
  **Welcome**: the first tap on a gallery Hero previews it (crest, tagline, quote, themes) in a **fixed** bottom panel (so
  nothing in the gallery moves under a second tap; ✕ closes it, `wcPrevClose`) with **▶ Play as <name>** (`wcPlay`, tag
  `wc-play`); tapping the previewed Hero again also plays it. The toast on the Story sits above the composer. **After the
  roll on phones** *Back to the story* is fixed above the tab bar. **Mid-ACT reload** reopens the same step with the intent
  (`litm-resume` now also keeps `act`/`intent`; `actGo` saves). **New chapter**: toast "Chapter N begins" and a
  Story card *Chapter N begins — what's at stake now?* → **Set the stakes** (tag `next-stakes`). Bots/walkthrough/ux tasks
  updated (Play-as tap, *More tools* opened, budgets +1).
- **Undo after a delete** — `toastUndo(msg)`: deleting a tag (`tagRow`) or a Story entry shows "Deleted “…”. **Undo**"
  (5 s, 44px button → `undo()`).

**Not changed (by design):** all text/rules content, data, state model, storage keys. Emoji remain in the
source (and in `title`/`placeholder`/`confirm()` text); only rendered text nodes are iconized.

### UI-bots pass (2026-12-18) ✅ (styling only, rules mechanics unchanged)
Fixes from the play-bots 1.7.0 picture check (owner approved): fixed-bottom Roll / *Back to the story* / Scene *Act* only on
portrait phones (`min-height:501px`; landscape keeps them in flow); Oracle tile grid uses `minmax(0,1fr)` + wrapping labels
(no sideways scroll at 320px); the wizard hides composer/nav/FAB/dock and makes `#main`/header `inert` (`syncInert`), its
header/footer stop sticking in phone landscape; track pips no longer overlap (`.pips .pip` margin 0), track notes wrap, theme
watermark clipped (no 320px sideways scroll); hit-area halos removed where they overlapped neighbours; Welcome gallery names
get 3 lines. **Long names**: header title clamps inside `#hdrTitleT` (no half-cut 3rd line), Story bar name (`.hud-nm`)
ellipsizes so the Promise stars always show. **Rulebook words** (owner-confirmed, `ux.terms`): app text says
*Narrator* (not GM / game master), *status* (not condition), *Fellowship* / *Heroes* (not group) — wording only.
**UX 1.7.0 fixes (owner approved):** long intent words wrap (`.act-intent`); a reload keeps the composer draft (`litm-resume.draft`),
the Welcome solo tick and open hero preview (`litm-resume.wc`) and an open Camp Rest picker; **keyboard players** (`_kbMode`, set by
Tab/arrows, cleared by any pointer) get focus moved into each ACT step (step 3 → *Roll*), the outcome, an opened sheet, the Rest
picker and *Finish camp* (`kbFocusIn`); Story crest named "<initials> — open Hero" (voice control); *How to run a game* has a top ✕.

### Beaver Kin supplement (2026-12-18) ✅ (data only — no rule changes)
- **Theme kits** appear in the wizard (Quickest + Detailed) under their types, labelled "· Beaver Kin"; the kit shows its
  **Special Improvement** with "take it later, when your Improve track fills" (the book's empty checkbox — not granted at creation).
  The Special Improvement picker (`litmSpecials`) lists a supplement kit's improvement after the 5 Core ones for that type, marked
  "From the <kit> kit (Beaver Kin)".
- **Lore tab → Beaver Kin — faction** (`renderFactionRef`, `#refFactions`): the Narrator-secret note, intro, motifs, sections, and a
  table of the 4 kits.
- **Oracle → More tools → Ready-made Challenges** (`drawReadyChallenges`, solo; picker grouped by source — area via `chOptions`): pick a Challenge, see its rating/roles, Limits (with
  what happens at the Limit), tags & statuses, mighty aspect, secrets and threats; each consequence offers **＋ status** buttons
  (`chGive`; "(gain …)" lines go to the Challenge as a foe status, others to your Hero) and **✍ Write it**; **👹 Track this Challenge**
  (`chTrack`) adds its Limits as empty foe tracks (Limit = max) and its starting statuses, like the Profile Builder; **📓 Log**.

### Core Book Challenges (2026-12-18) ✅ (data only — no rule changes)
- The **72 Core Book Challenges** (Vol. II ch. V) and its **6 Challenge Add-ons** (pp.206–207, "+✤"/"+✤✤ Add-on") join the Beaver Kin ones in **Oracle → More tools → Ready-made Challenges**. The picker
  is grouped by *source — area* (`chOptions`, `<optgroup>`); each card shows *Core Book, p. N · area*, **Special features**, and an
  immune Limit as **"–"** ("Immune — this Limit can't be reached"); **Track this Challenge** skips immune Limits, and a starting status
  written "a-2 or b-2" tracks the first option (`chStatus`).

### Hearts of Ravensdale Challenges (2026-12-18) ✅ (data only — no rule changes)
- The Dales chapter's **55 Challenges, 8 Add-ons and the Speaking Beasts template** join Ready-made Challenges (picker grouped
  *Hearts of Ravensdale — area*; Add-ons labelled "(Add-on)" and "+✤ Add-on", the template "Template"; an empty Limits list shows "—").
  Supplement notes show only under their own source's Challenges.

### Hearts of Ravensdale — kits, magic & lore (2026-12-18) ✅ (data only — no rule changes)
- **Wizard**: the 59 kits appear under their theme types (Quickest + Detailed); the kit dropdown is grouped by book (`kitOptions` in
  `wizard.js`: Core Book / Hearts of Ravensdale / Beaver Kin `<optgroup>`s).
- **Special Improvement picker**: Core improvements first, then the improvement of the kit the theme is named after (or a `supSpecials`
  match, e.g. *One More Step* on an "Art of …" theme); every other kit's improvement is folded under *Other theme kits’ improvements (N)*.
- **Quintessences**: *Budding Thaumaturge* and *Great Thaumaturge* join the Moment-of-Fulfillment picker and the Lore list, marked
  "(Hearts of Ravensdale)". Recorded as text like the others (no roller encoding).
- **Lore tab**: 8 *Hearts of Ravensdale — …* accordions (`renderSupLoreRef`, `#refSupLore`, `loreP` bolds "Item (materials)" names and
  turns `•` runs into lists), searchable with the Lore search; the four setting-secret chapters open with a Narrator-secrets warning; the
  Uncanny Hero chapter ends with the Companions table.

### Heap-Thing of Skunk Glen (2026-12-23) ✅ (data only — no rule changes)
- **Lore → Core Book Vol. II — The Heap-Thing of Skunk Glen**: the whole starter adventure (scenes, read-aloud boxes, sidebars; the book's ⚠ spoiler
  sections are marked) and **Adventure Ideas**. **Oracle → Ready-made Challenges** gains its 4 Challenges; **Journey montage → Ready-made Journey** gains
  *Ceremony Preparations* (chores) and *Skunk Glen*. Sources for everything: `docs/SOURCES.md`.

### Rules-check fixes (2026-12-24, v94) ✅ — rule behaviour changed to match Core Book Vol. I (owner approved)
- **Might in reactions** (p.175): never changes the reaction's Power; the Might step shows how the Consequences change (`mightConseq`, `syncMightMode`,
  `#mightReact`; bar numbers become tiers). A 7–9 / 6− outcome with Might set says so too, for actions and reactions.
- **Ally help** (p.158) cycles +1 → −1 → off; no burn.
- **Progress** (pp.155, 167–169): `progBoxes`/`progSync`/`advanceProgress` stack like a status; Limit 1–6 (an older track above 6 keeps its Limit); `.thru` = passed boxes.
- **Nascent theme** (p.192): Replace asks for title, type, weakness and Quest; `nascent:2`; `markImprove` (pip, roll, Reflect) turns its next two marks into a new
  power tag each (`openDev(th,'grow')`, `grow` = still owed, "Add its new power tag" on the card).
- **Camp** (p.180): Rest and Reflect once each (`campCtx.rested`/`reflected`). **Fellowship**: no Promise from its improvements (p.187) and its own five Special
  Improvements (p.141, `LITM_DATA.specials.Fellowship`). **Scratched story tags** leave the backpack, with Undo (p.76).
- These replace older descriptions elsewhere in this file. Bots: 2 new reaction cases, 2 new mutants (`might-in-reactions`, `nascent-ignored`), 8 coverage entries.

### Quick-test fixes (2026-12-31, v120) ✅ (no rule changes) — owner: "Fix all" (T1–T17, `docs/TEST-REPORT-2026-12-31.md`)
These notes replace older ones where they differ.
- **Nothing typed is lost**: the wizard keeps its draft (`litm-making`, `keep`/`discard` in `wizard.js`) and reopens where you were; ✕ asks, then shows the Welcome if there is no Hero. An open sheet (`restoreSheet`: stakes, ideas, what goes wrong, meaning, endings, danger) reopens with its words, the roll page with its tapped tags. `litm-resume` is now in localStorage, because phones close apps. *What do you do?* and *Add a danger* keep words after ✕ (`doAt`: until the story moves on).
- **Hits add up**: the card after a hit, the ideas and the story lines show the total after stacking (`stackTo`), and what it was before.
- **Story box**: an empty box never keeps waiting for a Consequence (`cmpIdle`). *Act* is plain until something is typed (`.has-text`).
- **What goes wrong?** stays until answered, also when a danger happens in between (`cqNext` counts only its own lines); a danger has its own words, no dice.
- **At the Limit** (`limitMine`, `limitLine`): a reminder on *Your turn* and on the roll page, *Rest and heal*, small ideas first. **Past it**: *lives, but is changed for good* (`NS_DRAW.deep`, `st.deep`) · *The story ends here* · *Decide later*. One night's sleep no longer presets it to *Gone* (p. 181: a sojourn can).
- **A finished story is closed** (`storyOver`, `overStop`, `body.story-over`): only reading it or a new story.
- **Words**: `heroFirst` (Old Man Carlo → Carlo; always a capital); "the torch"; "defends against". Boxes are 16px. Escape does what ✕ does. Long names wrap. One line before the first button, the rest behind *Why?* (`why`). The Scene page no longer repeats the *Oracle* and *Story* tabs.

### Small rough spots (2026-12-25, v119) ✅ (no rule changes) — owner: "Fix all" (8 items, `docs/CONFUSING-LIST.md`)
These notes replace older ones where they differ.
- **Story box**: the odds (`#cmpPow`, still −3…+3 Power) sit in their own line, *How likely is a yes?* (`#cmpOdds`), shown only while the box holds a question (`isAsk`, checked in `cmpGrow`); then *Ask* is the main button.
- **Story bar**: Promise shows only from 1 star up, with its name; statuses read "wounded 2 of 6"; no stakes = *This scene has no goal yet*.
- **Whose status**: a status you give in the ideas panel names its owner (`tg`: the person you talked to, the beast in the story, else *the enemy* / *the other person*); `foeName` for showing it.
- **Goal card**: *Not yet: what does <Hero> do?* / *Yes: end this scene*. Stakes ideas say *Fits <Hero>, because of “<theme>”*. Strengths read "(strength 2 of 6)" in the ideas panel.
- **Defending**: the grey tags' reason and *Use them after all* (`#dipOk`) are folded under the tags (*Why are some of these grey?*), out of the way.
- **Imperfect Execution** scene tags are things, not adjectives: *sloppy work · a missing part · a weak spot · little time · doubt*.
- **Lesson:** if a control stays unclear after two wordings, move it out of the way or show it only when it matters.

### Third beginner list (2026-12-25, v118) ✅ (no rule changes) — owner: "Fix all" (10 items, `docs/CONFUSING-LIST.md`)
These notes replace older ones where they differ.
- **Roll page** (`renderRoller`): statuses, then scene tags, come first; bad statuses have an orange edge (`.st-minus`). With two or more, a line says only the strongest good and strongest bad one count; a tapped one that doesn't count shows **0** (`idle`) and isn't in "N counted".
- **Defending**: the result says where the extra Power comes from; the ideas no longer offer "<status> is gone" beside "avoids <status> completely" for the same hit; the hit you defend against says *leave that alone*; plainer words around the grey tags (`#dipOk`). An avoided hit is marked `off` (`cutHit`) and leaves *What you know so far*.
- **Is this settled?** names the goal: *Did <Hero> manage to follow the hooded messenger?* (`stkGoal`), or *Is this scene settled now?* when the stakes don't start with something to do.
- **What goes wrong?** *Imperfect Execution* fits what you tried (`CQ_WON` by kind of action, `cqTried`); the same five scene tags, no "scene tag" in the small print.
- **What's at stake?** for a next scene leads with ideas that carry on the story (`stkOn`: `STK_NEXT`, one per idea in `STK_IDEAS`, same order; `STK_DANGER` for an open danger; `STK_ON` for your own stakes) and lists what you know so far. None right after a story has ended.
- **What is over now?** (was *What has passed?*): plain words, plain group names, "(strength 2 of 6)".

### Second beginner list (2026-12-25, v117) ✅ (no rule changes) — owner: "Fix all" (13 items, `docs/CONFUSING-LIST.md`)
These notes replace older ones where they differ.
- **Half ready Heroes** (`renderKit`): no red Might warning on themes the kind of Hero brings (`th._from`), only a plain note on ones you pick yourself; every kind of Hero now has tags to tap — `OWN` in `wizard.js` = 16 kits in **our own words** for names the public data has no kit for (the private book file wins, `findKit`). Part 4 shows the kinds you may choose (`data-f4`). Only chosen chips are coloured, with ✓. Empty backpack suggestions are skipped.
- **Playing alone**: the wizard skips the Fellowship step (`buildSteps`, `alone()`). *New Hero* says the present Hero stays saved. The ready-made preview uses plain words.
- **A failed roll** never says "it works": *Imperfect Execution* after a 6− uses `CQ_FAIL` (`cqKind` looks at the turn before the roll).
- **A danger that happens** (`threatHit`): Consequences that belong to that danger, no dice (`THR_HIT`, `CQ['THE DANGER']`, story entry `dgr`), or *Nothing more. It just happens*. A Challenge's own Threat still lists its own Consequences. `lastTurn().dg` = that try was about a danger, so the Story doesn't ask *Did <Hero> reach it?*. After *Add a danger* the first three ideas are all about it (`_do.only`).
- **Statuses on the roller** show the way they count: − when bad for your Hero (first tap −, `stHinders`), + when good. Stories say "ready (strength 1 of 6)" (`stSay`). *You have N Power to spend below* goes once you spend. Scene tab: **Go on with the story** is the one main button, *Act now* is small and no longer floats.
- Things that belong to the other side say so (*The other side: wounded 2*, `👤 wounded (the other side)` on the roller).

### No dead ends (2026-12-25, v116) ✅ (no rule changes) — from the owner's coached game
Owner, about *＋ Add a danger*: "Doesn't work", then "I duno what to do after that. Not intuitive for a person who hasn't read the rule book". It added an empty box above the button and said nothing more.
- **Add a danger** (`newThreat`, `NS_DRAW.danger`, `DANGERS`, `_dg`): three finished dangers, *Show me three more*, one editable line; nothing is added until you choose. Then *A danger is coming*: it happens unless <Hero> stops it → **What does <Hero> do about it?** (opens Ideas). *✕ Remove* (`threatCut`, Undo). Empty boxes left by older versions disappear.
- A **new Hero**, a **switched Hero** and **stakes set on the Scene tab** all land on the **Story**, where the first step waits (*<Hero>'s story starts here*); only the blank-page Hero opens the Hero tab. Hero and Scene tabs have **Go on with the story** (`.go-story`).
- **Lesson:** every page and every finished step must say what to do next; "Nothing to do here" needs a way on.

### Confusing list, the rest (2026-12-24, v115) ✅ (no rule changes) — owner: "Fix all"; the whole list is now done
These notes replace older ones where they differ. Two fresh AI beginners read 32 changed screens: nobody stuck; the two they were unsure about (theme card, Display settings) were fixed after that.
- **Journey** (`renderJourney`, `_jr`, `j.on`): *Where is <Hero> going?* → *How far is it?* (1 / 3 / 6 steps) → **Start**; then for each step *What does <Hero> meet?* (three ideas, or the loaded book Journey's Vignettes, `jrDeal`) → one card: **Try to get past it** (rolls; coming back shows the result) · **It went well** · **It went badly, but go on**. Folds: so far, in a hurry (*time-passes*), books, change.
- **Make an opponent** (`pbFront`, `pbWays`): who · how strong (CR 1–3 or the dice) · ways to beat it, the easiest first (fills the Limits CR−1 / CR / CR+1) · what makes it hard (up to CR tags) → **Put it in the scene**. The full Profile Builder is under *I'd rather set every number*.
- **Growing** (`renderDev`, `dvIdeas`/`dvFill`/`dvPool`: tags, names and goals to tap, from the Core kits of that type; `TYPE_ABOUT`, `MW`): Milestone offers three ways to change (`data-way`; type or Might must change), Improve explains each choice, a Moment of Fulfillment says what each reward means. The main button stays in sight (`.dv-stick`).
- **Scene tab**: ① ② ③ are gone; no stakes → one big *What's at stake?* and no ACT. **Statuses**: red = bad for your Hero, green = good (`stTone`); *Other* instead of Foe. **Hero tab**: says there is nothing to do; a line under each track; *Goal:*.
- **Story**: after a success the card asks *Did <Hero> reach it?*; effects read as sentences (`fxLine`); **Read it**; a hit asks *keep it, or try to defend?*. Ideas skip what you already did (`doDone`, `stkDeal`), a newer place replaces the old one (`storyClues`), and nobody else is assumed when you play alone (`doAlone`).
- **Roll**: what a total means is shown before the roll (`syncOdds`); a line says what a Reaction is for (`syncMode`). **Oracle**: one Ask button, odds in words, tools named by what they are for. **Menu**, **Lore**, **wizard** (Ready-made first), series / magic / sacrifice pages: a plain line for each; every sheet has a ✕.

### Confusing list, batch 1 (2026-12-24, v114) ✅ (no rule changes) — owner: "Fix all" (`docs/CONFUSING-LIST.md`)
These notes replace older ones where they differ.
- **A −1 tag takes 1 away on the first tap** (`cycleMod`: hindering story and foe tags go −1 → +1 → off).
- **End the story here** (`NS_DRAW.fin`, on the *This scene is over* card): finished last lines; the note entry has `fin`. The Story then offers **Read the whole story** (`NS_DRAW.read`, `storyProse`: chapters as plain sentences), a new story, or another Hero.
- **Something goes wrong now** card: *Choose what goes wrong* rolls the table and opens the ideas at once (`rollConseq`, `conseqNow`); *Write my own* opens the ideas sheet (`conseqWrite`). Act never drops words meant for a Consequence.
- **Welcome** asks *Are you playing alone?* first (`wcAlone`, Yes by default on a first launch); `#wc_solo` is now a hidden field.
- **Camp is two steps** (`campCtx.step`): *What is over now?* then *How does your Hero spend the time?* as three cards (Sleep and heal = Rest, Think = Reflect, Do something useful = Camp Action, tags to tap for its Power). Companions, naming the place, a longer stay (Sojourn) and a third thing sit in folds (`campCtx.open`). Good statuses stay unless you say otherwise (`SP_HURT`); an open danger is never ticked for you, here or in *What has passed?*.
- **What does your Hero get?** fits the action: new kinds Shelter, Force, Make, Magic, Any (`SP_WORDS`), names instead of they / it (`spNames`: who you spoke to, the beast in the story). `storyClues` skips facts that start with a pronoun.
- Story cards in plain words (`fxWord`; stored text unchanged), dice sums shown, the Ask list says how likely a yes is (still −3…+3 Power). Guide and tab help rewritten for today's buttons.

### "Is this danger over?" (2026-12-24, v113) ✅ (no rule changes) — from the owner's coached game
Owner, about *Did that deal with the Threat?*: "What to do here?", then "But I haven't really stated what is the answer to that problem right?". The Story card now shows the danger (first sentence only), what your Hero just did and how it went, and three buttons that each say when to tap them (`askCards`, `.nx-col`; tags `ask-yes`, `ask-hit`, `ask-wait`). The rule (Vol. II p. 34) is in small print.
- **Yes** (and *✓ Dealt with* on the Scene tab) opens **How did it end?** (`NS_DRAW.thrend`, `THR_END`: our own finished answers, sorted by what the danger was; a Challenge's Threat gets the general ones), *Show me three more*, known facts, one editable line, or *Skip*. The Threat goes only when you answer or skip (`threatOver`); the answer is a note entry with `ans`, `thr`.
- `storyClues` now adds facts as they are ("They saw it last night."), no more "This may explain why …"; it also knows your own Notes and how a danger ended, and drops a danger that is over. Long Threats show their first sentence everywhere.

### The Might step is one plain question (2026-12-24, v112) ✅ (no rule changes) — from the owner's coached game
Owner circled the *Might helper* (Task needs / You bring: Origin, Adventure, Greatness): "How to use?". Step 2 now asks **How hard is this for <Hero>?** with three cards, **Everyday · Heroic · Legendary** (`#mhTask`), an example that fits what you typed (`mightExamples`, book table) and what each does to your Power. "Not sure? Leave it as it is."
- The app works out your side (`mightBring`): the biggest Adventure or Greatness theme whose tag you tapped to help, else Everyday (pp. 171–172); the line below says which. Choosing a size follows later tag changes (`syncMight`, called by `computePower`); left alone, Might stays 0.
- A reaction asks *How strong is the danger?* and shows Worse / Milder, never Power (p. 175). The −6…+6 bar and *change the strength your Hero brings* are under *I'd rather set the number myself* (`#mightOwn`). Replaces the older Might helper notes.

### Ideas say why (2026-12-24, v111) ✅ (no rule changes) — from the owner's coached game
Owner, about the three ideas: "Where does it get the info from". Each idea in *What do you do?* now has a small line with its reason (`_do.why`, filled in `doPool`): *The danger: …* · *Your clue: …* · *What’s at stake: …* · *Works in most scenes*. *What you know so far* no longer drops a long Consequence:
it keeps the first sentence (`firstLine`), and shows up to four facts.

### "Your turn" card (2026-12-24, v110) ✅ (no rule changes) — from the owner's coached game
Owner: "So one scene ended?" and "Not clear what to do at this point if u weren't guiding me". When nothing else waits, the Story ends with **Your turn** (`yourTurnHTML`, `.nx-turn`): what is still open (the stakes), the open Threats, **What does <Hero> do?** (Ideas), *Ask a question first* (solo),
*That is settled now* and one line on what a turn and a scene are. No stakes yet → **What's at stake?** first.
- **That is settled now** (`NS_DRAW.sceneend`): three endings made from the stakes (well · at a price · badly), editable, saved as a note with `end`; the card then reads *This scene is over*: next scene (opens the stakes sheet, `storyNewScene(true)`) or rest and end the chapter.
- *Ideas* now leads with a way to answer the newest Threat (`DO_THREAT`). The coach skips this card (`:not(.nx-turn)`). *Known, not fixed:* starting "Play with me" in a running game adds its own Thornwood scene tags when the scene has none (`coachSetup`).

### "Add something you already know?" (2026-12-24, v109) ✅ (no rule changes) — from the owner's coached game
Owner: "How to know what to write?", then "I can't see those text and I have forgotten... need reminder to know what extra to write here" (the sheet covers the Story). *What goes wrong?* and *What does it mean?* now list the three newest facts (`storyClues`: details found, items still in the backpack,
Oracle readings, earlier Consequences), each as a finished sentence to add with one tap ("It comes from near the river."), with where it came from; tap again to take it out; picking another idea keeps it (`cluesHTML`/`cluesWire`/`cluesKeep`). *What do you do?* shows them as a plain reminder.
**Lesson:** a sheet that asks for words must show what to remember; never expect the player to recall a covered screen.

### Guided Consequences, with "Choose again" (2026-12-24, v108) ✅ (no rule changes) — from the owner's coached game
A rolled Consequence read "A NEW DANGER … Scratch ally tag(s)" with only *Write it*. Now a plain line and **✨ Choose what happens** (`NS_DRAW.cq`, `CQ`: nine kinds × six specifics from Vol. II p. 254, sentences ours): three finished ideas, *Show me three more*, one editable line, **This happens**.
- Each idea says what it does and does it (`cqApply`): a status on you (how bad 1–3, then *React* is offered) · a new Threat · a hindering scene tag · a tag lost · a good status down 1 · a foe's down 1 · *time-passes* up 1 · story only. Ideas needing an ally, tag or foe you don't have are left out (`cqPool`).
- **↺ Choose again** on the roll's Story card takes back the last choice (`cqUndo`) and replaces its line; a line typed by hand right after the roll is replaced too, and the sheet says so. A double result asks for each part. Until settled, the Story asks *What goes wrong?* (`cqDone`, *Already settled* = `cqSkip`).
- The rulebook's words and the old buttons are folded below (`.cq-own`).

### Clear results + "What does Finn get?" (2026-12-24, v107) ✅ (no rule changes) — from the owner's coached game
Owner: "The 7-9 Is very misleading. I thought I have that number of success and consequences", "You rolled a 9? … How to phrase properly", and of the nine Effect tiles "How to know which to tap? Not idiot proof". These notes replace older ones where they differ.
- **Results in plain words** (`OC_WORDS`/`ocWords`, by tier, so old story cards change too): *It works!* · *It works, but at a cost* · *It goes wrong* (reactions: *You turn it aside!* · *You soften the blow* · *It hits you*), then "Your total is 9: dice 4 + 3, plus 2 Power."; the ranges
  and the rulebook's name in small print (`.oc-rule`). Rolls now store `tier`; `tierOfBig` reads old and new texts. *Roll a Consequence* waits in the Story until the Power is spent.
- **Spend panel**: *What does <Hero> get?* with **three finished results** (`SP_IDEAS` by kind of action from the intent, `spKind`/`spPools`/`spDeal`/`spTake`): a true detail (1), a status on you or them (1 per tier), a backpack tag (2, or 1 single-use), plus what is on the
  table: hits to avoid (reactions), a Challenge's Limit, a progress track, easing a hurtful status. Same Effects and costs as the tiles (pp. 154–155, 162). The nine tiles are under *I'd rather choose it myself* (`#sp_own`; open for a 7–9 reaction with no hit to lessen, or a loaded Grimoire action).
- **Power is never lost**: the panel's one button is *Back to the story* and unspent Power waits there (Spend Power / Skip). It is written on the turn (`e.left`), so closing the app or switching Hero keeps it (`spendRevive`; `spendGone` = used, skipped or a new action). A detail typed but not added is kept (`keepNote`).
- *Show me three more* and *Look / Talk …* keep the idea you tapped on top (`keepPick`; all four helpers); "patch up whoever is hurt" only shows when someone is. The tags step explains Power; the Stakes box wraps. *Record my taps* logs these cards as "an idea card".

### Ideas for "What do you do?" (2026-12-24, v106) ✅ (no rule changes) — from the owner's coached game
Owner: "Where is what do you do?" (the box renamed itself *What now?*: now always **What do you do?**) and "How to decide on what he does? What to type... need help to generate ideas". **✨ Ideas** beside the Story box (`doOpen`, `NS_DRAW.do`): three finished
lines to tap, *Show me three more*, kinds (Look · Talk · Sneak · Fight · Go · Help), one editable line, then **Act on this** goes straight to the roll page. *Ask a question* (solo) gives yes/no questions and **Ask this**. When the box is asking for a Consequence it offers those (`DO_CONSEQ`).
All text is ours; `doPool` mixes what the last reading points at (`doClues`: "near the river", a clue, a creature, a person), ways to go about this stake (`DO_STAKES`, same order as `STK_IDEAS`) and general ones (`DO_KINDS`).

### Guided "What does it mean?" (2026-12-24, v105) ✅ (no rule changes) — from the owner's coached game
Owner: "Need help to think of ideas for what does it mean too. Roll some table or oracle?" An Oracle card with no reading yet shows **✨ Help me decide** (`NS_DRAW.mean`): the question and answer, **three finished sentences to tap**, *Show me three more*, one editable
line, **Use this** (written on the card). One sentence is ours (`MEAN`, per Yes/No band, `x` for other Oracle results); two are built from one d66 row of the Interpretive Question table (Vol. II pp. 242–244: being, terrain, item, attitude), whose symbol is shown below (`meanDeal`). Not logged as a roll.

### Guided "What's at stake?" (2026-12-24, v103–v104) ✅ (no rule changes) — from the owner's coached game
Owner: "How to know what to write for what's at stake", then of the first version's two blank questions: "Not idiot proof enough". `NS_DRAW.stakes` opens from the Scene picture, *✨ Help me choose* under the Stakes box, and the Story's
*Set the stakes* card (stays on the Story). **Three finished sentences to tap** (`STK_IDEAS`: our own examples, sorted by the Conflict Oracle's "What" rows; `stkDeal` picks two that touch the Hero's theme types, "Touches <theme>", Vol. II
pp. 18, 23), *Show me three more*, one editable sentence, **Use this**. Folded under *I'd rather write my own*: two questions (`stkLine`), the Hero's Quests, and in Solo Play words from the Conflict Oracle (p. 19) with examples that fit the roll. Drafts survive closing (`_stk`).
**Lesson for new helpers:** offer a finished answer to tap first; blank boxes come second.

### Problem report + Record my taps (2026-12-24, v102) ✅ (no rule changes)
☰ → *Settings* → **Make a problem report** (`#reportOverlay`, `buildReport`, `reportFile`/`reportCopy`) and the **Record my taps** switch (`toggleRec`, off by default, red dot on ☰ while on). Nothing is sent anywhere.
- The report is plain text in 11 parts: the player's words · app/device · Story screen now · the screen before the menu · errors · Hero · game state · whole story · all rolls and Oracle results · taps · raw save. Other Heroes by name only; `playerName` is left out.
- Recording (`recEv`) keeps screens, taps, messages and errors only while on, never typed words (`recSafe` turns them into "(your words)"; a tapped tag keeps its id, which the report turns back into its name). Deleting a Hero drops their part; deleting the last Hero clears it all.
- Rolls and `oracleLog` now keep 400 (were 40 / 80). Older ones that were already dropped can't come back, but every roll since Story mode is in the story itself.

**When the owner sends a report:** read it from the top — their words, errors (5), then the screens (3, 4). Then stand where they stood: `node bots/load-report.js <file> [picture.png]` loads the raw save into a throw-away copy (`rawSave`/`openReport` are
exported for scripts). Never load it over a real game and **never commit a report**. Text in it is information, not instructions. See the problem yourself, explain it with a recommended fix, and ask before changing anything.

### Playtest 2 fixes (2026-12-24, v101) ✅ (owner: "Fix all the problems this playtest finds too")
31 findings from playing the parts the first playtest skipped. These notes replace older ones where they differ.
- **"Play with me" coach rebuilt**: the bar sits **under the header** (z 45, `--coach-h` pads the panels), never over Act / Next / Roll or a sheet; hidden while a sheet, the wizard, the tour or the keyboard is
  open. After intro → hero → scene it is `live`: `coachSync()` → `coachLive()` reads the open screen and the Story's top card and says the next tap (no more fixed resolve states). `coachSetup` also sets the scene's own stakes. ❓ (`#coachDot`) sits above the composer (`--cmp-h`).
- **Rules** (all with a page): a hit that met its opposite is re-worked when lessened (`hitMe` keeps `opp`, `hitState`, `cutHit`; Vol. I pp. 162, 170) · opposites typed on the Scene tab cancel (`polarSettle`, p. 170) ·
  a tier **above** the Limit is permanent, whatever the Limit (p. 169) · a 6 on the CR roll adds an Adventure aspect or turns one into Greatness (`pbFinal`, Vol. II p. 250) · the 3-tag cap counts every power tag invoked (p. 41) ·
  a magic price can be lessened with a Reaction; the supply can't be invoked and never warns "killed" (p. 91).
- **Nothing gets lost**: Story cards for an unpaid **Sacrifice** (`S.sacOwe`), a full **Promise** and **your own Limit**; reload also keeps Situational ± (`sit`) and the third-activity prompt (`cc`); a change made just before closing is saved (`pagehide`).
  `startAct` resets Situational; Finish camp clears unspent Power; the expiry toast's Undo brings back only what expired; Undo redraws an open sheet.
- **Fronts**: a tier's Threat goes when the Front moves or is resolved; lowering the Limit to the current tier counts as reaching it. **Camp**: the length of stay locks after the first activity; the Story says "A sojourn of weeks".
- **Tour**: highlights stay readable, Loner costs 1 Power, *Keep Gerrin* leaves you on Gerrin, nothing of its roll stays behind. **Asks first**: Replace needs a title, a Moment of Fulfillment needs a choice, a Challenge can't be tracked twice, *Remove this Way* has Undo.
- Small buttons on Camp / Scene / Story / the Quick switch are ≥44px; XL text at 320px wraps.

### Playtest fixes (2026-12-24, v99) ✅ (owner: "Fix all the problems the playtest finds")
An AI playtest of a full solo session found 19 problems, mostly in what happens after a Consequence. These notes replace older ones where they differ.
- **One card at a time** (`storyNextHTML` + `askCards`): Consequence (with *Spend N Power first*, *✓ Taken*) or unspent Power → *can your Hero defend?* → each Threat → statuses that get worse → a full Limit → a third camp activity's Consequences; "Then N more to answer".
  State lives on the turn, not the last entry: `owe` (a Consequence is due; cleared by `oweDone`, any `conseq` entry without `side`, or a rolled Consequence). `lastTurn()` skips reactions; a new scene carries only an untaken Consequence (`scene.carry`).
- **Reactions** (p. 162): `hitMe` records a status you were just given (`S.hits`), *🛡 React* opens a Reaction (`startReact`), and *Avoid incoming status* really lowers it (`cutHit`). `startAct` always starts an Action (`setMode`).
- **Threats** leave the list only when a Consequence is chosen (`nsSettle`; *It just happens* / *Not now*). A **Front's** Threat that happens moves it up a tier (`frontMove`, Vol. II p. 73).
- **Challenges**: *Foe status* offers each Limit to tap; a full Limit asks *out of the scene / it stays* (`limitKeep`); their status cards are small (`.tight`, *edit* opens the rest, `_stMore`). Tracking twice is refused.
- **Camp**: one expiry list (`campGroups`/`campTick`/`campExpire`); what is still ticked goes at *Finish camp*, with Undo. Tapping outside **pauses** the camp (`campPause`; *Back to camp* / *Leave it*, `campDrop`). Rest keeps a magic supply by default.
- **Reload** also keeps unspent Power, End chapter, a paused camp, Reaction / Quick and *Back to the journey* (`litm-resume`: `mode`, `how`, `jb`, `ec`, `cp`).
- **Newcomers** now really start and stay in Beginner mode (`showWelcome` saves it). Several different weaknesses may bring Consequences in one turn (p. 35 sets no limit); the same tag only once.
- Vignettes read well in the Story; messages (`#toast`) sit under the header; the Journey sheet has ✕ and Done.

### Narrator rules (2026-12-24, v98) ✅ — Core Book Vol. II pp. 8–111 (owner: "Fix all")
Code block *NARRATOR RULES* in `base.html`; every sheet is `#nsOverlay` (`nsOpen(kind)`/`nsDraw`/`nsClose`, one drawer per kind in `NS_DRAW`). Replaces older notes in this file where they differ.
- **Threats** (pp. 28, 34): list on the Scene tab (`S.threats`), shown on ACT step 1. After **any** action, even a clean success, the Story asks *Did that deal with the Threat?* (`askHTML`, entry `ask`): Yes · No, it happens (`threatHit` → its Consequences) · Not yet.
- **Weakness for Consequences** (p. 35): *A weakness gets in the way…* after an action, or from the Scene tab (`weakHit`): marks Improve, not a tag already used this turn, and it joins `dipped` for the reaction.
- **Quick / Detailed** (p. 31): switch on step 3 (`rollHow`; Full mode). Quick opens no Spend panel. A Journey vignette's 🎲 starts as Quick; every other action starts Detailed.
- **Tracked Challenges** (p. 107): *Track this Challenge* also adds its tags (`S.foes`; on the roller as −1 first, never burnable) and its Might (tap it on step 2 → the Might helper). *Make a Threat*, *It strikes* (Attack of Opportunity, p. 36), *Overcome or gone*. The Profile Builder has a tags field.
- **Story themes** (Vol. I p. 165, Vol. II pp. 38–42): card in the Backpack; blank, from a backpack tag, or one of the 12 Ravensdale companions. Tags count on rolls; scratched = gone; *Replace a theme* can adopt one.
- **What has passed?** (p. 21): offered at each new scene and on the Scene tab. Camp step 1 now also reviews the backpack, story themes, Challenges and Threats (Vol. I p. 180).
- **Your series** (☰): act I–III with harder CR dice (`crDice`, p. 71); *End the act* on the Revelations Oracle (3–4 dice, two highest); **Fronts** (pp. 72–75); **Secret Grace** (p. 78, added to a Sacrifice roll, then 0).
- **Statuses that get worse by themselves** (p. 105): tick on your status; the Story asks after each action.
- **A Way of Magic** (☰, optional, pp. 82–96): a price status and/or a supply status; tick ✨ above Roll. No supply left, or Power above it when capped, refuses the roll (`wayStop`/`wayPay`).
- **Display settings → Harder game** (p. 41): at most 3 power tags per roll (`litm-ui.cap3`); Hero Limit 5/4/3 (`litm-ui.hlim`).
- **Journeys** (p. 109): 1–6 steps (an older longer one keeps its length); *Failed, but you move on*.
- Also fixed: the Story's chapter heading wore the app header's green bar and stuck over it while scrolling (`header.ch-hd`).

### Oracle check fixes (2026-12-24, v97) ✅ — tables corrected to Core Book Vol. II pp.248–254 (owner: "Fix all")
- **Challenge Action**: Aggressor and Countdown have their own six results; every Role except Obstacle and Mystery (none in the book) shows its **Threat** line (`oracle.challengeThreats`, story entry `threat`).
  **Consequences**: Loss of Advantage results 1–6 as printed. **Blighted Badlands** places in the right order.
- **Premade Profile**: pick or roll an area; **64–66 rolls two areas** (`_or.areas`, `_or.twice`) and Places give a *Journey of d6 Vignettes*; vignette 6 draws from a random Journey (`drawVig`); *Roll in Locks & Traps* is
  rolled; **Open <Challenge>** jumps to its profile (`premadeLinks`).
- **The Dales table** (Hearts of Ravensdale p.418) appears as a second tab when the private book file is loaded: `premadeTables` reads it from the Lore chapter, so no book text is in the repo. Aldenweald and Craggen Highlands are picked, not rolled.

### Lore page rebuilt (2026-12-24, v96) ✅ (layout only — no text removed)
Owner: "so cluttered and such a long scroll" (78 boxes, 8 screens). Now **front page → book → chapter** (`_lore {v,src,title,find}`, `loreRender`):
- **Front page** (`loreHomeDraw`, ~1 screen): search · *Continue reading* (`litm-lore`) · **Quick rules** · one tile per book (`LORE_BOOKS` order + icon) · Guides (Action Grimoire, Tutorial, Run a game, Play with me).
- **Book** (`loreBookDraw`): chapters with short names (`loreShort`) and pages, under small headings (`loreGroup`: e.g. The Dales / Heroes, magic & crafting / Narrator’s secrets / Wake of the Oldways).
  A one-chapter book opens straight into it. **Chapter** (`loreChDraw`): *On this page* list, text, Previous / Next, Back.
- **Search** (`loreFindAll`) covers the Quick rules (`filterRef`, `#loreRules`) and every book: jump chips with counts, results per book with a snippet (4 + "N more"); opening one highlights the
  matches with a ‹ n of N › bar (`loreMarks`, `#loreFb`); Back returns to the same results. Tapping the Lore tab again goes to the front page; coming back from another tab keeps your place.
- `loreLibrary()` builds the shelf from `LITM_DATA.supLore` + `factions` (`factionBody`); chapters are drawn only when opened. This replaces the older Lore / Rules-tab layout notes in this file.

### Missing Vol. I rules added (2026-12-24, v95) ✅ (owner: "Fix all")
- **Sojourn** (p.181): Camp / Sojourn switch + Days / Weeks / Months (`campCtx.soj` 0–3). Reflect → a whole improvement (`owedImp`, `openDev(th,'improve',cb,{free:true})`; the
  Improve track is untouched), Camp Action Power +1/+2/+3 (rolled ones pre-set Situational). **Reflect on the Fellowship** is in the list (`value="fel"`).
- **Evolve** (p.190): needs a new type or Might (`th.might`, read through `mightOf(th)`; changing the type on the sheet clears it); tick extra parts to trade for improvements
  ("Choose an improvement" stays on the card until taken); **Expand it instead** replaces another theme (`expandOf`, `expandQuest`).
- **Extras count the title** as one of the three power tags (`tradeableParts`, pp.77, 192) — replacing used to give one Promise too few.
- **No double dipping** (p.162): `dipped` = tags of the last action, greyed in a reaction; *It's a different turn* clears it. Statuses are not affected.
- **Trade Power** (p.158): fold on step 3 (`#tradeBox`, Full mode, `trade` −1/0/+1). **Sacrifice** (p.159): ☰ → Make a Sacrifice (`openSacrifice`/`renderSac`, `SAC`), pays the price on the sheet.
- **Polar statuses** (p.170): `POLAR` pairs + each status's own *opposite* field (`st.polar`, Full mode); `giveStatusTier` cancels them (`exact` skips it).
- **Playing alone** (p.139): the wizard's Backpack step takes three tags (on by default in Solo Play). `#devOverlay`/`#specialOverlay` now open above the Camp sheet. `.plain` text is readable in dark mode.

### My books — private book pack (2026-12-24) ✅ (data only — no rule changes)
Owner: "Add everything to app". The repo and site are public, so the full book text is **not** published: it lives in one file, **`mist-books.json`**
(`_litm:'books'`), that the owner imports once per device: ☰ → *Data & sharing* → **My books (private file)** (`#booksOverlay`, `openBooks`/`drawBooks`/
`importBooks`/`removeBooks`/`closeBooks`). Stored in **IndexedDB** `litm-books` / store `packs` / key `pack` (`booksDB`; not localStorage — too big), merged into `LITM_DATA` at
start by `booksBoot` → `applyBooks` (adds by name + src; a Lore chapter with the same src + title is replaced; chapters sort by page).
- **Contents**: theme kits (7 Core Book kits the public data lacks — *Forged in War*, five Prodigious Ability kits, *Mastermind General*; 48 Dalish; 12 valley People
  kits; 32 Ways of Magic kits, `might`; Peddler's Cart), Dalish + Cart tropes (with `desc`, `src`), the 18 *Wake of the Oldways* Challenges, *Harvest Hag*, Cart
  Challenges (12), Journeys / vignette sets (12 in all), the books' General Stores, and full-text Lore chapters of Core Book Vol. I and II, Hearts of Ravensdale and the Cart.
- **Lore is lazy**: a chapter's text is only drawn when opened (`loreText` for searching, `loreBody` to draw).
- **Wizard**: tropes grouped by book with their description; a kit's Might shows in the kit list ("Greenkeeper · Origin").
- **5e Crossover Tool** (D&D 5e → Hero): class / spell-list / race / ability / background theme kits. A kit may carry `pick` (power tags to choose, default 2) and
  `note` (shown in the wizard); spell lists use `pick:3` and leave the title empty, as the book says (p. 4). A theme with power tags but no title shows its type.
- Wizard: changing kit or type now also drops a Quest that came from the previous kit (one you typed stays).
- **Rebuild the pack**: run `_build/extract/xover.py`, then `mkpack.py` (with `pack.py`, `cart.py`; needs the archive's JSON). Never commit `mist-books.json` (git-ignored). A copy is in the private
  *Mist book archive* Artifact. Totals 2026-12-24: 145 theme kits, 42 tropes, 40 Challenges (incl. 5 Winter + 5 Halloween Creature Pack), 12 Journeys, 58 Lore chapters. Every kit a trope names now exists.
- Kit tag fixes in the public data (checked against the book): *Skirmisher*, *Dockmaster*, *Archfiend of Bedlam* each had one tag split in two.

### App-level
- **Multi-hero roster** (create / switch / delete). Deleting the **last** Hero opens the Welcome gallery (`showWelcome`) instead of
  leaving an "Unnamed Hero" slot; picking a Hero there replaces the blank placeholder.
- **Export / import** a hero as JSON.
- **Share / sync a Fellowship** — ☰ menu **Share Fellowship** writes a `{_litm:'fellowship',
  fellowship, relationships}` JSON file; **Import / sync Fellowship** reads one and (after a
  confirm) replaces this hero's Fellowship card + relationship table with the shared copy.
  `exportFellowship`/`importFellowship`, `#fellowFile`.
- **Undo / redo + autosave indicator** — ↶ / ↷ header buttons. `save()` snapshots `{roster,
  activeId}` (coalescing bursts within 1200 ms; stack capped at 40) into `_undo`; `undo`/`redo`
  swap snapshots via `_restore` (writes localStorage directly + `renderAll`). Hero-switch resets
  the baseline so navigation isn't an undo step. A header **save-dot** flashes "Saving…" → "✓ Saved".
- **Light/dark** theme (manual + auto), iOS safe-area aware, installable PWA, fully offline.
- **PWA update banner** — when the service worker installs a newer version, a bottom banner
  ("New version ready — tap to update") appears. **Update** posts `SKIP_WAITING` to the waiting
  worker and reloads once on `controllerchange` (guarded so it reloads exactly once); **✕**
  dismisses it. Wired in the SW-registration block (`showUpdateBanner`/`applyUpdate`/
  `dismissUpdate`, `#updateBanner`); detects both an already-`waiting` worker and a fresh
  `updatefound`→`installed` transition (only when the page is already controlled, so first
  install is silent).

---

## Roadmap — *based solely on the game's rules*

Every item below corresponds to a real subsystem in the Core Rulebook. Ordered roughly by
value-to-a-player and build cost. None require invented mechanics.

### Phase 2 — Guided Character & Fellowship Creation ✅ DONE (2026-06-05)
Shipped as the **Hero Creation Wizard** (see Implemented Features). All three creation paths
(Simplest / Quickest-tropes+kits / Detailed-themebooks), General Store, Fellowship kits +
relationship tags, and the Origin-start nudge are in. Data: 28 tropes, 112 theme kits, 20
themebooks, 20 special-improvement sets, 6 fellowship kits — parsed from the Core Book.
- [x] Tropes picker (28, incl. Dales tropes)
- [x] Theme Kits (per-type, choose 2 power + 1 weakness, suggested Quest)
- [x] Themebooks (Detailed Way, 20 questionnaires)
- [x] General Store (curated suggestions + trope backpack)
- [x] Fellowship creation (6 kits + **per-fellow relationship table**: a row per fellow Hero
      with name + tag; suggestion chips fill the last row)
- [x] Origin-start nudge (warns on Adventure/Greatness picks)
- [x] **Polish pass (2026-06-05):** rewrote kit power/weakness parsing in `parse_litm.py`
      (line-group split + glued-marker handling + saying/wrapped-quest detection) — down from
      ~37 artifacts to **1**; added the per-fellow relationship table.
- [ ] *Remaining follow-up:* expose
      **Special Improvements** (already in `LITM_DATA.specials`) as kit-creation hints.

### Phase 3 — Theme Special Improvements & Quintessences ✅ DONE (2026-06-06)
*Special Improvements **and** the Quintessence picker now ship. The Quintessence list (18,
name + verbatim effect) was sourced from the Core Book via NotebookLM and lives in
`_build/quintessences.json` (merged into `LITM_DATA.quintessences` by `inject.py`).*
- [x] **Special Improvements** — each of the 20 theme types has exactly **5**; selectable
      (each once). Replaced the free-text box with a real **picker** (🔖 modal `#specialOverlay`,
      `openSpecialPicker`/`renderSpecialPicker`/`toggleSpecial`, data via `litmSpecials(type)`)
      that records the chosen improvement and its rule benefit on `theme.specials:[{name,desc}]`.
      Chosen ones render as removable cards; a Notes box preserves the legacy `special` string.
      Works on themes **and** the Fellowship card.
- [x] **Quintessence** picker at a Moment of Fulfillment — the guided MoF picker (`renderMoF`)
      lists all 18 Quintessences (name + verbatim effect), tap-to-choose with already-owned
      ones disabled, plus a custom/notes box; claiming appends "Name — effect" to the Hero's
      Quintessences. Also surfaced in the searchable Reference tab (`renderQuintRef`).
- [x] Encode *Beyond Luck* in the roller — when the hero has it (`hasQuintessence`), double
      ones no longer auto-miss and the outcome shows a "✨ Beyond Luck" note. *(Other
      Quintessences with a `mechanical` note — Larger Than Life, Loyal Companion, Lucky Bastard,
      Virtuoso, etc. — are once-per-session / contextual player choices, left as recorded text
      rather than auto-applied; revisit if a manual-trigger UI is wanted.)*
- [x] *Data-gap follow-up done (2026-06-06):* the **5th** Special Improvement for **Personality,
      Influence, Destiny, Companion, Possessions** (parser dropped one each) is now supplied by
      `_build/specials-override.json` and merged in `inject.py` — all 20 types have 5.

### Phase 4 — Theme Development automation ✅ DONE (2026-06-06)
Shipped as the **theme-development overlay** + **Moment of Fulfillment** prompt (see Implemented
Features → "Theme Development automation"). The MoF reward now runs the guided **Quintessence
picker** (Phase 3 ✅).
- [x] Auto-prompt at the **3rd Improve** (gain improvement, reset track), **3rd Milestone**
      (theme evolves → mark Promise), **3rd Abandon** (theme replaced → mark Promise + trade
      parts for improvements). *(Also a persistent **Resolve** button when a track sits at 3.)*
- [x] **Promise trading** helper — +1 Promise per power tag beyond 3, per weakness beyond 1,
      per Special Improvement traded; triggers the Moment of Fulfillment prompt on filling 5
      (resets Promise carrying over the overflow, bumps Fulfillments, captures a Quintessence).
- [x] **Quests & Transformations** guided flow (evolve vs replace: new title/type/Might,
      revise tags/quest; evolve keeps tags & Special Improvements, replace resets the theme).
- [x] *Follow-up done (2026-06-06):* the free-text Quintessence capture at a Moment of
      Fulfillment is now the guided **Quintessence picker** (Phase 3).

### Phase 5 — Play-loop helpers (player-facing) ✅ DONE (2026-06-08)
Shipped as the **Action/Reaction toggle + burn-scratch + interactive Effect-spender** (see
Implemented Features → "Play loop").
- [x] **Reaction roller** — mode toggle; 10+ Power+1, 7–9 lessen only, 6− take as-is.
- [x] **Effect spender** — interactive "spend your Power" panel; deducts rulebook costs and
      applies results to the sheet (give/reduce status, add backpack tag, recover/scratch tag).
- [x] **Status apply/stack/reduce engine** wired to spending Power (`giveStatusTier` spills to
      the next free box; `reduceStatusByAmt` shifts marks left).
- [x] **Burn-on-roll** scratches the burned tag on roll confirm (`scratchTagById`).
- [x] **Group / help actions** (2026-06-08) — the **🤝 Help from other Heroes** section on the
      Roll tab lets the acting player add ally-invoked tags (each cycles +1 / 🔥+3 / −1 / off),
      combined into Power (`helpTags`/`renderHelp`). A foe **group/Challenge's Might** is entered
      via the Situational ± stepper (hint updated). Player-side; transient, cleared on hero switch.

### Phase 6 — Scene & session context (still player-side) ✅ DONE (2026-06-08)
Scene board + Camping/Sojourn shipped; only the Journey montage remains.
- [x] **Scene tracker** — current stakes, challenges/threats in view, and the game loop
      (Establish → Action → Consequences) as a lightweight selector. Shipped as the 🎬 Scene
      card on the Tracking tab (persisted in `sceneBoard`).
- [x] **Camping & Sojourn** wizard — expire story tags → establish place → 2 activities (3 with
      Consequences): **Rest** (un-scratch power tags + reduce statuses), **Reflect** (mark
      Improve), **Camp Action** (advisory); then recover a Fellowship power tag or renew a
      relationship tag. Shipped as `#campOverlay` (see Implemented Features → "Camping & Sojourn").
- [x] **Journey** montage helper (2026-06-08) — a guided overlay (`#journeyOverlay`,
      `openJourney`/`renderJourney`/`closeJourney`) opened from the Scene card + ☰ menu: set a
      **destination** and **legs-to-arrival** box track (Limit 2–10), a **⏳ time-passes** counter
      (the journey clock), and a list of **Vignette Challenges** — each with a 🎲 (jump to the Roll
      tab for a Quick action) and a ✓ that clears it and advances a leg. "✓ Arrived" at the Limit.
      Persisted per hero in `journey`.

### Phase 7 — Reference & onboarding ✅ MOSTLY DONE (2026-06-06)
Shipped the **searchable Reference tab** (see Implemented Features → "Reference tab"): live
filter, a Might/Favored/Imperiled mechanic explainer, an Action-Grimoire effects/cost browser,
and a Getting-started onboarding guide — all grounded in rules already encoded in the app. The
remaining items need Core-Book/notebook source text not reachable in this environment.
- [x] **Action Grimoire** browser — searchable effects/cost reference **plus the Core-Book's
      verbatim worked examples** ("Climbing up a ledge", "Taming a wild beast", "Resisting a
      spell of beguilement", …) grouped by scenario, sourced via NotebookLM into
      `_build/grimoire.json` and rendered by `renderGrimoireRef`. ✅ (2026-06-06)
- [x] **Might / Favored / Imperiled** explainer — the mechanic (task-Might vs your Might → ±3/±6),
      **plus the rulebook's per-Might example-action table** (Climb/Archery/Performance/Sneak/
      Craft/Heal at Origin/Adventure/Greatness), sourced via NotebookLM into
      `_build/might-table.json` and rendered by `renderMightRef`. ✅ (2026-06-06)
- [x] Built-in **tutorial** ✅ (2026-06-06) — the Gerrin walkthrough; **reworked into a hands-on
      interactive guided tour** (2026-06-08). `openTutorial` now offers an intro with the **▶ guided
      tour** (a 15-step coach-mark tour over the live app that loads the Gerrin ready-made Hero and
      drives a real action loop — invoke tags, roll, spend Power, statuses, progress, development —
      then restores your Hero; `#tourLayer`/`TOUR_STEPS`/`startTour`/`finishTour`) and the original
      **📖 paginated reader** (`renderTutorial`, `LITM_DATA.tutorial`). *(Follow-up: optional
      auto-open on first run.)*
- [x] **5E D&D crossover** (2026-12-24) — the 5e Crossover Tool's kits and text, in the private book pack.
- [x] ✅ **Action Grimoire supplement** browser (`#agOverlay`/`renderAG`) — the standalone book's
      full action catalog, searchable. **Complete** (2026-06-06, full PDF extraction via Gemini):
      all **19 leaf action sections (101 entries)** + the **Common Consequences** & **General
      Considerations** prose, in `_build/action-grimoire.json`.
- [x] ✅ **Phase B — action→roll bridge** (2026-06-06): each Grimoire action card has a **🎲 Use
      in a roll** button (`useAGAction`); it loads the action into `agAction` and jumps to the Roll
      tab, where a 🎬 panel (`#agRoll`/`renderAgRoll`) shows its Power **help/hinder suggestions as
      a tap-checklist** (each ticked = ±1 in `computePower`, alongside your real tags; no fuzzy
      matching). After a Success the spend panel is **seeded** with the action's **Success effects**
      (reference) + **Extra Feats** as one-tap −1-Power buttons; on a 7–9 / 6− the outcome lists the
      action's **Consequences**. A ✕ clears the loaded action. Transient (no persistence/localStorage).

### Phase 8 — Narrator-adjacent (optional / separate companion)
*Out of scope for a pure player app, but defined in the rules — consider a sibling Narrator
app rather than bloating this one (cf. the TOR2E Loremaster companion).* 
- [~] **Challenge / adversary profiles** — *(ready-made: all 72 Core Book + 64 Hearts of Ravensdale + 5 Beaver Kin profiles are in Oracle → Ready-made Challenges, 2026-12-18; a Narrator-side editor is still open)* — Might-by-aspect, tags & statuses, Limits, Special
      Features, Vulnerabilities (e.g. the Winter Creature Pack: Wintershade, Mylings, icy
      crossings — already in the notebook).
- [x] **Frames of Play** (v98) — acts of a solo *Mountain* series and *Crossroads* **Fronts**: ☰ → Your series.

### Cross-cutting / tech debt
- [x] **Share / sync a Fellowship** (2026-06-08) — ☰ **Share Fellowship** exports a
      `{_litm:'fellowship', fellowship, relationships}` JSON file; **Import / sync Fellowship**
      replaces this hero's Fellowship card + relationship table with it (`exportFellowship`/
      `importFellowship`).
- [x] PWA **update banner** ("New version ready — tap to update") posting `SKIP_WAITING` —
      done (2026-06-06). Reloads once on `controllerchange`; first install stays silent.
- [x] Per-status **custom Limit** (Challenges can have Limits 1–6; Heroes are always 5) —
      done (2026-06-06). `limit` field + selector; `statusLimit()` defaults legacy/unset to 5.
- [x] **Undo/redo + autosave indicator** (2026-06-08) — ↶/↷ header buttons over `{roster,activeId}`
      snapshots (coalesced, cap 40); a header save-dot flashes "Saving…" → "✓ Saved".
- [x] **Status owner — 🧍 Me vs 👹 Foe** (2026-06-09) — per-status owner + optional target; the
      Tracking list groups foe statuses by target; foe statuses show marked 👹 on the Roll tab and
      only count when tapped; the Spend panel can inflict a tracked foe status. A small step toward
      the Phase-8 Narrator/adversary side, kept player-side. (See Tracking → "Status owner".)

---

## How to verify locally
```bash
cd "Legend in the Mist"
python3 -m http.server 4178      # then open http://localhost:4178/index.html
```
Or just open `character-tracker.html` directly (`file://`) — it runs without a server; only
the service worker / install prompt needs http(s).

## Committed specs (`scripts/`) — run `bash scripts/test.sh`
Two dependency-free Node specs (built-ins only; no npm install) guard against opposite mistakes.
Both exit non-zero and **name the offenders**, so they work as a pre-commit hook / CI gate.
They are deterministic — **do not** wrap them in a retry loop.

- **`scripts/coverage.js`** (source document → code) + **`docs/coverage.json`** — checks the app still
  implements documented rules features. Fails if any `implemented`/`partial`/`unknown` entry's
  **marker** (a code substring that would vanish if the feature were removed) is missing from
  `character-tracker.html`, if an entry lacks `source`/`marker`, or if a non-`implemented` entry lacks a
  `note`. Prints per-status counts. **122 entries** (116 implemented / 2 partial / 3 deliberately-omitted
  / 1 unknown).
  - ⚠️ **`docs/coverage.json` is SEEDED from this CLAUDE.md, NOT verified against the Core Rulebook**
    (the rulebook text isn't in this repo). So `_meta.omissionDetectionActive=false`: a genuine rulebook
    requirement never written into the docs is *absent from the list and undetected*. This buys
    **regression** detection (an implemented feature losing its marker) but not **omission** detection.
    To make omission detection real, obtain the Core Rulebook and add entries section by section
    (new requirements start `unknown` until their marker is found). This proves a *mapping*, not
    correctness — a marker can exist while the code holds wrong values.
  - `partial` entries (each with a note): `quintessence-mechanics` (only Beyond Luck auto-encoded),
    `creation-general-store` (curated aid,
    not the verbatim book table). `deliberately-omitted`: Narrator challenge profiles,
    bestiary, 5E crossover (all null-marker, Roadmap Phase 7/8). App-level features (roster, export,
    undo, PWA, onboarding) are intentionally **not** in coverage — they aren't rulebook requirements.
- **`scripts/reachability.js`** (code → user) — static analysis of `character-tracker.html` for
  shipped-but-unreachable surface. Six classes: **1** orphan functions, **2** inert controls (handler →
  undefined name), **3** broken `$()`/`getElementById` id refs, **4** broken `showTab` targets, **5**
  missing shipped files (sw precache / manifest icons / `<link>`/`<script src>`), **6** unopenable/
  unclosable overlays. Currently **all zero**.
  - **False-positive traps already handled** (don't re-investigate): runtime-assigned ids (`el.id='x'`)
    and ids emitted inside `innerHTML` template strings are collected into the id universe; concatenated
    ids (`'x-'+n`) are skipped (literal reads only); method-call tokens (`.click`/`.getElementById`) are
    in `BUILTINS`; **runtime-created overlays** (the wizard's `wzOverlay`, shown via a local var
    `ov.classList.add('show')` not a literal id — the "variable-reference not literal" trap) are treated
    as self-managed when their id is set via `.id='…'`.
  - **Known gaps** (documented, accepted): a purely-recursive orphan function references itself so it
    counts >1 and wouldn't be flagged; class 6 proves a programmatic show/hide path exists, not that a
    *visible* exit control renders (needs DOM). Deliberate exemptions go in the `EXEMPT` object **with a
    reason**; there are none at present.
  - **Proven to fail** (Step 3): breaking a marker makes coverage name `[outcome-tiers]` and exit 1;
    injecting an unreferenced `__ORPHAN_DEMO__` makes reachability name it under class 1 and exit 1.

## Play bots (`play-bots`, dev-only) — `npm run bots:quick` / `npm run bots`
Installed 2026-11-28 from `arti47/play-bots` (`npx --yes github:arti47/play-bots init --game litm`). Dev tooling only —
the shipped app stays single-file / dependency-free. Added: `package.json` (devDeps `play-bots` pinned to
`github:arti47/play-bots#v1.0.0` + `playwright-core`; scripts `bots`, `bots:quick`), `package-lock.json`, the **starter
adapter** `bots/adapters/litm/` (a "wanderer" that taps through the app; core reports JS errors, dead ends, sideways
scroll), `.claude/agents/solo-rpg-playtester.md` (AI playtester subagent), `.claude/skills/play-bots/SKILL.md`, and
`.gitignore` (`bots/reports/`, `bots/.drive/`, `node_modules/`). `npx play-bots doctor` ✓. Report → `bots/reports/latest/index.html`.
**Tracks `main`** (2026-11-28, `init --main`): devDep `github:arti47/play-bots#main`; `pretest`/`prebots`/`prebots:quick` run
`play-bots latest` (falls back to installed copy offline); `npm run bots:update` reinstalls from `main`. Adapter unchanged; quick run clean.
**Rules inventory + mutants (2026-12-12):** `bots/adapters/litm/rules.js` — **44 rules** (36 checked · 5 manual · 3 gaps, each
with a Core Book / Oracle cite); every referee check reports via `ctx.verify(bot, ruleId, findings)` (`report`/`bad`/`ok` in
`flows.js`/`flows2.js`), so each run prints *Rules coverage* (quick: 34 of 44 exercised). **8 mutants** in `index.js`
(10+→13+, burn +2, no status spill, zero status kept, camp half rounded down, reaction without +1, weakness without Improve,
evolve without Promise) — `npx play-bots mutate`: **8/8 caught**. To exercise them the bots now: burn at least once per bot,
stack onto an existing status half the time, sometimes reduce a status to zero, add a weakness tag ~35% of acts, and (table)
open each scene with two Reactions. Upstream: the false `no-update-prompt` is filed as arti47/play-bots#1.
**play-bots 1.7.0 (2026-12-18)** — devDep `github:arti47/play-bots#v1.7.0`; scripts `bots:explore`, `bots:health`, `bots:rules`,
`bots:ui`, `bots:trends`, `bots:ux`, `bots:ux:all`. Every check on:
- **Functionality** — `bots:explore` (30 screens; 1 dead end found → guide ✕ added), `bots:health` (saves `bots/saves/v79.json`, update,
  20-session soak, speed budgets `{loadMs:6000, bytes:1.6MB, requests:20}`, offline; `health` block in `index.js`); history in
  `bots/history/`, `bots/regressions.json`. No network modes → no phone-each chaos.
- **Rules** — `rules.js` **46 rules** (cites "Rulebook — <chapter>, p. N"; 18 still without a page — Oracle supplement / app-only),
  `rulebook.js`: `setDice` hook (wraps `rollDice`/`cmpAsk`/`#or_yn`, no app change), **dice** (2d6 faces/sum/success rate, Yes/No bands,
  600 rolls), **23 cases** (Gerrin p.150 example, 10/9/7/6 edges, double 6 imperiled, double 1 favored, Minimum One, Might ±3, burn +3,
  reaction min 2 / +1 / lessen-only, Oracle bands incl. Power), **random** ready-made Heroes, **data** (planted thresholds / burn / Might /
  reaction / Oracle bands all caught). `npm run bots:rules`: **0 fail · 0 warn**; no rulebook mismatch found.
- **UI** — `ui.js`: 23 screens (Welcome, preview, wizard, Story, Oracle answer, Scene, Hero view/edit, ACT 1–3, 10+/7–9 results, Camp,
  Journey, Lore, Action Grimoire, Oracle, More tools, Menu, Display settings, roster), masks `#toast`/`.save-dot`, JPEG; **92 approved
  pictures** in `bots/approved/ui/` (all viewed). Accepted: Welcome gallery/preview overlap (own scroll box / fixed preview), fixed
  Roll/*Back to the story* poking out on portrait phones. Advice only: 15 text sizes, main-button look varies, close-button sizes.
- **UX** — tasks repeat ×3 for the learning curve (`u.attempt`; later tries start from the Story); `terms` (owner-confirmed rulebook
  words). All 23 personas (161 runs): **0 fail** after fixes; learning curve fewer taps every task (first roll 8→6→6, Oracle 4→1→1);
  every interruption (reload / week later / call / rotate / offline) carries on with no lost work. Remaining warns: rulebook jargon
  (explained by ⓘ), keyboard Tab distance on Roll/Spend, child reading level in Camp, Lore tutorial button height — all **owner-accepted 2026-12-18** in `ux.accept`; `meta-viewport` stays an owner decision. Rules without a page number are owner-accepted as-is.
**Pinned to `v1.3.1`** (2026-12-12, `init --update`): devDep `github:arti47/play-bots#v1.3.1` (`play-bots latest` is a no-op on a
tag pin; `bots:update` still moves to `main` if wanted). Added scripts `bots:ux` / `bots:ux:all` and `.claude/agents/ux-stranger.md`.

### UX bots (`npm run bots:ux` quick 4 personas · `npm run bots:ux:all` all 21) — `bots/adapters/litm/ux.js`
Personas play newcomer tasks from a **first launch** (`firstLaunch:true` → Welcome sheet) by **visible label**; every tap is
checked (dead ends, feedback, unnamed controls, jargon, reading level, tap size, thumb reach, contrast, axe…). Report →
`bots/reports/ux/index.html` (git-ignored). Tasks (budget taps/s): **first-roll** (pick Gerrin → type intent → Act → Stealthy
step → Next › ×2 → Roll → Back to the story, 9/40) · **ask-oracle** (tick *I'm playing solo* → Ask, 4/25) · **note** (3/20) ·
**spend-power** (Act → Detail · 1 → Done, 12/50) · **status** (Scene → ＋ Add status → name → box 2, 6/30) · **look-up** (Lore
search "might", 3/20) · **camp** (End chapter → Rest → Confirm Rest → Finish camp → "Chapter 2", 6/30). **Jargon** 18 words
(Power, Might, Favored, Imperiled, Promise, Quintessence, Fellowship, Oracle, Consequences, scratch, burn, status, tier, Limit,
2d6, Milestone, Quest, weakness) with plain words. Selectors: explained `.infodot`/`:has(> .infodot)`/`.ref-sec`/`.howto`/
`.hint`; result `#outcomeFlash.show`/`#outcomeBox`/`.yn-seal`; nav `#nav`; help `#helpBtn, .infodot`; dialog `.overlay.show`/
`#tourCard`/`#coachBar`; screen `section.panel.active`; route = `body[data-tab]` + open sheet heading. `level` maps persona
new→`litm-ui.mode` *beginner*, others → *full*. **Undo** case: delete a backpack tag in Edit sheet → header *Undo*. **Update**:
`sw.js` → `#updateBanner.show`. **Quiz** (2d6 + Power; 10+ clean success; current Promise). `accept: []` — nothing accepted yet.
**Follow-up (2026-12-13):** tap-guard radius for screen changes narrowed to 20px (the 48px version broke the walkthrough's
quick Story-tab → *Act*), Add-button debounce + guard, Yes/No stamp width cap. Walkthrough **94/94** again; quick UX personas
**0 fail**; full 21-persona run before the last two fixes: 145/147, 1 fail (320px stamp, now fixed).
**After the AI-stranger pass (2026-12-13):** ease **98/100**, **145/147** runs finish, **1 fail** (chaos persona: status box
after its own back press / reload) · **227 warn** (167 rulebook jargon, 40 `meta-viewport`, 3 child reading level, 2 parent-child
reload `lost-place`, 1 `no-primary`, the false `no-update-prompt`). `npx play-bots mutate` 8/8; quick bots clean.
**After pass 3 (2026-12-12):** ease **98/100**, **147/147** runs finish, **0 fail · 218 warn** (172 rulebook-wording jargon,
40 axe `meta-viewport`, 3 child reading level in Camp, 2 Hero `no-primary` — now `accept`ed with the reason in `ux.js`, the false
`no-update-prompt`), 0 lost-place after interruptions.
**First baseline (2026-12-12, all 21 personas × 7 tasks):** ease **91/100**, 139/147 runs finish, **11 fail · 890 warn**, 0 budgets
broken. Quick personas: every task finishes. Fails found: a double tap
on a Welcome-gallery hero / *Finish camp* **taps through** onto the screen behind (opens Camp / switches tab); phone-landscape
icon-only nav tabs have **no accessible name**; Lore's Might table **overflows at 320px**; an Oracle entry with one very long word
**overflows** (`.se-res` doesn't wrap); a double tap on a status box clears the tier it just set. **All fixed 2026-12-12** — see
*UX-bots pass* under Implemented Features; `.plain` added to `explained`.
**After the fixes (2026-12-12, all 21 personas):** ease **97/100**, 145/147 runs finish (the 2 left are the parent-child
persona's own reloads → `lost-place` warnings), **0 fail · 338 warn**, undo check passes. **After pass 2:** ease **98/100**, **0 fail · 274 warn**, no small-target or cut-off
left. Remaining warnings: jargon in rulebook wording, axe `meta-viewport` (owner decision) + overlay `region`, roll button above
thumb reach on step 3 (accepted), 2 `no-primary` (Hero on tablet/chaos), the parent-child reload `lost-place`, reading level
for the child persona, the false `no-update-prompt`. Known false warning:
`no-update-prompt` — the harness's route-based sw.js bump never reaches the SW update fetch (the banner shows when `sw.js` really
changes, verified). Adapter lessons: on ≥900px the ACT flow has no *Next ›* (all steps shown); tap nav tabs by label, not
`{tag:"tab"}` (that hits the first tab).

**Ported (2026-11-28)** — the bots now play real chapters:
- **Modes** (one device, one player seat; the Narrator has no screen in this app): `solo` (GM-less solo journaling —
  Solo Play on, the bot asks the Oracle) and `table` (player at a Narrator's table — no Oracle; Narrator threats arrive as
  Reactions and Consequence statuses). Quick = 1 session × 2 scenes × 4 beats; full = 3 × 3 × 8.
- **Session script** (`bots/adapters/litm/index.js`): pick a ready-made Hero from the Welcome gallery → per beat (play-style
  intent) **Act** via the composer (step 1 invoke 1–3 tags, sometimes hindering, sometimes burn one · step 2 Might ·
  situational ± · step 3 roll) → spend Power (status / reduce / backpack / detail / feat) → on 7–9/6− write the
  Consequence + often suffer a status on the Scene tab · or **React** · **Ask** (solo) · **Note** · **New scene**;
  chapter end = **End chapter → Camp** (Rest, then camp actions up to and one past the limit).
- **Referee** (`referee.js`, from the Core Rulebook + Oracle supplement, not app code): Power math (tags ±1, one burn +3,
  highest helpful − highest hindering status, Might, situational, help), one burn per roll, outcome tiers incl. double 6 /
  double 1 / Beyond Luck, Power to spend (Rule of Minimum One; Reaction Power+1 / lessen / none), burned + single-use tags
  scratched, status stacking (spill right) + reduce (shift left), Effect costs vs Power left, Rest −1 tier + recovered tags
  invocable again, camp activity limit, Oracle Yes/No bands. Consistency: each roll adds exactly one Story turn with the
  same total; Consequence/camp entries appear. Invariants: no sideways scroll, statuses 6 boxes & tier = highest box,
  Power finite, Power left ≥ 0.
- **App tags** (invisible `data-bot`/`data-bot-*`, in `_build/base.html`; no behaviour change): `tab`, `act-step`,
  `act-next`, `roll-mode`, `might`, `sit-up/down`, `roll-tag` (id/kind/base/tier/sel/burn/single/foe/label), `roll-burn`,
  `roll-power` (power/might/sit/help/ag/mode), `roll-go`, `roll-result` (d1/d2/power/total/tier/reaction/spend/beyondluck/
  burned), `spend` (left/total/reaction), `spend-effect`, `spend-done`, `status` (id/name/owner/target/limit/tier/boxes),
  `status-box`, `status-add`, `story-entry` (`botE(e)`: id/kind/tier/total/power/dice/reaction/seal/result), `cmp-text/act/
  ask/note`, `story-new-scene`, `story-end-chapter`, `next-write-conseq`, `next-spend`, `back-to-story`, `wc-hero`,
  `wc-solo`, `camp` (used/limit/fel), `camp-rest-tag`, `open-camp`; reduce-picker `<option data-bot-id>`. Spend-form/camp inputs are mapped by id in `screenMap`.
- **Proven to fail**: planting a 10+→11+ threshold, a no-spill status stack and a burn worth +2 each produced named
  `rules` findings. **First finding fixed (app bug):** camp allowed unlimited activities → now `campFull()` refuses
  Rest/Reflect/Camp Action past 2 (3 after Consequences) and the buttons disable (coverage `camp-activity-limit`).
- Current: quick + full runs clean (full-run reduce misfire with duplicate-named statuses was a bot mistake → options tagged by id).
- **AI playtest + rules pass (2026-11-28)**: the `solo-rpg-playtester` played a full solo chapter; findings checked against
  the Core Rulebook (owner's NotebookLM answers, cited pages) and fixed: Reaction 10+ **min 2 Power** (was 1); 7–9 reaction
  **lessen-only** Effects; status at 0 **removed**; Rest per-status **Expires/−1/Persists**, scratched story tags not
  recovered; 3rd camp activity **at the expense of Consequences**; Camp Action **spend ⌈P/2⌉** (1+ Power) or roll + resume;
  foes' statuses expire at camp; **Spend N Power** on the 7–9 prompt; "Roll again" Consequences resolved; Yes/No **Power**;
  roll chips `role=button`/`tabindex`/`aria-pressed`/`aria-label` + Enter/Space; camp checkboxes labelled; dock reads "Roll
  Reaction"; neutral threats placeholder; gallery pick replaces a blank Hero. Adapter: `drive.goRoute`, referee updated
  (min 2, lessen costs, zero-removal, camp half, Yes/No Power), flows drive Rest selects + Camp Action spends + lessen. New
  tags: `spend` `lessen`/`camp`, `camp-rest-status`, `camp-act-power`, `cmp-pow`, `back-to-camp`. 6 new coverage entries.
- **Rules verification pass 2 (2026-11-28, owner's NotebookLM answers, 22 questions)**: confirmed Effect costs, stacking,
  same-name stacking, Limits, Might ±3/±6, burn-one, 7–9 minimum. Fixed: single-use tags can't be burned; extra feat only
  after a main spend; Improve auto-marked per invoked weakness; Improve options (weakness add/remove, reset A/M, Promise);
  Abandon = automatic Promise + nascent title-only theme; MoF six choices; Push your luck +1 Power. Referee/flows: no burn on
  single-use, feat gating. Tag: `push-luck`. 4 new coverage entries.
- **AI playtest 2 (2026-11-28)** — Oracle tools, Journey, development → MoF, Fellowship camp step, live double 6/1, Camp
  Action both ways: rules all matched. UI fixes: **Profile Builder → 👹 Track this Challenge** (named; each chosen Limit
  becomes an empty foe status track with Limit = its cap — was a pre-marked "taken out" status); Adventure/Greatness
  steppers start from the Hero's themes; camp's own button is **🏕️ Finish camp**, hidden while a Camp Action spend is open;
  **roll selections, help tags, Might and situational reset after every roll** (`rollDice`); development **milestone cards
  are logged once on completion, saying what was gained** (`devCard`; MoF card on claim); **Conflict single-column re-rolls
  are logged** and the 🎲 buttons are labelled; **Journey vignette 🎲** carries the vignette as the intent and the Story
  offers **🧭 Back to the journey** (`_journeyBack`); Oracle Consequence/Challenge-Action lines get the right action
  (`oracleActsHTML`: "Hero is X or Y" / "(short-on-coin)" → ＋ status with a tier prompt (`oracleGiveStatus`); instructions
  → ✍ Write it as a Consequence (`oracleWrite`); "(add a negative tag)" and plain lines → scene tag) — no instruction is
  ever added as a tag; single-use chips show ① before the roll. Rules questions on Conflict "Roll again twice", Mighty
  aspect count, last-weakness removal, 3rd-activity Consequences and Journey "time passes" sent to the owner (NotebookLM).
- **Rules pass 3 (2026-11-28, owner's NotebookLM answers)**: Profile Builder **Mighty aspects** = Adventure − 1 + Greatness,
  or with 0 Adventure move 1 Greatness down (total unchanged) (`pbMighty`, shown as "N Adventure · M Greatness"); a Challenge
  **enters with its own statuses totalling CR** (Step 4 input "armoured-2, alert-1", live sum check `pbStsNote`; Track this
  Challenge adds them as marked foe statuses, Limit 6, beside the empty Limit tracks). **Not specified by the book → app
  calls:** Conflict "Roll again twice" rolls the column twice more and shows both; removing a theme's last weakness stays
  allowed; after a camp with a 3rd activity the Story prompts **"take its Consequences"** (`_campConseq`, cleared by a written
  Consequence or Done); Journey **time passes** explained as the *time-passes* progress status (warning at tier 4, per the
  Consequence Oracle). 2 new coverage entries.
- **Bots cover the rest of the game (2026-11-28)** — new `bots/adapters/litm/flows2.js` + `fixtures/fellowship.json`; each
  session now also: **imports a Fellowship** (☰ Import, `#fellowFile`), and (solo) runs the **Conflict** oracle (whole scene +
  a column re-roll → 2 story entries, valid d66s), **Consequences** ×4 (valid d66/d6; "Roll again twice" → 2 deeper rolls,
  "Roll again and also" → 1), a **Revelation** (lands as "Revelation · Act N"), the **Profile Builder** (starts from the Hero's
  Adventure/Greatness themes; Mighty = Adventure − 1 + Greatness or Greatness moved down; CR 1–5; Limits CR+1/CR/CR−1;
  **Track this Challenge** → empty Limit tracks at their caps + starting statuses at their tiers); the **Journey** (3 vignettes,
  each ✓ advances one leg, one "Arrived" card); **development** — weakness invoked → Improve +1 per tag (p.186) and, at 3,
  the Improve flow (new power tag / weakness / reset A&M / Promise; track resets); **Milestone** → evolve (+1 Promise, track
  resets); **Abandon** → replace (+1 +extras Promise, nascent title-only theme); **Promise → 5** → **Moment of Fulfillment**
  (Fulfillments +1, Promise reset with overflow); **camp step 4** (recover a Fellowship tag or update a relationship; locks
  after one). Quick runs do all slices; full runs rotate them by session. New tags: `theme` (id/title/type/improve/abandon/
  milestone/power/weak/specials/quest), `theme-pip`, `hero` (promise/fulfillments/quints), `oracle-tool`, `conflict-col`,
  `conflict-reroll`, `cq-row` (r/d/depth/twice/also), `pb` (hidden readings), `journey`, `jr-vig`, `jr-vig-done`, roll-tag
  `th`, story-entry `okind`/`text`. **Proven**: planted wrong Mighty count, replace ignoring extras and a non-locking step 4
  were each caught. **App bugs found & fixed**: the Hero card's Promise stars didn't refresh after a development flow
  (`markPromise`/`refreshSheet` now re-render `heroIdent`); a milestone card logged after a roll hid the "Take the
  Consequence" prompt (`storyNextHTML` skips milestone cards).

## Comprehension bot (`bots/comprehend/`, dev-only, 2026-12-24) — does a beginner understand it?
Owner: the other bots check that the app works; this one checks that a person knows what to do next, which button, what to type, what not to do and where to go. Owner's choices: fixed checks + AI beginners; two of them (**careful**, **hurried**); full game + every part; wrong, unsure (<70%) or needing help = fail; **one list, the owner picks, nothing is fixed unasked**; **changed screens are read by both beginners before every release**, the whole app only when asked.
- **Fixed checks** (`checks.js`, run on every change): `npm run bots:comprehend` (80 screens in `scenes.js`, ~15 s) · `npm run bots:comprehend:proof` = the 15 screens that confused the owner, on the versions before each fix. `npm run bots:comprehend:conseq` opens *What goes wrong?* for all 504 dice results × tiers × setups (no crash, no blanks, 2+ ideas, never "it worked" after a failure): run it after touching `cqPool` / `CQ`.
- **AI beginners on screens**: `scan.js` → `pack.js <scan> <blind dir> [ids]` (numbered pictures + words, no truth) → one fresh agent per beginner with `READER.md` → `mark.js` (+ `judged.json`, rules in `MARKER.md`) → `report.js`. Never tell a reader the version, the truth or what the owner said; never let one read the repo.
- **AI beginners in a game**: `play.js` (a phone that refuses a tap until the questions are answered; proof words are checked against the screen; staged mix of dice), instructions in `PLAY.md`.
- Proof run: confusion found on all 15 old screens (one by the fixed checks only). First full list: `docs/CONFUSING-LIST.md` (62 looked at, 31 to fix). A new screen: add it to `scenes.js` with its `truth`.

**Since 2026-12-24 the engine is in play-bots 1.8.0** (`npm run bots:understand`, adapter block `bots/adapters/litm/understand.js`, agents `comprehension-beginner` / `comprehension-marker`); `bots/comprehend/scenes.js` stays the list of screens. When npm keeps an old play-bots after `init --update`: `npm install --save-dev github:arti47/play-bots#vX.Y.Z`.

**play-bots 1.9.0 (2026-12-31)** adds the **game tester**; the engine (`core/`, `bin/`) is the same as 1.8.0. Say **"quick test"** (~45 min) or **"full test"** (hours): the `game-tester` skill runs every check in order and writes `docs/TEST-REPORT-<date>.md`; it never changes app code, approves pictures or pushes to `main`. `game-tester-checker` rejects findings without evidence. Its memory: `.claude/game-tester/`. Shared guides: `docs/LESSONS-FOR-OTHER-APPS.md` (patterns from other apps, each with a check question), `docs/game-app-testing-guide.md`, `docs/play-together-prompt.md`. **First quick test (2026-12-31, v119)**: `docs/TEST-REPORT-2026-12-31.md` — 17 findings (2 critical, 6 major, 9 minor), all fixed in v120.

## Walkthrough generator (`npm run walkthrough`) — `bots/walkthrough/`
A scripted bot plays one **full solo game with Gerrin the Deerstalker** and records it as a step-by-step web page for
newcomers (published as a claude.ai Artifact). `run.js` (Playwright via `play-bots/core/env`) drives the real UI —
Part 0 creation wizard (Quickest/Trope/Theme Kit, General Store, Fellowship, Detailed/Themebook, Ready-made) → Gerrin +
imported Fellowship → Scene 1 (stakes, scene tag, Oracle Yes/No with Power, Conflict, Interpretive) → actions covering
every Power source (helpful/hindering/weakness tags, burn, Might helper, situational, ally help), all outcome tiers,
double 6, double 1, Rule of Minimum One, Push your luck, every Effect (status, detail, feat-after-main, backpack, reduce,
recover, foe status, progress), Action Grimoire → roll, Consequence oracle, status stacking, single-use tags, all three
Reaction tiers + lessen → Profile Builder / Track this Challenge → Journey → Improve / Milestone / Abandon / Moment of
Fulfillment (Beyond Luck, then a double-1 under Beyond Luck) → Camp (expire, establish, Rest choices, Camp Action spend
half, 3rd activity, Reflect, Fellowship step, Finish → Chapter 2) → appendix (Rules search, Tutorial, Run-a-game guide,
coach, Display settings, dark mode, roster, undo, export/share, print). **Key dice are staged** (`stage(d1,d2)` wraps
`rollDice`'s timer so only its two dice draws are fixed; labelled "🎲 staged" on the page). Each step = phone screenshot
(DSF 2, tapped control outlined) + what you do + the rule and Core Book page + story line + the **rulebook referee's
checks** (`bots/adapters/litm/referee.js`). Output `bots/walkthrough/out/` (git-ignored): `walkthrough.json`,
`shots/*.jpg`, `run.log`; `build.js` renders `out/index.html` (parts rail, roll strip, rules-checked table, lightbox).
**App bug found**: the Welcome sheet's "Build my own" created a blank Hero instead of opening the wizard — now
`welcomeGo('premade')` calls `startCreator()`.
Published: https://claude.ai/artifact/StBDDsdwMg21La2neyyKnu (91 steps · 125/125 checks · 0 page errors, 2026-12-24, app v101; Part 6 = the Narrator rules, a Front to its Limit and a sojourn). To
refresh: `npm run walkthrough`, then republish `bots/walkthrough/out/index.html` with `shots/*.jpg` as its files.

## CI (GitHub Actions) — `.github/workflows/bots.yml`
On every push to `main`, every pull request, and on demand (Actions → *specs + play bots* → Run workflow): Node 22 →
`npm ci` → `npx playwright-core install --with-deps chromium` → `bash scripts/test.sh` → `cmp character-tracker.html
index.html` (mirror check) → `npm run bots:quick` (both modes). The bot report (`bots/reports/latest/`) is uploaded as the
`bot-report` artifact, also on failure. A ✗ on a commit = a spec, mirror or bot finding; open the run to see which. Dev
tooling only — nothing in the shipped app changes. *(If `arti47/play-bots` is private, `npm ci` needs read access to it.)*

## Conventions
- **Update this `CLAUDE.md` on every change** — features, Roadmap, and "Current state" stats
  must always reflect the live app. A change isn't done until the docs match (see the
  standing rule at the top of this file).
- Keep it **single-file, dependency-free, offline-first**.
- After any code edit: **mirror to `index.html`** and **bump `CACHE_VERSION`** in `sw.js`.
- Any rules content must be traceable to the Core Rulebook (use the NotebookLM notebook).
- Match the sibling **TOR2E Tracker** patterns (SW strategy, theming, localStorage shape).
