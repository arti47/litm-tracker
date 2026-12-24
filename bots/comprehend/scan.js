/* node bots/comprehend/scan.js [--app now|<commit>] [--was] [--only id,id] [--pack dir]
   Opens every screen in scenes.js on a phone, runs the fixed checks, and saves a picture and the words for the AI beginners.
   --was: each owner-reported screen on the version it was reported on (the proof). */
const fs = require("fs"), path = require("path"), L = require("./lib"), C = require("./checks"), { base, scenes } = require("./scenes");
const arg = (n) => { const i = process.argv.indexOf("--" + n); return i < 0 ? null : process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : true; };
const src = (f) => "(" + f.toString() + ")()";
async function openScene(browser, url, sc) {
  const page = await L.phone(browser, url, { seen: sc.seen !== false, mode: sc.kind === "part" ? "beginner" : "full" });
  if (sc.raw) { await page.waitForTimeout(700); if (sc.then) { await page.evaluate(src(sc.then)); await page.waitForTimeout(500); } return page; }
  await page.evaluate(src(base)); await page.evaluate(`(${L.setDice})(${JSON.stringify(sc.dice || [])})`);
  await page.evaluate(src(sc.open)); await page.waitForTimeout(sc.wait || 500); if (sc.after) { await page.evaluate(src(sc.after)); await page.waitForTimeout(300); }
  await page.evaluate(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); }); await page.waitForTimeout(250);
  return page;
}
async function main() {
  const was = arg("was"), only = arg("only") && String(arg("only")).split(","), dir = path.resolve(arg("pack") || path.join(L.OUT, was ? "was" : "now")); fs.mkdirSync(dir, { recursive: true });
  const list = scenes.filter((s) => (!only || only.includes(s.id)) && (!was || s.was)), servers = {}, res = []; const browser = await L.launch(); const todo = list.slice();
  const one = async (sc) => { const v = was ? sc.was : arg("app") || "now", d = L.appDir(v); servers[d] = servers[d] || L.serve(d); const { url } = await servers[d]; let page;
    try { page = await openScene(browser, url, sc); const text = await page.evaluate(L.screenText); await page.screenshot({ path: path.join(dir, sc.id + ".png") });
      const r = await page.evaluate(C.inPage, { text, jargon: L.jargon }); let more = r.found;
      // your choice must survive a look at other ideas
      if (sc.id === "ideas-why") { const c = page.locator('[data-bot="do-card"]'); await c.nth(1).click(); const t = await page.inputValue("#do_line"); await page.locator("[data-dk]").first().click(); await page.waitForTimeout(150); if (!(await c.allInnerTexts()).some((x) => x.includes(t))) more.push({ id: "pick-lost", level: "guess", what: t }); }
      res.push({ id: sc.id, version: v, text, found: more, boxes: r.boxes, ask: sc.ask || "", truth: sc.truth, said: sc.found || "", errs: page.errs });
    } catch (e) { res.push({ id: sc.id, version: v, text: "", found: [], boxes: [], errs: ["could not open: " + e.message.split("\n")[0]] }); }
    if (page) await page.context().close(); };
  await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) await one(todo.shift()); }));
  res.sort((a, b) => list.findIndex((s) => s.id === a.id) - list.findIndex((s) => s.id === b.id));
  if (!was) { const N = {}; res.forEach((r) => r.boxes.forEach(([id, p]) => { (N[id] = N[id] || {})[p] = r; })); for (const id in N) if (Object.keys(N[id]).length > 1) Object.values(N[id])[1].found.push({ id: "name-changes", level: "guess", what: id + ": " + Object.keys(N[id]).join(" / ") }); }
  fs.writeFileSync(path.join(dir, "scan.json"), JSON.stringify(res, null, 1));
  for (const r of res) { console.log((r.errs.length ? "! " : r.found.some((f) => f.level === "guess") ? "✗ " : r.found.length ? "· " : "✓ ") + r.id + " (" + r.version + ")"); r.errs.forEach((e) => console.log("    ERROR " + e)); r.found.forEach((f) => console.log("    " + f.level + " · " + C.NAMES[f.id] + ": " + f.what)); }
  console.log("\n" + res.length + " screens · " + res.flatMap((r) => r.found).filter((f) => f.level === "guess").length + " unclear · " + res.flatMap((r) => r.found).filter((f) => f.level === "rough").length + " rough · pictures in " + path.relative(L.ROOT, dir));
  await browser.close(); for (const d in servers) (await servers[d]).server.close();
  process.exitCode = res.some((r) => r.errs.length) ? 1 : 0;
}
module.exports = { openScene };
if (require.main === module) main();
