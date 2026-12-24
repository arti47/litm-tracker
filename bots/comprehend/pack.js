/* node bots/comprehend/pack.js <scan dir> <blind dir> [group]   Copies a scan's pictures and words under neutral numbers, without the answers,
   what the owner said, or the version — so a reader can't know what is being looked for. group: "found" | "part" | a list of ids. */
const fs = require("fs"), path = require("path"), { scenes } = require("./scenes");
const [src, out, g] = process.argv.slice(2), R = JSON.parse(fs.readFileSync(path.join(src, "scan.json")));
const pick = R.filter((r) => !r.errs.length && (!g || (g === "found" ? r.said : g === "part" ? !r.said : g.split(",").includes(r.id))));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const key = pick.map((r, i) => { const n = String(i + 1).padStart(2, "0"); fs.copyFileSync(path.join(src, r.id + ".png"), path.join(out, n + ".png")); fs.writeFileSync(path.join(out, n + ".txt"), r.text + (r.ask ? "\n\n=== EXTRA QUESTION ===\n" + r.ask : "")); return { n, id: r.id, version: r.version, truth: r.truth, ask: r.ask, said: r.said, fixed: r.found }; });
fs.writeFileSync(path.join(src, "key-" + path.basename(out) + ".json"), JSON.stringify(key, null, 1)); console.log(pick.length + " screens in " + out);
