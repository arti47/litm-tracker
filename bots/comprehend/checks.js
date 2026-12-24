/* Fixed comprehension checks: faults a program can see without understanding the words. Runs in the page on what is on screen.
   Returns [{ id, level: "guess"|"rough", what }]. The list of what each one means is in NAMES. */
const NAMES = {
  "blank-box": "A box asks for words, with no idea to tap nearby", "no-reminder": "A sheet asks for words but doesn't show what you already know",
  "bare-choice": "Buttons answer a question without saying when to pick them", "bare-idea": "An idea doesn't say why it is offered",
  "game-word": "A game word is not explained on this screen", "rulebook-talk": "Rulebook wording in the main text", "range-headline": "A result starts with a number range",
  "no-next": "Nothing says what to do next", "many-questions": "More than one question at once", "cut-off": "Words are cut off", "repeat": "The same sentence is shown twice",
  "long-sentence": "A sentence of more than 28 words", "dead-button": "A greyed-out button doesn't say why", "picture-only": "A button is only a picture", "many-buttons": "Many buttons of the same weight at once",
  "same-name": "Two buttons here have the same words", "no-way-out": "No visible way to close or go back", "risky": "A button that removes something doesn't say what happens",
  "name-changes": "The same box has different names on different screens", "pick-lost": "Your choice disappeared when you looked at other ideas" };
const inPage = ({ text, jargon }) => {
  const out = [], add = (id, what, level) => out.push({ id, level: level || "guess", what: String(what).replace(/\s+/g, " ").trim().slice(0, 160) });
  const tops = [...document.querySelectorAll(".overlay.show .sheet, .wz-ov.show")].filter((e) => e.getClientRects().length), top = tops[tops.length - 1], root = top || document.body;
  const seen = (e) => { if (!e.getClientRects().length || (e.checkVisibility && !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }))) return false; const r = e.getBoundingClientRect(); if (r.bottom < 8 || r.top > innerHeight - 8 || r.width < 4) return false; const h = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2))); return !h || e.contains(h) || h.contains(e); };
  const q = (s, r) => [...(r || root).querySelectorAll(s)].filter(seen), T = (e) => (e.innerText || "").replace(/\s+/g, " ").trim(), lab = (e) => (T(e) || e.getAttribute("aria-label") || e.value || "").trim();
  const chrome = (e) => e.closest("#nav,header,#hud,.hud");
  const btns = q("button,[role=button]").filter((b) => !chrome(b));
  // writing
  const ideas = /idea|help me|three more|choose what happens|tap (one|the)/i;
  for (const f of q("textarea,input[type=text],input:not([type])")) { if (chrome(f) || f.value || /search/i.test(f.id + f.placeholder) || /name|title/i.test((f.placeholder || "") + (f.getAttribute("aria-label") || ""))) continue;
    const box = f.closest(".card,.sheet,#composer,.nr-item") || f.parentElement; if (!ideas.test(T(box)) && !box.querySelector(".stk-card,[data-clue]")) add("blank-box", (f.closest("label") ? T(f.closest("label")) + " — " : "") + (f.placeholder || f.id)); }
  const known = typeof storyClues === "function" ? storyClues("").length : ((S && S.story && S.story.chapters) || []).flatMap((c) => c.scenes.flatMap((z) => z.entries)).filter((e) => e.kind === "turn" && (e.effects || []).length).length;
  if (top && known && top.id !== "x" && top.querySelector("textarea[data-bot$=line]") && !top.querySelector("[data-clue],[data-bot=clue-list]")) add("no-reminder", T(top.querySelector("h2,h3") || top).slice(0, 60));
  // choices
  for (const c of q(".nx-card").concat(top ? [top] : [])) { const h = c.querySelector(".nx-h,h2,h3"), B = [...c.querySelectorAll(".nx-btns button")]; if (h && /\?/.test(h.innerText) && B.length > 1 && B.filter((b) => !b.querySelector("small")).length > 1) add("bare-choice", T(h) + " → " + B.map(T).join(" / ")); }
  for (const c of q('.stk-card[data-bot="do-card"]')) if (!c.querySelector("small")) { add("bare-idea", T(c)); break; }
  if (q(".sp-tiles button").length > 5) add("bare-choice", "What to spend Power on → " + q(".sp-tiles button").map(T).join(" / "));
  // words
  const flat = text.replace(/\s+/g, " "), RB = /a success aimed at it|scratch ally tag|\(s\)|extra feat|main purpose|as-is|Origin[^.]{0,12}Adventure[^.]{0,12}Greatness/i; { const b = [...root.querySelectorAll("p:not(.nx-foot):not(.hint),.se-res,.sub,.big,.seg")].filter(seen).map(T).find((x) => RB.test(x)); if (b) add("rulebook-talk", b); }
  for (const j of jargon) { const w = j.word, re = new RegExp("\\b" + w + "s?\\b", w === w.toLowerCase() ? "i" : ""); if (!re.test(flat)) continue; const L = text.split("\n").filter((x) => re.test(x) && x.trim().length > w.length + 3 && !/^\d /.test(x)); if (!L.length) continue; const told = L.some((x) => new RegExp("\\b" + w + "s?\\b[^.]{0,30}(\\bis\\b|\\bare\\b|means|:|=|—|\\()", "i").test(x) && x.split(" ").length > 5) || q(".infodot").some((i) => re.test(T(i.parentElement))); if (!told) add("game-word", w + ": “" + L[0].slice(0, 90) + "”", "rough"); }
  const big = q("#outcomeBox .big,.se-big,.or-big")[0]; if (big && /^\W*(\d+\s*[–-]\s*\d+|\d+\s*[+−-])/.test(T(big))) add("range-headline", T(big));
  // next step
  if (!top && document.body.dataset.tab === "journal" && curScene().entries.length && !document.querySelector("#storyNext .nx-card")) add("no-next", "The story ends without a card saying whose turn it is");
  const Q = [...new Set(q("h2,h3,.nx-h,p>b,.fld>span").map(T).filter((x) => /\?$/.test(x)))]; if (Q.length > 2) add("many-questions", Q.join(" · "), "rough");
  // looks
  for (const e of q("button,h1,h2,h3,b,span,p,input,textarea")) { if (chrome(e) && !e.matches("input,textarea")) continue; const s = getComputedStyle(e), f = e.matches("input,textarea"), t = f ? e.value : T(e); if (!t) continue; if ((e.scrollWidth > e.clientWidth + 3 && (f || /ellipsis/.test(s.textOverflow))) || (e.scrollHeight > e.clientHeight + 6 && (f || s.webkitLineClamp > 0) )) { if (f || t.length > 6) add("cut-off", t, "rough"); } }
  const sent = flat.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.split(" ").length > 5), n = {}; sent.forEach((x) => { n[x] = (n[x] || 0) + 1; }); Object.keys(n).filter((x) => n[x] > 1).slice(0, 2).forEach((x) => add("repeat", x, "rough"));
  { const ps = q("p,li,small").filter((e) => !chrome(e)).map(T).flatMap((x) => x.split(/(?<=[.!?:])\s+/)).filter((x) => x.split(" ").length > 28); if (ps[0]) add("long-sentence", ps[0], "rough"); }
  // buttons
  btns.filter((b) => b.disabled && !b.title && !/locked|full|first|have|used|already/i.test(T(b.parentElement))).slice(0, 2).forEach((b) => add("dead-button", lab(b), "rough"));
  btns.filter((b) => (b.getAttribute("aria-label") || "").length > 2 && !/[A-Za-z0-9✕×?ⓘ]/.test(T(b)) && !b.matches(".pip,.box,.infodot,[data-bot$=box],[data-bot$=pip],.hi-star")).slice(0, 3).forEach((b) => add("picture-only", b.getAttribute("aria-label") || b.className, "rough"));
  const heavy = btns.filter((b) => b.matches(".btn:not(.ghost),.nx-btns button:not(.gh),.or-tile,.sp-tiles button")); if (heavy.length > 6) add("many-buttons", heavy.length + ": " + heavy.map(lab).slice(0, 7).join(" / "), "rough");
  const names = {}; btns.forEach((b) => { const l = T(b); if (l.length > 3 && !b.closest("li,.tag,.entry,.se,.status,.theme,.nr-item")) (names[l] = names[l] || []).push(b); }); Object.keys(names).filter((l) => names[l].length > 1 && new Set(names[l].map((b) => b.getAttribute("onclick") || b.id)).size > 1).forEach((l) => add("same-name", l, "rough"));
  if (top && !top.querySelector("button[aria-label=Close],[aria-label^=Close]") && ![...top.querySelectorAll("button")].some((b) => /✕|×|close|done|back|cancel|never mind|not now|not yet|finish|skip/i.test(lab(b)))) add("no-way-out", T(top).slice(0, 60));
  btns.filter((b) => /^\W*(delete|remove|reset|replace|leave it|end chapter)/i.test(T(b)) && T(b).split(" ").length < 4).slice(0, 2).forEach((b) => add("risky", T(b), "rough"));
  return { found: out, boxes: q("textarea[id],input[id]").filter((f) => f.placeholder && !f.dataset.kind).map((f) => [f.id, f.placeholder]) };
};
module.exports = { NAMES, inPage };
