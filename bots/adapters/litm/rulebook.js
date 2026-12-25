/* Rules checks (npx play-bots rules): the game against the Legend in the Mist Core Rulebook and the
   Oracle supplement, through the real screen. Written from the books (see rules.js for the cites),
   never from the app's code.
   The game's dice: an action / reaction rolls 2d6 (Roll 2d6 + Power) and the Oracle's Yes/No rolls
   2d6 + Power. The app draws them with Math.random inside rollDice's timer and inside cmpAsk; the dice
   hook queues the next faces and arms the queue only inside those two calls, so nothing else (ids,
   animations) can take a queued face. No app change.                                                 */

// The dice hook: [[6, face], …] → the next faces the app draws.
const setDice = `(list) => {
  window.__dq = list.map(([s, v]) => (v - 0.5) / s);
  const yn = document.getElementById("or_yn");      // the Oracle tab's own Ask (its handler is redrawn with the tab)
  if (yn && !yn.__dq) { yn.__dq = true; const f = yn.onclick; yn.onclick = function () { window.__armed = true; try { return f.apply(this, arguments); } finally { window.__armed = false; } }; }
  if (window.__dqOn) return; window.__dqOn = true;
  const R = Math.random; window.__armed = false;
  Math.random = () => (window.__armed && window.__dq.length ? window.__dq.shift() : R());
  const roll = window.rollDice;                     // the dice are drawn in rollDice's first timer
  window.rollDice = function () { const ST = window.setTimeout;
    window.setTimeout = (f, ms) => { window.setTimeout = ST; return ST(() => { window.__armed = true; try { return f(); } finally { window.__armed = false; } }, ms); };
    return roll.apply(this, arguments); };
  const ask = window.cmpAsk;                        // the Oracle's Yes/No draws its two dice first
  window.cmpAsk = function () { window.__armed = true; try { return ask.apply(this, arguments); } finally { window.__armed = false; } };
}`;

const num = (v) => (v === undefined || v === null || v === "" ? NaN : Number(v));

// Chance of a 10+ Success on 2d6 + Power (Core: 10+ success; double 6 always succeeds; double 1 always fails).
function pWin(power) {
  let w = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
    if (a === 1 && b === 1) continue;
    if ((a === 6 && b === 6) || a + b + power >= 10) w++;
  }
  return w / 36;
}
// The outcome the book gives for a roll.
function tierOf(d1, d2, power) {
  if (d1 === 1 && d2 === 1) return "lose";
  if (d1 === 6 && d2 === 6) return "win";
  const t = d1 + d2 + power;
  return t >= 10 ? "win" : t >= 7 ? "mixed" : "lose";
}
// Power to spend on a Success (action: Rule of Minimum One; reaction 10+: Power + 1, at least 2).
const spendOf = (tier, power, reaction) => (tier === "lose" ? 0 : reaction ? (tier === "win" ? Math.max(2, power + 1) : Math.max(1, power)) : Math.max(1, power));

// Hero for every check: Gerrin the Deerstalker from the Welcome gallery, solo on (for the Oracle).
async function setup(u) {
  if (await u.has("wc-hero")) {
    await u.tap("wc-alone");
    await u.tap("wc-hero", { where: { name: "Gerrin The Deerstalker" } });
    if (await u.has("wc-play")) await u.tap("wc-play");
    await u.wait(400);
  }
}

// One action / reaction through the ACT flow. o: { tags: [[label, "help"|"hind"|"burn"]], might, reaction, dice: [a, b] }
async function act(u, o = {}) {
  await u.tap("tab", { where: { tab: "journal" } });
  await u.type("cmp-text", o.intent || "test the rule");
  await u.tap("cmp-act"); await u.wait(150);
  await u.tap("roll-mode", { where: { mode: o.reaction ? "reaction" : "action" } });
  for (const [label, how] of o.tags || []) {
    await u.tap("roll-tag", { where: { label } });
    const t = await u.read("roll-tag", { label });
    if (t && t.sel !== (how === "hind" ? "hind" : "help")) await u.tap("roll-tag", { where: { label } });   // a hurtful status starts as −
    if (how === "burn") await u.tap("roll-burn", { where: { id: t.id } });
  }
  await u.tap("act-step", { where: { step: "2" } });
  if (o.might != null) await u.page.evaluate(() => { document.getElementById("mightOwn").open = true; });
  if (o.might != null) await u.tap("might", { where: { m: String(o.might) } });
  await u.tap("act-step", { where: { step: "3" } });
  const pw = await u.read("roll-power");
  if (o.dice) await u.dice(o.dice.map((v) => [6, v]));
  await u.tap("roll-go");
  await u.waitFor("roll-result", null, 4000); await u.wait(120);
  const r = await u.read("roll-result") || {};
  return { ...r, shown: num(pw && pw.power), label: `${o.dice ? o.dice.join("+") : "?"} with Power ${pw && pw.power}` };
}
// Read a roll and check it against the book: Power shown, total, tier, Power to spend.
function judge(r, want) {
  const out = [], d1 = num(r.d1), d2 = num(r.d2), p = num(r.power), reaction = r.reaction === "1";
  if (want.power != null && p !== want.power) out.push(`Power is ${p}, the rules give ${want.power}`);
  if (num(r.total) !== d1 + d2 + p) out.push(`total ${r.total} ≠ ${d1} + ${d2} + ${p}`);
  const tier = tierOf(d1, d2, p);
  if (r.tier !== tier) out.push(`${d1}+${d2} with Power ${p} is "${r.tier}", the rules say "${tier}"`);
  if (want.tier && tier !== want.tier) out.push(`expected a "${want.tier}" from the set dice, got "${tier}" — the dice hook missed`);
  const sp = spendOf(tier, p, reaction);
  if (num(r.spend) !== sp) out.push(`Power to spend ${r.spend}, the rules give ${sp}${reaction ? " (reaction)" : ""}`);
  return out;
}

// The Oracle's Yes/No through the composer: Power from the ± select, dice set first.
async function ask(u, power, dice) {
  await u.tap("tab", { where: { tab: "journal" } });
  await u.type("cmp-text", "Is the bridge still standing?");
  await u.choose("cmp-pow", String(power));
  if (dice) await u.dice(dice.map((v) => [6, v]));
  const before = (await u.all("story-entry", { kind: "oracle" })).length;
  await u.tap("cmp-ask"); await u.wait(200);
  const es = await u.all("story-entry", { kind: "oracle" });
  const e = es[es.length - 1] || {};
  return { seal: num(e.seal), dice: e.dice, n: es.length - before, label: `${dice ? dice.join("+") : "?"} with Power ${power}` };
}
// Oracle Yes/No bands (The Oracle · Question): double 1 Extreme No (0) · ≤6 No (1) · 7–9 mixed (2) · 10+ Yes (3) · double 6 Extreme Yes (4).
const bandOf = (a, b, p) => (a === 1 && b === 1 ? 0 : a === 6 && b === 6 ? 4 : a + b + p <= 6 ? 1 : a + b + p <= 9 ? 2 : 3);

const edge = (id, rule, dice, o, want, cite) => ({ id, rule, kind: "edge", cite, dice: dice.map((v) => [6, v]), run: (u) => act(u, { ...o, dice }), expect: (r) => judge(r, want) });

module.exports = {
  mode: "solo",
  setDice,
  setup,
  dice: [
    // Roll 2d6 + Power: two fair six-sided dice, through the real Roll button (Power 0: no tags, Matched).
    { id: "action-2d6", rule: "dice-2d6", roll: (u) => act(u, {}), value: (r) => [num(r.d1), num(r.d2)], expect: { faces: 6 } },
    { id: "action-2d6-sum", rule: "dice-2d6", from: "action-2d6", value: (r) => num(r.d1) + num(r.d2),
      expect: { dist: Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => [s, (6 - Math.abs(7 - s)) / 36])) } },
    { id: "action-success-rate", rule: "outcome-tiers", from: "action-2d6", expect: { p: (r) => pWin(num(r.power)), hit: (r) => r.tier === "win" } },
    // The Oracle's Yes/No: the same 2d6, banded by the Question table.
    { id: "oracle-yes-no-bands", rule: "oracle-yes-no", roll: (u) => ask(u, 0), value: (r) => r.seal,
      expect: { dist: { 0: 1 / 36, 1: 14 / 36, 2: 15 / 36, 3: 5 / 36, 4: 1 / 36 } } },
  ],
  cases: [
    // Worked example (Core Book tutorial: Gerrin invokes Stealthy step and Keen senses → Power 2).
    { id: "gerrin-power-2", rule: "power-count", kind: "example", cite: "Rulebook — Tutorial (Gerrin the Deerstalker)", dice: [[6, 4], [6, 4]],
      run: (u) => act(u, { tags: [["Stealthy step", "help"], ["Keen senses", "help"]], dice: [4, 4] }), expect: (r) => judge(r, { power: 2, tier: "win" }) },
    // Edges of the outcome tiers (10+ / 7–9 / 6−).
    edge("exactly-10", "outcome-tiers", [4, 6], {}, { power: 0, tier: "win" }),
    edge("one-short-9", "outcome-tiers", [3, 6], {}, { power: 0, tier: "mixed" }),
    edge("exactly-7", "outcome-tiers", [1, 6], {}, { power: 0, tier: "mixed" }),
    edge("one-short-6", "outcome-tiers", [2, 4], {}, { power: 0, tier: "lose" }),
    // Double 6 always succeeds; double 1 always fails — whatever the Power.
    edge("double-6-imperiled", "outcome-tiers", [6, 6], { might: -6 }, { power: -6, tier: "win" }),
    edge("double-1-favored", "outcome-tiers", [1, 1], { might: 6, tags: [["Stealthy step", "help"], ["Keen senses", "help"]] }, { power: 8, tier: "lose" }),
    // Rule of Minimum One: a Success with Power 0 or less still gives 1 Power to spend.
    edge("minimum-one", "outcome-tiers", [5, 5], { might: -3, tags: [["Stealthy step", "help"]] }, { power: -2, tier: "mixed" }),
    edge("minimum-one-win", "outcome-tiers", [5, 6], {}, { power: 0, tier: "win" }),
    // Modifiers that cancel out: a helpful tag and a hindering weakness → Power 0.
    edge("cancel-out", "power-count", [4, 5], { tags: [["Stealthy step", "help"], ["Loner", "hind"]] }, { power: 0, tier: "mixed" }),
    // Might: Favored +3, Imperiled −3, Extremely ±6.
    edge("favored-3", "power-count", [3, 4], { might: 3 }, { power: 3, tier: "win" }),
    edge("imperiled-3", "power-count", [5, 5], { might: -3 }, { power: -3, tier: "mixed" }),
    // Burn: one helpful tag gives +3 instead of +1.
    edge("burn-3", "burn-scratches", [3, 4], { tags: [["Stealthy step", "burn"]] }, { power: 3, tier: "win" }),
    // Reactions: 10+ spends Power + 1 (at least 2); 7–9 spends Power only to lessen (at least 1).
    edge("reaction-10-min-2", "outcome-tiers", [5, 5], { reaction: true }, { power: 0, tier: "win" }),
    edge("reaction-10-plus-1", "outcome-tiers", [4, 5], { reaction: true, tags: [["Stealthy step", "help"], ["Keen senses", "help"]] }, { power: 2, tier: "win" }),
    // Might never changes a reaction's Power (p. 175).
    edge("reaction-imperiled", "power-count", [5, 5], { reaction: true, might: -6 }, { power: 0, tier: "win" }),
    edge("reaction-favored", "power-count", [3, 3], { reaction: true, might: 3 }, { power: 0, tier: "lose" }),
    { id: "reaction-7-9-lessen-only", rule: "reaction-lessen-only", kind: "edge", dice: [[6, 3], [6, 4]],
      run: async (u) => { const r = await act(u, { reaction: true, dice: [3, 4] }); const sp = await u.read("spend"); const tiles = (await u.all("spend-effect")).map((t) => t.e); return { ...r, lessen: sp && sp.lessen, tiles }; },
      expect: (r) => [...judge(r, { power: 0, tier: "mixed" }), ...(r.lessen !== "1" ? ["a 7–9 reaction's Spend panel is not lessen-only"] : []), ...r.tiles.filter((t) => !/^ls/.test(t)).map((t) => `a 7–9 reaction offers "${t}" — only lessening is allowed`)] },
    // The Oracle's Yes/No edges.
    { id: "oracle-double-1", rule: "oracle-yes-no", kind: "edge", dice: [[6, 1], [6, 1]], run: (u) => ask(u, 3, [1, 1]), expect: (r) => (r.seal !== 0 ? [`double 1 with Power +3 gave band ${r.seal}, the table says Extreme No`] : []) },
    { id: "oracle-double-6", rule: "oracle-yes-no", kind: "edge", dice: [[6, 6], [6, 6]], run: (u) => ask(u, -3, [6, 6]), expect: (r) => (r.seal !== 4 ? [`double 6 with Power −3 gave band ${r.seal}, the table says Extreme Yes`] : []) },
    { id: "oracle-exactly-10", rule: "oracle-yes-no", kind: "edge", dice: [[6, 4], [6, 6]], run: (u) => ask(u, 0, [4, 6]), expect: (r) => (r.seal !== 3 ? [`4+6 gave band ${r.seal}, the table says Yes (10+)`] : []) },
    { id: "oracle-6-with-power", rule: "oracle-yes-no", kind: "edge", dice: [[6, 2], [6, 2]], run: (u) => ask(u, 2, [2, 2]), expect: (r) => (r.seal !== 1 ? [`2+2+2 = 6 gave band ${r.seal}, the table says No (6−)`] : []) },
    { id: "oracle-7", rule: "oracle-yes-no", kind: "edge", dice: [[6, 2], [6, 3]], run: (u) => ask(u, 2, [2, 3]), expect: (r) => (r.seal !== 2 ? [`2+3+2 = 7 gave band ${r.seal}, the table says the 7–9 band`] : []) },
    // The same table through the Oracle tab's own Ask (2d6 + the ± Power stepper).
    { id: "oracle-tab-7", rule: "oracle-yes-no", kind: "edge", dice: [[6, 3], [6, 4]],
      async run(u) { await u.tap("tab", { where: { tab: "oracle" } }); await u.tap("oracle-tool", { where: { tool: "question" } }); await u.wait(150);
        await u.dice([[6, 3], [6, 4]]); await u.page.click("#or_yn"); await u.wait(200);
        return u.eval(() => { const s = document.querySelector("#orResult .yn-seal"); const m = s && s.className.match(/yn-(\d)/); return { seal: m ? +m[1] : null, text: (document.querySelector("#orResult") || {}).innerText }; }); },
      expect: (r) => (r.seal !== 2 ? [`3+4 = 7 on the Oracle tab gave band ${r.seal}, the table says the 7–9 band`] : []) },
    { id: "oracle-tab-6", rule: "oracle-yes-no", kind: "edge", dice: [[6, 2], [6, 4]],
      async run(u) { await u.tap("tab", { where: { tab: "oracle" } }); await u.tap("oracle-tool", { where: { tool: "question" } }); await u.wait(150);
        await u.dice([[6, 2], [6, 4]]); await u.page.click("#or_yn"); await u.wait(200);
        return u.eval(() => { const s = document.querySelector("#orResult .yn-seal"); const m = s && s.className.match(/yn-(\d)/); return { seal: m ? +m[1] : null }; }); },
      expect: (r) => (r.seal !== 1 ? [`2+4 = 6 on the Oracle tab gave band ${r.seal}, the table says No (6−)`] : []) },
  ],
  random: [
    // A Hero from the Welcome gallery (Character Pack): four themes, each a title, two power tags and one weakness;
    // Promise 0, no Fulfillments, no statuses yet.
    { id: "ready-made-hero", rule: "hero-creation", count: 20,
      async make(u) {
        const i = Math.floor(Math.random() * 20);
        await u.eval(() => { localStorage.clear(); sessionStorage.setItem("litm-splashed", "1"); });
        await u.page.reload(); await u.wait(600);
        const cards = await u.all("wc-hero"); const c = cards[i % cards.length];
        await u.tap("wc-hero", { where: { name: c.name } }); if (await u.has("wc-play")) await u.tap("wc-play");
        await u.wait(300); await u.tap("tab", { where: { tab: "hero" } });
        return { label: c.name, themes: (await u.all("theme")).filter((t) => t.id !== "fel"), hero: await u.read("hero"), statuses: await u.all("status") };
      },
      check(r) {
        const out = [];
        if (r.themes.length !== 4) out.push(`${r.label}: ${r.themes.length} themes, a Hero starts with 4`);
        for (const t of r.themes) {
          if (!t.title) out.push(`${r.label}: a theme has no title tag`);
          if (num(t.power) !== 2) out.push(`${r.label} · ${t.title}: ${t.power} power tags besides the title, a starting theme has 2`);
          if (num(t.weak) !== 1) out.push(`${r.label} · ${t.title}: ${t.weak} weakness tags, a starting theme has 1`);
          if (num(t.improve) || num(t.abandon) || num(t.milestone)) out.push(`${r.label} · ${t.title}: development tracks start empty`);
        }
        if (num(r.hero && r.hero.promise) !== 0) out.push(`${r.label}: Promise starts at 0`);
        if (num(r.hero && r.hero.fulfillments)) out.push(`${r.label}: Fulfillments start at 0`);
        if ((r.statuses || []).length) out.push(`${r.label}: starts with statuses`);
        return out;
      } },
  ],
  // Planted changes to the game's numbers (the app is one built file): each must be caught by a case above.
  data: [
    { file: "index.html", pattern: "else if\\(total>=(\\d+)\\) tier='win'", count: 2 },
    { file: "index.html", pattern: "else if\\(total>=(\\d+)\\) tier='mixed'", count: 2 },
    { file: "index.html", pattern: "const sp=Math.max\\((\\d+),power\\+1\\)", count: 2 },
    { file: "index.html", pattern: "p \\+= \\(burnId===t\\.id\\?(\\d+):1\\)", count: 2 },
    { file: "index.html", pattern: "data-m=\"(\\d)\" data-bot=\"might\" data-bot-m=\"3\"", count: 2 },
    { file: "index.html", pattern: "tot<=(\\d+)\\?O\\.yesno\\[1\\]", count: 2 },
  ],
};
