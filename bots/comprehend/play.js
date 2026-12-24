/* The AI beginner's phone: node bots/comprehend/play.js <session> <command>
     open [--app now|<commit>] [--who careful|hurried] [--dir <folder>]   first launch of the app, a clean phone
     see                     picture + the words and numbered controls that are on the screen right now
     answer '<json>'         say what you understand BEFORE you touch anything (needed for every screen)
     tap <n> | type <n> "<text>" | pick <n> "<option>" | down | up
     after '<json>'          what really happened: {"as_expected":true|false,"what":"…"}
     nextday                 close the app and open it again tomorrow
     note "<text>" | end '<json>' */
const fs = require("fs"), path = require("path"), http = require("http"), cp = require("child_process"), L = require("./lib"), C = require("./checks");
const [ses, cmd, ...rest] = process.argv.slice(2), arg = (n, d) => { const i = rest.indexOf("--" + n); return i < 0 ? d : rest[i + 1]; };
if (!ses || !cmd) { console.log(fs.readFileSync(__filename, "utf8").split("*/")[0].slice(3)); process.exit(0); }
const DIR = path.resolve(arg("dir", process.env.PLAY_DIR || path.join(L.OUT, "play", ses))), PORT = path.join(DIR, "port");
const NEED = ["next", "button", "will_happen", "type", "avoid", "sure", "proof"], MORE = ["ignore", "where_am_i", "way_back", "finished"];
// a good mix, so every kind of result turns up: 4+3, 6+5, 2+1, 3+4, 5+5, 1+2 …
const TAPE = [4, 3, 6, 5, 2, 1, 3, 4, 5, 5, 1, 2, 4, 4, 6, 6, 3, 2, 5, 4, 2, 2, 6, 3, 1, 1, 5, 3];
async function daemon() {
  fs.mkdirSync(DIR, { recursive: true }); const log = [], save = () => fs.writeFileSync(path.join(DIR, "log.json"), JSON.stringify({ who: arg("who", "careful"), app: arg("app", "now"), log }, null, 1));
  const { server, url } = await L.serve(L.appDir(arg("app", "now"))); const browser = await L.launch(); let page, shot = 0, cur = null, answered = false, kinds = new Set(), pend = null, last = "";
  const boot = async (o) => { page = await L.phone(browser, url, o); await page.evaluate(`(${L.setDice})(${JSON.stringify(Array(8).fill(TAPE).flat().map((f) => [6, f]))})`); };
  await boot({ seen: false });
  const vis = () => page.evaluate(() => window.__ux.snapshot().controls.filter((c) => c.onScreen && (!c.covered || c.field) && c.y > -20 && c.y < innerHeight - 4).map((c) => ({ n: c.i, label: c.seen || c.label, field: c.field, off: c.disabled })));
  const see = async () => { await page.evaluate(() => window.__ux.settle(200, 2500)).catch(() => {}); const text = await page.evaluate(L.screenText), ctl = await vis(), sig = await page.evaluate(() => window.__ux.snapshot().signature); const png = path.join(DIR, String(++shot).padStart(3, "0") + ".png"); await page.screenshot({ path: png });
    const fixed = await page.evaluate(C.inPage, { text, jargon: L.jargon }).then((r) => r.found).catch(() => []); cur = { shot: path.basename(png), sig, text, fixed }; if (text !== last) answered = false; last = text; const fresh = !kinds.has(sig);
    log.push({ t: "see", ...cur }); return "PICTURE: " + png + "\n--- words on the screen ---\n" + text + "\n--- things you can touch ---\n" + ctl.map((c) => c.n + (c.field ? " [box] " : c.off ? " (greyed out) " : "  ") + c.label).join("\n") + (page.errs.length ? "\nERROR: " + page.errs.splice(0).join(" | ") : "") + "\n--- " + (answered ? "answered already" : "answer first: " + NEED.concat(fresh ? MORE : []).join(", ")); };
  const box = async (n) => page.evaluate((i) => window.__ux.tapAt(i), +n);
  const act = async (k, a) => {
    if (k === "see") return see();
    if (k === "answer") { if (!cur) return "see first"; let j; try { j = JSON.parse(a[0]); } catch (e) { return "not valid JSON: " + e.message; } const need = NEED.concat(kinds.has(cur.sig) ? [] : MORE), miss = need.filter((x) => j[x] === undefined); if (miss.length) return "missing: " + miss.join(", ");
      const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), pr = norm(j.proof), ok = pr.length > 5 && norm(cur.text).includes(pr); kinds.add(cur.sig); answered = true; log.push({ t: "answer", shot: cur.shot, sig: cur.sig, ...j, proof_on_screen: ok }); return ok ? "ok" : "ok (but your proof is NOT on the screen, so this counts as a guess)"; }
    if (k === "note") { log.push({ t: "note", shot: cur && cur.shot, text: a[0] }); return "ok"; }
    if (k === "after") { let j; try { j = JSON.parse(a[0]); } catch (e) { return "not valid JSON"; } log.push({ t: "after", shot: cur && cur.shot, ...j }); pend = null; return "ok"; }
    if (k === "end") { let j; try { j = JSON.parse(a[0]); } catch (e) { j = { text: a[0] }; } log.push({ t: "end", ...j }); save(); setTimeout(async () => { await browser.close(); server.close(); fs.rmSync(PORT, { force: true }); process.exit(0); }, 100); return "saved"; }
    if (k === "nextday") { const st = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage))); await page.context().close(); await boot({ storage: st }); log.push({ t: "nextday" }); return see(); }
    if (pend) return "first say what happened after your last tap: after '{\"as_expected\":true,\"what\":\"…\"}'";
    if (k === "down" || k === "up") { await page.evaluate((d) => { const t = [...document.querySelectorAll(".overlay.show .sheet, .wz-ov.show")].pop(), s = t && t.scrollHeight > t.clientHeight + 4 ? t : (t && [...t.querySelectorAll("*")].find((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY))) || document.scrollingElement; s.scrollBy(0, d * innerHeight * 0.55); }, k === "down" ? 1 : -1); await page.waitForTimeout(250); return see(); }
    if (!answered) return "answer first";
    if (k === "tap") { const b = await box(a[0]); if (!b) return "no such number"; await page.waitForTimeout(80); await page.touchscreen.tap(b.x, b.y); log.push({ t: "tap", shot: cur.shot, on: b.label }); pend = 1; await page.waitForTimeout(500); if (/roll/i.test(b.label)) await page.waitForTimeout(2200); if (page.asked) { log.push({ t: "asked", text: page.asked }); page.asked = null; } return see(); }
    if (k === "type") { const b = await box(a[0]); if (!b || !b.field) return "that is not a box"; await page.touchscreen.tap(b.x, b.y); await page.waitForTimeout(100); await page.evaluate((v) => { const f = document.activeElement; if (f && "value" in f) { f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); f.dispatchEvent(new Event("change", { bubbles: true })); f.blur(); } }, a[1]); log.push({ t: "type", shot: cur.shot, on: b.label, text: a[1] }); return see(); }
    if (k === "pick") { const b = await box(a[0]); if (!b) return "no such number"; const r = await page.evaluate(([x, y, v]) => { const s = document.elementFromPoint(x, y).closest("select"); if (!s) return "not a list"; const o = [...s.options].find((q) => q.textContent.toLowerCase().includes(v.toLowerCase())); if (!o) return "options: " + [...s.options].map((q) => q.textContent.trim()).join(" | "); s.value = o.value; s.dispatchEvent(new Event("change", { bubbles: true })); return ""; }, [b.x, b.y, a[1] || ""]); return r || see(); }
    return "unknown command";
  };
  const srv = http.createServer((q, r) => { let b = ""; q.on("data", (d) => { b += d; }).on("end", async () => { const { k, a } = JSON.parse(b); let o; try { o = await act(k, a); } catch (e) { o = "that didn't work: " + e.message.split("\n")[0]; } save(); r.end(o); }); });
  srv.listen(0, "127.0.0.1", () => { fs.writeFileSync(PORT, String(srv.address().port)); }); setTimeout(() => { save(); process.exit(0); }, 3 * 3600e3);
}
const send = () => new Promise((ok, no) => { const r = http.request({ host: "127.0.0.1", port: +fs.readFileSync(PORT, "utf8"), method: "POST" }, (x) => { let b = ""; x.on("data", (d) => { b += d; }).on("end", () => ok(b)); }); r.on("error", no); r.end(JSON.stringify({ k: cmd === "open" ? "see" : cmd, a: rest })); });
(async () => {
  if (cmd === "__daemon") return daemon();
  if (cmd === "open") { fs.mkdirSync(DIR, { recursive: true }); fs.rmSync(PORT, { force: true }); cp.spawn(process.execPath, [__filename, ses, "__daemon", ...rest, "--dir", DIR], { detached: true, stdio: ["ignore", "ignore", fs.openSync(path.join(DIR, "err.txt"), "w")] }).unref(); for (let i = 0; i < 80 && !fs.existsSync(PORT); i++) await new Promise((r) => setTimeout(r, 250)); }
  if (!fs.existsSync(PORT)) { console.log("no phone open for " + ses); process.exit(1); } console.log(await send());
})();
