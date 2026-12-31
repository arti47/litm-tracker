/* litm adapter for play-bots — Legend in the Mist Hero Tracker (player companion, one device).
   Modes: "solo" — a GM-less solo journaling game (Solo Play on: the Oracle answers questions);
          "table" — a player at a Narrator's table (no Oracle; the Narrator's Consequences arrive as
          statuses and Reactions). The Narrator has no screen in this app, so both modes seat one player.
   A session = a chapter: scenes of beats (act / react / ask / note), Consequences taken, then camp.
   Flows: flows.js · referee (from the Core Rulebook): referee.js                                    */
const F = require("./flows");
const F2 = require("./flows2");
const ref = require("./referee");

const MODES = ["solo", "table"];

module.exports = {
  name: "Legend in the Mist — Hero Tracker",
  appRoot: ".",
  entry: "/index.html",
  viewport: { width: 390, height: 844 },
  blockRoutes: [],
  modes: MODES,
  quickModes: MODES,
  quick: { sessions: 1, scenes: 2, beats: 4 },
  full: { sessions: 3, scenes: 3, beats: 8 },
  modeLabel: (m) => ({ solo: "Solo journaling (Oracle, no GM)", table: "At the table (player + Narrator)" }[m] || m),
  seats: () => [{ role: "player", seat: 1 }],
  network: () => null,
  ux: require("./ux"),
  // Health: old saves, a new version mid-game, many sessions, slow first load, offline (npm run bots:health).
  health: {
    mode: "solo",
    // Saved data must still hold a usable hero with a story after a reload / an upgrade.
    check: `() => { const out = []; let r = []; try { r = JSON.parse(localStorage.getItem("litm-roster-v1") || "[]"); } catch (e) { out.push("roster is not JSON"); }
      if (!r.length) out.push("no heroes in the roster");
      for (const h of r) { if (!h.id) out.push("a hero has no id"); if (!Array.isArray(h.themes)) out.push((h.heroName || h.id) + ": themes missing"); if (!Array.isArray(h.statuses)) out.push((h.heroName || h.id) + ": statuses missing"); }
      const a = localStorage.getItem("litm-active-v1"); if (r.length && !r.some((h) => h.id === a)) out.push("the active hero is not in the roster");
      if (!document.querySelector("#nav")) out.push("no tab bar on screen");
      return out; }`,
    budgets: { loadMs: 6000, bytes: 1600000, requests: 20 },
  },
  // Rules inventory (what the book defines) → the report's Rules coverage; each check reports via ctx.verify.
  rules: require("./rules"),
  // Rulebook checks (npx play-bots rules): dice hook, dice odds, worked examples and edges, random heroes, planted data changes.
  rulebook: require("./rulebook"),
  // UI checks (npx play-bots ui): every main screen, opened through the screen; pictures approved by a person.
  understand: require("./understand"),
  ui: require("./ui"),
  // Planted bugs (npx play-bots mutate): each must be caught by the referee. File = what the bots load.
  mutants: [
    { id: "ten-plus-is-mixed", rule: "outcome-tiers", file: "index.html", find: "else if(total>=10) tier='win'", replace: "else if(total>=13) tier='win'" },
    { id: "burn-gives-two", rule: "power-count", file: "index.html", find: "p += (burnId===t.id?3:1)", replace: "p += (burnId===t.id?2:1)" },
    { id: "status-no-spill", rule: "status-stacking", file: "index.html", find: "let b=tier-1; while(b<6 && st.boxes[b]) b++;", replace: "let b=tier-1;" },
    { id: "zero-status-stays", rule: "status-zero-removed", file: "index.html", find: "if(!st.boxes.some(Boolean)){ const i=S.statuses.indexOf(st); if(i>=0) S.statuses.splice(i,1); }", replace: "" },
    { id: "camp-half-rounds-down", rule: "camp-action-half", file: "index.html", find: "const n=Math.ceil(p/2), what=campActText()", replace: "const n=Math.floor(p/2), what=campActText()" },
    { id: "reaction-no-plus-one", rule: "outcome-tiers", file: "index.html", find: "const sp=Math.max(2,power+1);", replace: "const sp=Math.max(2,power);", modes: ["table"] },
    { id: "weakness-no-improve", rule: "weakness-marks-improve", file: "index.html", find: "th.improve=Math.min(3,was+1);", replace: "th.improve=Math.min(3,was);" },
    { id: "might-in-reactions", rule: "power-count", file: "index.html", find: "(rollMode==='reaction'?0:might)", replace: "might", modes: ["table"] },
    { id: "nascent-ignored", rule: "abandon-replace", file: "index.html", find: "fresh.nascent=2;", replace: "" },
    { id: "evolve-no-promise", rule: "milestone-evolve", file: "index.html", find: "th.milestone=0; markPromise(1);", replace: "th.milestone=0; markPromise(0);" },
  ],

  // First load only: no launch splash, reduced motion, Full experience (so situational ± shows). The
  // welcome sheet is left on — picking a Hero from it is the bot's first move.
  initScript() {
    return `(() => { try { sessionStorage.setItem("litm-splashed", "1");
      if (localStorage.getItem("bots.init")) return; localStorage.setItem("bots.init", "1");
      localStorage.setItem("litm-ui", JSON.stringify({ size: "m", motion: "reduce", haptics: false, mode: "full" })); } catch (_) {} })();`;
  },

  screenMap: {
    "dialog-close": { css: ".overlay.show" },          // every overlay closes on a backdrop tap
    "spend-name": { css: "#sp_nm" }, "spend-plus": { css: "#sp_tp" }, "spend-apply": { css: "#sp_apply" },
    "spend-status": { css: "#sp_sel" }, "spend-amt-plus": { css: "#sp_ap" }, "spend-bag": { css: "#sp_bt" },
    "status-name": { css: "[data-bot=status][data-bot-name=''] input.nm" },
    "camp-conseq": { css: "#camp_conseq" }, "camp-rest": { css: "#camp_rest" }, "camp-rest-ok": { css: "#camp_restok" },
    "camp-action": { css: "#camp_action" }, "camp-act-text": { css: "#camp_atext" }, "camp-act-plus": { css: "#camp_app" },
    "camp-act-half": { css: "#camp_ahalf" }, "camp-act-roll": { css: "#camp_aroll" }, "camp-done": { css: "#camp_done" },
    toast: { css: "#toast.show" },
    "sb-stakes": { css: "#sb_stakes" },
    // Oracle tools
    "or-scene": { css: "#or_call" }, "or-conseq": { css: "#or_cq" }, "or-act": { css: "#or_act button" }, "or-reveal": { css: "#or_rev" },
    "pb-great+": { css: "[data-pb='great+']" }, "pb-adv+": { css: "[data-pb='adv+']" }, "pb-rollcr": { css: "[data-pb='rollcr']" }, "pb-track": { css: "[data-pb='foe']" },
    "pb-lim-hard": { css: "select[data-pblim=hard]" }, "pb-lim-med": { css: "select[data-pblim=med]" }, "pb-lim-easy": { css: "select[data-pblim=easy]" },
    "pb-name": { css: "#pb_name" }, "pb-sts": { css: "#pb_sts" },
    // Journey
    "open-journey": { css: "#panel-track button[onclick='openJourney()']" }, "jr-dest": { css: "#jr_dest" }, "jr-far3": { css: "[data-jm='3']" }, "jr-go": { css: "#jr_start" }, "jr-text": { css: "#jr_line" },
    // Development & Moment of Fulfillment
    "dv-evolve": { css: "#dv_evolve" }, "dv-title": { css: "#dv_title" }, "dv-type": { css: "#dv_type" }, "dv-replace": { css: "#dv_replace" }, "dv-ntitle": { css: "#dv_ntitle" }, "dv-nweak": { css: "#dv_nweak" }, "dv-nquest": { css: "#dv_nquest" },
    "dv-addpt": { css: "#dv_addpt" }, "dv-growpt": { css: "#dv_growpt" }, "dv-pt": { css: "#dv_pt" }, "dv-addwk": { css: "#dv_addwk" }, "dv-wk": { css: "#dv_wk" },
    "dv-rsam": { css: "#dv_rsam" }, "dv-prom": { css: "#dv_prom" }, "dv-claim": { css: "#dv_claim" }, "mof-quint": { css: ".q-pick:not([disabled])" },
    "improve-full": { css: "[data-markimp]" }, "promise-5": { css: "#heroIdent [data-pr='5']" },
    // Camp step 4
    "camp-frec": { css: "#camp_frec" }, "camp-relset": { css: "#camp_relset" }, "camp-reltag": { css: "#camp_reltag" },
  },

  styleHints: {
    fighter: { prefer: ["attack"] }, caster: { prefer: ["cast"] }, cautious: { prefer: ["try", "ask"] }, chaos: {},
  },

  async setup(ctx) {
    const p = ctx.bots[0];
    await ctx.act(p, "picks a Hero", () => F.pickHero(ctx, p, ctx.mode === "solo"));
    await ctx.act(p, "shares a Fellowship into the Hero", () => F2.importFellowship(ctx, p));
  },

  async playSession(ctx, si) {
    const p = ctx.bots[0], solo = ctx.mode === "solo";
    let tookConsequences = false;
    for (let sc = 0; sc < ctx.opts.scenes; sc++) {
      if (si > 0 || sc > 0) await ctx.act(p, "starts a new scene", () => F.newScene(ctx, p));
      for (let b = 0; b < ctx.opts.beats; b++) {
        const avail = ["attack", "try", "cast", "other", "note", solo ? "ask" : "inspire"];
        // At the table the Narrator opens each scene with a threat: the first two beats are Reactions.
        const intent = !solo && b < 2 ? "inspire" : ctx.intent(p, avail);
        if (intent === "ask") { await ctx.act(p, "asks the Oracle", () => F.ask(ctx, p)); continue; }
        if (intent === "note") { await ctx.act(p, "writes in the journal", () => F.note(ctx, p)); continue; }
        if (intent === "inspire") {
          // The Narrator makes a threat real: the Hero reacts.
          await ctx.act(p, "reacts to a threat", async () => {
            const res = await F.act(ctx, p, "brace against the wolf's lunge", { reaction: true });
            if (res && res.tier === "lose") { tookConsequences = true; await F.sufferStatus(ctx, p); }
          });
          continue;
        }
        const words = F.INTENTS[intent] || F.INTENTS.try;
        await ctx.act(p, `acts (${intent})`, async () => {
          const res = await F.act(ctx, p, ctx.rng.pick(words));
          if (res && res.tier !== "win") {
            tookConsequences = true;
            await F.writeConsequence(ctx, p);
            if (ctx.rng.chance(0.6)) await F.sufferStatus(ctx, p);
          }
        });
      }
    }
    // Beyond the action loop — each session covers a different slice (all of them in a quick run).
    const quick = ctx.opts.sessions === 1, pick = (k) => quick || si % 3 === k;
    if (solo && pick(0)) { await ctx.act(p, "builds a scene with the Conflict oracle", () => F2.oracleConflict(ctx, p));
      await ctx.act(p, "rolls Consequences on the Oracle", () => F2.oracleConsequence(ctx, p)); }
    if (solo && pick(1)) { await ctx.act(p, "draws a Revelation", () => F2.oracleRevelation(ctx, p));
      await ctx.act(p, "builds a Challenge with the Profile Builder", () => F2.oracleProfile(ctx, p)); }
    if (pick(2)) await ctx.act(p, "travels (Journey montage)", () => F2.journey(ctx, p));
    if (pick(0)) await ctx.act(p, "reaches a Milestone", () => F2.develop(ctx, p, "milestone"));
    if (pick(1)) await ctx.act(p, "abandons a Quest", () => F2.develop(ctx, p, "abandon"));
    if (quick || si === ctx.opts.sessions - 1) await ctx.act(p, "earns a Moment of Fulfillment", () => F2.promiseToFive(ctx, p));
    await ctx.act(p, "makes camp (end of chapter)", () => F.camp(ctx, p, tookConsequences));
  },

  async finish(ctx) {},

  async story(ctx) {
    const es = await F.readAny(ctx, "story-entry");
    return es.map((e) => ({ kind: e.kind, text: e.text.replace(/✕/g, "").trim().slice(0, 400) }));
  },

  async invariants(ctx) {
    const out = [];
    const wide = await ctx.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 0);
    if (wide > 2) out.push({ message: `The page scrolls sideways (${wide}px)` });
    for (const s of await F.readAny(ctx, "status")) {
      if (!/^[01]{6}$/.test(s.boxes || "")) out.push({ message: `Status ${s.name} has ${String(s.boxes).length} boxes (rules: 6)` });
      else if (ref.tierOf(s.boxes) !== ref.num(s.tier)) out.push({ message: `Status ${s.name} shows tier ${s.tier} but its highest marked box is ${ref.tierOf(s.boxes)}` });
    }
    const pw = await F.readAny(ctx, "roll-power");
    if (pw[0] && !Number.isFinite(ref.num(pw[0].power))) out.push({ message: `Power reads "${pw[0].power}"` });
    const sp = await ctx.screen.read("spend");
    if (sp && ref.num(sp.left) < 0) out.push({ type: "rules", message: `Power left is ${sp.left}` });
    return out;
  },

  drive: {
    route: "() => document.body.dataset.tab || 'journal'",
    // After a reload, return to that screen (the ACT flow reopens at step 1; overlays are not restored).
    goRoute: "(r) => { try { if (r === 'roll') startAct(); else showTab(r); } catch (_) {} }",
    stateLines: "() => { const q=(s)=>[...document.querySelectorAll(s)]; const p=document.querySelector('[data-bot=roll-power]'); return [ 'Power: ' + (p ? p.dataset.botPower : '?'), 'Statuses: ' + (q('[data-bot=status]').map(e=>e.dataset.botName+'-'+e.dataset.botTier).join(', ') || 'none'), ...q('[data-bot=story-entry]').slice(-4).map(e=>'  · ' + e.textContent.replace(/\\s+/g,' ').trim().slice(0,120)) ]; }",
    verbs: { journal: { help: "the whole story", run: async ({ page }) => page.evaluate(() => [...document.querySelectorAll("[data-bot=story-entry]")].map((e) => "· " + e.textContent.replace(/\s+/g, " ").trim()).join("\n") || "(empty)") } },
  },
};
