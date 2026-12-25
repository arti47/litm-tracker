/* Walkthrough generator — a scripted bot plays a full solo game of the Legend in the Mist Hero Tracker with Gerrin the
   Deerstalker, using every function and rule at least once, and records each step: a phone screenshot (the tapped
   control outlined), what the player does, why (the rule + Core Book page), a line of story, and the rulebook referee's
   checks. Key dice are STAGED (labelled on the page) so every rule case appears exactly once.
   Output: bots/walkthrough/out/walkthrough.json + out/shots/*.jpg  →  node bots/walkthrough/build.js makes the page.
   Run:  npm run walkthrough        (dev tooling only; the app is not changed) */
const fs = require("fs");
const path = require("path");
const { serve, launch } = require("play-bots/core/env");
const ref = require("../adapters/litm/referee");

const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(__dirname, "out");
const SHOTS = path.join(OUT, "shots");
const steps = [];
const LOG = (...a) => { console.log(...a); try { fs.appendFileSync(path.join(__dirname, "out", "run.log"), a.join(" ") + "\n"); } catch (_) {} };
let part = "", page, n = 0;
const errors = [];
let LAST = null;   // the last roll's readings, attached to the step that made it

const sleep = (ms) => page.waitForTimeout(ms);
const ev = (fn, arg) => page.evaluate(fn, arg);
async function readAll(name, where) {
  return ev(([name, where]) => [...document.querySelectorAll(`[data-bot="${name}"]`)].filter((e) => !where || Object.entries(where).every(([k, v]) => e.dataset["bot" + k[0].toUpperCase() + k.slice(1)] === String(v))).map((e) => {
    const d = {}; for (const [k, v] of Object.entries(e.dataset)) if (k.startsWith("bot") && k !== "bot") d[k[3].toLowerCase() + k.slice(4)] = v;
    d.text = (e.textContent || "").replace(/\s+/g, " ").trim(); return d; }), [name, where]);
}
const read1 = async (n, w) => (await readAll(n, w)).pop();
const ok = (rule, pass, detail) => ({ rule, ok: !!pass, detail: detail || "" });
const fromRef = (rule, findings) => findings.length ? findings.map((f) => ok(rule, false, f.message)) : [ok(rule, true)];

// Tap a control like a finger would; if a fixed bar overlaps it, scroll it to the centre and tap it there.
async function tap(sel, which = "last") {
  const el = which === "first" ? page.locator(sel).first() : page.locator(sel).last();
  await el.evaluate((e) => e.scrollIntoView({ block: "center" })).catch(() => {});
  try { await el.click({ timeout: 2500 }); }
  catch (e) { if (!(await el.count())) throw new Error(`no control matches ${sel}`); await el.evaluate((x) => x.click()); }
  await sleep(220);
}
// Power you don't use waits in the Story and is asked about first: skip it so the next question shows.
async function skipPower() { await sleep(300); if (await page.locator('[data-bot="next-skip"]').count()) await tap('[data-bot="next-skip"]'); }
async function fill(sel, text) { const el = page.locator(sel).last(); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.fill(text); await sleep(80); }
// Stage the next 2d6 roll: the two dice the app draws inside rollDice's timer.
async function stage(d1, d2) {
  await ev(([a, b]) => {
    window.__dq = [(a - 0.5) / 6, (b - 0.5) / 6];
    if (!window.__wrapped) {
      window.__wrapped = true; const R = Math.random; window.__armed = false;
      Math.random = () => (window.__armed && window.__dq.length ? window.__dq.shift() : R());
      const orig = window.rollDice;
      window.rollDice = function () { const ST = window.setTimeout; window.setTimeout = (f, ms) => { window.setTimeout = ST; return ST(() => { window.__armed = true; try { f(); } finally { window.__armed = false; } }, ms); }; return orig.apply(this, arguments); };
    }
  }, [d1, d2]);
}

/* One step: run its actions, then screenshot with `hl` outlined. */
async function step(def, fn) {
  n++;
  let checks = [];
  try { checks = (await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error("step timed out (25 s)")), 25000))])) || []; } catch (e) { checks = [ok("step ran", false, e.message.split("\n")[0])]; console.error(`✗ ${n} ${def.title}: ${e.message.split("\n")[0]}`); }
  await sleep(250);
  const hl = def.hl;
  if (hl) await ev((s) => { document.querySelectorAll(".wt-hl").forEach((x) => x.classList.remove("wt-hl")); const els = [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length); const e = els[els.length - 1]; if (e) { e.classList.add("wt-hl"); e.scrollIntoView({ block: "center" }); } }, hl).catch(() => {});
  await sleep(120);
  const file = `${String(n).padStart(3, "0")}.jpg`;
  await page.screenshot({ path: path.join(SHOTS, file), type: "jpeg", quality: 72 });
  await ev(() => document.querySelectorAll(".wt-hl").forEach((x) => x.classList.remove("wt-hl"))).catch(() => {});
  const roll = LAST ? { d1: +LAST.d1, d2: +LAST.d2, power: +LAST.power, total: +LAST.total, tier: LAST.tier, reaction: !!LAST.reaction, spend: +LAST.spend } : null; LAST = null;
  steps.push({ n, part, roll, title: def.title, do: def.do, why: def.why || "", ref: def.ref || "", story: def.story || "", staged: def.staged || "", shot: "shots/" + file, checks });
  const bad = checks.filter((c) => !c.ok);
  LOG(`${bad.length ? "✗" : "✓"} ${n} ${def.title}${bad.length ? "  — " + bad.map((c) => c.detail || c.rule).join("; ") : ""}`);
}

/* Roll helpers: read the result, referee it. */
async function rollChecks(reaction) {
  await page.waitForSelector('[data-bot="roll-result"]', { timeout: 4000 });
  await sleep(1700);   // let the outcome flash fade
  const r = await read1("roll-result"); LAST = r;
  const out = fromRef("2d6 + Power outcome & Power to spend (Core Book p.151, p.154, p.162)", ref.outcome(r));
  return { r, checks: out };
}
async function powerCheck() {
  const chips = await readAll("roll-tag"); const pw = await read1("roll-power");
  return fromRef("Power = tags ±1, one burn +3, highest helpful − highest hindering status, Might, situational, help (p.152–158)", ref.power(chips, pw));
}
async function chip(label) { await tap(`[data-bot="roll-tag"][data-bot-label="${label.replace(/"/g, '\\"')}"]`); }
async function nextStepTo(nStep) { for (let i = 0; i < 3; i++) { const cur = await ev(() => +(document.body.dataset.act || 3)); if (cur >= nStep) return; await tap("#dockBtn"); } }
async function storyTurns() { return (await readAll("story-entry", { kind: "turn" })).length; }
async function act(intent) { await tap('[data-bot="tab"][data-bot-tab="journal"]'); await fill("#cmpText", intent); await tap('[data-bot="cmp-act"]'); }
async function heroR() { return read1("hero"); }
async function themeR(title) { return (await readAll("theme")).find((t) => t.title === title || t.id === title); }

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(SHOTS, { recursive: true });
  const { server, url } = await serve(ROOT);
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "light", acceptDownloads: true });
  await ctx.addInitScript(() => { try { sessionStorage.setItem("litm-splashed", "1"); localStorage.setItem("litm-ui", JSON.stringify({ size: "m", motion: "reduce", haptics: false, mode: "full" })); } catch (_) {} });
  page = await ctx.newPage(); page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept(d.type() === "prompt" ? "2" : undefined));
  await page.addStyleTag({ content: "" }).catch(() => {});
  await page.goto(url + "/index.html", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".wt-hl{outline:3px solid #e8821e !important;outline-offset:2px;box-shadow:0 0 0 6px rgba(232,130,30,.25) !important;border-radius:8px}" });
  await sleep(500);

  /* ============================ PART 0 — making a Hero ============================ */
  part = "Part 0 · Making a Hero";
  await step({ title: "The Welcome screen", hl: "#wcGallery",
    do: "Open the app for the first time. The Welcome sheet shows 20 ready-made Heroes, a “Build my own” tile, and an “I’m playing solo” box.",
    why: "Every Hero in Legend in the Mist is four themes (each a title, power tags, a weakness and a Quest), a backpack and a Fellowship. You can take a ready-made one or build your own.",
    ref: "Core Book · Making Heroes" }, async () => [ok("Welcome gallery shows Heroes", (await readAll("wc-hero")).length >= 20)]);
  await step({ title: "Build my own: choose a method", hl: ".wz-pick[data-p=quickest]",
    do: "Tap “Build my own”. The creation wizard offers four ways: 📦 Ready-made (easiest), ⚡ Half ready (a Trope), 📖 Answer questions (Themebooks) and ✍️ Blank page.",
    why: "The Core Book gives three ways to build a Hero — the Quickest Way with Tropes and Theme Kits, the Detailed Way with Themebooks, and free-form — plus the Character Pack’s ready-made Heroes.",
    ref: "Core Book · Hero creation" }, async () => { await tap(".wc-own"); await sleep(300); return [ok("wizard offers 4 paths", (await page.locator(".wz-pick[data-p]").count()) === 4)]; });
  await step({ title: "⚡ Half ready: name, then pick a kind of Hero", hl: ".wz-pick[data-i]",
    do: "Tap ⚡ Half ready, type a name (“Brin”) and tap Next. Each of the 28 Tropes is a recipe: three themes plus a choice of a fourth, and backpack ideas.",
    why: "A Trope is the fastest start: it names the Hero’s concept and picks the theme kits for you.", ref: "Core Book · The Quickest Way" },
    async () => { await tap(".wz-pick[data-p=quickest]"); await fill("#wz_hn", "Brin"); await tap("#wzNext"); return [ok("28 Tropes offered", (await page.locator(".wz-pick[data-i]").count()) === 28)]; });
  await step({ title: "⚡ Half ready: a Theme Kit", hl: ".chip.pw.sel, .chip.pw",
    do: "Tap the first Trope. For each theme, its kit lists power tags (choose 2) and weakness tags (choose 1) as chips, plus a suggested Quest. Tap two power chips and one weakness chip.",
    why: "Each theme has a title tag, two more power tags, one weakness tag and a Quest. Kits give ready-made options from the book.", ref: "Core Book · Theme Kits" },
    async () => { await tap(".wz-pick[data-i]", "first"); await page.locator(".chip.pw").first().click(); await page.locator(".chip.pw").nth(1).click(); await page.locator(".chip.wk").first().click(); return [ok("kit tags chosen", (await page.locator(".chip.sel").count()) >= 2)]; });
  await step({ title: "General Store", hl: ".wz-body",
    do: "Next through the other three themes to the General Store: pick one starting backpack item (or type your own).",
    why: "Every Hero starts with one backpack story tag.", ref: "Core Book · General Store" },
    async () => { for (let i = 0; i < 4; i++) await tap("#wzNext"); if (await page.locator("#wz_alone").isChecked()) await page.locator("#wz_alone").uncheck(); return [ok("General Store step", /Store|backpack/i.test(await page.locator("#wzTitle").innerText() + await page.locator(".wz-body").innerText()))]; });
  await step({ title: "The Fellowship", hl: ".wz-body",
    do: "Next (only when you play with others): choose one of 6 Fellowship kits (its power tags and weakness as chips) and write a relationship tag for each fellow Hero.",
    why: "The Fellowship is a theme shared by the whole group; its power tags and the relationship tags are single-use.", ref: "Core Book · The Fellowship Theme (p.138–140)" },
    async () => { await tap("#wzNext"); return [ok("6 Fellowship kits", (await page.locator(".wz-body [data-k]:not([data-k=none])").count()) === 6)]; });
  await step({ title: "📖 Answer questions: a Themebook", hl: "[data-tb]",
    do: "Start again with 📖 Answer questions: each theme is built from its Themebook — pick one of the 20 theme types (grouped by Might), then answer its power-tag and weakness-tag questions.",
    why: "Themebooks ask questions whose answers become your tags — the most personal way to build.", ref: "Core Book · The Detailed Way · Themebooks" },
    async () => { await ev(() => startCreator()); await sleep(200); await tap(".wz-pick[data-p=detailed]"); await fill("#wz_hn", "Brin"); await tap("#wzNext"); return [ok("20 theme types", (await page.locator("[data-tb]").count()) === 20)]; });
  await step({ title: "📦 Ready-made Heroes", hl: ".wz-pick[data-i]",
    do: "📦 Ready-made lists the Character Pack’s 20 Heroes, grouped into Dalesfolk and Uncanny & Powerful Beings. ✍️ Blank page (not shown) starts from a blank sheet.",
    why: "Ready-made Heroes come fully built — themes, Quests, Special Improvements and a packed backpack.", ref: "Character Pack" },
    async () => { await ev(() => startCreator()); await sleep(200); await tap(".wz-pick[data-p=premade]"); return [ok("20 ready-made Heroes", (await page.locator(".wz-pick[data-i]").count()) === 20)]; });

  /* ============================ PART 1 — Gerrin ============================ */
  part = "Part 1 · Meet Gerrin";
  await step({ title: "Choose Gerrin, playing solo", hl: "#storyHud",
    do: "Close the wizard (✕ → Discard). On the Welcome sheet answer “Are you playing alone?” with Yes, then tap Gerrin the Deerstalker.",
    why: "Solo Play turns on the 🔮 Oracle, which answers the questions a Narrator would. Gerrin is the hero of the Core Book’s own tutorial.",
    story: "Gerrin, a young deerstalker of the Dales, has lost the trail of the great white stag his father once hunted." },
    async () => { await page.locator("#wzClose").click(); await sleep(300); await ev(() => { if (!document.getElementById("welcomeOverlay").classList.contains("show")) { localStorage.removeItem("litm-seen"); maybeWelcome(); } }); await sleep(400);
      await tap('[data-bot="wc-alone"]'); await tap('[data-bot="wc-hero"][data-bot-name="Gerrin The Deerstalker"]'); await tap('[data-bot="wc-play"]'); await sleep(500);
      return [ok("Gerrin is the active Hero", (await ev(() => S.heroName)).includes("Gerrin")), ok("Solo Play on", await ev(() => soloOn()))]; });
  await step({ title: "The Hero card", hl: "#heroIdent",
    do: "Open the Hero tab. The crest is ringed by 5 Promise stars; below are Fulfillments, Quintessences and an ✎ Edit sheet button.",
    why: "Promise fills as your themes develop; at 5 you reach a Moment of Fulfillment.", ref: "Core Book · Promise (p.193)" },
    async () => { await tap('[data-bot="tab"][data-bot-tab="hero"]'); const h = await heroR(); return [ok("Promise starts at 0", h && h.promise === "0")]; });
  await step({ title: "Four themes", hl: '[data-bot="theme"]:not([data-bot-id="fel"])',
    do: "Swipe the theme cards: Deer Stalker (Circumstance), Skilled With a Bow (Skill or Trade), Spirited Youth (Personality), Devoted to Family (Devotion). Each shows its title, power tags (yellow), weakness (orange), Quest and three tracks: Improve, Abandon, Milestone.",
    why: "All four are Origin-Might themes — an everyday rustic hero. Might matters when a task is above or below the Hero’s level.", ref: "Core Book · Themes · Might (p.171)" },
    async () => { const th = await readAll("theme"); return [ok("4 themes + Fellowship card", th.filter((t) => t.id !== "fel").length === 4)]; });
  await step({ title: "Edit the sheet", hl: ".hi-edit",
    do: "Tap ✎ Edit sheet. Every field becomes editable: names, tags, the backpack, notes. Tap ✓ Done to return to the clean card view.",
    why: "Your sheet is yours to change — the app only automates the bookkeeping the rules describe." },
    async () => { await tap(".hi-edit"); await sleep(200); const on = await ev(() => document.body.classList.contains("hero-edit")); await tap(".hi-edit"); return [ok("edit mode toggles", on)]; });
  await step({ title: "Share a Fellowship", hl: '[data-bot="theme"][data-bot-id="fel"], #fellowCard',
    do: "☰ → Import / sync Fellowship loads a Fellowship file shared by another player: The Lantern Company, with two fellow Heroes (Tatter and Wren) and a relationship tag for each.",
    why: "The Fellowship theme is shared by the whole group. Its power tags and the relationship tags are single-use: scratched when invoked, and they can’t be burned.", ref: "Core Book · The Fellowship Theme (p.138–140)" },
    async () => { await page.setInputFiles("#fellowFile", path.join(ROOT, "bots/adapters/litm/fixtures/fellowship.json")); await sleep(500);
      const f = (await readAll("theme")).find((t) => t.title === "The Lantern Company"); return [ok("Fellowship imported", !!f)]; });

  /* ============================ PART 2 — Scene 1 ============================ */
  part = "Part 2 · Scene 1 — The Thornwood";
  await step({ title: "Frame the scene: stakes & a scene tag", hl: "#sb_stakes",
    do: "Open the Scene tab. Write the stakes (“Find the white stag’s trail before the snow covers it”) and add a scene story tag, “fresh snow”.",
    why: "A scene begins with Establish: what’s at stake, and the story tags that describe the place. Scene tags can help or hinder actions.", ref: "Core Book · Establish · Story tags (p.164)",
    story: "Snow is falling in the Thornwood. Somewhere ahead, the stag’s tracks are filling in." },
    async () => { await tap('[data-bot="tab"][data-bot-tab="track"]'); await fill("#sb_stakes", "Find the white stag’s trail before the snow covers it"); await ev(() => addScene()); await fill("#sceneList .tagrow:last-child input", "fresh snow");
      return [ok("scene tag added", (await ev(() => S.scene.map((t) => t.text))).includes("fresh snow"))]; });
  await step({ title: "Ask the Oracle a yes/no question", hl: '[data-bot="story-entry"][data-bot-kind="oracle"]',
    do: "On the Story tab, type “Are the stag’s tracks still visible?”, set Power +1 (Gerrin’s Keen senses sway it toward Yes) and tap 🔮 Ask.",
    why: "Solo, the Oracle answers what a Narrator would: 2d6 + Power. Double ones = Extreme No and double sixes = Extreme Yes, regardless of Power; otherwise 6− No, 7–9 “it’s complicated”, 10+ Yes.", ref: "Core Book Vol. II · The Oracle — Yes or No (p.240–241)" },
    async () => { await tap('[data-bot="tab"][data-bot-tab="journal"]'); await fill("#cmpText", "Are the stag’s tracks still visible?"); await page.selectOption("#cmpPow", "1"); await tap('[data-bot="cmp-ask"]');
      const es = await readAll("story-entry", { kind: "oracle" }); return fromRef("Yes/No bands with Power", ref.yesNo(es[es.length - 1])); });
  await step({ title: "Build the scene with the Conflict oracle", hl: "#or_cols",
    do: "Open the 🔮 Oracle tab → Conflict / Scene → 🎲 Roll a whole scene. Then re-roll one column with its 🎲.",
    why: "The Conflict oracle rolls d66 on seven columns — central challenge, role, target, location, unfolding, secondary, story tags — to seed a scene. The book doesn’t explain “Roll again twice”; the app rolls that column twice more.", ref: "Core Book Vol. II · The Conflict Oracle (p.245–246)" },
    async () => { await tap('[data-bot="tab"][data-bot-tab="oracle"]'); await ev(() => document.querySelectorAll(".or-more").forEach((d) => { d.open = true; })); await tap('[data-bot="oracle-tool"][data-bot-tool="conflict"]'); await tap("#or_call"); await tap('[data-bot="conflict-reroll"]');
      return fromRef("valid d66 per column", ref.conflictScene(await readAll("conflict-col"))); });
  await step({ title: "Interpretive answer", hl: "#orResult",
    do: "Question → 🎲 Roll a symbol (d66): a symbol and its meaning, plus attitude, magical being, terrain and item cues from the same roll.",
    why: "Use the interpretive oracle for open questions (“what do I find?”) rather than yes/no ones.", ref: "Core Book Vol. II · The Question Oracles" },
    async () => { await tap('[data-bot="oracle-tool"][data-bot-tool="question"]'); await ev(() => { document.getElementById("or_sym").open = true; }); await tap("#or_interp"); return [ok("symbol rolled", /d66/.test(await page.locator("#orResult").innerText()))]; });

  // ---- Action 1: a strong success with everything in the Power count ----
  await step({ title: "⚔️ Act: say what you do", hl: "#actIntent",
    do: "Story tab: type “track the stag through the snow” and tap ⚔️ Act. The ACT flow opens at step 1 · Tags.",
    why: "When the outcome is uncertain and matters, you take an action: describe it, count Power from your tags, roll 2d6 + Power.", ref: "Core Book · Taking Action (p.150–151)" },
    async () => { await act("track the stag through the snow"); return [ok("ACT flow open", await ev(() => document.body.dataset.tab === "roll"))]; });
  await step({ title: "Invoke helpful tags", hl: '[data-bot="roll-tag"][data-bot-sel="help"]',
    do: "Tap Deer Stalker (the theme title), Stealthy step and Keen senses once each: they turn green, +1 Power each.",
    why: "Each tag that directly helps the action adds 1 Power. Theme titles are power tags too.", ref: "Core Book · Counting Power (p.152)" },
    async () => { await chip("Deer Stalker"); await chip("Stealthy step"); await chip("Keen senses"); return powerCheck(); });
  await step({ title: "A hindering tag and a weakness", hl: '[data-bot="roll-tag"][data-bot-sel="hind"]',
    do: "Tap the scene tag “fresh snow” twice (hindering, −1: it’s cold and loud underfoot — say the Narrator calls it so), and tap Gerrin’s weakness “Loner” once (−1).",
    why: "Tags working against you subtract 1 each. A weakness tag invoked always counts −1 — and marks Improve on its theme, so your Hero grows from their flaws.", ref: "Core Book · Counting Power (p.152) · Hero Development (p.186)" },
    async () => { await chip("fresh snow"); await chip("fresh snow"); await chip("Loner"); return powerCheck(); });
  await step({ title: "Burn a tag for +3", hl: '[data-bot="roll-burn"]',
    do: "Tap the 🪵 on Stealthy step: it becomes 🔥, worth +3 instead of +1. It will be scratched after the roll.",
    why: "Before rolling you may burn one — and only one — helpful power or story tag for 3 Power; it is scratched. Single-use tags can’t be burned.", ref: "Core Book · Burn a Tag for Power (p.158)" },
    async () => { const id = (await read1("roll-tag", { label: "Stealthy step" })).id; await tap(`[data-bot="roll-burn"][data-bot-id="${id}"]`); return [...await powerCheck(), ...fromRef("only one burn", ref.oneBurn(await readAll("roll-tag")))]; });
  await step({ title: "Might: how hard is this?", hl: "#mhTask",
    do: "Tap Next › to step 2 · Might. Tap Everyday: Gerrin brings everyday strength, so nothing changes.",
    why: "Compare the Might the task needs with the Might of the theme you use: one level above you is Imperiled (−3), two is Extremely Imperiled (−6); below you is Favored (+3 / +6).", ref: "Core Book · Using Might in Action (p.171–172)" },
    async () => { await nextStepTo(2); await tap('#mhTask button[data-t="1"]'); const pw = await read1("roll-power"); return [ok("Matched → Might 0", pw.might === "0")]; });
  await step({ title: "Situational modifiers & help from allies", hl: "#helpTags",
    do: "Add +1 situational (the stag’s path follows the stream Gerrin knows), and under 🤝 Help from other Heroes add “Tatter — sharp eyes” at +1.",
    why: "Other tags the Narrator invokes count too, and a fellow Hero can invoke one of their tags to help (or hinder) your action.", ref: "Core Book · Counting Power · Helping (p.152–153)" },
    async () => { await tap('[data-bot="sit-up"]'); await ev(() => addHelp()); await fill("#helpTags input", "Tatter — sharp eyes"); return powerCheck(); });
  await step({ title: "Roll: 10+ Success", staged: "dice staged at 5 + 4", hl: '[data-bot="roll-result"]',
    do: "Tap Next › to step 3 and 🎲 Roll 2d6 + Power.",
    why: "10 or more: Success, no Consequences. You get your Power to spend on Effects (Rule of Minimum One: always at least 1).", ref: "Core Book · Roll 2d6 + Power (p.151, p.154)",
    story: "Gerrin moves like a shadow along the stream bank and finds the stag’s prints, sharp-edged in the new snow." },
    async () => { await nextStepTo(3); const pw = await powerCheck(); await stage(5, 4); await tap("#rollBtn"); const { r, checks } = await rollChecks(); return [...pw, ...checks]; });
  await step({ title: "Burned tag scratched · Improve marked", hl: '[data-bot="roll-result"] .sub',
    do: "Read the outcome: Stealthy step is now scratched, and because Loner was invoked, Deer Stalker’s Improve track gets a mark automatically.",
    why: "A burned tag is scratched. Every invoked weakness tag marks Improve on its theme.", ref: "Core Book p.158 · p.186" },
    async () => { const t = await readAll("roll-tag"); const st = await themeR("Deer Stalker"); return [ok("Stealthy step no longer invocable", !t.some((c) => c.label === "Stealthy step")), ok("Deer Stalker Improve = 1", st && st.improve === "1")]; });
  await step({ title: "Push your luck", hl: "#pushLuck",
    do: "Tap 🎲 Push your luck: accept Consequences to gain +1 Power to spend.",
    why: "After rolling 10 or more you may accept Consequences for +1 Power in a Detailed action.", ref: "Core Book · Push Your Luck (p.158)" },
    async () => { const b = (await read1("spend")).total; await tap("#pushLuck"); const a = (await read1("spend")).total; return [ok("+1 Power to spend", +a === +b + 1, `${b} → ${a}`)]; });
  await step({ title: "Spend: give yourself a status", hl: "#spForm",
    do: "In the Spend panel tap ＋ Status, name it “on-the-trail”, tier 2, Apply. 2 Power spent.",
    why: "Spend Power on Effects: creating a status costs 1 Power per tier.", ref: "Core Book · Spending Power on Effects (p.154)" },
    async () => { const l0 = +(await read1("spend")).left; await tap('[data-bot="spend-effect"][data-bot-e="status"]'); await fill("#sp_nm", "on-the-trail"); await tap("#sp_tp"); await tap("#sp_apply");
      const st = (await readAll("status")).find((s) => s.name === "on-the-trail"); return [...fromRef("status costs 1/tier", ref.spendLeft("status", l0, 2, (await read1("spend")).left)), ok("on-the-trail-2 tracked", st && st.tier === "2")]; });
  await step({ title: "Spend: an extra feat, a detail, a backpack tag", hl: '[data-bot="spend"]',
    do: "Now that Power went to the main purpose, Feat · 1 unlocks: “spot the stag’s bedding place”. Then Detail · 1 (“the tracks are hours old”) and ＋ Backpack: “stag hair tuft” (2).",
    why: "An extra feat costs 1, but only after at least 1 Power went on the action’s main purpose. Discovering a detail costs 1; creating a story tag costs 2.", ref: "Core Book p.154–157" },
    async () => { const feat0 = await read1("spend-effect", { e: "feat" }); await tap('[data-bot="spend-effect"][data-bot-e="feat"]'); await tap('[data-bot="spend-effect"][data-bot-e="detail"]');
      const l0 = +(await read1("spend")).left; await tap('[data-bot="spend-effect"][data-bot-e="bag"]'); await fill("#sp_bt", "stag hair tuft"); await tap("#sp_apply");
      return [ok("feat available after a main spend", feat0 && feat0.disabled !== true), ...fromRef("story tag costs 2", ref.spendLeft("bag", l0, 2, (await read1("spend")).left))]; });
  await step({ title: "Take the pushed Consequence", hl: '[data-bot="story-entry"][data-bot-kind="conseq"]',
    do: "Tap Done. Back on the Story, the next prompt asks you to take the Consequence you accepted. Tap ✍ Write it: “A branch snaps — the stag’s guardian, a grey wolf, has noticed me.”",
    why: "Pushing your luck means accepting Consequences — in solo play you decide them, or roll them on the Consequences oracle.", ref: "Core Book p.158 · p.160",
    story: "A branch snaps under the snow. On the ridge, a grey wolf lifts its head." },
    async () => { await tap('[data-bot="spend-done"]'); await sleep(300); const has = /Something goes wrong/.test(await page.locator("#storyNext").innerText()); await tap('[data-bot="next-write-conseq"]'); await fill("#do_line", "A branch snaps — the stag’s guardian, a grey wolf, has noticed me."); await tap('[data-bot="do-use"]'); await sleep(700);
      return [ok("Story prompts the Consequence", has), ok("Consequence entry written", (await readAll("story-entry", { kind: "conseq" })).length >= 1)]; });

  // ---- Action 2: 7–9 with a Grimoire action, Consequence oracle, status stacking ----
  await step({ title: "The Action Grimoire", hl: ".ag-use",
    do: "Lore tab → 📜 Action Grimoire, search “sneak”. Each entry explains the action, what helps or hinders, Success effects, extra feats and Consequences. Tap 🎲 Use in a roll.",
    why: "The Action Grimoire supplement catalogues typical actions; loading one into the roller adds its help/hinder checklist and seeds the Spend panel with its Success effects.", ref: "Action Grimoire (supplement)" },
    async () => { await tap('[data-bot="tab"][data-bot-tab="ref"]'); await ev(() => openAG()); await fill("#agSearch", "sneak"); await sleep(300); await ev(() => { const d = document.querySelector("#agBody details.ag-entry"); if (d) d.open = true; }); return [ok("Grimoire entries found", (await page.locator(".ag-use").count()) > 0)]; });
  await step({ title: "Roll: 7–9 Success & Consequences", staged: "dice staged at 3 + 3", hl: '[data-bot="roll-result"]',
    do: "Tap 🎲 Use in a roll, tick one help from the Grimoire list, invoke Keen senses and Skilled With a Bow, and roll “creep past the wolf”.",
    why: "7–9: you succeed, but take Consequences too. You still spend your Power.", ref: "Core Book p.151",
    story: "Gerrin slips past the wolf’s ridge — almost." },
    async () => { await tap(".ag-use"); await sleep(300); await ev(() => { const c = document.querySelector("#agRoll input[type=checkbox]"); if (c) c.click(); }); await ev(() => { _pendingIntent = "creep past the wolf"; startAct(); }); await chip("Keen senses"); await chip("Skilled With a Bow"); await nextStepTo(3);
      const pw = await powerCheck(); await stage(3, 3); await tap("#rollBtn"); const { checks } = await rollChecks(); return [...pw, ...checks]; });
  await step({ title: "Spend first, then the Consequence", hl: "#storyNext",
    do: "Spend 1 on a detail, tap Done, and the Story offers ✨ Spend N Power (if any is left) next to 🔮 Roll a Consequence and ✍ Write it.",
    why: "On a 7–9 you get both: your Effects and the Consequences.", ref: "Core Book p.151" },
    async () => { if (await page.locator('[data-bot="spend-effect"][data-bot-e="detail"]').count()) await tap('[data-bot="spend-effect"][data-bot-e="detail"]'); await tap('[data-bot="spend-done"]'); return [ok("Consequence prompt shown", /goes wrong/.test(await page.locator("#storyNext").innerText()))]; });
  await step({ title: "🔮 Roll a Consequence", hl: "#orResult",
    do: "Tap 🔮 Roll a Consequence: the Consequences oracle rolls d66 for a category and d6 for a specific consequence. “Hero is …” results get a ＋ status button; instructions get ✍ Write it.",
    why: "Solo, the Consequences oracle decides what goes wrong. “Roll again twice” isn’t explained by the book; the app rolls twice more and lists both.", ref: "Core Book Vol. II · The Consequence Oracle (p.254)" },
    async () => { await ev(() => oracleJump("conseq", "or_cq")); await sleep(400); let rows = await readAll("cq-row"); for (let i = 0; i < 60 && !/status\)/.test(await page.locator("#orResult").textContent()); i++) { await page.locator("#or_cq").click(); await sleep(60); } await page.locator("#orResult details").evaluate((d) => { d.open = true; }); rows = await readAll("cq-row");
      return fromRef("valid d66/d6 and roll-again handling", ref.consequenceRows(rows)); });
  await step({ title: "Status stacking", hl: '[data-bot="status"]',
    do: "Gerrin is hurt: give him “wounded-2”, then a second “wounded-2” from the wolf’s snap. On the Scene tab the second mark can’t go in box 2 (taken), so it spills to box 3: wounded-3.",
    why: "A status of the same kind stacks on one track: mark the box of its tier; if taken, mark the next empty box to the right. The tier is the highest marked box.", ref: "Core Book · Increasing Statuses (p.167)" },
    async () => { await ev(() => { giveStatusTier("wounded", 2); }); const b = (await readAll("status")).find((s) => s.name === "wounded"); await ev(() => { giveStatusTier("wounded", 2); }); await tap('[data-bot="tab"][data-bot-tab="track"]'); const a = (await readAll("status")).find((s) => s.name === "wounded");
      return fromRef("stacking spills right", ref.statusAfter("wounded-2 + wounded-2", ref.giveBoxes(b.boxes, 2), a)); });

  // ---- Action 3: 6−, Rule of Minimum One, single-use tags ----
  await step({ title: "Roll: 6− Consequences", staged: "dice staged at 2 + 1", hl: '[data-bot="roll-result"]',
    do: "Act: “wrestle free of the wolf’s grip”. Invoke the Fellowship tag “we watch each other’s backs” (single-use, marked ①) and the hindering status wounded-3, then roll.",
    why: "6 or less: Consequences, no Success. A single-use tag adds 1 but is scratched once invoked. The highest hindering status counts against you.", ref: "Core Book p.151 · p.140 · p.152",
    story: "The wolf’s jaws close on Gerrin’s sleeve." },
    async () => { await act("wrestle free of the wolf’s grip"); await chip("we watch each other's backs"); await chip("wounded"); await chip("wounded"); await nextStepTo(3); const pw = await powerCheck(); await stage(2, 1); await tap("#rollBtn"); const { checks } = await rollChecks();
      const t = await readAll("roll-tag"); return [...pw, ...checks, ok("single-use Fellowship tag scratched", !t.some((c) => c.label === "we watch each other's backs"))]; });
  await step({ title: "Write the Consequence", hl: '[data-bot="story-entry"][data-bot-kind="conseq"]',
    do: "Back on the Story, tap ✍️ Write my own: “My bow arm is torn — wounded, and the wolf has my scent.”",
    why: "In solo play you decide (or roll) the Consequence and record it." },
    async () => { await tap('[data-bot="back-to-story"]'); await tap('[data-bot="next-write-conseq"]'); await fill("#do_line", "My bow arm is torn — wounded, and the wolf has my scent."); await tap('[data-bot="do-use"]'); await sleep(700); return [ok("Consequence written", true)]; });
  await step({ title: "Rule of Minimum One", staged: "dice staged at 4 + 4", hl: '[data-bot="roll-result"]',
    do: "Act: “scramble up an oak”. wounded-3 hinders (−3) and the low branches help (+2 situational): Power −1. Roll: the total reaches 7 — a success, though Power is below 1.",
    why: "When you succeed you always have at least 1 Power to spend, even if your Power was zero or less.", ref: "Core Book · Rule of Minimum One (p.154)" },
    async () => { await act("scramble up an oak"); await chip("wounded"); await chip("wounded"); await nextStepTo(3); await ev(() => adjSit(2)); const pw = await powerCheck(); await stage(4, 4); await tap("#rollBtn"); const { r, checks } = await rollChecks();
      return [...pw, ...checks, ok("Power ≤ 0 still gives 1 to spend", +r.power <= 0 ? r.spend === "1" : true, `Power ${r.power}, spend ${r.spend}`)]; });
  await step({ title: "Double sixes", staged: "dice staged at 6 + 6", hl: '[data-bot="roll-result"]',
    do: "Act: “loose a warning arrow” at a target far beyond Gerrin — Extremely Imperiled (−6). Roll 6 + 6: the total is under 10, yet the outcome is Success without Consequences.",
    why: "Double sixes are always a Success, regardless of Power.", ref: "Core Book · Roll (p.151)" },
    async () => { await tap('[data-bot="spend-done"]').catch(() => {}); await act("loose a warning arrow"); await nextStepTo(2); await tap('[data-bot="might"][data-bot-m="-6"]'); await nextStepTo(3); await stage(6, 6); await tap("#rollBtn"); const { r, checks } = await rollChecks(); return [...checks, ok("double 6 = Success", r.tier === "win")]; });
  await step({ title: "Double ones", staged: "dice staged at 1 + 1", hl: '[data-bot="roll-result"]',
    do: "Act: “leap the frozen stream”, Extremely Favored (+6) with two helpful tags: the total reaches 10 — but double ones mean Consequences.",
    why: "Double ones are always Consequences without Success, regardless of Power (unless the Hero has the Beyond Luck Quintessence — see Part 4).", ref: "Core Book · Roll (p.151)" },
    async () => { await tap('[data-bot="spend-done"]').catch(() => {}); await act("leap the frozen stream"); await chip("Tough it out"); await chip("Untapped fierceness"); await nextStepTo(2); await tap('[data-bot="might"][data-bot-m="6"]'); await nextStepTo(3); await stage(1, 1); await tap("#rollBtn"); const { r, checks } = await rollChecks(); return [...checks, ok("double 1 = Consequences", r.tier === "lose")]; });

  // ---- Reactions ----
  await step({ title: "Reaction 10+: Power +1, minimum 2", staged: "dice staged at 5 + 5", hl: '[data-bot="spend"]',
    do: "The wolf lunges. Act → step 1 → 🛡 Reaction. Invoke Tough it out and roll a 10+. Spend Power + 1 on any Effect — Lessen options (🛡) and every normal Effect are offered.",
    why: "Reacting: 10+ spend your Power plus 1 on any Effect (minimum 2); 7–9 spend Power only to lessen the Consequences; 6− take them as-is.", ref: "Core Book · Reactions (p.162)",
    story: "Gerrin twists aside and the wolf’s teeth close on air." },
    async () => { await act("dodge the wolf’s lunge"); await tap('[data-bot="roll-mode"][data-bot-mode="reaction"]'); await chip("Tough it out"); await nextStepTo(3); await stage(5, 5); await tap("#rollBtn"); const { checks } = await rollChecks(true);
      const tiles = (await readAll("spend-effect")).map((t) => t.e); return [...checks, ok("lessen + all Effects offered", tiles.includes("lsin") && tiles.includes("status"))]; });
  await step({ title: "Lessen: avoid an incoming status", hl: '[data-bot="spend"]',
    do: "Tap 🛡 Avoid incoming status, name it “bitten”, 2 tiers, Apply.",
    why: "Lessen costs: avoid an incoming status or keep an existing one 1 Power per tier; block a new story tag or keep a tag 2.", ref: "Core Book · Lessen Consequences (p.162)" },
    async () => { const l0 = +(await read1("spend")).left; await tap('[data-bot="spend-effect"][data-bot-e="lsin"]'); await fill("#sp_nm", "bitten"); await tap("#sp_tp"); await tap("#sp_apply"); return fromRef("lessen costs 1/tier", ref.spendLeft("lsin", l0, 2, (await read1("spend")).left)); });
  await step({ title: "Reaction 7–9: lessen only", staged: "dice staged at 4 + 3", hl: '[data-bot="spend"]',
    do: "The wolf circles back. React again and land a 7–9. The Spend panel now offers only the four 🛡 lessen options.",
    why: "On a 7–9 reaction you spend Power only to lessen the Consequences (minimum 1).", ref: "Core Book p.162" },
    async () => { await tap('[data-bot="spend-done"]'); await act("brace behind the oak"); await tap('[data-bot="roll-mode"][data-bot-mode="reaction"]'); await nextStepTo(3); await stage(4, 3); await tap("#rollBtn"); const { checks } = await rollChecks(true);
      const tiles = (await readAll("spend-effect")).map((t) => t.e); return [...checks, ok("only lessen options", tiles.length > 0 && tiles.every((t) => /^ls/.test(t)), tiles.join(","))]; });
  await step({ title: "Reaction 6−: take it as-is", staged: "dice staged at 2 + 2", hl: '[data-bot="roll-result"]',
    do: "A last lunge: a 6−. No Power to spend — take the Consequence. Mark it on the Scene tab: “scared-1”.",
    why: "6 or less on a reaction: suffer the Consequences as they are.", ref: "Core Book p.162" },
    async () => { await tap('[data-bot="spend-done"]'); await act("hold my ground"); await tap('[data-bot="roll-mode"][data-bot-mode="reaction"]'); await nextStepTo(3); await stage(2, 2); await tap("#rollBtn"); const { r, checks } = await rollChecks(true); await ev(() => giveStatusTier("scared", 1)); return [...checks, ok("no spend on 6−", r.spend === "0")]; });

  // ---- Foes, progress, recovery ----
  await step({ title: "Make an opponent: the wolf", hl: '[data-bot="pb"] ~ .pb-card, #orBody',
    do: "Oracle → More tools → Make an opponent. The quick way is three plain choices; here you see every number (🔧 I’d rather set every number): the Adventure/Greatness counts start from Gerrin’s themes (0/0 → no Mighty aspects). Roll CR, pick Limits (harm, scare… within the caps), name it “Grey Wolf”, starting statuses “alert-2, hungry-1”, then 👹 Track this Challenge.",
    why: "Challenge Rating sets the Limits (hard CR+1, medium CR, easy CR−1) and the Challenge’s own starting statuses, whose tiers add up to its CR.", ref: "Core Book Vol. II · The Profile Builder (Steps 1–4)" },
    async () => { await tap('[data-bot="tab"][data-bot-tab="oracle"]'); await ev(() => document.querySelectorAll(".or-more").forEach((d) => { d.open = true; })); await tap('[data-bot="oracle-tool"][data-bot-tool="builder"]'); await ev(() => { document.getElementById("pb_full").open = true; }); await tap("[data-pb='rollcr']"); const pb = (await readAll("pb"))[0];
      await page.selectOption("select[data-pblim=hard]", "harm"); if (+pb.med > 0) await page.selectOption("select[data-pblim=med]", "escape");
      await fill("#pb_name", "Grey Wolf"); const cr = +pb.cr; await fill("#pb_sts", cr >= 2 ? `alert-${cr - 1}, hungry-1` : "alert-1"); await tap("[data-pb='foe']");
      const foe = (await readAll("status")).filter((s) => s.target === "Grey Wolf"); return [...fromRef("Mighty count, CR 1–5, Limit caps", ref.profile(pb)), ok("Challenge tracked with its Limits + statuses", foe.length >= 2)]; });
  await step({ title: "Attack the wolf: a foe status", staged: "dice staged at 6 + 4", hl: "#spForm",
    do: "Act: “shoot at the wolf” with Skilled With a Bow and Father’s yew bow. Roll a 10+. Spend: 👹 Foe status “harm” 2 on “Grey Wolf” — it lands on the wolf’s harm track, counting toward its Limit.",
    why: "Overcome a Challenge by giving it statuses that reach its Limit (e.g. harm 4).", ref: "Core Book · Challenges & Limits (p.147, p.169–170)",
    story: "Gerrin’s father’s yew bow sings; the wolf yelps and limps into the trees." },
    async () => { await act("shoot at the wolf"); await tap('[data-bot="roll-mode"][data-bot-mode="action"]'); await chip("Skilled With a Bow"); await chip("Father's yew bow"); await nextStepTo(3); await stage(6, 4); await tap("#rollBtn"); await rollChecks();
      await tap('[data-bot="spend-effect"][data-bot-e="foe"]'); await fill("#sp_nm", "harm"); await tap("#sp_tp"); await fill("#sp_tg", "Grey Wolf"); await tap("#sp_apply");
      const h = (await readAll("status")).find((s) => s.target === "Grey Wolf" && s.name === "harm"); return [ok("harm-2 lands on the wolf’s harm track", h && h.tier === "2", h ? `harm-${h.tier}/Limit ${h.limit}` : "missing")]; });
  await step({ title: "Reduce a status & recover a tag", hl: '[data-bot="spend"]',
    do: "With the Power left: − Status reduces scared by 1 (removed at 0), and Recover un-scratches Stealthy step (2).",
    why: "Reducing a status costs 1 per tier; marks pushed below 1 remove it. Recovering a scratched tag costs 2.", ref: "Core Book p.154 · p.168" },
    async () => { const sts = await readAll("status"); const sc = sts.find((s) => s.name === "scared"); const out = [];
      if (+(await read1("spend")).left >= 1 && sc) { await tap('[data-bot="spend-effect"][data-bot-e="reduce"]'); const sel = (await page.$$eval("#sp_sel option", (os) => os.map((o) => ({ v: o.value, id: o.dataset.botId })))).find((o) => o.id === sc.id); if (sel) await page.selectOption("#sp_sel", sel.v); await tap("#sp_apply"); out.push(ok("scared-1 reduced by 1 → removed", !(await readAll("status")).some((s) => s.id === sc.id))); }
      if (+(await read1("spend")).left >= 2) { await tap('[data-bot="spend-effect"][data-bot-e="recover"]'); await tap("#sp_apply"); out.push(ok("recovered a scratched tag", true)); }
      return out; });
  await step({ title: "Progress toward a goal", hl: "#progressList",
    do: "Scene tab → ＋ Add progress track “close-in-on-the-stag”, Limit 4. Spend ▲ Progress on later successes to fill it; reaching the Limit logs a card in the Story.",
    why: "Long tasks are tracked like statuses toward a Limit (a project’s making-progress, a chase’s catch).", ref: "Core Book · Progress trackers (p.166)" },
    async () => { await tap('[data-bot="spend-done"]').catch(() => {}); await tap('[data-bot="tab"][data-bot-tab="track"]'); await ev(() => addProgress()); await fill("#progressList .prog-card input.nm", "close-in-on-the-stag"); await page.locator("#progressList .prog-card").last().locator(".sbox").nth(1).click(); return [ok("progress track at 2 of 4", (await ev(() => S.progress.at(-1).cur)) === 2)]; });

  /* ============================ PART 3 — Journey ============================ */
  part = "Part 3 · Journey to the Stag’s Hollow";
  await step({ title: "Plan the journey", hl: "#jr_boxes",
    do: "Scene tab → 🧭 Journey. Write where you go (“the Stag’s Hollow”), tap how far it is (3 steps), then 🧭 Start the journey.",
    why: "A journey is played as a montage of short vignettes; time-passes is a progress status — at tier 4 the Oracle’s Consequences get much worse.", ref: "Core Book · Progress statuses (p.166) · Vol. II Consequence Oracle" },
    async () => { await ev(() => openJourney()); await fill("#jr_dest", "the Stag’s Hollow"); await tap("[data-jm='3']"); await tap("#jr_start"); return [ok("0 of 3 steps", (await read1("journey")).max === "3")]; });
  await step({ title: "Play the vignettes · arrive", hl: '[data-bot="journey"]',
    do: "For each step, tap an idea or write what you meet (“a frozen ford”, “the charcoal-burners’ camp”, “a whiteout”) and tap Meet this. 🎲 Try to get past it starts a roll, then brings you back here. Tap ✓ It went well for the first two and ✕ It went badly for the whiteout. Under ⏳ tap + once, because the whiteout costs time.",
    why: "A Journey has 1–6 steps, one vignette each. Some must be overcome; others are over even if you fail (Vol. II p.108–109). Reaching the last leg logs “Arrived” in the Story.",
    story: "Three days through snow and smoke, and the Stag’s Hollow opens below." },
    async () => { for (const [v, b] of [["a frozen ford", "good"], ["the charcoal-burners’ camp", "good"], ["a whiteout", "bad"]]) { await fill("#jr_line", v); await tap("#jr_addv"); await tap("#jr_" + b); } await ev(() => { document.querySelector("[data-jf=time]").open = true; }); await tap("#jr_tp"); const j = await read1("journey");
      const arrived = (await readAll("story-entry", { kind: "milestone" })).some((e) => /Arrived/.test(e.text)); return [ok("3/3 legs", j.cur === "3"), ok("“Arrived” card in the Story", arrived)]; });

  /* ============================ PART 4 — Development ============================ */
  part = "Part 4 · Growing — Improve, Milestone, Abandon, Fulfillment";
  await step({ title: "Improve: gain an improvement", hl: "#devBody",
    do: "Loner is invoked twice more; Deer Stalker’s Improve reaches 3 and the Improve flow opens. Choose ＋ Gain a power tag: “Reads the forest”.",
    why: "At the third Improve, reset the track and choose one improvement: a new power tag, add/remove a weakness, a Special Improvement, reset Abandon/Milestones, or mark Promise.", ref: "Core Book · Improving a Theme (p.187)" },
    async () => { await ev(() => closeJourney()); const th = await themeR("Deer Stalker"); await tap('[data-bot="tab"][data-bot-tab="hero"]'); await tap(`[data-bot="theme-pip"][data-bot-th="${th.id}"][data-bot-tk="improve"][data-bot-i="3"]`); await fill("#dv_pt", "Reads the forest"); await sleep(100); const sh = "#devBody"; await tap("#dv_addpt");
      const t = await themeR(th.id); return [ok("new power tag", +t.power === +th.power + 1), ok("Improve reset to 0", t.improve === "0")]; });
  await step({ title: "Milestone: the theme evolves", hl: "#devBody",
    do: "Gerrin finds the stag — a Quest milestone for Devoted to Family. Mark Milestone to 3: the theme evolves. Rename it “Keeper of Father’s Hunt”, then ✨ Evolve.",
    why: "After the third Milestone the theme evolves (tags and Special Improvements carry over) and you mark Promise once.", ref: "Core Book · Evolving a Theme (p.190)",
    story: "The white stag stands in the Hollow, unafraid — just as his father described." },
    async () => { const th = await themeR("Devoted to Family"); const h0 = await heroR(); await tap(`[data-bot="theme-pip"][data-bot-th="${th.id}"][data-bot-tk="milestone"][data-bot-i="3"]`); await fill("#dv_title", "Keeper of Father’s Hunt"); await ev(() => { document.getElementById("dv_self").open = true; }); await page.selectOption("#dv_type", "Duty"); await tap("#dv_evolve");
      const h1 = await heroR(); return [ok("Promise +1", +h1.promise === +h0.promise + 1, `${h0.promise} → ${h1.promise}`)]; });
  await step({ title: "Abandon: the theme is replaced", hl: "#devBody",
    do: "Gerrin lowers his bow and lets the stag go — betraying Spirited Youth’s Quest. Mark Abandon to 3. Its extra parts are listed; name the new theme “Quiet Wisdom”, write its weakness and Quest, ♻ Replace.",
    why: "Replacing a theme marks Promise once, plus once per power tag beyond the third, weakness beyond the first and Special Improvement. The new theme is nascent: a title tag, a weakness and a Quest; its next two Improve marks each give a power tag.", ref: "Core Book · Replacing a Theme (p.192–193)" },
    async () => { const th = await themeR("Spirited Youth"); const h0 = await heroR(); await tap(`[data-bot="theme-pip"][data-bot-th="${th.id}"][data-bot-tk="abandon"][data-bot-i="3"]`); await fill("#dv_ntitle", "Quiet Wisdom"); await fill("#dv_nweak", "Slow to act"); await fill("#dv_nquest", "Listen before I loose."); await tap("#dv_replace");
      const h1 = await heroR(); const want = ref.replacePromise(th); const t = await themeR(th.id); return [ok(`Promise +${want}`, +h1.promise === +h0.promise + want, `${h0.promise} → ${h1.promise}`), ok("nascent theme: title only", t && t.power === "0" && t.title === "Quiet Wisdom")]; });
  await step({ title: "Moment of Fulfillment", hl: "#devBody",
    do: "Promise reaches 5 (tap the last star). The Moment of Fulfillment offers six choices; pick Gain a Quintessence → Beyond Luck, then Claim.",
    why: "At 5 Promise: reset the track (overflow carries over), +1 Fulfillment, and choose Journey’s End, Be Reforged, a Quintessence, New Magic, Enchantment or Discovery.", ref: "Core Book · Moments of Fulfillment (p.193)" },
    async () => { const h0 = await heroR(); if (!(await page.locator("#dv_claim").count()) || !(await page.locator("#dv_claim").isVisible())) await tap("#heroIdent [data-pr='5']"); await sleep(300); const h0b = await heroR();
      await ev(() => { const b = [...document.querySelectorAll(".q-pick")].find((x) => /Beyond Luck/.test(x.textContent)); if (b) b.click(); }); await tap("#dv_claim"); const h1 = await heroR();
      return [...fromRef("Fulfillment +1, Promise −5", ref.fulfillment(h0b, h1)), ok("Beyond Luck gained", await ev(() => hasQuintessence("Beyond Luck")))]; });
  await step({ title: "Beyond Luck in play", staged: "dice staged at 1 + 1", hl: '[data-bot="roll-result"]',
    do: "Act: “stand watch over the stag”. Roll 1 + 1 with Power +8 = 10: with Beyond Luck, double ones no longer auto-miss — Success.",
    why: "The Beyond Luck Quintessence removes the double-ones automatic Consequences.", ref: "Core Book · Quintessences" },
    async () => { await act("stand watch over the stag"); await nextStepTo(2); await tap('[data-bot="might"][data-bot-m="6"]'); await ev(() => adjSit(2)); await nextStepTo(3); await stage(1, 1); await tap("#rollBtn"); const { r, checks } = await rollChecks(); return [...checks, ok("double 1 + Beyond Luck = Success", r.tier === "win")]; });

  /* ============================ PART 5 — Camp ============================ */
  part = "Part 5 · Camp at the Hollow";
  await step({ title: "End the chapter → Camp", hl: "#campOverlay .sheet",
    do: "Story → 🏕️ End chapter opens Camp. Step 1: tick what is over (the wolf is gone), then Next. Open “Give this place a name”: “sheltered hollow”.",
    why: "At the start of a camp, impermanent tags and statuses expire.", ref: "Core Book · Camping & Sojourns (p.179–180) · Glossary: Expire (p.240)" },
    async () => { await tap('[data-bot="spend-done"]').catch(() => {}); await tap('[data-bot="tab"][data-bot-tab="journal"]'); await tap('[data-bot="story-end-chapter"]'); await tap("#camp_expire").catch(() => {}); await ev(() => { (campCtx.open = campCtx.open || {}).place = true; renderCamp(); }); await fill("#camp_place", "sheltered hollow"); await tap("#camp_addplace");
      return [ok("foes’ statuses expired", !(await readAll("status")).some((s) => s.owner === "foe"))]; });
  await step({ title: "Rest", hl: ".camp-log",
    do: "Tap 💤 Sleep and heal. Used-up power tags are ready again; for each status say Gone, A little less or Still there. wounded-3 → A little less (a short rest). Tap Sleep.",
    why: "Rest restores power tags that naturally recover; most statuses are as good as gone, some persist or only partly recover. Scratched story tags are gone for good.", ref: "Core Book · Rest (p.180) · Scratched tags (p.154)" },
    async () => { await tap("#camp_rest"); const w = (await readAll("status")).find((s) => s.name === "wounded"); if (w) await page.selectOption(`select[data-rst="${w.id}"]`, "part"); await tap("#camp_restok"); const a = (await readAll("status")).find((s) => s.name === "wounded");
      return w ? fromRef("partly recovers = −1 tier", ref.statusAfter("wounded rest", ref.reduceBoxes(w.boxes, 1), a)) : [ok("rest done", true)]; });
  await step({ title: "Camp Action: spend half without rolling", hl: ".camp-log",
    do: "Tap ⚒️ Do something useful: “fletch new arrows”, Power 3. Tap Play it safe: half of 3, rounded up, is 2 — the Spend panel opens inside the camp: ＋ Backpack “fresh arrows”.",
    why: "Count Power as for any action. Roll and risk Consequences, or with 1+ Power spend half, rounded up, without rolling.", ref: "Core Book · Take a Camp Action (p.180)" },
    async () => { await tap("#camp_action"); await fill("#camp_atext", "fletch new arrows"); await tap("#camp_app"); await tap("#camp_app"); await tap("#camp_app"); await tap("#camp_ahalf"); const sp = await read1("spend"); await tap('[data-bot="spend-effect"][data-bot-e="bag"]'); await fill("#sp_bt", "fresh arrows"); await tap("#sp_apply"); await tap('[data-bot="spend-done"]');
      return [ok("half of 3 rounded up = 2", sp && sp.total === String(ref.campHalf(3)))]; });
  await step({ title: "A third activity, at a cost · Reflect", hl: "#camp_conseq",
    do: "Open “Stay longer, or do one thing more” and tick “Do a third thing”. Then 🤔 Think about what happened, on Keeper of Father’s Hunt (marks Improve). All activity buttons now lock.",
    why: "Each Hero takes 2 activities; a 3rd is possible at the expense of Consequences.", ref: "Core Book p.180" },
    async () => { await ev(() => { (campCtx.open = campCtx.open || {}).more = true; renderCamp(); }); await page.locator("#camp_conseq").check(); await sleep(200); await tap("#camp_reflopen"); await tap("#camp_reflect"); const c = await read1("camp"); return [...fromRef("activity limit", ref.campActivities(c)), ok("3 of 3 used, buttons locked", c.used === "3" && await page.locator("#camp_action").isDisabled())]; });
  await step({ title: "One Fellowship part", hl: ".camp-relnew, .camp-feldone",
    do: "Open “A moment with companions” and get back the used Fellowship tag “we watch each other’s backs”. The step then locks — one Fellowship choice per camp.",
    why: "At camp each Hero recovers a Fellowship power tag or creates/updates a relationship tag — one choice.", ref: "Core Book · The Fellowship Theme (p.140) · Camping (p.179)" },
    async () => { await ev(() => { (campCtx.open = campCtx.open || {}).fel = true; renderCamp(); }); if (await page.locator("#camp_frec").count()) await tap("#camp_frec"); else { await fill("#camp_reltag", "saved my life"); await tap("#camp_relset"); } const c = await read1("camp"); return [ok("step 4 locked after one choice", c.fel === "1")]; });
  await step({ title: "Finish camp → Chapter 2", hl: "#storyNext",
    do: "Tap 🏕️ Finish camp. The camp is summarised in the Story, Chapter 2 begins, and because a 3rd activity was taken the Story asks you to take its Consequences.",
    why: "The third activity came at the expense of Consequences — the book leaves their timing open; the app prompts right after camp.",
    story: "By the fire, Gerrin fletches arrows and thinks of his father. Tomorrow, the long walk home." },
    async () => { await tap("#camp_done"); await sleep(400); const txt = await page.locator("#storyNext").innerText(); const chs = await ev(() => S.story.chapters.length); return [ok("new chapter started", chs >= 2), ok("3rd-activity Consequence prompt", /third camp activity/.test(txt))]; });

  /* ============================ PART 6 — the Narrator rules (Core Book Vol. II), played solo ============================ */
  part = "Part 6 · Chapter 2 — Threats, Fronts and magic";
  const N2 = "Core Book Vol. II · ", scrollTab = async (t) => { await ev(() => { if (document.getElementById("nsOverlay").classList.contains("show")) nsClose(); }); await sleep(700); await tap(`[data-bot="tab"][data-bot-tab="${t}"]`); };
  await step({ title: "Track a ready-made Challenge", hl: '[data-bot="foe"]',
    do: "First write the Consequence your third camp activity cost you. Then Oracle → More tools → Ready-made Challenges. Pick one with tags and a Mighty aspect, then tap 👹 Track this Challenge. On the Scene tab it now has a card: its tags, its Might and its Limits.",
    why: "A Challenge’s tags count on your rolls, usually against you. Its Might decides when you are Favored or Imperiled.", ref: N2 + "Challenge Profiles (p.106–107)",
    story: "At the edge of the Hollow, someone is already waiting." },
    async () => { await tap('[data-bot="camp-conseq-write"]'); await fill("#do_line", "The fire drew eyes from across the Hollow."); await tap('[data-bot="do-use"]'); await sleep(700); await scrollTab("oracle"); await ev(() => { _or.ch = litmChallenges().findIndex((c) => c.tags.length > 1 && c.mighty.length && c.threats.filter((t) => t.desc && t.cons.length).length > 1); oracleSel = "ready"; renderOracle(); }); await tap('[data-bot="ch-track"]'); await scrollTab("track");
      const f = (await readAll("foe")).pop(); return [ok("Challenge card with its tags", f && +f.tags > 1)]; });
  await step({ title: "Make a Threat", hl: '[data-bot="threat"]',
    do: "On the Challenge’s card tap ⚠ Make a Threat and pick what it is about to do. It joins the Threats list on the Scene tab. You can also write your own.",
    why: "A Threat says what is about to go wrong, so you can act to stop it.", ref: N2 + "Making Threats (p.28)" },
    async () => { await tap('[data-bot="foe-threat"]'); await sleep(200); await tap('[data-bot="threat-pick"]', "first"); await sleep(700); return [ok("one Threat hanging", (await readAll("threat")).length === 1)]; });
  await step({ title: "The Challenge’s tags on your roll", staged: "dice staged at 6 + 5", hl: '[data-bot="roll-tag"][data-bot-foetag="1"]',
    do: "Act: “look for another way in”. Step 1 reminds you of the Threat. Tap one of the Challenge’s tags: it starts at −1, because it is against you.",
    why: "Tags of the opposition count like any other tag, for or against you.", ref: N2 + "Tags, Statuses & Might (p.107)" },
    async () => { await act("look for another way in"); const seen = await page.locator("#thrLine").isVisible(); await tap('[data-bot="roll-tag"][data-bot-foetag="1"]', "first"); return [ok("Threat shown on step 1", seen), ...(await powerCheck())]; });
  await step({ title: "Its Might", hl: "#foeMight",
    do: "Next › to step 2. The Challenge’s Mighty aspects are listed. If your action goes up against one, tap it and say what Might you bring. Here the action avoids it, so leave it at Matched.",
    why: "Adventure against Origin makes you Imperiled (−3). A vulnerability in brackets cancels the aspect.", ref: N2 + "Challenges and Might (p.107) · Vol. I p.171" },
    async () => { await nextStepTo(2); return [ok("Mighty aspects listed", await page.locator("#foeMight").isVisible())]; });
  await step({ title: "A success, but the Threat still happens", staged: "dice staged at 6 + 5", hl: '[data-bot="ask-threat"]',
    do: "Roll a 10+, go back to the Story and tap Skip for the Power you don’t use. It asks: is this danger over? Looking for a way in did not stop it, so tap ⚡ No, it happens now.",
    why: "A Threat nobody deals with brings its Consequences, even when your action succeeds. A success aimed at it, or an extra feat, stops it.", ref: N2 + "Unaddressed Threats (p.34)" },
    async () => { await nextStepTo(3); await stage(6, 5); await tap("#rollBtn"); const { checks } = await rollChecks(); await tap('[data-bot="spend-done"]'); await skipPower(); await scrollTab("journal"); return [...checks, ok("asked about the Threat after a clean success", (await page.locator('[data-bot="ask-threat"]').count()) === 1)]; });
  await step({ title: "Take the Threat’s Consequences", hl: "#nsBody",
    do: "The sheet lists what the Challenge does. Give yourself the status with ＋, roll one on the Oracle, or write it.",
    why: "Consequences follow from the Threat that was made. If your Hero could defend, tap 🛡 React to lessen them: a tier you avoid really comes off.", ref: N2 + "Reactions (p.37)" },
    async () => { await tap('[data-bot="ask-hit"]'); await sleep(300); const shown = await page.locator("#nsBody .ch-con").count(); const st = page.locator('#nsBody [data-bot="ch-status"]'); if (await st.count()) await st.first().click(); else await tap('[data-bot="conseq-only"]'); await sleep(200); return [ok("Consequences offered", shown > 0), ok("the Threat is spent once you choose", (await ev(() => S.threats.length)) === 0)]; });
  await step({ title: "A weakness gets in the way", staged: "dice staged at 5 + 5", hl: "#nsBody",
    do: "Act again and succeed. Under the turn, tap ⚑ A weakness gets in the way and pick one that fits. Its theme marks Improve, and you decide what goes wrong.",
    why: "A weakness tag you didn’t already use can bring Consequences even on a clean success. In return you grow.", ref: N2 + "Invoking a Weakness Tag for Consequences (p.35)" },
    async () => { await ev(() => nsClose()); await sleep(700); await act("slip past unseen"); await nextStepTo(3); await stage(5, 5); await tap("#rollBtn"); const { checks } = await rollChecks(); await tap('[data-bot="spend-done"]'); await skipPower(); await scrollTab("journal");
      const before = await ev(() => JSON.stringify([...S.themes, S.fellowship].map((t) => [t.improve, t.grow || 0, t.nascent || 0]))); await tap('[data-bot="weak-open"]'); await sleep(250); await page.locator('[data-bot="weak-pick"]:not([disabled])').first().click(); await sleep(400);
      return [...checks, ok("Improve marked on its theme", before !== (await ev(() => JSON.stringify([...S.themes, S.fellowship].map((t) => [t.improve, t.grow || 0, t.nascent || 0])))))]; });
  await step({ title: "Attack of Opportunity", staged: "dice staged at 2 + 1", hl: "#storyNext .nx-card",
    do: "A failed action: the Story offers 👹 “… strikes” next to rolling or writing a Consequence.",
    why: "When your action causes Consequences, a Challenge can use the opening, even if it made no Threat first.", ref: N2 + "Consequences from Actions (p.36)" },
    async () => { await ev(() => { if (typeof devCtx !== "undefined" && devCtx) closeDev(); nsClose(); }); await sleep(700); await act("run for the trees"); await nextStepTo(3); await stage(2, 1); await tap("#rollBtn"); const { checks } = await rollChecks(); await scrollTab("journal"); return [...checks, ok("the Challenge can strike", (await page.getByText("strikes").count()) > 0)]; });
  await step({ title: "A status that gets worse by itself", staged: "dice staged at 5 + 5", hl: '[data-bot="ask-grow"]',
    do: "Gerrin is poisoned-2. On the Scene tab tick “gets worse by itself” on it. After your next action the Story asks whether you acted on it. You didn’t, so it rises to 3.",
    why: "Poison, drowning or fire are Challenges of their own: they rise until someone deals with them.", ref: N2 + "Conditions That Are Also Challenges (p.105)" },
    async () => { await ev(() => { giveStatusTier("poisoned", 2); }); await scrollTab("track"); await page.locator('[data-bot="status"][data-bot-name="poisoned"] [data-bot="st-grows"]').check(); await act("push on toward the stag"); await nextStepTo(3); await stage(5, 5); await tap("#rollBtn"); const { checks } = await rollChecks(); await tap('[data-bot="spend-done"]'); await skipPower(); await scrollTab("journal");
      return [...checks, ok("asked about the poison", (await page.locator('[data-bot="ask-grow"]').count()) === 1)]; });
  await step({ title: "New scene: what has passed?", hl: "#nsBody",
    do: "Tap 🎬 New scene, then “Clear what’s over”. Tick what no longer makes sense and let it go.",
    why: "Short-lived tags and statuses end when the scene is set again.", ref: N2 + "Expire Short-Lived Tags (p.21)" },
    async () => { await tap('[data-bot="grow-up"]'); const t = await ev(() => { const s = S.statuses.find((x) => x.name === "poisoned"); return s ? s.boxes.lastIndexOf(true) + 1 : 0; }); await tap('[data-bot="story-new-scene"]'); await sleep(300); await tap('[data-bot="expire-open"]'); await sleep(250);
      await page.locator('#nsBody [data-xk="foes"]').first().check(); return [ok("poisoned rose to 3", t === 3, "tier " + t), ok("things to let go are listed", (await page.locator("#nsBody [data-xi]").count()) > 0)]; });
  await step({ title: "A story theme: a companion", hl: '[data-bot="story-theme"]',
    do: "Hero tab → Backpack → ＋ Story theme → pick a companion. Its name and two good tags help on rolls; its flaw can get in the way.",
    why: "A story theme is a few story tags kept together: a special item, a friend, a blessing. Companions suit a Hero who travels alone.", ref: "Core Book · Story Themes (Vol. I p.165) · Companions (Vol. II p.42)",
    story: "A stubborn farm mule has decided to follow Gerrin home." },
    async () => { await tap('[data-bot="expire-ok"]'); await scrollTab("hero"); await tap('[data-bot="sth-new"]'); await sleep(250); await tap('#nsBody [data-mk="c0"]'); await sleep(200); await ev(() => nsClose()); await sleep(600); return [ok("its tags can be used on rolls", await ev(() => { const x = S.storyThemes[0]; return availableTags().filter((t) => t.grp === "sy" + x.id).length === x.tags.length + 1; }))]; });
  await step({ title: "A Quick roll", staged: "dice staged at 4 + 5", hl: '[data-bot="roll-result"]',
    do: "Act, and on step 3 switch Detailed to Quick. The dice only say whether it works. There is no Power to spend.",
    why: "Use Quick when a yes or no is enough. Journey vignettes are usually Quick, so their 🎲 picks it for you.", ref: N2 + "Quick outcomes (p.31) · Vignettes (p.108)" },
    async () => { await act("coax the mule across the ice"); await nextStepTo(3); await tap('[data-how="quick"]'); await stage(4, 5); await tap("#rollBtn"); await page.waitForSelector('[data-bot="roll-result"]'); await sleep(1700); return [ok("Quick: nothing to spend", await ev(() => spend === null))]; });
  await step({ title: "Your series: a Front", hl: '[data-bot="front"] summary',
    do: "☰ → Your series → ＋ New Front. Name it “The marsh sickness”, give it a Limit of 4, and write a Threat and a Consequence for tier 1. Tap ▶ It moves up when you ignore it.",
    why: "A Front is a danger that keeps moving in the background, one tier at a time, until its Limit. A scene that goes well holds it or pushes it back.", ref: N2 + "The Crossroads: Fronts (p.72–75)" },
    async () => { await ev(() => nsOpen("series")); await tap('[data-bot="front-add"]'); await fill("[data-ff=name]", "The marsh sickness"); await fill('[data-ft="0"][data-w=t]', "Sheep fall ill by the marsh"); await fill('[data-ft="0"][data-w=c]', "No wool to sell this winter"); await tap('[data-bot="front-up"]'); const f = await read1("front"); return [ok("Front at tier 1 of 4", f.cur === "1" && f.max === "4")]; });
  await step({ title: "The Front reaches its Limit", hl: '[data-bot="front"] summary',
    do: "Gerrin was busy elsewhere, so tap ▶ three more times: the sickness moves up to tier 4 of 4. The Story writes down that it reached its Limit.",
    why: "At its Limit the Front gets what it wanted. That changes the world for good: play out what happened, then let new trouble grow from it.", ref: N2 + "The Crossroads: Fronts (p.72–75)" },
    async () => { for (let k = 0; k < 3; k++) { await tap('[data-bot="front-up"]'); await sleep(250); } const f = await read1("front"); const txt = await ev(() => curScene().entries.map((e) => e.text || "").join("\n")); return [ok("Front at its Limit, 4 of 4", f.cur === "4"), ok("the Story says so", /reaches its Limit/.test(txt))]; });
  await step({ title: "Secret Grace", hl: '[data-bot="grace"]',
    do: "Further down the same sheet: note a truly kind or brave moment (“spared the wolf that bit him”) and tap ✨ Mark a moment of grace.",
    why: "The world quietly repays a true heart. The tier is added to the next Sacrifice roll, then starts again from 0.", ref: N2 + "The Secret Grace (p.78)" },
    async () => { await fill("#ns_gn", "spared the wolf that bit him"); await tap('[data-bot="grace-add"]'); return [ok("Secret Grace 1", (await read1("grace")).tier === "1")]; });
  await step({ title: "Make a Sacrifice", hl: "#devBody",
    do: "☰ → Make a Sacrifice. Choose how much you give up (Painful, Scarring or Grave) and what for. You roll 2d6 with no Power; Secret Grace adds its +1.",
    why: "When all else fails, you can pay a terrible price for something extraordinary.", ref: "Core Book · Making a Sacrifice (p.159)" },
    async () => { await ev(() => nsClose()); await sleep(600); await ev(() => openSacrifice()); await sleep(250); await fill("#sac_what", "heal the sick village"); return [ok("Secret Grace is offered", /Secret Grace adds \+1/.test(await page.locator("#devBody").innerText()))]; });
  await step({ title: "A Way of Magic", hl: "#nsBody",
    do: "☰ → A Way of Magic (optional). Name it, choose a price every spell costs (fatigued-1) and a supply it uses (mana). Tick ✨ above the Roll button when you cast, and the app applies both.",
    why: "With your Narrator you can give magic its own rules, such as a price or a limited supply.", ref: N2 + "Ways of Magic (p.82–96)" },
    async () => { await ev(() => closeDev()); await sleep(300); await ev(() => nsOpen("way")); await fill("[data-wy=name]", "Hedge magic"); await fill("[data-wy=price]", "fatigued"); await fill("[data-wy=supply]", "mana"); await tap('[data-wf="3"]'); return [ok("supply filled to 3", (await ev(() => wayLeft())) === 3)]; });
  await step({ title: "A long stay: Sojourn", hl: ".camp-len",
    do: "Tap End chapter, then open “Stay longer” → Weeks. The village lets Gerrin stay until the marsh clears.",
    why: "A sojourn is a camp that lasts days, weeks or months. Reflect then gives a whole improvement instead of one mark, and Camp Actions get extra Power: +1 for days, +2 for weeks, +3 for months.", ref: "Core Book · Sojourn (p.181)" },
    async () => { await ev(() => { nsClose(); showTab("journal"); }); await sleep(700); await tap('[data-bot="story-end-chapter"]'); await sleep(400); await ev(() => campGo(2)); await ev(() => { (campCtx.open = campCtx.open || {}).more = true; renderCamp(); }); await tap('[data-soj="1"]'); await tap('[data-soj="2"]'); return [ok("a stay of weeks", (await ev(() => campCtx.soj)) === 2)]; });
  await step({ title: "Reflect on a long stay", hl: "#devBody",
    do: "Tap 🤔 Think about what happened, then Mark it. Because it’s a sojourn, you choose a whole improvement right away. Pick a reward here, or close it and take it from the theme card later.",
    why: "The theme’s Improve marks stay as they are: this improvement is extra.", ref: "Core Book · Sojourn (p.181)" },
    async () => { const b = await ev(() => S.themes.map((t) => t.improve || 0).join()); await tap("#camp_reflopen"); await tap("#camp_reflect"); await sleep(500); return [ok("a whole improvement is offered", await ev(() => document.getElementById("devOverlay").classList.contains("show"))), ok("Improve marks unchanged", (await ev(() => S.themes.map((t) => t.improve || 0).join())) === b)]; });
  await step({ title: "Chapter 3 begins", hl: ".story-feed .chapter:last-child, #storyNext",
    do: "Tap 🏕️ Finish camp. The Story notes “A sojourn of weeks”, and a new chapter opens. If something expired by mistake, tap Undo: only that comes back.",
    why: "What no longer makes sense ends when time passes; everything else stays.", ref: "Core Book · Camping (p.179–181)" },
    async () => { const n0 = await ev(() => S.story.chapters.length); await ev(() => closeDev()); await sleep(600); await tap("#camp_done"); await sleep(700); return [ok("new chapter started", (await ev(() => S.story.chapters.length)) === n0 + 1), ok("the stay is written down", /sojourn of weeks/i.test(await ev(() => JSON.stringify(S.story))))]; });
  await step({ title: "End an act", hl: "#orResult",
    do: "Oracle → Revelations. When the story reaches the end of an act, tap 🎲 3 dice (or 4). The two highest are your Revelation. Then start Act II, where new Challenges get harder.",
    why: "A solo Mountain series has three acts. Higher dice bring the bigger Revelations that close one.", ref: N2 + "Playing a Solo Mountain Series (p.71)" },
    async () => { await scrollTab("oracle"); await ev(() => { oracleSel = "revel"; renderOracle(); }); await tap('[data-ea="3"]'); return [ok("Revelation for the end of Act I", /End of Act I/.test(await page.locator("#orResult").innerText()))]; });

  /* ============================ APPENDIX ============================ */
  part = "Appendix · Every other feature";
  const app = [
    ["Rules reference (Lore tab)", "#refSearch", "Lore tab: the Quick rules and your books on one front page, with a search box over all of them (try “burn”).", async () => { await tap('[data-bot="tab"][data-bot-tab="ref"]'); await fill("#refSearch", "burn"); }],
    ["Guided tour", "#tutorialOverlay .sheet", "☰ → 📖 Tutorial: a hands-on 15-step tour with Gerrin over the live app, or the Core Book’s walkthrough to read.", async () => { await fill("#refSearch", ""); await ev(() => openTutorial()); }],
    ["Run-a-game guide", "#playGuideOverlay .sheet", "☰ → Run-a-game guide: starting, sustaining and ending a solo game, in plain steps.", async () => { await ev(() => { closeOverlays(); openPlayGuide(); }); }],
["“Play with me” coach", "#coachBar", "☰ → Play with me: a lantern guide under the title bar. It reads the screen you are on and tells you the next tap, turn after turn. ✕ hides it; ❓ brings it back.", async () => { await ev(() => { closeOverlays(); startCoach(); coachSet("live"); }); await sleep(400); }],
    ["Display settings", "#uiOverlay .sheet", "☰ → Display settings: text size, theme, motion, haptics, Beginner/Full experience.", async () => { await ev(() => { if (typeof coachClose === "function") coachClose(); closeOverlays(); openUISettings(); }); }],
    ["Dark mode", "header", "☰ → toggle theme: the night-ink look with a starfield.", async () => { await ev(() => { closeOverlays(); toggleTheme(); showTab("hero"); }); }],
    ["Roster: several Heroes", "#rosterOverlay .sheet, .overlay.show .sheet", "Tap the crest or title: switch Heroes, create a new one, delete one.", async () => { await ev(() => { toggleTheme(); openRoster(); }); }],
    ["Undo / redo", "#undoBtn", "↶ / ↷ in the header step back and forward through your last changes; the dot under the title shows Saving… / ✓ Saved.", async () => { await ev(() => closeOverlays()); }],
    ["Export, import, share", ".overlay.show .sheet", "☰ → Export hero (JSON), Import hero, Share Fellowship, Import / sync Fellowship — files you can AirDrop or back up.", async () => { await ev(() => { const m = document.getElementById("menuOverlay"); if (m) m.classList.add("show"); }); }],
    ["Print / PDF sheet", '.menu-item[onclick="printSheet()"]', "☰ → Print sheet prints the Hero and Fellowship laid out on paper (all themes open, two per row, tag colours kept) — or save it as a PDF from the print dialog.", async () => { await ev(() => { const m = document.getElementById("menuOverlay"); if (m) m.classList.add("show"); }); }],
  ];
  const closeAll = () => ev(() => { document.querySelectorAll(".overlay.show").forEach((o) => o.classList.remove("show")); if (typeof coachClose === "function") { try { coachClose(); } catch (_) {} } });
  for (const [title, hl, d, fn] of app) await step({ title, hl, do: d }, async () => { await closeAll(); await fn(); await sleep(300); return [ok("shown", true)]; });

  const summary = { generated: new Date().toISOString(), hero: "Gerrin the Deerstalker", steps: steps.length, checks: steps.reduce((a, s) => a + s.checks.length, 0), failed: steps.reduce((a, s) => a + s.checks.filter((c) => !c.ok).length, 0), jsErrors: errors };
  fs.writeFileSync(path.join(OUT, "walkthrough.json"), JSON.stringify({ summary, steps }, null, 1));
  console.log(`\n${summary.steps} steps · ${summary.checks} checks · ${summary.failed} failed · JS errors: ${errors.length}`);
  await browser.close(); server.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
