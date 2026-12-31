/* litm flows — how a bot does each thing in the Legend in the Mist Hero Tracker, through the
   screen map (taps and reads only, never the app's own code). index.js strings these together.
   Readings come from data-bot-* tags. readAny() also reads tags on panels that are off screen
   (e.g. the statuses on the Scene tab while the bot is in the ACT flow) — still screen tags only. */
const ref = require("./referee");
const wait = (ctx, ms = 120) => ctx.page.waitForTimeout(ms);

// Every element with this tag, visible or not: its data-bot-* readings.
function readAny(ctx, name, where) {
  return ctx.page.$$eval(ctx.screen.sel(name, where), (els) => els.map((e) => {
    const d = {};
    for (const [k, v] of Object.entries(e.dataset)) if (k.startsWith("bot") && k !== "bot") d[k[3].toLowerCase() + k.slice(4)] = v;
    d.text = (e.textContent || "").replace(/\s+/g, " ").trim(); d.checked = e.checked;
    return d;
  })).catch(() => []);
}
// Every referee check reports through ctx.verify(bot, ruleId, findings) so the report's Rules coverage counts it
// (rule ids: the inventory in rules.js).
async function report(ctx, bot, findings, rule) { return ctx.verify(bot, rule, findings); }
const bad = (ctx, bot, rule, type, message, detail) => ctx.verify(bot, rule, [{ type, message, detail: detail || "" }]);
const ok = (ctx, bot, rule) => ctx.verify(bot, rule, []);
const own = (sts) => sts.filter((s) => s.owner !== "foe");

const INTENTS = {
  attack: ["strike at the bandit leader", "loose an arrow at the wolf", "charge the gate guard", "wrestle the brigand to the mud"],
  cast: ["call on the old charm against the mist", "whisper the hearth-blessing", "bind the wisp with a word"],
  try: ["sneak past the watchmen", "climb the mossy ledge", "track the stag through the fen", "talk the miller into helping"],
  move: ["slip across the ford", "run for the treeline"],
  other: ["search the ruined chapel", "mend the broken cart"],
};
const QUESTIONS = ["Is anyone watching the road?", "Does the old bridge still hold?", "Is the miller hiding something?", "Has the storm passed?", "Are the wolves near?"];
const STATUSES = ["hidden", "focused", "inspired", "alert", "steady"];
const HARMS = ["wounded", "tired", "scared", "soaked", "bruised"];

// ---------- the start: pick a Hero from the welcome gallery ----------
async function pickHero(ctx, bot, solo) {
  if (!(await ctx.screen.waitFor("wc-hero", null, 4000))) return ctx.find("stall", "The welcome gallery shows no Heroes to pick", "", bot);
  await ctx.need(bot, solo ? "wc-alone" : "wc-together", null, "Are you playing alone?");
  const heroes = await ctx.screen.all("wc-hero");
  const h = bot.rng.pick(heroes);
  await ctx.need(bot, "wc-hero", { where: { name: h.name } }, "Pick a Hero:");
  await ctx.need(bot, "wc-play", null, "Pick a Hero: Play as");   // the first tap previews the Hero
  bot.mem.heroName = h.name; bot.mem.madeBy = "ready-made (welcome gallery)";
  await wait(ctx, 400);
  if (!(await ctx.screen.waitFor("cmp-text", null, 2000))) await ctx.find("stall", "After picking a Hero the story composer is not on screen", "", bot);
}

// ---------- one action (or reaction) roll, start to finish ----------
async function act(ctx, bot, intent, opts = {}) {
  const r = bot.rng;
  const reaction = !!opts.reaction;
  await ctx.screen.tap("tab", { where: { tab: "journal" } });
  const before = (await readAny(ctx, "story-entry", { kind: "turn" })).length;
  await ctx.screen.type("cmp-text", intent);
  if (!(await ctx.need(bot, "cmp-act", null, "Act:"))) return null;
  await wait(ctx, 150);
  if (!(await ctx.need(bot, "roll-mode", { where: { mode: reaction ? "reaction" : "action" } }, "Act:"))) return null;

  // Step 1 · invoke tags
  const allChips = await ctx.screen.all("roll-tag"), chips = allChips.filter((c) => c.dipped !== "1");   // used in the action just before: not usable in this reaction (p.162)
  for (const id of bot.mem.recovered || []) if (!allChips.some((c) => c.id === id)) { await bad(ctx, bot, "rest-recovers-tags", "rules", "A tag recovered by Rest at camp is still not invocable", id); } else await ok(ctx, bot, "rest-recovers-tags");
  bot.mem.recovered = null;
  if (!chips.length) await ctx.find("note", "The ACT flow shows no tags to invoke", "", bot);
  let pool = r.shuffle(chips.filter((c) => c.foe !== "1")).slice(0, r.int(1, Math.min(3, chips.length || 1)));
  // A hero's own weakness gets in the way now and then (p.186: it marks Improve) — keep that rule exercised.
  const weak = chips.filter((c) => c.kind === "weak" && c.th && c.th !== "fel" && !pool.includes(c));
  if (weak.length && r.chance(0.35)) pool = pool.concat([r.pick(weak)]);
  for (const c of pool) {
    await ctx.screen.tap("roll-tag", { where: { id: c.id } });
    if (c.kind !== "weak" && r.chance(c.kind === "status" ? 0.3 : 0.12)) await ctx.screen.tap("roll-tag", { where: { id: c.id } });   // hindering
  }
  const helpful = (await ctx.screen.all("roll-tag")).filter((c) => c.sel === "help" && c.kind !== "status" && c.single !== "1" && c.foetag !== "1");
  for (const c of (await ctx.screen.all("roll-tag")).filter((x) => x.sel === "help" && x.single === "1"))
    if (await ctx.screen.has("roll-burn", { id: c.id })) { await bad(ctx, bot, "single-use-no-burn", "rules", `Single-use tag "${c.label}" offers a burn — single-use tags can't be burned (p.158, p.165)`, ""); } else await ok(ctx, bot, "single-use-no-burn");
  let burned = null;
  if (helpful.length && (!bot.mem.didBurn || r.chance(0.3))) {   // every bot burns at least once (p.158)
    bot.mem.didBurn = true;
    burned = r.pick(helpful).id;
    await ctx.screen.tap("roll-burn", { where: { id: burned } });
  }
  await report(ctx, bot, ref.oneBurn(await ctx.screen.all("roll-tag")), "burn-one");
  await report(ctx, bot, ref.power(await ctx.screen.all("roll-tag"), await ctx.screen.read("roll-power")), "power-count");

  // Step 2 · Might (and the occasional situational modifier)
  await ctx.need(bot, "act-next", null, "Act: next to Might");
  const m = r.weighted([["0", 6], ["3", 2], ["-3", 2], ["6", 0.5], ["-6", 0.5]])[0];
  if (r.chance(0.35)) {   // answer the plain question: one size bigger than you is −3, two −6, smaller +3 / +6 (pp. 171–172)
    const t = r.int(1, 3);
    await ctx.need(bot, "might-task", { where: { t: String(t) } }, "Act: how hard is this");
    const you = ref.num(await ctx.page.$eval("#mhTask", (e) => e.dataset.botYou)), got = ref.num(await ctx.page.$eval("#powerNum", (e) => e.dataset.botMight)), want = Math.max(-6, Math.min(6, (you - t) * 3));
    if (got !== want) await bad(ctx, bot, "power-count", "rules", `A task of size ${t} with strength ${you} gives Might ${got}; the rules say ${want}`, "");
  } else {
    if (!(await ctx.screen.has("might"))) await ctx.need(bot, "might-own", null, "Act: set Might myself");
    await ctx.need(bot, "might", { where: { m } }, "Act: Might");
  }
  if (r.chance(0.2) && (await ctx.screen.has("sit-up"))) await ctx.screen.tap(r.chance(0.5) ? "sit-up" : "sit-down");

  // Step 3 · roll
  await ctx.need(bot, "act-next", null, "Act: next to Roll");
  const chipsAll = await readAny(ctx, "roll-tag");
  const pw = await ctx.screen.read("roll-power");
  await report(ctx, bot, ref.power(chipsAll, pw), "power-count");
  const singles = chipsAll.filter((c) => c.single === "1" && c.sel === "help").map((c) => c.id);
  const weakBy = {}; for (const c of chipsAll) if (c.kind === "weak" && c.sel === "hind" && c.th && c.th !== "fel") weakBy[c.th] = (weakBy[c.th] || 0) + 1;
  const themesBefore = (await readAny(ctx, "theme")).filter((t) => t.id !== "fel");
  if (!(await ctx.need(bot, "roll-go", null, "Act: roll"))) return null;
  if (!(await ctx.screen.waitFor("roll-result", null, 2500))) { await ctx.find("stall", "Pressed Roll but no outcome appeared", "", bot); return null; }
  await wait(ctx, 200);
  const res = await ctx.screen.read("roll-result");
  await report(ctx, bot, ref.outcome(res), "outcome-tiers");
  ctx.log(bot, `rolled ${res.d1}+${res.d2} ${res.power >= 0 ? "+" : "−"}${Math.abs(res.power)} = ${res.total} → ${res.tier}${reaction ? " (reaction)" : ""}`);
  const st = ctx.mem.stats; st.rolls = (st.rolls || 0) + 1; st[res.tier] = (st[res.tier] || 0) + 1;

  // Burned and single-use tags are scratched after the roll.
  const after = await readAny(ctx, "roll-tag");
  if (burned) { if (after.some((c) => c.id === burned)) await bad(ctx, bot, "burn-scratches", "rules", "A burned tag is still invocable after the roll — it should be scratched", burned); else await ok(ctx, bot, "burn-scratches"); }
  for (const id of singles) if (id !== burned && after.some((c) => c.id === id)) { await bad(ctx, bot, "single-use-scratches", "rules", "A single-use tag is still invocable after it was invoked", id); } else await ok(ctx, bot, "single-use-scratches");

  // The roll becomes a turn in the story.
  const turns = await readAny(ctx, "story-entry", { kind: "turn" });
  if (turns.length !== before + 1) await bad(ctx, bot, "story-turn", "consistency", `The story has ${turns.length} turns after a roll (expected ${before + 1})`, "");
  else if (ref.num(turns[turns.length - 1].total) !== ref.num(res.total)) await bad(ctx, bot, "story-turn", "consistency", `The story's turn shows total ${turns[turns.length - 1].total}, the roll showed ${res.total}`, "");
  else await ok(ctx, bot, "story-turn");

  await require("./flows2").checkImprove(ctx, bot, themesBefore, weakBy);
  if (await ctx.screen.has("spend")) await spendPower(ctx, bot);
  else await ctx.need(bot, "back-to-story", null, "After the roll:");
  return res;
}

// ---------- spending Power on Effects ----------
// The nine Effect tiles sit in a fold under the three finished results: open it first.
async function openOwn(ctx, bot) { if (!(await ctx.screen.has("spend-effect"))) await ctx.need(bot, "spend-own-open", null, "Spend: choose it myself"); }
// Take one of the three finished results; its cost must be the book's for that Effect.
async function takeIdea(ctx, bot, left) {
  const cards = await ctx.screen.all("sp-idea"); if (!cards.length) return false;
  const c = bot.rng.pick(cards), cost = ref.num(c.c);
  const label = `Spend idea ${c.k}${c.n ? " " + c.n : ""}`;
  const rule = c.k === "detail" ? ref.effectCost("detail") : c.k === "bag" ? ref.effectCost("bag", { left }) : cost;   // statuses, progress and easing cost 1 per tier
  if (cost !== rule || cost < 1 || cost > left) { await bad(ctx, bot, "effect-costs", "rules", `${label} costs ${cost} with ${left} Power left; the rules say ${rule}`, ""); }
  await ctx.need(bot, "sp-idea", { where: { k: c.k, n: c.n } }, label);
  await ctx.need(bot, "sp-take", null, label);
  await report(ctx, bot, ref.spendLeft(label, left, rule, (await ctx.screen.read("spend")).left), "effect-costs");
  return true;
}
async function spendPower(ctx, bot) {
  const r = bot.rng;
  let mainSpent = ref.num(((await ctx.screen.read("spend")) || {}).spent) > 0;
  for (let guard = 0; guard < 6; guard++) {
    const sp = await ctx.screen.read("spend");
    const left = ref.num(sp && sp.left);
    if (!sp || left <= 0 || !r.chance(0.85)) break;
    if (r.chance(0.3) && await takeIdea(ctx, bot, left)) { mainSpent = true; continue; }
    await openOwn(ctx, bot);
    const sts = await readAny(ctx, "status");
    const mine = own(sts).filter((s) => ref.num(s.tier) > 0 && s.name);
    const lessen = sp.lessen === "1";   // a 7–9 reaction may only lessen the Consequences
    const e = lessen ? r.weighted([["lsin", 4], ["lskeep", 1], ["lstag", left >= 2 ? 1 : 0], ["lsloss", left >= 2 ? 1 : 0]])[0]
      : !bot.mem.stacked && mine.some((m) => ref.tierOf(m.boxes) >= 1 && ref.tierOf(m.boxes) <= left) ? "status"   // stack onto a marked box at the first chance
      : !bot.mem.cleared && mine.some((m) => ref.tierOf(m.boxes) <= left) ? "reduce"
      : r.weighted([["status", 4], ["detail", 2], ["feat", 1], ["bag", left >= 2 ? 2 : 0.5], ["reduce", mine.length ? 3 : 0], ["lsin", sp.reaction === "1" ? 2 : 0]])[0];
    if (lessen) {
      const tiles = (await ctx.screen.all("spend-effect")).map((t) => t.e);
      const bad = tiles.filter((t) => !/^ls/.test(t));
      if (bad.length) { await bad(ctx, bot, "reaction-lessen-only", "rules", `A 7–9 reaction offers non-lessen Effects (${bad.join(", ")}) — the rules allow only lessening`, ""); } else await ok(ctx, bot, "reaction-lessen-only");
    }
    const label = `Spend ${e}`;
    if (e === "feat" && !mainSpent) {   // an extra feat needs 1+ Power on the main purpose first (p.154)
      const t = await ctx.screen.read("spend-effect", { e: "feat" });
      if (t && !t.disabled) { await bad(ctx, bot, "feat-after-main", "rules", "Extra feat is offered before any Power was spent on the main purpose", ""); } else await ok(ctx, bot, "feat-after-main");
      continue;
    }
    if (e !== "feat") mainSpent = true;
    if (e === "detail" || e === "feat" || e === "lstag" || e === "lsloss") {
      await ctx.need(bot, "spend-effect", { where: { e } }, label);
      await report(ctx, bot, ref.spendLeft(label, left, ref.effectCost(e), (await ctx.screen.read("spend")).left), "effect-costs");
      continue;
    }
    await ctx.need(bot, "spend-effect", { where: { e } }, label);
    if (e === "lsin" || e === "lskeep") {
      const tier = r.int(1, Math.min(left, 2));
      await ctx.screen.type("spend-name", r.pick(HARMS));
      for (let k = 1; k < tier; k++) await ctx.screen.tap("spend-plus");
      await ctx.need(bot, "spend-apply", null, label);
      await report(ctx, bot, ref.spendLeft(label, left, ref.effectCost(e, { tier }), (await ctx.screen.read("spend")).left), "effect-costs");
    } else if (e === "status") {
      // Half the time stack onto a status the hero already has (same name: spill right, p.168).
      const fit = bot.mem.stacked ? null : mine.find((m) => ref.tierOf(m.boxes) >= 1 && ref.tierOf(m.boxes) <= left), first = !!fit; if (first) bot.mem.stacked = true;   // each bot stacks onto a marked box at least once
      const onto = fit || (mine.length && r.chance(0.5) ? r.pick(mine) : null);   // stacking: a tier at or below the current one spills right
      const name = onto ? onto.name.trim().toLowerCase() : r.pick(STATUSES), tier = first && ref.tierOf(onto.boxes) >= 1 && ref.tierOf(onto.boxes) <= left ? ref.tierOf(onto.boxes) : r.int(1, Math.min(left, onto ? Math.max(1, ref.tierOf(onto.boxes)) : 3));
      await ctx.screen.type("spend-name", name);
      for (let k = 1; k < tier; k++) await ctx.screen.tap("spend-plus");
      const prev = own(sts).find((s) => s.name.trim().toLowerCase() === name);
      await ctx.need(bot, "spend-apply", null, label);
      await report(ctx, bot, ref.spendLeft(label, left, ref.effectCost(e, { tier }), (await ctx.screen.read("spend")).left), "effect-costs");
      const now = own(await readAny(ctx, "status")).find((s) => s.name.trim().toLowerCase() === name);
      await report(ctx, bot, ref.statusAfter(`Gave yourself ${name}-${tier}`, ref.giveBoxes(prev && prev.boxes, tier), now), "status-stacking");
    } else if (e === "reduce") {
      const clear = bot.mem.cleared ? null : mine.find((m) => ref.tierOf(m.boxes) <= left);   // each bot clears one status completely when it can
      const target = clear || r.pick(mine); if (clear) bot.mem.cleared = true;
      const sel = await ctx.screen.read("spend-status");
      const opt = sel && sel.options.find((o) => o.id === target.id);
      if (!opt) { await ctx.find("stall", `The reduce picker does not list ${target.name}-${target.tier}`, "", bot); break; }
      // Sometimes clear it completely (below tier 1 the status is removed, p.168).
      const amt = Math.min(left, clear || r.chance(0.4) ? ref.tierOf(target.boxes) : r.int(1, 2));
      await ctx.screen.choose("spend-status", opt.value);
      for (let k = 1; k < amt; k++) await ctx.screen.tap("spend-amt-plus");
      await ctx.need(bot, "spend-apply", null, label);
      await report(ctx, bot, ref.spendLeft(label, left, ref.effectCost(e, { amt }), (await ctx.screen.read("spend")).left), "effect-costs");
      const now = (await readAny(ctx, "status")).find((s) => s.id === target.id);
      await report(ctx, bot, ref.statusAfter(`Reduced ${target.name} by ${amt}`, ref.reduceBoxes(target.boxes, amt), now), "status-reduce");
    } else if (e === "bag") {
      await ctx.screen.type("spend-bag", r.pick(["rope and hook", "borrowed lantern", "a stolen key", "dried rations"]));
      await ctx.need(bot, "spend-apply", null, label);
      await report(ctx, bot, ref.spendLeft(label, left, ref.effectCost(e, { left }), (await ctx.screen.read("spend")).left), "effect-costs");
    }
  }
  const sp = await ctx.screen.read("spend");
  if (sp && ref.num(sp.left) < 0) { await bad(ctx, bot, "power-never-negative", "rules", `Power left went negative (${sp.left})`, ""); } else await ok(ctx, bot, "power-never-negative");
  await ctx.need(bot, "spend-done", null, "Spend: done");
  await wait(ctx, 150);
  if (await ctx.screen.has("dv-growpt")) {   // a new theme grows after its weakness was invoked (p.192): take the power tag
    await ctx.screen.type("dv-pt", r.pick(["steady hands", "a quiet word", "know the paths"]));
    await ctx.need(bot, "dv-growpt", null, "New theme: gain its power tag"); await wait(ctx, 150);
  }
  if (!(await ctx.screen.has("cmp-text"))) await ctx.find("stall", "Done spending, but the story is not back on screen", "", bot);
}

// ---------- Consequences ----------
async function writeConsequence(ctx, bot) {
  await ctx.screen.tap("tab", { where: { tab: "journal" } });
  const n = (await readAny(ctx, "story-entry", { kind: "conseq" })).length;
  if (!(await ctx.need(bot, "next-write-conseq", null, "Take the Consequence:"))) return;
  await ctx.screen.waitFor("do-line");
  await ctx.screen.type("do-line", bot.rng.pick(["The rope snaps and I fall hard.", "They spot me and raise the alarm.", "My torch gutters out.", "A blade nicks my arm."]));
  await ctx.need(bot, "do-use", null, "Write what goes wrong:");
  if ((await readAny(ctx, "story-entry", { kind: "conseq" })).length !== n + 1) { await bad(ctx, bot, "story-conseq", "consistency", "Wrote a Consequence but no Consequence entry appeared in the story", ""); } else await ok(ctx, bot, "story-conseq");
}
// The Narrator (or the player, solo) gives the Hero a status as a Consequence.
async function sufferStatus(ctx, bot) {
  const r = bot.rng, name = r.pick(HARMS), tier = r.int(1, 3);
  await ctx.need(bot, "tab", { where: { tab: "track" } }, "Scene tab:");
  if (!(await ctx.need(bot, "status-add", null, "Add a status:"))) return;
  await ctx.screen.type("status-name", name);
  const tgt = (await ctx.screen.all("status")).find((s) => s.name === name && s.owner === "me" && s.tier === "0");
  if (!tgt) return ctx.find("stall", "Added a status but could not name it", "", bot);
  await ctx.page.evaluate(([id, t]) => { const b = document.querySelector(`[data-bot=status][data-bot-id="${id}"] [data-bot=status-box][data-bot-t="${t}"]`); if (b && !b.classList.contains("on")) b.click(); }, [tgt && tgt.id, tier]);
  ctx.log(bot, `suffers ${name}-${tier}`);
  await ctx.screen.tap("tab", { where: { tab: "journal" } });
}

// ---------- the Oracle (solo) ----------
async function ask(ctx, bot) {
  await ctx.screen.tap("tab", { where: { tab: "journal" } });
  const n = (await readAny(ctx, "story-entry", { kind: "oracle" })).length;
  await ctx.screen.type("cmp-text", bot.rng.pick(QUESTIONS));
  if (!(await ctx.need(bot, "cmp-ask", null, "Ask the Oracle:"))) return;
  await wait(ctx, 120);
  const es = await readAny(ctx, "story-entry", { kind: "oracle" });
  if (es.length !== n + 1) return ctx.find("consistency", "Asked the Oracle but no answer appeared in the story", "", bot);
  await report(ctx, bot, ref.yesNo(es[es.length - 1]), "oracle-yes-no");
}
async function note(ctx, bot) {
  await ctx.screen.tap("tab", { where: { tab: "journal" } });
  await ctx.screen.type("cmp-text", bot.rng.pick(["The mist thickens over the fen.", "I remember my mother's warning.", "Night falls; owls call in the pines."]));
  await ctx.need(bot, "cmp-note", null, "Write a note:");
}
async function newScene(ctx, bot) {
  await ctx.screen.tap("tab", { where: { tab: "journal" } });
  await ctx.need(bot, "story-new-scene", null, "New scene:");
}

// ---------- Camp at the end of a chapter ----------
async function camp(ctx, bot, tookConsequences) {
  await ctx.screen.tap("tab", { where: { tab: "journal" } });
  const campsBefore = (await readAny(ctx, "story-entry", { kind: "camp" })).length;
  if (!(await ctx.need(bot, "story-end-chapter", null, "End chapter (camp):"))) return;
  if (!(await ctx.screen.waitFor("camp"))) return ctx.find("stall", "Ended the chapter but the camp sheet did not open", "", bot);
  if ((await ctx.screen.read("camp")).step === "1") await ctx.need(bot, "camp-next", null, "Camp: what is over, Next");
  if (tookConsequences) { await ctx.need(bot, "camp-fold", { where: { k: "more" } }, "Camp: do one thing more"); await ctx.screen.check("camp-conseq", true); }
  const lim = ref.num((await ctx.screen.read("camp")).limit);
  // Rest: power tags come back; the player (as Narrator, solo) rules each status expired / partly recovered / persisting.
  await ctx.need(bot, "camp-rest", null, "Camp: Rest");
  const pickTags = (await ctx.screen.all("camp-rest-tag")).map((t) => t.id);
  const ruled = [];
  for (const sel of await ctx.screen.all("camp-rest-status")) {
    const v = bot.rng.weighted([["expire", 5], ["part", 2], ["keep", 1]])[0];
    await ctx.screen.choose("camp-rest-status", v, { where: { id: sel.id } });
    ruled.push({ id: sel.id, v, before: (await readAny(ctx, "status")).find((x) => x.id === sel.id) });
  }
  await ctx.need(bot, "camp-rest-ok", null, "Camp: confirm Rest");
  const after = await readAny(ctx, "status");
  for (const x of ruled) {
    const now = after.find((s) => s.id === x.id), b = x.before;
    if (x.v === "expire" && now) { await bad(ctx, bot, "rest-statuses", "rules", `Rest: ${b.name} was ruled expired but is still there`, ""); } else await ok(ctx, bot, "rest-statuses");
    if (x.v === "keep") await report(ctx, bot, ref.statusAfter(`Rest: ${b.name} persists`, b.boxes, now), "rest-statuses");
    if (x.v === "part") { const want = ref.reduceBoxes(b.boxes, 1);
      if (want === "000000") { if (now) { await bad(ctx, bot, "status-zero-removed", "rules", `Rest: ${b.name} reduced below tier 1 should be removed`, ""); } else await ok(ctx, bot, "status-zero-removed"); }
      else await report(ctx, bot, ref.statusAfter(`Rest: ${b.name} partly recovers`, want, now), "rest-statuses"); }
  }
  bot.mem.recovered = pickTags;   // checked at the next ACT: they must be invocable again
  // Camp Actions without rolling (spend half rounded up), then one tap past the limit.
  for (let k = 1; k <= lim; k++) {
    const c = await ctx.screen.read("camp");
    if (ref.num(c.used) >= ref.num(c.limit)) {
      const btn = await ctx.screen.read("camp-action");
      if (btn && !btn.disabled) { await bad(ctx, bot, "camp-activity-limit", "rules", "Camp Action is still offered after all activities are used", ""); } else await ok(ctx, bot, "camp-activity-limit");
      break;
    }
    await ctx.need(bot, "camp-action", null, "Camp: Camp Action");
    await ctx.screen.type("camp-act-text", bot.rng.pick(["mend my cloak", "scout the ridge", "cook a hare stew"]));
    const pow = bot.rng.int(1, 5);
    for (let i = 0; i < pow; i++) await ctx.screen.tap("camp-act-plus");
    const shown = ref.num((await ctx.screen.read("camp-act-power") || {}).power);
    if (shown !== pow) { await bad(ctx, bot, "camp-action-power", "consistency", `Camp Action Power shows ${shown} after setting ${pow}`, ""); } else await ok(ctx, bot, "camp-action-power");
    await ctx.need(bot, "camp-act-half", null, "Camp Action: spend half");
    const sp = await ctx.screen.read("spend");
    if (!sp) { await ctx.find("stall", "Spent a Camp Action without rolling but no Spend panel opened", "", bot); continue; }
    if (ref.num(sp.total) !== ref.campHalf(pow)) { await bad(ctx, bot, "camp-action-half", "rules", `Camp Action with Power ${pow}: the app gives ${sp.total} to spend, the rules give ${ref.campHalf(pow)} (half, rounded up)`, ""); } else await ok(ctx, bot, "camp-action-half");
    await openOwn(ctx, bot);
    await ctx.need(bot, "spend-effect", { where: { e: "detail" } }, "Camp spend");
    await ctx.need(bot, "spend-done", null, "Camp spend: done");
    if (!(await ctx.screen.has("camp"))) await ctx.find("stall", "Finishing a camp spend left the camp sheet", "", bot);
    await report(ctx, bot, ref.campActivities(await ctx.screen.read("camp")), "camp-activity-limit");
  }
  await require("./flows2").campFellowship(ctx, bot);
  await ctx.need(bot, "camp-done", null, "Camp: done");
  await wait(ctx, 150);
  if ((await readAny(ctx, "story-entry", { kind: "camp" })).length < campsBefore + 1) { await bad(ctx, bot, "story-camp", "consistency", "Camp closed but no camp entry was added to the story", ""); } else await ok(ctx, bot, "story-camp");
}

module.exports = { wait, readAny, INTENTS, pickHero, act, spendPower, writeConsequence, sufferStatus, ask, note, newScene, camp };
