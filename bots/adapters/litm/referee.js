/* litm referee — Legend in the Mist rules, worked out again from what the screen shows.
   Written from the Core Rulebook (and the Oracle supplement for the Yes/No question), never from
   the app's code. Each check returns findings: [{ type: "rules", message, detail }].

   Core Rulebook, as refereed here:
   - Power = +1 per helpful tag invoked (+3 instead for the one burned tag), −1 per hindering tag
     (a weakness tag is always hindering); statuses: only the single highest helpful tier and the
     single highest hindering tier count (+help −hinder); plus Might (−6/−3/0/+3/+6), plus any other
     situational modifiers and tags other Heroes invoke.
   - Roll 2d6 + Power: 10+ Success · 7–9 Success & Consequences · 6− Consequences.
     Double sixes = Success regardless; double ones = Consequences regardless (unless Beyond Luck).
   - Action success: spend Power on Effects; Rule of Minimum One (always at least 1).
   - Reaction (p.162): 10+ spend Power+1 on any Effect (minimum 2) · 7–9 spend Power only to lessen
     (minimum 1) · 6− take the Consequences as-is. Lessen costs: block a new story tag 2, keep a tag 2,
     avoid an incoming status / keep an existing one 1 per tier.
   - A burned tag is scratched after the roll; single-use tags (Fellowship power tags, relationship
     tags) are scratched once invoked as helpful.
   - Statuses: giving tier t marks box t; if it is already marked, the mark moves right to the next
     free box. Reducing by n moves every mark n boxes left; all marks pushed below 1 → the status is
     removed (p.168). Tier = the highest marked box.
   - Effect costs: status = its tier; reduce = amount; backpack story tag = 2 (1 if single-use with
     1 Power left); recover a scratched tag = 2; a detail or extra feat = 1.
   - Camping (p.180): each Hero takes 2 activities; a 3rd may be chosen at the expense of Consequences.
     Rest restores power tags that naturally recover; the Narrator expires statuses (some persist or
     partly recover). Camp Action without rolling: with 1+ Power, spend half rounded up.
   Oracle supplement (Question · Yes/No): 2d6 + Power — double ones Extreme No and double sixes Extreme
     Yes regardless of Power; otherwise 6− No, 7–9 Yes-but/No-but, 10+ Yes (bands 0–4).                                                 */
const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));
const rules = (message, detail) => ({ type: "rules", message, detail: detail || "" });

// Expected Power from the tags on screen and the dial readings.
function expectedPower(chips, r) {
  let p = 0, hiHelp = 0, hiHind = 0;
  for (const c of chips) {
    if (!c.sel) continue;
    if (c.kind === "status") { const t = num(c.tier) || 0; if (c.sel === "help") hiHelp = Math.max(hiHelp, t); else hiHind = Math.max(hiHind, t); }
    else if (c.sel === "help") p += c.burn ? 3 : 1;
    else p -= 1;
  }
  // Might never changes a reaction's Power (p.175)
  return p + hiHelp - hiHind + (r.mode === "reaction" ? 0 : num(r.might) || 0) + (num(r.sit) || 0) + (num(r.help) || 0) + (num(r.ag) || 0);
}
function power(chips, r) {
  if (!r) return [];
  const want = expectedPower(chips, r), got = num(r.power);
  const sel = chips.filter((c) => c.sel).map((c) => `${c.sel}${c.burn ? "🔥" : ""}:${c.label}${c.kind === "status" ? "-" + c.tier : ""}`).join(", ");
  return got !== want ? [rules(`Power shows ${got}, the rules give ${want}`, `invoked: ${sel || "none"} · Might ${r.might} · situational ${r.sit} · help ${r.help}`)] : [];
}
// Only one tag can be burned for a roll.
function oneBurn(chips) {
  const n = chips.filter((c) => c.burn).length;
  return n > 1 ? [rules(`${n} tags are burning for one roll — only one tag may be burned`)] : [];
}

function outcome(r) {
  if (!r) return [];
  const out = [];
  const d1 = num(r.d1), d2 = num(r.d2), pw = num(r.power), total = num(r.total);
  for (const d of [d1, d2]) if (!(d >= 1 && d <= 6)) out.push(rules(`A d6 showed ${d}`));
  if (d1 + d2 + pw !== total) out.push(rules(`Total shows ${total}, but ${d1} + ${d2} + ${pw} Power = ${d1 + d2 + pw}`));
  const sum = d1 + d2 + pw;
  let tier = sum >= 10 ? "win" : sum >= 7 ? "mixed" : "lose";
  if (d1 === 6 && d2 === 6) tier = "win";
  else if (d1 === 1 && d2 === 1 && !r.beyondluck) tier = "lose";
  if (r.tier !== tier) out.push(rules(`Rolled ${d1}+${d2} with Power ${pw}: the app says ${r.tier}, the rules say ${tier}`));
  const reaction = !!r.reaction;
  const spend = reaction ? (tier === "win" ? Math.max(2, pw + 1) : tier === "mixed" ? Math.max(1, pw) : 0)
                         : (tier === "lose" ? 0 : Math.max(1, pw - 2 * (num(r.trade) || 0)));   // Trade Power (p.158)
  if (num(r.spend) !== spend) out.push(rules(`${reaction ? "Reaction" : "Action"} ${tier} with Power ${pw}: the app offers ${r.spend} Power to spend, the rules give ${spend}`));
  return out;
}

// Status stacking: give tier t → mark box t, or the next free box to its right.
function giveBoxes(boxes, t) {
  const b = (boxes || "000000").split("").map(Number);
  let i = t - 1; while (i < 6 && b[i]) i++;
  if (i < 6) b[i] = 1;
  return b.join("");
}
function reduceBoxes(boxes, n) {
  let b = (boxes || "000000").split("").map(Number);
  for (let k = 0; k < n; k++) b = b.slice(1).concat([0]);
  return b.join("");
}
const tierOf = (boxes) => (boxes || "").lastIndexOf("1") + 1;
function statusAfter(label, wantBoxes, st) {
  if (wantBoxes === "000000") return st ? [rules(`${label}: every mark fell below 1, so the status should be removed — it still shows ${st.boxes}`)] : [];
  if (!st) return [rules(`${label}: the status is missing afterwards`)];
  return st.boxes !== wantBoxes ? [rules(`${label}: boxes show ${st.boxes} (tier ${st.tier}), the rules give ${wantBoxes} (tier ${tierOf(wantBoxes)})`)] : [];
}

// Effect costs (Core Rulebook — Spending Power on Effects).
function effectCost(e, { tier = 1, amt = 1, left = 0 } = {}) {
  return { lsin: tier, lskeep: tier, lstag: 2, lsloss: 2, status: tier, foe: tier, reduce: amt, bag: left === 1 ? 1 : 2, recover: 2, detail: 1, feat: 1, progress: amt, other: amt }[e];
}
function spendLeft(label, before, cost, after) {
  const want = before - cost;
  return num(after) !== want ? [rules(`${label}: ${before} Power − ${cost} should leave ${want}, the app shows ${after}`)] : [];
}

// Camping: 2 activities (3 after Consequences).
const campHalf = (p) => (p >= 1 ? Math.ceil(p / 2) : null);   // null: can't spend without rolling
function campActivities(c) {
  if (!c) return [];
  const used = num(c.used), lim = num(c.limit);
  return used > lim ? [rules(`Camp allowed ${used} activities — a Hero takes ${lim} (2, or 3 after Consequences)`)] : [];
}

// Oracle Yes/No: dice from the entry's result "(a+b)".
function yesNo(e) {
  if (!e) return [];
  const m = String(e.result || "").match(/\((\d)\+(\d)(?:([+−-])(\d+))?\)\s*$/);
  if (!m) return [rules("A Yes/No answer shows no dice")];
  const pw = m[3] ? (m[3] === "+" ? 1 : -1) * +m[4] : 0;
  const a = +m[1], b = +m[2], s = a + b + pw;
  const want = a === 1 && b === 1 ? 0 : a === 6 && b === 6 ? 4 : s <= 6 ? 1 : s <= 9 ? 2 : 3;
  return num(e.seal) !== want ? [rules(`Yes/No rolled ${a}+${b}${pw ? " Power " + pw : ""}: the app answers band ${e.seal}, the Oracle gives band ${want}`)] : [];
}


// ---------- Oracle (Core Book Vol. II, The Oracle) ----------
const d66ok = (r) => /^[1-6][1-6]$/.test(String(r));
function conflictScene(cols) {
  const out = [];
  for (const c of cols) if (!d66ok(c.r)) out.push(rules(`Conflict column ${c.key} shows d66 "${c.r}"`));
  return out;
}
// Consequences: each roll is a valid d66 + d6. "Roll again twice" (book: not specified) — the app's documented call is
// two more rolls one level deeper; "Roll again and also …" one more.
function consequenceRows(rows) {
  const out = [];
  rows.forEach((x, i) => {
    if (!d66ok(x.r)) out.push(rules(`Consequence shows d66 "${x.r}"`));
    if (!(num(x.d) >= 1 && num(x.d) <= 6)) out.push(rules(`Consequence shows d6 "${x.d}"`));
    const dep = num(x.depth);
    if ((x.twice || x.also) && dep < 3) {
      const want = x.twice ? 2 : 1; let n = 0;
      for (let k = i + 1; k < rows.length && num(rows[k].depth) > dep; k++) if (num(rows[k].depth) === dep + 1) n++;
      if (n !== want) out.push(rules(`"${x.twice ? "Roll again twice" : "Roll again and also"}" produced ${n} further roll(s), expected ${want}`));
    }
  });
  return out;
}
// Profile Builder (Step 1–3): Mighty = Adventure − 1 + Greatness, or with 0 Adventure move 1 Greatness down (total same);
// CR is a d6 where a 6 adds Might and rerolls (so 1–5); Limits: hard CR+1, medium CR, easy CR−1.
function profile(pb) {
  if (!pb) return [];
  const a = num(pb.adv), g = num(pb.great), out = [];
  const want = a > 0 ? a - 1 + g : g;
  if (num(pb.mighty) !== want) out.push(rules(`Profile Builder: ${a} Adventure + ${g} Greatness themes give ${pb.mighty} Mighty aspects, the Oracle gives ${want}`));
  const cr = num(pb.cr);
  if (cr) {
    if (cr < 1 || cr > 5) out.push(rules(`Profile Builder CR ${cr} — a 6 adds Might and rerolls, so CR is 1–5`));
    if (num(pb.hard) !== cr + 1 || num(pb.med) !== cr || num(pb.easy) !== Math.max(0, cr - 1))
      out.push(rules(`Profile Builder Limits for CR ${cr}: hard ${pb.hard}/medium ${pb.med}/easy ${pb.easy}, the Oracle gives ${cr + 1}/${cr}/${cr - 1}`));
  }
  return out;
}

// ---------- Development (Core Book p.186–193) ----------
// Replace: Promise once + one per power tag beyond 3, weakness beyond 1, Special Improvement.
const replacePromise = (th) => 1 + Math.max(0, num(th.power) + ((th.title || "").trim() ? 1 : 0) - 3) + Math.max(0, num(th.weak) - 1) + num(th.specials);
// Moment of Fulfillment: Promise resets carrying the overflow; Fulfillments +1.
function fulfillment(before, after) {
  const out = [];
  if (num(after.fulfillments) !== num(before.fulfillments) + 1) out.push(rules(`Moment of Fulfillment: Fulfillments ${before.fulfillments} → ${after.fulfillments}, expected +1`));
  if (num(after.promise) !== num(before.promise) - 5) out.push(rules(`Moment of Fulfillment: Promise ${before.promise} → ${after.promise}, expected ${num(before.promise) - 5} (reset with overflow)`));
  return out;
}

module.exports = { d66ok, conflictScene, consequenceRows, profile, replacePromise, fulfillment, campHalf, num, expectedPower, power, oneBurn, outcome, giveBoxes, reduceBoxes, tierOf, statusAfter, effectCost, spendLeft, campActivities, yesNo };
