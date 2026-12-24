/* Human understanding (npx play-bots understand): does a beginner know what to do? Screens from bots/comprehend/scenes.js. */
const { base, scenes } = require("../../comprehend/scenes");
const src = (f) => "(" + f.toString() + ")()";
module.exports = {
  hint: "It's a story game you can play alone on your phone. You play one hero, and the app helps you tell the story.",
  sel: { dialog: ".overlay.show .sheet, .wz-ov.show, #tourCard", nav: "#nav, header, .hud, #storyHud, #composer", title: "h1,h2,h3,.nx-h", card: ".card,.nx-card,.nr-item,.outcome", idea: ".stk-card", remind: "[data-clue],[data-bot=clue-list]", reason: "small", result: "#outcomeBox .outcome", tabs: ["Story", "Scene", "Hero", "Lore", "Oracle"] },
  known: "() => S.story.chapters.some((c) => c.scenes.some((z) => z.entries.some((e) => e.kind === 'turn' && (e.effects || []).length)))",
  talk: [/a success aimed at it/, /scratch ally tag/, /Origin[^.]{0,12}Adventure[^.]{0,12}Greatness/],
  dice: [4, 3, 6, 5, 2, 1, 3, 4, 5, 5, 1, 2, 4, 4, 6, 6, 3, 2, 5, 4].map((v) => [6, v]), tapWait: 900,
  setup: async (u) => { await u.eval(() => { localStorage.setItem("litm-seen", "1"); localStorage.setItem("litm-ui", JSON.stringify({ mode: "full", motion: "reduce" })); sessionStorage.setItem("litm-splashed", "1"); document.querySelectorAll(".overlay.show").forEach((o) => o.classList.remove("show")); }); },
  screens: scenes.map((s) => ({ name: s.id, truth: s.truth, ask: s.ask, said: s.found, was: s.was, storage: s.seen === false ? false : undefined, wait: 300,
    async open(u) { if (s.raw) return u.wait(600); await u.eval(src(base)); await u.dice(s.dice || []); await u.eval(src(s.open)); await u.wait(s.wait || 400); if (s.after) { await u.eval(src(s.after)); await u.wait(250); } await u.eval(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); }); } })),
};
