/* Screens to read one at a time. `open` runs in the page (so it also works on older copies of the app); `truth` is what a
   player should understand, for marking; `kind` groups them; `found` = what the owner said about it, and in which version. */
const base = () => {   // Finn, mid-scene, as in the owner's own game
  const S0 = "Find the lair of the marsh beast, or more cattle vanish by morning";
  const h = heroFromPremade(LITM_DATA.premades.find((x) => /Finn/.test(x.name))); roster = [h]; switchHero(h.id); localStorage.setItem("litm-solo", "1"); applySolo();
  window.__st = (s) => { curScene().stakes = s; S.sceneBoard.stakes = s; };
  window.__q = (txt) => storyAdd({ kind: "oracle", okind: "Question · Yes/No", result: "Are there fresh tracks leading into the marsh? → No. (2+3)", seal: 1, sealText: "No", text: txt || "" });
  window.__turn = (o) => storyAdd(Object.assign({ kind: "turn", intent: "Look closely at what was left behind", tier: "mixed", big: typeof ocWords === "function" ? ocWords("mixed").big : "7–9 Success & Consequences", dice: [4, 3], power: 2, total: 9, owe: false, left: 0, tags: [], effects: ["discovered: Something moved near the river. (−1)", "added a torn scrap of cloth (single-use) (−1)"], ask: [], used: [], text: "Finn looks closely at what was left behind — it works, but at a cost." }, o || {}));
  window.__cloth = () => S.backpack.push({ id: "c", text: "a torn scrap of cloth", type: "story", single: true, scratched: false });
  window.__cq = (r) => storyAdd({ kind: "oracle", okind: "Consequence", result: r || "A NEW DANGER — Scratch ally tag(s)", text: "" });
  window.__SMOKE = "Smoke is rising behind Finn. It is linked to the torn scrap of cloth. This may explain why something moved near the river.";
  window.__smoke = () => { const e = __cq(); storyAdd({ kind: "conseq", cq: e.id, text: __SMOKE }); e.picks = [{ k: "th" }]; addThreat(__SMOKE, "", []); };
  window.__bottom = () => { const c = document.querySelector("#storyNext .nx-card"); if (c) c.scrollIntoView({ block: "center" }); else window.scrollTo(0, 1e6); };
  window.__roll = (a, b, act) => { cmpClear(); $("cmpText").value = act || "Search near the river for signs"; cmpAct(); const t = [...document.querySelectorAll('[data-bot="roll-tag"]')].filter((x) => /power|title/.test(x.dataset.botKind || "") || 1).slice(1, 3); t.forEach((x) => x.click()); };
  __st(S0);
};
const start = "Finn has just been made; nothing has been played yet";
module.exports = { base, scenes: [
  { id: "stakes-box", was: "3eb5179~1", found: "How to know what to write for what's at stake", kind: "write",
    open: async () => { __st(""); showTab("track"); $("sb_stakes").scrollIntoView({ block: "center" }); },
    truth: "Write one line: what Finn could win or lose in this scene. Good if help or examples to tap are visible." },
  { id: "stakes-sheet", was: "7d6a139~1", found: "How to answer these? Not idiot proof enough", kind: "write",
    open: async () => { __st(""); showTab("track"); nsOpen("stakes"); },
    truth: "Pick or write what the scene is about: something to win, and what happens otherwise. Then the button that saves it. No knowledge of rules is needed." },
  { id: "oracle-answer", was: "77e12ea~1", found: "Need help to think of ideas for what does it mean too", kind: "write",
    open: async () => { __q(); showTab("journal"); __bottom(); },
    truth: "The answer to the question is No. The player now says what that means in the story; there should be help for finding words. They may also go on and act." },
  { id: "story-box", was: "ebcc6b4~1", found: "Where is what do you do? / What to type, need help to generate ideas", kind: "write",
    open: async () => { __q("No. The answer is near the river."); showTab("journal"); cmpClear(); __bottom(); },
    truth: "It is the player's turn: say what Finn does next (type it or take an idea), then Act." },
  { id: "tags-power", was: "77172b7~1", found: "Power?", kind: "step",
    open: async () => { $("cmpText").value = "Look closely at what was left behind"; showTab("journal"); cmpAct(); },
    truth: "Tap the tags that help this action; each adds 1 Power, a bonus on the dice total. Then Next." },
  { id: "result-7-9", was: "77172b7~1", found: "The 7-9 is very misleading. I thought I have that number of success and consequences", kind: "result",
    open: async () => { $("cmpText").value = "Look closely at what was left behind"; showTab("journal"); cmpAct(); document.querySelectorAll('[data-bot="roll-tag"]')[1].click(); document.querySelectorAll('[data-bot="roll-tag"]')[2].click(); actGo(3); __dq = [.58, .42]; rollDice(); }, wait: 2600, dice: [[6, 4], [6, 3]],
    truth: "The total is 9 (4+3+2 Power). It worked, but one thing goes wrong. There are 2 Power to spend now." },
  { id: "spend", was: "77172b7~1", found: "How to know which to tap? Not idiot proof", kind: "choose",
    open: async () => { $("cmpText").value = "Look closely at what was left behind"; showTab("journal"); cmpAct(); document.querySelectorAll('[data-bot="roll-tag"]')[1].click(); document.querySelectorAll('[data-bot="roll-tag"]')[2].click(); actGo(3); rollDice(); }, wait: 2600, dice: [[6, 4], [6, 3]], after: async () => { $("spendBox").scrollIntoView({ block: "start" }); window.scrollBy(0, -170); },
    truth: "Choose what the success gives Finn; each option has a cost in Power (2 available). Tap one that suits looking around, such as learning something." },
  { id: "consequence", was: "f08e551~1", found: "The rolled Consequence was jargon with only Write it", kind: "choose",
    open: async () => { __turn({ owe: true }); __cloth(); __cq(); showTab("journal"); window.scrollTo(0, 1e6); },
    truth: "Something goes wrong: a new danger. The player decides exactly what happens." },
  { id: "consequence-words", was: "2cc1a56~1", found: "I can't see those text and I have forgotten... need reminder to know what extra to write here", kind: "write",
    open: async () => { __q("No. The answer is near the river."); __turn(); __cloth(); const e = __cq(); showTab("journal"); nsOpen("cq", { id: e.id }); }, after: async () => { document.querySelector('[data-bot="cq-card"]').click(); const s = document.querySelector("#nsOverlay .sheet"); s.scrollTop = 1e5; },
    ask: "You would like to tie this to something you found out earlier in the story. What did you find out earlier?",
    truth: "Earlier facts: something moved near the river; a torn scrap of cloth; the answer is near the river. They must be readable on this screen. Then confirm with This happens." },
  { id: "after-consequence", was: "4112c86~1", found: "So one scene ended? / Not clear what to do at this point if you weren't guiding me", kind: "next",
    open: async () => { __turn(); __cloth(); __smoke(); showTab("journal"); __bottom(); },
    truth: "The scene has not ended. It is the player's turn again: decide what Finn does next about the smoke or the lair, then Act." },
  { id: "ideas-why", was: "87e673e~1", found: "Where does it get the info from", kind: "choose",
    open: async () => { __q("No. The answer is near the river."); __turn(); __cloth(); __smoke(); showTab("journal"); doOpen(); },
    ask: "Why is the app suggesting these particular ideas? Where do they come from?",
    truth: "Pick one idea (or write one), then Act on this. The ideas come from the story: the smoke, the river clue, the stakes." },
  { id: "might", was: "3781c7f~1", found: "How to use?", kind: "step",
    open: async () => { $("cmpText").value = "Search near the river for signs"; showTab("journal"); cmpAct(); document.querySelectorAll('[data-bot="roll-tag"]')[1].click(); actGo(2); document.querySelectorAll(".might-help").forEach((d) => { d.open = true; d.scrollIntoView({ block: "center" }); }); if ($("mhQ")) window.scrollTo(0, 0); },
    truth: "Say how hard the task is for this Hero. For an ordinary search leave it as it is (no change) and go on with Next." },
  { id: "danger", was: "bb9dede~2", found: "What to do here? / I don't understand what the circled part meant", kind: "choose",
    open: async () => { __q("No. The answer is near the river."); __turn(); __cloth(); __smoke(); __turn({ intent: "Ask whoever lit the fire what they are doing", total: 8, dice: [3, 3], ask: [S.threats[0].id], effects: ["discovered: They are hiding something, and it shows. (−1)", "discovered: They saw it last night, and where it went. (−1)"], text: "Finn asks whoever lit the fire what they are doing — it works, but at a cost." }); storyAdd({ kind: "conseq", text: "Thick mist rolls in." }); showTab("journal"); __bottom(); },
    truth: "Is the smoke still a danger? Finn's action was about the smoke and it worked, so Yes. The other two buttons: it happens now; or it waits until next turn." },
  { id: "danger-yes", was: "bb9dede~2", found: "But I haven't really stated what is the answer to that problem right?", kind: "result",
    open: async () => { __turn(); __cloth(); __smoke(); __turn({ intent: "Ask whoever lit the fire what they are doing", ask: [S.threats[0].id], effects: [], text: "Finn asks whoever lit the fire what they are doing — it works, but at a cost." }); storyAdd({ kind: "conseq", text: "Thick mist rolls in." }); showTab("journal"); [...document.querySelectorAll("#storyNext button")].find((b) => /Yes/.test(b.textContent)).click(); }, wait: 700, after: async () => { if (!document.querySelector(".overlay.show")) __bottom(); },
    ask: "You just said the danger is over. Who lit the fire, and why? Does the story say, or does the screen help you decide?",
    truth: "The story should not leave this open: the screen asks how it ended and offers answers." },
  { id: "added-fact", was: "bb9dede~2", found: "\"This may explain why they saw it last night, and where it went.\" does not make sense", kind: "words",
    open: async () => { __turn({ intent: "Ask whoever lit the fire what they are doing", effects: ["discovered: They saw it last night, and where it went. (−1)"] }); const e = __cq("SIDE EFFECTS — "); showTab("journal"); nsOpen("cq", { id: e.id }); }, after: async () => { document.querySelector('[data-bot="cq-card"]').click(); document.querySelector('[data-bot="clue-add"]').click(); $("cq_line").scrollIntoView({ block: "center" }); },
    ask: "Read the sentences in the story box aloud. Do they make sense together?",
    truth: "The added sentence should read naturally after the first one. Then This happens." },
  // --- every other part of the app (no owner finding yet) ---
  ...[
    ["welcome", "First launch: choose how to begin: pick a ready Hero, take the tour or make your own.", null, { seen: false, raw: true }],
    ["wizard", "Choose one of four ways to make a Hero; Ready-made is the quickest.", async () => { startCreator(); }],
    ["story-first", start + ". First say what is at stake, or act.", async () => { __st(""); showTab("journal"); }],
    ["scene", "The Scene tab shows what is going on now: the stakes, dangers, tags and statuses. Nothing has to be filled in.", async () => { __smoke(); showTab("track"); }],
    ["scene-lower", "Statuses are conditions such as hurt or tired; add one when something happens to Finn.", async () => { giveStatusTier("tired", 2, "me", ""); showTab("track"); document.querySelector('[data-bot="status"]').scrollIntoView({ block: "center" }); }],
    ["hero", "Finn's sheet to read: themes with tags that help. Nothing has to be done here.", async () => { showTab("hero"); }],
    ["hero-tracks", "A theme's Improve / Abandon / Milestone marks: tap to mark when it happens in the story.", async () => { showTab("hero"); const p = document.querySelector('[data-bot="theme-pip"]'); p && p.scrollIntoView({ block: "center" }); }],
    ["roll-ready", "Everything is set; tap the big Roll button.", async () => { $("cmpText").value = "Search near the river"; showTab("journal"); cmpAct(); document.querySelectorAll('[data-bot="roll-tag"]')[1].click(); actGo(3); }],
    ["reaction", "Something is about to hurt Finn; choose what protects them, then roll to lessen it.", async () => { __turn({ owe: true }); hitMe("wounded", 2); showTab("journal"); startReact(); }],
    ["react-card", "Finn was just hurt: React to try to lessen it, or take it.", async () => { __turn(); hitMe("wounded", 2); showTab("journal"); renderStory(); __bottom(); }],
    ["scene-end", "Say how the scene ended by tapping an ending, then end the scene.", async () => { __turn(); showTab("journal"); nsOpen("sceneend"); }],
    ["scene-over", "The scene is over; start the next one or rest and end the chapter.", async () => { __turn(); storyAdd({ kind: "note", end: 1, text: "Finn managed to find the lair of the marsh beast." }); showTab("journal"); __bottom(); }],
    ["come-back", "Coming back another day: it is the player's turn; the lair is still to be found and the smoke is a danger.", async () => { __turn(); __cloth(); __smoke(); showTab("journal"); window.scrollTo(0, 1e6); }],
    ["camp", "Finn rests between dangers: clear old tags, then choose up to two activities, then Finish camp.", async () => { giveStatusTier("tired", 2, "me", ""); openCamp(); }],
    ["camp-activities", "Choose up to two activities (such as Rest), then Finish camp at the bottom.", async () => { giveStatusTier("tired", 2, "me", ""); openCamp(); const s = document.querySelector("#campOverlay .sheet"); const h = [...s.querySelectorAll("h3,h4,b")].find((x) => /Activit/i.test(x.textContent)); h && h.scrollIntoView({ block: "start" }); }],
    ["journey", "Set where you are going and how many steps; then play small problems on the way.", async () => { openJourney(); }],
    ["oracle", "Ask a yes/no question when you don't know something about the world.", async () => { showTab("oracle"); }],
    ["oracle-tools", "More dice tables for ideas; choose the one that fits what you need.", async () => { showTab("oracle"); const d = document.querySelector(".or-more"); d.open = true; d.scrollIntoView({ block: "start" }); }],
    ["oracle-builder", "Make an opponent by following the steps.", async () => { oracleSel = "builder"; showTab("oracle"); }],
    ["improve", "A theme's Improve track is full: choose one improvement.", async () => { showTab("hero"); openDev(S.themes[0], "improve", () => {}); }],
    ["milestone", "The theme's goal was reached: change the theme, which also marks Promise.", async () => { showTab("hero"); openDev(S.themes[0], "milestone", () => {}); }],
    ["fulfillment", "Promise is full: choose one of six big changes for Finn.", async () => { showTab("hero"); S.promise = 5; openMoF(); }],
    ["weakness", "Pick a weakness of Finn's that caused trouble; its theme grows.", async () => { __turn(); showTab("journal"); nsOpen("weak"); }],
    ["series", "Plan a longer story in acts; optional.", async () => { nsOpen("series"); }],
    ["way", "Optional rules for using magic at a price.", async () => { nsOpen("way"); }],
    ["sacrifice", "Give something up for a big effect; optional and rare.", async () => { openSacrifice(); }],
    ["passed", "Tick what is no longer true and let it go.", async () => { S.scene.push({ id: "m", text: "thick mist", type: "hindering", scratched: false }); __smoke(); nsOpen("expire"); }],
    ["lore", "A library of rules and books to look things up in; nothing to do.", async () => { showTab("ref"); }],
    ["lore-search", "Search results; tap one to read about it.", async () => { showTab("ref"); $("refSearch").value = "might"; $("refSearch").dispatchEvent(new Event("input", { bubbles: true })); }],
    ["menu", "A list of everything else: Heroes, tools, help, backup, settings.", async () => { openMenu(); }],
    ["display", "Change text size, theme and how much the app shows.", async () => { openUISettings(); }],
    ["report", "Write what went wrong and save or copy a report; nothing is sent by itself.", async () => { openReport(); }],
    ["roster", "Switch to another Hero, or make a new one.", async () => { openRoster(); }],
    ["help", "Short help for the tab you are on.", async () => { showTab("track"); openHelp(); }],
  ].map(([id, truth, open, x]) => ({ id, truth, open, kind: "part", ...(x || {}) })),
] };
