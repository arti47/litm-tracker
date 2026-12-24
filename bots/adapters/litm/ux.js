/* Legend in the Mist UX bots (npx play-bots ux): what a newcomer does from a first launch, step by
   step, by visible label. The play-bots personas play these and report where people get stuck.
   Every task starts on a fresh device (first launch → the Welcome sheet with the hero gallery).
   Budgets are for a newcomer; personas scale them. Modelled on the Dragonbane adapter's ux.js.   */

// First launch: (optionally tick "I'm playing solo"), then pick Gerrin from the Welcome gallery.
// Learning curve (1.7.0): the newbie repeats each task on the same device (u.attempt 2, 3) — the app reopens on the
// Hero already picked, so the Welcome steps are skipped and the task starts from the Story screen.
async function firstRun(u, { solo = false } = {}) {
  if (u.attempt > 1) { if (!(await u.sees("What do you do?")) && !(await u.sees("What now?"))) await u.tap("Story"); return; }
  if (solo) await u.tap("Yes, alone");
  await u.tap("Gerrin The Deerstalker");             // the first tap previews the hero
  if (await u.sees("Play as Gerrin")) await u.tap("Play as Gerrin");   // a quick double tap on the card already plays
}

// Act: say what you do, invoke a tag, step through Might, roll.
async function act(u, intent, tag = "Stealthy step") {
  await u.type("What do you do?", intent);
  await u.tap("Act");
  await u.tap(tag);
  // Phones step 1 Tags → 2 Might → 3 Roll with Next ›; a tablet (≥900px) shows all three at once.
  for (let i = 0; i < 2 && await u.sees("Next ›"); i++) await u.tap("Next ›");
  await u.tap("Roll 2d6 + Power", { result: true });
  await u.wait(1800);                          // the dice tumble, then the outcome flash
}

module.exports = {
  firstLaunch: true,
  tasks: [
    { id: "first-roll", goal: "Open the app for the first time, pick a ready-made Hero, act once and get back to the story", budget: { taps: 10, seconds: 40 },
      async run(u) {
        await firstRun(u);
        await act(u, "sneak past the sleeping boar");
        await u.tap("Back to the story", { why: "After a roll, a newcomer looks for a way to carry on" });
        await u.expect("[data-bot=story-entry][data-bot-kind=turn]", "The roll is written into the story");
      } },
    { id: "ask-oracle", goal: "Play solo: ask the Oracle a yes/no question", budget: { taps: 5, seconds: 25 },
      async run(u) {
        await firstRun(u, { solo: true });
        await u.type("What do you do?", "Is the bridge still standing?");
        await u.tap("Ask", { result: true });
        await u.expect("[data-bot=story-entry][data-bot-kind=oracle]", "The Oracle's answer shows in the story");
      } },
    { id: "note", goal: "Write a line in your story", budget: { taps: 4, seconds: 20 },
      async run(u) {
        await firstRun(u);
        await u.type("What do you do?", "I hide the map in my boot.");
        await u.tap("Note");
        await u.expect("[data-bot=story-entry][data-bot-kind=note]", "The note shows in the story");
      } },
    { id: "spend-power", goal: "Act, then spend the Power you rolled on an effect", budget: { taps: 13, seconds: 50 },
      async run(u) {
        await firstRun(u);
        await u.tap("Hero");                        // a newcomer checks the hero first
        await u.tap("Story");
        await act(u, "track the deer through the snow", "Keen senses");
        if (await u.sees("A true fact in your story")) {   // one of the three finished results (a 6 or less gives no Power)
          await u.tap("A true fact in your story"); await u.tap("Take this");
        }
        if (await u.sees("Back to the story")) await u.tap("Back to the story");
        await u.expect("[data-bot=story-entry][data-bot-kind=turn]", "The turn is in the story");
      } },
    { id: "status", goal: "Give your Hero a status (hurt-2) on the Scene screen", budget: { taps: 7, seconds: 30 },
      async run(u) {
        await firstRun(u);
        await u.tap("Scene");
        await u.tap("＋ Add status");
        await u.type("[data-bot=status][data-bot-name=''] input.nm", ["hurt", "tired", "scared"][(u.attempt || 1) - 1] || "hurt", { odd: false });
        await u.tap({ css: "[data-bot=status][data-bot-tier='0'] [data-bot=status-box][data-bot-t='2']", label: "box 2" });
        await u.expect("[data-bot=status][data-bot-tier='2']", "The status shows tier 2");
      } },
    { id: "look-up", goal: "Look up what Might means in the rules", budget: { taps: 4, seconds: 20 },
      async run(u) {
        await firstRun(u);
        await u.tap("Lore");
        await u.type("e.g. burn, status", "might", { odd: false });
        await u.expect("Favored", "The rules show the Might section");
      } },
    { id: "camp", goal: "End the chapter and make camp: rest, then finish camp", budget: { taps: 7, seconds: 30 },
      async run(u) {
        await firstRun(u);
        await u.tap("End chapter");
        await u.tap("Sleep and heal");
        await u.tap({ css: "#camp_restok", label: "Sleep" });
        await u.tap("Finish camp");
        await u.expect("Chapter " + ((u.attempt || 1) + 1), "A new chapter begins after camp");
      } },
  ],
  // Game words a newcomer won't know, and what to say instead.
  jargon: [
    { word: "Power", plain: "your bonus on the roll" }, { word: "Might", plain: "how outmatched you are" },
    { word: "Favored", plain: "you have the upper hand" }, { word: "Imperiled", plain: "you're outmatched" },
    { word: "Promise", plain: "progress toward your hero's big moment" }, { word: "Quintessence", plain: "a special power earned at a big moment" },
    { word: "Fellowship", plain: "the Heroes' shared theme" }, { word: "Oracle", plain: "a dice table that answers questions" },
    { word: "Consequences", plain: "something goes wrong" }, { word: "scratch", plain: "use up (until recovered)" },
    { word: "burn", plain: "use up a tag for a bigger bonus" }, { word: "status", plain: "how hurt or tired your Hero is" },
    { word: "tier", plain: "how strong a status is (1–6)" }, { word: "Limit", plain: "the tier that takes you out" },
    { word: "2d6", plain: "two six-sided dice" }, { word: "Milestone", plain: "a step toward your goal" },
    { word: "Quest", plain: "your hero's goal for this theme" }, { word: "weakness", plain: "a flaw that can work against you" },
  ],
  // The Core Rulebook's own words (owner-confirmed 2026-12-18): flag the app when it says the 'not' word.
  terms: [
    { use: "Narrator", not: ["GM", "game master", "dungeon master"] },
    { use: "Hero", not: ["player character", "PC"] },
    { use: "Fellowship", not: ["party", "group"] },
    { use: "status", not: ["condition"] },
  ],
  explained: ".infodot, :has(> .infodot), .ref-sec, .howto, .pb-help, .hint, .plain",
  result: "#outcomeFlash.show, #outcomeBox, [data-bot=roll-result], .seal, .yn-seal",
  nav: "#nav",
  help: "#helpBtn, .infodot",
  dialog: ".overlay.show .sheet, .overlay.show, #tourCard, #coachBar",
  screen: "section.panel.active",
  // Screen name: the tab, plus the open sheet's heading.
  route: "() => { const t = document.body.dataset.tab || 'journal'; const ov = [...document.querySelectorAll('.overlay.show')].pop(); const h = ov && ov.querySelector('h2, h3'); return t + (h ? ' › ' + h.textContent.replace(/\\s+/g, ' ').trim().slice(0, 30) : ''); }",
  // The persona's level → the app's own experience mode (Beginner hides advanced controls).
  level: (lvl) => `(() => { try { const k = "litm-ui"; const v = JSON.parse(localStorage.getItem(k) || "{}"); v.mode = ${JSON.stringify(lvl === "new" ? "beginner" : "full")}; v.motion = "reduce"; localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem("litm-splashed", "1"); } catch (_) {} })();`,
  undo: [{ id: "remove-tag", what: "Delete a backpack tag by mistake",
    async mistake(u) {
      await u.tap("Gerrin The Deerstalker");
      await u.tap("Play as Gerrin");
      await u.tap("Hero");
      await u.tap("Edit sheet");
      await u.eval(() => { const b = document.querySelector("#panel-hero button[aria-label^='Delete Protective charm']") || document.querySelector("#panel-hero button[aria-label^='Delete ']"); if (b) b.click(); });
      await u.wait(400);
    }, undo: ["Undo"] }],
  update: { sw: "sw.js", prompt: "#updateBanner.show" },
  screens: ["journal", "roll", "track", "hero", "ref"],
  ends: [],
  accept: [
    // The Hero tab is the character sheet to read; its action is the floating Roll button. Only the tablet and the rotated
    // phone (where the sheet shows several theme cards side by side) see several equal cards — that is the sheet itself.
    { kind: "no-primary", screen: "^hero$" },
    // After a 7–9 the Story offers the three ways to take the Consequence (Spend Power · Roll a Consequence · Write it) as
    // equal choices on purpose — the rulebook leaves the choice to the player; the composer's Act/Ask/Note are likewise peers.
    { kind: "no-primary", screen: "^journal$", why: "Equal choices by design (take the Consequence; Act/Ask/Note)" },
    // Owner accepted 2026-12-18 ("consider those all fixed"):
    { kind: "jargon", why: "Rulebook game words kept on purpose; each is explained by an ⓘ / plain line" },
    { kind: "reading-level", screen: "Camp", why: "Camp text follows the rulebook's wording" },
    { kind: "far-by-keyboard", why: "Focus already moves into each step/sheet; remaining Tab distance accepted" },
    { kind: "out-of-thumb", screen: "^ref$", why: "Lore tutorial button sits under its section on purpose" },
  ],
  quiz: [
    { q: "What do you roll, and what do you add to it?", answer: "() => 'two six-sided dice (2d6) plus Power'" },
    { q: "What total on 2d6 + Power is a clean success (no Consequences)?", answer: "() => '10 or more'" },
    { q: "How many Promise does your hero have right now?", answer: "() => (document.querySelector('[data-bot=hero]') || {}).dataset?.botPromise || ''" },
  ],
  strangerGoals: [
    "Pick a hero and make your first roll, then carry on with the story",
    "Play solo: ask the Oracle a question and act on the answer",
    "Get hurt, then make camp and rest",
  ],
};
