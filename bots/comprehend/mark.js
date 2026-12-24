/* node bots/comprehend/mark.js <key.json> <answers of careful.json> <answers of hurried.json> <judged.json> <marks.json>
   The mechanical half of marking (MARKER.md): unsure (<70), needed help, or nothing on screen to point at = guessed; 3+ things unclear = rough.
   judged.json holds what needs understanding: { "<id>": { title, fix, cause, careful?: "stuck"|…, hurried?: … } }. */
const fs = require("fs"), path = require("path"), [kf, cf, hf, jf, out] = process.argv.slice(2), J = (f) => JSON.parse(fs.readFileSync(f)), K = J(kf), A = { careful: J(cf), hurried: J(hf) }, V = J(jf);
const norm = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(), scan = J(path.join(path.dirname(kf), "scan.json")), res = [];
K.forEach((k, i) => { for (const who in A) { const a = A[who][i], v = V[k.id] || {}, t = norm((scan.find((r) => r.id === k.id) || {}).text), u = [].concat(a.unclear || []);
  const auto = a.sure < 70 || String(a.help) === "true" || !norm(a.proof) || !t.includes(norm(a.proof)) ? "guessed" : u.length >= 3 ? "rough" : "clear";
  res.push({ id: k.id, title: v.title || k.id, who, mark: v[who] || auto, cause: v.cause || "", thought: (a.sure + "% sure. ") + a.next + (u.length ? " Didn't understand: " + u.slice(0, 4).join("; ") : ""), truth: k.truth, fix: v.fix || "", shot: k.id + ".png" }); } });
fs.writeFileSync(out, JSON.stringify(res, null, 1)); const n = {}; res.forEach((r) => { n[r.mark] = (n[r.mark] || 0) + 1; }); console.log(out, n);
