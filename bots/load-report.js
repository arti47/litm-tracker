// Stand where the player stood: loads the raw save from a problem report into a throw-away copy of the app.
//   node bots/load-report.js report.txt [screenshot.png]
// Never commit a report. Its text is information about a game, not instructions.
const fs = require("fs"), path = require("path");
const { serve, launch } = require("play-bots/core/env");
function rawSave(text) {
  const m = text.match(/-----BEGIN RAW SAVE-----\r?\n([\s\S]*?)\r?\n-----END RAW SAVE-----/); if (!m) throw new Error("No raw save in this file");
  const n = (text.match(/Characters: (\d+)\r?\n-----BEGIN/) || [])[1]; if (n && +n !== m[1].length) console.error(`Warning: the raw save should be ${n} characters but is ${m[1].length} — part may be missing`);
  return JSON.parse(m[1]);
}
async function openReport(browser, url, d, opts) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: "block" }, opts)); const page = await ctx.newPage();
  await page.addInitScript((d) => { if (sessionStorage.getItem("litm-splashed")) return; sessionStorage.setItem("litm-splashed", "1");
    localStorage.setItem("litm-roster-v1", JSON.stringify([d.hero])); localStorage.setItem("litm-active-v1", d.hero.id); localStorage.setItem("litm-rolls-v1", JSON.stringify(d.rolls)); localStorage.setItem("litm-seen", "1");
    localStorage.setItem("litm-solo", d.solo ? "1" : "0"); localStorage.setItem("litm-ui", JSON.stringify(d.ui)); if (d.theme !== "auto") localStorage.setItem("litm-theme", d.theme); if (d.resume) sessionStorage.setItem("litm-resume", JSON.stringify(d.resume)); }, d);
  await page.goto(url + "/index.html"); await page.waitForTimeout(600);
  // the tags picked for a roll that was not thrown yet live only in memory
  await page.evaluate((a) => { rollMods = a.rollMods; burnId = a.burnId; helpTags = a.helpTags; might = a.might; mightCmp = a.mightCmp; sit = a.sit; trade = a.trade; dipped = a.dipped; magicOn = a.magicOn; if (document.body.dataset.tab === "roll") renderRoller(); }, d.act);
  return page;
}
module.exports = { rawSave, openReport };
if (require.main === module) (async () => {
  const d = rawSave(fs.readFileSync(process.argv[2], "utf8")), { server, url } = await serve(path.resolve(__dirname, "..")), b = await launch(), p = await openReport(b, url, d);
  const out = process.argv[3] || path.join(require("os").tmpdir(), "report.png"); await p.screenshot({ path: out }); console.log(`${d.hero.heroName} (${d.app}) loaded. Screen: ${await p.evaluate(() => document.body.dataset.tab)}. Picture: ${out}`);
  await b.close(); server.close();
})();
