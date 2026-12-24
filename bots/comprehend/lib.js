/* Shared by the comprehension bot: which copy of the app to test, a phone, a picture of the screen, the words on it. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { serve, launch } = require("play-bots/core/env");
const observe = require("play-bots/core/ux/observe");
const ux = require("../adapters/litm/ux"), { setDice } = require("../adapters/litm/rulebook");
const ROOT = path.join(__dirname, "../.."), OUT = path.join(__dirname, "../reports/comprehend");
// "now" = the working copy; anything else is a commit, tag or branch, unpacked once
function appDir(v) {
  if (!v || v === "now") return ROOT;
  const d = path.join(ROOT, "bots/.drive/app-" + v.replace(/\W/g, "_"));
  if (!fs.existsSync(path.join(d, "index.html"))) { fs.mkdirSync(d, { recursive: true });
    for (const f of ["index.html", "manifest.json", "icon.svg"]) fs.writeFileSync(path.join(d, f), cp.execFileSync("git", ["show", v + ":" + f], { cwd: ROOT, maxBuffer: 64 << 20 })); }
  return d;
}
const cfg = { nav: ux.nav, help: ux.help, explained: ux.explained, result: ux.result, dialog: ".overlay.show .sheet, .wz-ov.show, #tourCard", screen: ux.screen, route: ux.route };
// a phone; seen=false → the very first launch
async function phone(browser, url, { seen = true, mode = "beginner", storage, session, w = 390, h = 844 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  await ctx.addInitScript(([seen, mode, storage, session]) => {
    if (sessionStorage.getItem("__cb")) return; sessionStorage.setItem("__cb", "1"); sessionStorage.setItem("litm-splashed", "1");
    for (const k in storage || {}) localStorage.setItem(k, storage[k]); for (const k in session || {}) sessionStorage.setItem(k, session[k]);
    if (!storage) { if (seen) { localStorage.setItem("litm-seen", "1"); localStorage.setItem("litm-ui", JSON.stringify({ mode, motion: "reduce" })); } localStorage.setItem("litm-theme", "light"); }
  }, [seen, mode, storage || null, session || null]);
  await ctx.addInitScript(observe);
  const page = await ctx.newPage(); page.errs = [];
  page.on("pageerror", (e) => page.errs.push(e.message)); page.on("dialog", (d) => { page.asked = d.message(); d.accept(); });
  await page.goto(url + "/index.html"); await page.waitForFunction(() => typeof LITM_DATA !== "undefined" && window.__ux); await page.waitForTimeout(500);
  await page.evaluate((c) => { window.__ux.cfg = c; }, cfg);
  return page;
}
// what is really in front of the player: words inside the phone's window, top sheet only, not covered
const screenText = () => {
  const tops = [...document.querySelectorAll(".overlay.show .sheet, .wz-ov.show, #tourCard")].filter((e) => e.getClientRects().length), top = tops[tops.length - 1];
  const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, last = null;
  while ((n = w.nextNode())) { const t = n.nodeValue.replace(/\s+/g, " ").trim(), e = n.parentElement; if (!t || !e || /^(SCRIPT|STYLE|SYMBOL|OPTION)$/.test(e.tagName)) continue;
    if (top && !top.contains(e)) continue; if (e.checkVisibility && !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; if (e.classList.contains("sr-only")) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (!b.width || b.bottom < 4 || b.top > innerHeight - 4 || b.right < 0 || b.left > innerWidth) continue;
    const h = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), Math.min(innerHeight - 2, Math.max(1, (Math.max(b.top, 0) + Math.min(b.bottom, innerHeight)) / 2))); if (h && !e.contains(h) && !h.contains(e)) continue;
    const blk = e.closest("p,div,button,li,h1,h2,h3,h4,label,small,summary,td,section,header"); if (blk === last) out[out.length - 1] += " " + t; else out.push(t); last = blk; }
  document.querySelectorAll("input,textarea,select").forEach((f) => { if ((top && !top.contains(f)) || !f.getClientRects().length || f.type === "checkbox" || f.type === "file") return; const b = f.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return; out.push("[box: " + (f.tagName === "SELECT" ? (f.selectedOptions[0] || {}).textContent : f.value || "empty, grey words: “" + (f.placeholder || "") + "”") + "]"); });
  return out.join("\n");
};
module.exports = { ROOT, OUT, appDir, serve, launch, phone, screenText, setDice, cfg, jargon: ux.jargon };
