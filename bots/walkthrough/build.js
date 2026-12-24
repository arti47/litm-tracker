/* Builds the walkthrough web page from bots/walkthrough/out/walkthrough.json (+ out/shots/*.jpg).
   Output: bots/walkthrough/out/index.html — published as a claude.ai Artifact with shots/ as its files. */
const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "out");
const data = JSON.parse(fs.readFileSync(path.join(OUT, "walkthrough.json"), "utf8"));
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const parts = [...new Set(data.steps.map((s) => s.part))];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Rules index: every distinct rule the referee checked, with the steps where it held.
const rules = new Map();
for (const s of data.steps) for (const c of s.checks) {
  if (/^(shown|step ran)$/.test(c.rule)) continue;
  const r = rules.get(c.rule) || { rule: c.rule, ok: 0, bad: 0, steps: [] };
  c.ok ? r.ok++ : r.bad++; if (!r.steps.includes(s.n)) r.steps.push(s.n); rules.set(c.rule, r);
}
const S = data.summary;
const passed = S.checks - S.failed;

const stepHTML = (s) => `
  <article class="step" id="step-${s.n}">
    <figure class="shot"><button class="zoom" data-src="${esc(s.shot)}" aria-label="Enlarge screenshot of step ${s.n}"><img src="${esc(s.shot)}" alt="Step ${s.n}: ${esc(s.title)}" loading="lazy" width="390" height="844"></button></figure>
    <div class="body">
      <div class="meta"><span class="num">Step ${s.n}</span>${s.staged ? `<span class="badge staged" title="The bot fixed these dice so this rule case appears">🎲 ${esc(s.staged)}</span>` : ""}</div>
      <h3>${esc(s.title)}</h3>
      <div class="lbl">What you do</div><p>${esc(s.do)}</p>
      ${s.why ? `<div class="lbl">Why — the rule</div><p>${esc(s.why)}</p>` : ""}
      ${s.ref ? `<p class="ref">${esc(s.ref)}</p>` : ""}
      ${s.roll ? `<p class="roll"><span class="die">${s.roll.d1}</span><span class="die">${s.roll.d2}</span> ${s.roll.power >= 0 ? "+" : "−"} ${Math.abs(s.roll.power)} Power = <b>${s.roll.total}</b> → ${s.roll.reaction ? "reaction · " : ""}${{ win: s.roll.reaction ? "10+ (or double six)" : "Success", mixed: "7–9", lose: "6− / Consequences" }[s.roll.tier]}${s.roll.spend ? ` · ${s.roll.spend} Power to spend` : ""}</p>` : ""}
      ${s.story ? `<blockquote>${esc(s.story)}</blockquote>` : ""}
      ${s.checks.length ? `<ul class="checks">${s.checks.map((c) => `<li class="${c.ok ? "pass" : "fail"}"><span aria-hidden="true">${c.ok ? "✓" : "✗"}</span> ${esc(c.rule)}${c.detail ? ` <small>${esc(c.detail)}</small>` : ""}</li>`).join("")}</ul>` : ""}
    </div>
  </article>`;

const html = `<title>Gerrin's Walkthrough</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap">
<style>
/* Layout: a field guide — sticky part rail on wide screens, each step a phone screenshot beside its notes. */
:root{
  --bg:#eef2ef; --surface:#ffffff; --ink:#1d2a27; --soft:#56655f; --line:#d3ddd8;
  --teal:#2e5d52; --teal-2:#3f7a6b; --amber:#c8741c; --pass:#2e7d4f; --fail:#b3261e; --mist:#dfe8e4;
  --display:"Cinzel",Georgia,serif; --body:"Source Sans 3",system-ui,-apple-system,"Segoe UI",sans-serif;
}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#121a18;--surface:#1a2522;--ink:#e6eeea;--soft:#9fb2aa;--line:#2c3b37;--teal:#7cc3ae;--teal-2:#5fa893;--amber:#e9a253;--pass:#6fcf97;--fail:#f2867c;--mist:#20302c;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#121a18;--surface:#1a2522;--ink:#e6eeea;--soft:#9fb2aa;--line:#2c3b37;--teal:#7cc3ae;--teal-2:#5fa893;--amber:#e9a253;--pass:#6fcf97;--fail:#f2867c;--mist:#20302c;color-scheme:dark}
*{box-sizing:border-box}
body{background:var(--bg);color:var(--ink);font:400 17px/1.55 var(--body);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
a{color:var(--teal)} a:focus-visible,button:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
.wrap{max-width:1120px;margin:0 auto;padding-block:28px 64px}
header.hero{padding-block:8px 20px;border-bottom:1px solid var(--line);margin-bottom:22px}
.eyebrow{font:700 12px/1 var(--body);letter-spacing:.14em;text-transform:uppercase;color:var(--amber)}
h1{font:700 clamp(30px,5vw,46px)/1.1 var(--display);color:var(--teal);margin:10px 0 10px;text-wrap:balance}
.lede{max-width:65ch;color:var(--soft);margin:0}
.stats{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:18px;font-variant-numeric:tabular-nums}
.stats div{display:flex;flex-direction:column}
.stats b{font:700 26px/1.1 var(--display);color:var(--ink)} .stats span{font-size:13px;color:var(--soft)}
.grid{display:grid;grid-template-columns:220px minmax(0,1fr);gap:32px}
nav.rail{position:sticky;top:calc(env(safe-area-inset-top,0px) + 16px);align-self:start;font-size:15px}
nav.rail ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
nav.rail a{text-decoration:none;color:var(--soft);display:block;padding:6px 10px;border-left:2px solid var(--line)}
nav.rail a:hover{color:var(--teal);border-color:var(--teal)}
.note{background:var(--mist);border-radius:10px;padding:12px 14px;font-size:15px;color:var(--soft);margin:0 0 26px;max-width:72ch}
section.part{margin-bottom:40px}
h2{font:700 24px/1.2 var(--display);color:var(--teal);margin:0 0 16px;padding-top:10px;text-wrap:balance}
.step{display:grid;grid-template-columns:200px minmax(0,1fr);gap:22px;padding:18px 0;border-top:1px solid var(--line)}
.shot{margin:0}
.zoom{all:unset;cursor:zoom-in;display:block;border-radius:22px;overflow:hidden;border:6px solid #1b2422;box-shadow:0 6px 20px -8px rgba(0,0,0,.45);background:#000}
.zoom img{display:block;width:100%;height:auto;aspect-ratio:390/844}
.body{min-width:0;max-width:68ch}
.meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.num{font:700 12px/1 var(--body);letter-spacing:.12em;text-transform:uppercase;color:var(--soft)}
.badge{font-size:12px;font-weight:600;padding:3px 9px;border-radius:999px}
.badge.staged{background:color-mix(in srgb,var(--amber) 18%,transparent);color:var(--amber)}
h3{font:700 21px/1.25 var(--display);margin:6px 0 10px;color:var(--ink);text-wrap:balance}
.lbl{font:700 12px/1 var(--body);letter-spacing:.1em;text-transform:uppercase;color:var(--teal-2);margin:12px 0 4px}
.body p{margin:0 0 6px}
.roll{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-variant-numeric:tabular-nums;font-size:15px;margin:8px 0;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.die{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:6px;background:var(--ink);color:var(--bg);font-weight:700}
.ref{font-size:14px;color:var(--soft);font-style:italic}
blockquote{margin:12px 0;padding:8px 14px;border-left:3px solid var(--amber);font-style:italic;color:var(--ink);background:color-mix(in srgb,var(--amber) 7%,transparent);border-radius:0 8px 8px 0}
.checks{list-style:none;padding:0;margin:12px 0 0;display:flex;flex-direction:column;gap:4px;font-size:14px}
.checks li{display:flex;gap:6px;align-items:baseline}
.checks .pass span{color:var(--pass);font-weight:700} .checks .fail span{color:var(--fail);font-weight:700} .checks .fail{color:var(--fail)}
.checks small{color:var(--soft)}
table{border-collapse:collapse;width:100%;font-size:15px}
.tbl{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
th,td{text-align:left;padding:8px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--soft)}
td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
.ok{color:var(--pass);font-weight:700} .no{color:var(--fail);font-weight:700}
dialog{border:none;padding:0;background:transparent;max-width:min(92vw,480px)}
dialog::backdrop{background:rgba(10,16,14,.8)}
dialog img{width:100%;height:auto;border-radius:18px;display:block}
dialog button{position:absolute;top:8px;right:8px;background:var(--surface);color:var(--ink);border:none;border-radius:999px;width:36px;height:36px;font-size:18px;cursor:pointer}
footer{color:var(--soft);font-size:14px;border-top:1px solid var(--line);padding-top:16px;margin-top:24px}
@media (max-width:860px){.grid{grid-template-columns:minmax(0,1fr)} nav.rail{position:static} nav.rail ol{flex-direction:row;flex-wrap:wrap} nav.rail a{border-left:none;border-bottom:2px solid var(--line);padding:4px 8px}}
@media (max-width:560px){.step{grid-template-columns:minmax(0,1fr)} .shot{max-width:240px}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style>
<div class="wrap">
  <header class="hero">
    <div class="eyebrow">Legend in the Mist · Hero Tracker</div>
    <h1>A full solo game with Gerrin the Deerstalker</h1>
    <p class="lede">A bot plays one complete solo story in the app — from building a Hero to a Moment of Fulfillment, a night at camp, a second chapter of Threats, Fronts and magic, and a long sojourn — using every function and every rule at least once. Each step shows what to tap, the rule behind it with its Core Book page, and what the rules referee checked.</p>
    <div class="stats">
      <div><b>${S.steps}</b><span>steps</span></div>
      <div><b>${parts.length}</b><span>parts</span></div>
      <div><b>${rules.size}</b><span>rules &amp; results checked</span></div>
      <div><b>${passed}/${S.checks}</b><span>checks passed</span></div>
    </div>
  </header>
  <div class="grid">
    <nav class="rail" aria-label="Parts"><ol>
      ${parts.map((p) => `<li><a href="#${slug(p)}">${esc(p)}</a></li>`).join("")}
      <li><a href="#rules">Rules checked</a></li>
    </ol></nav>
    <main>
      <p class="note"><b>How to read this.</b> Each screenshot is the app on a phone right after the step; the tapped control is outlined in amber. Steps marked <b>🎲 staged</b> had their dice fixed by the bot so that a particular rule (a double six, a 7–9 reaction…) shows up once — everywhere else the dice are real. Page numbers refer to the Legend in the Mist Core Rulebook.</p>
      ${parts.map((p) => `<section class="part" id="${slug(p)}"><h2>${esc(p)}</h2>${data.steps.filter((s) => s.part === p).map(stepHTML).join("")}</section>`).join("")}
      <section class="part" id="rules"><h2>Rules checked</h2>
        <p class="note">The rules referee is written from the rulebook, not from the app’s code: after each step it works the result out again from what the screen shows and compares.</p>
        <div class="tbl"><table><thead><tr><th>Rule</th><th>Result</th><th>Steps</th></tr></thead><tbody>
        ${[...rules.values()].map((r) => `<tr><td>${esc(r.rule)}</td><td class="n">${r.bad ? `<span class="no">✗ ${r.bad} failed</span>` : `<span class="ok">✓ ${r.ok}</span>`}</td><td class="n">${r.steps.map((n) => `<a href="#step-${n}">${n}</a>`).join(", ")}</td></tr>`).join("")}
        </tbody></table></div>
      </section>
      <footer>Generated ${esc(new Date(S.generated).toUTCString())} by <code>npm run walkthrough</code> (bots/walkthrough). ${S.jsErrors.length ? `${S.jsErrors.length} page errors recorded.` : "No page errors."} Unofficial fan tool; Legend in the Mist © Son of Oak Game Studio.</footer>
    </main>
  </div>
</div>
<dialog id="lb"><button type="button" aria-label="Close">✕</button><img alt=""></dialog>
<script>
const lb=document.getElementById('lb');
document.querySelectorAll('.zoom').forEach(b=>b.addEventListener('click',()=>{lb.querySelector('img').src=b.dataset.src;lb.querySelector('img').alt=b.querySelector('img').alt;lb.showModal();}));
lb.addEventListener('click',e=>{if(e.target===lb||e.target.tagName==='BUTTON')lb.close();});
</script>
`;
fs.writeFileSync(path.join(OUT, "index.html"), html);
console.log(`built ${path.join(OUT, "index.html")} — ${data.steps.length} steps, ${rules.size} rules`);
