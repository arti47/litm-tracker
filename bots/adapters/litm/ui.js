/* UI checks (npx play-bots ui): every main screen, opened through the screen as a person would,
   in light and dark on a phone and a desktop, plus odd screens (320 px, on its side, tablet, 200%
   text) and 40% longer text. Pictures are approved by a person (npx play-bots ui --approve).      */
const RB = require("./rulebook");
const click = (u, css) => u.page.click(css);
const tab = (u, t) => u.tap("tab", { where: { tab: t } });
const settle = (u, ms = 450) => u.wait(ms);

module.exports = {
  mode: "solo",
  format: "jpeg",          // parchment noise + mist gradients: textured backgrounds
  // Once: Gerrin the Deerstalker from the Welcome gallery, solo on, with stakes, a scene tag and a status.
  async setup(u) {
    await RB.setup(u);
    await tab(u, "track");
    await u.type("sb-stakes", "Reach the ford before nightfall");
    await u.tap("status-add");
    await u.type("status-name", "tired");
    await u.tap("status-box", { where: { t: "2" } });
    await tab(u, "journal");
  },
  // Things that change on their own: the toast, the save indicator.
  mask: ["#toast", ".save-dot"],
  screens: [
    { name: "First run · Welcome", storage: false, open: (u) => settle(u, 800) },
    { name: "First run · Hero preview", storage: false, async open(u) { await settle(u, 600); await u.tap("wc-hero", { where: { name: "Gerrin The Deerstalker" } }); await settle(u); } },
    { name: "First run · Build my own", storage: false, async open(u) { await settle(u, 600); await click(u, ".wc-own"); await settle(u, 600); } },
    { name: "Story", open: (u) => tab(u, "journal").then(() => settle(u)) },
    { name: "Story · Oracle answer", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "Is the bridge still standing?"); await u.dice([[6, 4], [6, 6]]); await u.tap("cmp-ask"); await settle(u); } },
    { name: "Scene", open: (u) => tab(u, "track").then(() => settle(u)) },
    { name: "Hero", open: (u) => tab(u, "hero").then(() => settle(u)) },
    { name: "Hero · Edit sheet", async open(u) { await tab(u, "hero"); await click(u, ".hi-edit"); await settle(u); } },
    { name: "Act · 1 Tags", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "sneak past the boar"); await u.tap("cmp-act"); await settle(u); } },
    { name: "Act · 2 Might", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "sneak past the boar"); await u.tap("cmp-act"); await u.tap("act-step", { where: { step: "2" } }); await settle(u); } },
    { name: "Act · 3 Roll (before)", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "sneak past the boar"); await u.tap("cmp-act"); await u.tap("roll-tag", { where: { label: "Stealthy step" } }); await u.tap("act-step", { where: { step: "3" } }); await settle(u); } },
    { name: "Act · result 10+", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "sneak past the boar"); await u.tap("cmp-act"); await u.tap("roll-tag", { where: { label: "Stealthy step" } }); await u.tap("act-step", { where: { step: "3" } }); await u.dice([[6, 4], [6, 6]]); await u.tap("roll-go"); await u.waitFor("roll-result", null, 4000); await settle(u, 2400); } },
    { name: "Act · result 7–9", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "leap the gorge"); await u.tap("cmp-act"); await u.tap("act-step", { where: { step: "3" } }); await u.dice([[6, 3], [6, 5]]); await u.tap("roll-go"); await u.waitFor("roll-result", null, 4000); await settle(u, 2400); } },
    { name: "Act · choose it myself", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "leap the gorge"); await u.tap("cmp-act"); await u.tap("act-step", { where: { step: "3" } }); await u.dice([[6, 3], [6, 5]]); await u.tap("roll-go"); await u.waitFor("roll-result", null, 4000); await settle(u, 2400); await u.tap("spend-own-open"); await settle(u); } },
    { name: "Story · after a 7–9", async open(u) { await tab(u, "journal"); await u.type("cmp-text", "leap the gorge"); await u.tap("cmp-act"); await u.tap("act-step", { where: { step: "3" } }); await u.dice([[6, 3], [6, 5]]); await u.tap("roll-go"); await u.waitFor("roll-result", null, 4000); await settle(u, 2400); await u.tap("spend-done"); await settle(u); } },
    { name: "Camp", async open(u) { await tab(u, "journal"); await u.tap("story-end-chapter"); await settle(u); } },
    { name: "Journey", async open(u) { await tab(u, "track"); await u.tap("open-journey"); await settle(u); } },
    { name: "Lore", open: (u) => tab(u, "ref").then(() => settle(u)) },
    { name: "Lore · Quick rules", open: (u) => tab(u, "ref").then(() => u.page.locator("[data-bot=lore-rules]").click()).then(() => settle(u)) },
    { name: "Lore · book", open: (u) => tab(u, "ref").then(() => u.page.locator("[data-bot=lore-book]", { hasText: "Hearts of Ravensdale" }).click()).then(() => settle(u)) },
    { name: "Lore · chapter", async open(u) { await tab(u, "ref"); await u.page.locator("[data-bot=lore-book]", { hasText: "Hearts of Ravensdale" }).click(); await u.page.waitForTimeout(500); await u.page.locator("[data-bot=lore-chapter]").first().click(); await settle(u); } },
    { name: "Lore · search", async open(u) { await tab(u, "ref"); await u.page.fill("#refSearch", "bog"); await settle(u); } },
    { name: "Lore · Action Grimoire", async open(u) { await tab(u, "ref"); await u.page.locator("#panel-ref button[onclick='openAG()'] >> visible=true").first().click(); await settle(u); } },
    { name: "Oracle", open: (u) => tab(u, "oracle").then(() => settle(u)) },
    { name: "Oracle · More tools", async open(u) { await tab(u, "oracle"); await click(u, ".or-more > summary"); await settle(u); } },
    { name: "Menu", async open(u) { await click(u, "header .hdr-btn[aria-label=Menu]"); await settle(u); } },
    { name: "Display settings", async open(u) { await click(u, "header .hdr-btn[aria-label=Menu]"); await settle(u, 300); await click(u, "#menuOverlay button[onclick='openUISettings()']"); await settle(u); } },
    { name: "Heroes (roster)", async open(u) { await click(u, "#hdrTitle"); await settle(u); } },
  ],
  accept: [
    // The Welcome gallery is its own scroll box: cards below its edge are clipped, not lying on the buttons under it.
    // The hero preview is a fixed panel over the gallery on purpose (a second tap can't land on a different hero).
    { kind: "overlap", screen: "First run · (Welcome|Hero preview)", why: "gallery scrolls inside its own box; the preview panel is fixed over it by design" },
    // On phones (portrait) Roll and Back to the story sit fixed above the tab bar, in thumb reach — outside their card on purpose.
    { kind: "poke", screen: "^Act · ", why: "Roll / Back to the story are fixed above the tab bar on portrait phones by design (thumb reach)" },
  ],
};
