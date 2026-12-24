/* litm flows, part 2 — the areas beyond the core action loop: the Oracle tools, the Journey, theme development
   (Improve / Milestone / Abandon → Moment of Fulfillment) and the camp's Fellowship step. Taps and reads only, through
   the screen map; readAny() also reads tags on panels that are off screen. Referee checks come from referee.js. */
const path = require("path");
const ref = require("./referee");
const { wait, readAny } = require("./flows");
const report = (ctx, bot, fs, rule) => ctx.verify(bot, rule, fs);
const bad = (ctx, bot, rule, type, message, detail) => ctx.verify(bot, rule, [{ type, message, detail: detail || "" }]);
const ok = (ctx, bot, rule) => ctx.verify(bot, rule, []);
const hero = async (ctx) => (await readAny(ctx, "hero"))[0] || {};
const themes = async (ctx) => (await readAny(ctx, "theme")).filter((t) => t.id !== "fel");
const oracleCount = async (ctx) => (await readAny(ctx, "story-entry", { kind: "oracle" })).length;
// Theme types by Might (Core Book — the 20 theme types)
const ADVENTURE = ["Duty", "Influence", "Knowledge", "Prodigious Ability", "Relic", "Uncanny Being"];
const GREATNESS = ["Destiny", "Dominion", "Mastery", "Monstrosity"];

// ---------- setup: share a Fellowship into this Hero (☰ → Import / sync Fellowship) ----------
async function importFellowship(ctx, bot) {
  ctx.page.once("dialog", (d) => d.accept());   // the player confirms "Sync this hero's Fellowship…"
  await ctx.page.setInputFiles("#fellowFile", path.join(__dirname, "fixtures", "fellowship.json"));
  await wait(ctx, 300);
  const f = (await readAny(ctx, "theme")).find((t) => t.id === "fel" || t.title === "The Lantern Company");
  if (!f || f.title !== "The Lantern Company") await ctx.find("stall", "Imported a Fellowship file but the Fellowship card didn't change", "", bot);
}

// ---------- the Oracle tools (solo) ----------
async function oracleTool(ctx, bot, tool) {
  await ctx.need(bot, "tab", { where: { tab: "oracle" } }, "Oracle tab:");
  if (tool !== "question") await ctx.page.evaluate(() => document.querySelectorAll(".or-more").forEach((d) => { d.open = true; }));   // "More tools"
  await ctx.need(bot, "oracle-tool", { where: { tool } }, "Oracle tool:");
  await wait(ctx, 80);
}
async function oracleConflict(ctx, bot) {
  await oracleTool(ctx, bot, "conflict");
  const n0 = await oracleCount(ctx);
  await ctx.need(bot, "or-scene", null, "Conflict: roll a whole scene");
  await report(ctx, bot, ref.conflictScene(await ctx.screen.all("conflict-col")), "oracle-conflict");
  const cols = await ctx.screen.all("conflict-col");
  const key = bot.rng.pick(cols).key;
  await ctx.need(bot, "conflict-reroll", { where: { key } }, "Conflict: re-roll a column");
  await report(ctx, bot, ref.conflictScene(await ctx.screen.all("conflict-col")), "oracle-conflict");
  if ((await oracleCount(ctx)) !== n0 + 2) { await bad(ctx, bot, "oracle-conflict", "consistency", "Conflict: the scene roll and a column re-roll should each add a story entry", ""); } else await ok(ctx, bot, "oracle-conflict");
}
async function oracleConsequence(ctx, bot) {
  await oracleTool(ctx, bot, "conseq");
  for (let k = 0; k < 4; k++) {
    const n0 = await oracleCount(ctx);
    await ctx.need(bot, "or-conseq", null, "Consequences: roll");
    await report(ctx, bot, ref.consequenceRows(await ctx.screen.all("cq-row")), "oracle-consequences");
    if ((await oracleCount(ctx)) !== n0 + 1) { await bad(ctx, bot, "oracle-consequences", "consistency", "A Consequence roll should add one story entry", ""); } else await ok(ctx, bot, "oracle-consequences");
  }
  // Take the last one with a finished idea: one Consequence line per rolled part.
  const lines = async () => (await readAny(ctx, "story-entry", { kind: "conseq" })).length;
  const parts = (await ctx.screen.all("cq-row")).filter((r) => r.twice !== "1").length;
  await ctx.need(bot, "cq-open", null, "Consequence: choose what happens");
  for (let k = 0; k < 9 && await ctx.screen.has("cq-card"); k++) {
    const c = bot.rng.pick(await ctx.screen.all("cq-card"));
    await ctx.need(bot, "cq-card", { where: { k: c.k } }, "Consequence: pick an idea");
    await ctx.need(bot, "cq-use", null, "Consequence: this happens");
  }
  if (await ctx.screen.has("cq-card")) { await bad(ctx, bot, "oracle-consequences", "consistency", `The Consequence sheet is still open after every part (${parts}) was chosen`, ""); }
  if (!(await lines())) { await bad(ctx, bot, "oracle-consequences", "consistency", "The chosen Consequence is not in the story", ""); }
}
async function oracleRevelation(ctx, bot) {
  await oracleTool(ctx, bot, "revel");
  const act = bot.rng.int(1, 3);
  await ctx.need(bot, "or-act", { index: act - 1 }, "Revelations: pick an Act");
  await ctx.need(bot, "or-reveal", null, "Revelations: reveal");
  const es = await readAny(ctx, "story-entry", { kind: "oracle" });
  const last = es[es.length - 1];
  if (!last || last.okind !== `Revelation · Act ${act}`) { await bad(ctx, bot, "oracle-revelations", "consistency", `A Revelation for Act ${act} should land in the story`, last ? last.okind : "none"); } else await ok(ctx, bot, "oracle-revelations");
}
async function oracleProfile(ctx, bot) {
  await oracleTool(ctx, bot, "builder");
  await ctx.page.evaluate(() => { const b = document.getElementById("pb_again"); if (b) b.click(); document.getElementById("pb_full").open = true; }); await wait(ctx, 120);
  const ths = await themes(ctx);
  const pb0 = (await readAny(ctx, "pb"))[0];
  const adv = ths.filter((t) => ADVENTURE.includes(t.type)).length, grt = ths.filter((t) => GREATNESS.includes(t.type)).length;
  const firstOpen = !bot.mem.pbOpened; bot.mem.pbOpened = true;   // the worksheet keeps your numbers until you leave the page
  if (!firstOpen) {}
  else if (pb0 && (ref.num(pb0.adv) !== adv || ref.num(pb0.great) !== grt))
    await bad(ctx, bot, "pb-mighty", "consistency", `Profile Builder starts at ${pb0.adv} Adventure / ${pb0.great} Greatness, the Hero has ${adv} / ${grt}`, "");
  else if (firstOpen) await ok(ctx, bot, "pb-mighty");
  if (bot.rng.chance(0.5)) await ctx.screen.tap("pb-great+");
  if (bot.rng.chance(0.7)) await ctx.screen.tap("pb-adv+");   // e.g. a fellow Hero's Adventure themes (group average)
  await ctx.need(bot, "pb-rollcr", null, "Profile Builder: roll CR");
  const pb = (await readAny(ctx, "pb"))[0];
  await report(ctx, bot, ref.profile(pb), "pb-profile");
  bot.mem.pbN = (bot.mem.pbN || 0) + 1;   // a new Challenge each time (re-tracking a name keeps its old tracks)
  const cr = ref.num(pb.cr), name = bot.rng.pick(["Bog Troll", "Ragged Jester", "Grey Wolf Pack"]) + (bot.mem.pbN > 1 ? " " + bot.mem.pbN : "");
  const lims = [["hard", "harm"], ["med", "trick"], ["easy", "escape"]].filter(([k]) => ref.num(pb[k]) > 0);
  for (const [k, v] of lims) await ctx.screen.choose(`pb-lim-${k}`, v);
  await ctx.screen.type("pb-name", name);
  const sts = cr >= 2 ? [["armoured", cr - 1], ["alert", 1]] : [["alert", 1]];
  await ctx.screen.type("pb-sts", sts.map(([n, t]) => `${n}-${t}`).join(", "));
  await ctx.need(bot, "pb-track", null, "Profile Builder: track this Challenge");
  const mine = (await readAny(ctx, "status")).filter((s) => s.owner === "foe" && s.target === name);
  for (const [k, v] of lims) {
    const s = mine.find((x) => x.name === v);
    if (!s) await ctx.find("consistency", `Tracked Challenge "${name}" is missing its ${v} Limit`, "", bot);
    else if (ref.num(s.tier) !== 0 || ref.num(s.limit) !== Math.min(6, ref.num(pb[k]))) { await bad(ctx, bot, "pb-track-challenge", "rules", `Challenge Limit ${v}: tier ${s.tier}/Limit ${s.limit}, expected an empty track with Limit ${pb[k]}`, ""); } else await ok(ctx, bot, "pb-track-challenge");
  }
  for (const [n, t] of sts) {
    const s = mine.find((x) => x.name === n);
    if (!s || ref.num(s.tier) !== t) { await bad(ctx, bot, "pb-challenge-statuses", "rules", `Challenge "${name}" should enter with ${n}-${t} (its statuses total its CR)`, s ? `shows ${n}-${s.tier}` : "missing"); } else await ok(ctx, bot, "pb-challenge-statuses");
  }
}

// ---------- the Journey montage ----------
async function journey(ctx, bot) {
  await ctx.need(bot, "tab", { where: { tab: "track" } }, "Scene tab:");
  if (!(await ctx.need(bot, "open-journey", null, "Open the Journey:"))) return;
  // A later session starts a new journey (an earlier one may already have arrived).
  if (await ctx.page.$("#jr_reset")) { await ctx.page.evaluate(() => { document.querySelector("[data-jf=edit]").open = true; }); ctx.page.once("dialog", (d) => d.accept().catch(() => {})); await ctx.page.click("#jr_reset").catch(() => {}); await wait(ctx, 200); }
  await ctx.screen.type("jr-dest", "the Drowned Chapel");
  await ctx.need(bot, "jr-far3", null, "Journey: how far"); await ctx.need(bot, "jr-go", null, "Journey: start");
  const arrivedBefore = (await readAny(ctx, "story-entry", { kind: "milestone" })).filter((e) => /Arrived/.test(e.text)).length;
  for (let i = 0; i < 3; i++) {
    if (bot.rng.chance(0.5)) await ctx.need(bot, "jr-card", { index: 0 }, "Journey: an idea"); else await ctx.screen.type("jr-text", ["a bog", "will-o'-wisps", "a tollgate of bones"][i]);
    await ctx.need(bot, "jr-add", null, "Journey: meet it");
    const j0 = await ctx.screen.read("journey");
    await ctx.need(bot, bot.rng.chance(0.7) ? "jr-vig-done" : "jr-vig-fail", { where: { i } }, "Journey: clear a vignette");
    const j1 = await ctx.screen.read("journey");
    const want = Math.min(ref.num(j0.max), ref.num(j0.cur) + 1);
    if (ref.num(j1.cur) !== want) { await bad(ctx, bot, "journey-legs", "consistency", `Clearing a vignette moved the journey ${j0.cur} → ${j1.cur}, expected ${want}`, ""); } else await ok(ctx, bot, "journey-legs");
  }
  const arrived = (await readAny(ctx, "story-entry", { kind: "milestone" })).filter((e) => /Arrived/.test(e.text)).length;
  if (arrived !== arrivedBefore + 1) { await bad(ctx, bot, "journey-legs", "consistency", "Reaching the last leg should add one \"Arrived\" card to the story", ""); } else await ok(ctx, bot, "journey-legs");
  await ctx.screen.closeDialogs(2);
}

// ---------- theme development ----------
const openFolds = (ctx) => ctx.page.evaluate(() => document.querySelectorAll("#devBody details").forEach((d) => { d.open = true; }));
async function resolveDev(ctx, bot, th0) {
  await openFolds(ctx);
  const h0 = await hero(ctx);
  if (await ctx.screen.has("dv-evolve")) {
    await ctx.screen.type("dv-title", (th0.title || "Theme") + " Reborn");
    if (bot.rng.chance(0.5) && (await ctx.screen.has("dv-way"))) await ctx.need(bot, "dv-way", { index: 0 }, "Milestone: how it changes"); else await ctx.screen.choose("dv-type", th0.type === "Past" ? "Destiny" : "Past");   // an evolved theme needs a new type or Might (p.190)
    await ctx.need(bot, "dv-evolve", null, "Milestone: evolve");
    const t = (await themes(ctx)).find((x) => x.id === th0.id), h = await hero(ctx);
    if (ref.num(h.promise) !== ref.num(h0.promise) + 1) { await bad(ctx, bot, "milestone-evolve", "rules", `Evolving a theme marks Promise once (p.190): ${h0.promise} → ${h.promise}`, ""); } else await ok(ctx, bot, "milestone-evolve");
    if (t && ref.num(t.milestone) !== 0) { await bad(ctx, bot, "milestone-evolve", "consistency", "Milestone track should reset after evolving", ""); } else await ok(ctx, bot, "milestone-evolve");
  } else if (await ctx.screen.has("dv-replace")) {
    const want = ref.replacePromise(th0);
    await ctx.screen.type("dv-ntitle", "Unlikely Mercy");
    await ctx.screen.type("dv-nweak", "Easily discouraged");
    await ctx.screen.type("dv-nquest", "Learn who I am without a blade.");
    await ctx.need(bot, "dv-replace", null, "Abandon: replace");
    const t = (await themes(ctx)).find((x) => x.id === th0.id), h = await hero(ctx);
    if (ref.num(h.promise) !== ref.num(h0.promise) + want)
      await bad(ctx, bot, "abandon-replace", "rules", `Replacing a theme (${th0.power} power, ${th0.weak} weakness, ${th0.specials} Special) marks ${want} Promise (p.192–193): ${h0.promise} → ${h.promise}`, "");
    else await ok(ctx, bot, "abandon-replace");
    if (t && (ref.num(t.power) !== 0 || t.title !== "Unlikely Mercy" || ref.num(t.weak) !== 1 || !t.quest || ref.num(t.nascent) !== 2)) { await bad(ctx, bot, "abandon-replace", "rules", "The replacement theme should be nascent — title tag, one weakness, a Quest, and two Improve marks that each give a power tag (p.192)", `power ${t.power}, weak ${t.weak}, quest ${t.quest}, nascent ${t.nascent}`); } else await ok(ctx, bot, "abandon-replace");
  } else if (await ctx.screen.has("dv-addpt")) {
    const opt = bot.rng.pick(["addpt", "addwk", "rsam", "prom"]);
    if (opt === "addpt") await ctx.screen.type("dv-pt", "Nose for gold");
    if (opt === "addwk") await ctx.screen.type("dv-wk", "Reckless when cornered");
    await ctx.need(bot, `dv-${opt}`, null, `Improve: ${opt}`);
    const t = (await themes(ctx)).find((x) => x.id === th0.id), h = await hero(ctx);
    if (t) {
      if (ref.num(t.improve) !== 0) { await bad(ctx, bot, "improve-options", "rules", "Improve resets after gaining an improvement (p.187)", `improve ${t.improve}`); } else await ok(ctx, bot, "improve-options");
      if (opt === "addpt" && ref.num(t.power) !== ref.num(th0.power) + 1) { await bad(ctx, bot, "improve-options", "consistency", "New power tag didn't appear on the theme", ""); } else await ok(ctx, bot, "improve-options");
      if (opt === "addwk" && ref.num(t.weak) !== ref.num(th0.weak) + 1) { await bad(ctx, bot, "improve-options", "consistency", "New weakness tag didn't appear on the theme", ""); } else await ok(ctx, bot, "improve-options");
      if (opt === "rsam" && (ref.num(t.abandon) || ref.num(t.milestone))) { await bad(ctx, bot, "improve-options", "rules", "Improve → reset Abandon and Milestones left marks", ""); } else await ok(ctx, bot, "improve-options");
    }
    if (opt === "prom" && ref.num(h.promise) !== ref.num(h0.promise) + 1) { await bad(ctx, bot, "improve-options", "rules", `Improve → Mark Promise: ${h0.promise} → ${h.promise}`, ""); } else await ok(ctx, bot, "improve-options");
  }
  await wait(ctx, 150);
  await maybeFulfillment(ctx, bot, h0);
}
async function maybeFulfillment(ctx, bot, hBefore) {
  if (!(await ctx.screen.has("dv-claim"))) return;
  const h0 = await hero(ctx);
  if (await ctx.screen.has("mof-quint")) await ctx.screen.tap("mof-quint");
  await ctx.need(bot, "dv-claim", null, "Moment of Fulfillment: claim");
  const h1 = await hero(ctx);
  await report(ctx, bot, ref.fulfillment(h0, h1), "moment-of-fulfillment");
  ctx.log(bot, `Moment of Fulfillment (Promise ${h0.promise} → ${h1.promise})`);
}
// The Hero achieves a Milestone / abandons a Quest: fill that track to 3 on the Hero tab.
async function develop(ctx, bot, tk) {
  await ctx.need(bot, "tab", { where: { tab: "hero" } }, "Hero tab:");
  const ths = (await themes(ctx)).filter((t) => ref.num(t[tk]) < 3 && (tk !== "abandon" || t.title !== "Unlikely Mercy"));
  if (!ths.length) return;
  const th0 = bot.rng.pick(ths);
  if (!(await ctx.need(bot, "theme-pip", { where: { th: th0.id, tk, i: 3 } }, `${tk} track:`))) return;
  await wait(ctx, 150);
  if (!(await ctx.screen.has("dv-evolve")) && !(await ctx.screen.has("dv-replace"))) return ctx.find("stall", `Filling the ${tk} track didn't open its development flow`, "", bot);
  await resolveDev(ctx, bot, th0);
}
// Weakness tags invoked on a roll each mark Improve on their theme (p.186). Called by the act flow.
async function checkImprove(ctx, bot, before, weakBy) {
  const after = await themes(ctx);
  for (const [id, n] of Object.entries(weakBy)) {
    const b = before.find((t) => t.id === id), a = after.find((t) => t.id === id);
    if (!b || !a) continue;
    const grow = Math.min(n, ref.num(b.nascent) || 0);   // a nascent theme turns its next two marks into power tags (p.192)
    if (ref.num(a.grow) !== (ref.num(b.grow) || 0) + grow) { await bad(ctx, bot, "abandon-replace", "rules", `A nascent theme's Improve mark should give a power tag (p.192): ${b.title}`, `owed ${b.grow} → ${a.grow}`); }
    const want = Math.min(3, ref.num(b.improve) + n - grow);
    if (ref.num(a.improve) !== want) { await bad(ctx, bot, "weakness-marks-improve", "rules", `Invoking ${n} weakness tag(s) of "${b.title}" should mark Improve ${b.improve} → ${want} (p.186), shows ${a.improve}`, ""); } else await ok(ctx, bot, "weakness-marks-improve");
    const btn = `#outcomeBox [data-markimp="${id}"]`;   // this theme's own button (two themes can fill on one roll)
    if (want === 3 && ref.num(b.improve) < 3 && (await ctx.page.$(btn))) {
      await ctx.page.click(btn).catch(() => {});
      await wait(ctx, 120);
      await resolveDev(ctx, bot, a);
    }
  }
}
// A nudge of Promise on the Hero card (e.g. the Narrator awards it) — reaching 5 opens the Moment of Fulfillment.
async function promiseToFive(ctx, bot) {
  await ctx.need(bot, "tab", { where: { tab: "hero" } }, "Hero tab:");
  const h0 = await hero(ctx);
  if (ref.num(h0.promise) >= 5) return;
  await ctx.need(bot, "promise-5", null, "Promise: mark the 5th");
  await wait(ctx, 150);
  if (!(await ctx.screen.has("dv-claim"))) return ctx.find("stall", "Promise reached 5 but no Moment of Fulfillment opened", "", bot);
  await maybeFulfillment(ctx, bot, h0);
}

// ---------- camp step 4: one Fellowship part ----------
async function campFellowship(ctx, bot) {
  if (!(await ctx.screen.has("camp"))) return;
  if (!(await ctx.screen.has("camp-frec")) && !(await ctx.screen.has("camp-relset"))) await ctx.need(bot, "camp-fold", { where: { k: "fel" } }, "Camp: a moment with companions");
  if (await ctx.screen.has("camp-frec")) await ctx.need(bot, "camp-frec", null, "Camp: recover a Fellowship tag");
  else if (await ctx.screen.has("camp-relset")) {
    await ctx.screen.type("camp-reltag", bot.rng.pick(["a fool I've come to trust", "saved my life twice"]));
    await ctx.need(bot, "camp-relset", null, "Camp: update a relationship tag");
  } else return;
  const c = await ctx.screen.read("camp");
  if (c.fel !== "1") { await bad(ctx, bot, "camp-fellowship-one", "rules", "Camp step 4 should be locked after one Fellowship choice", ""); } else await ok(ctx, bot, "camp-fellowship-one");
  if ((await ctx.screen.has("camp-frec")) || (await ctx.screen.has("camp-relset"))) { await bad(ctx, bot, "camp-fellowship-one", "rules", "Camp step 4 still offers a second Fellowship choice — only one per camp", ""); } else await ok(ctx, bot, "camp-fellowship-one");
}

module.exports = { importFellowship, oracleConflict, oracleConsequence, oracleRevelation, oracleProfile, journey, develop, checkImprove, promiseToFive, campFellowship, resolveDev };
