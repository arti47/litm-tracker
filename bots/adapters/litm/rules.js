/* Rules inventory for the play-bots referee (adapter.rules): what the Legend in the Mist Core Rulebook
   (and the Oracle supplement) define that a player-side app does, written from the book — not from the
   referee. status: "checked" (a ctx.verify check in flows.js / flows2.js) · "manual" (Narrator judgement or
   fiction, with why) · "gap" (not checked yet, with why). A few "app" entries check that the app keeps its
   own story in step with the dice (no page in the book). Page numbers as owner-confirmed via NotebookLM. */
const C = (id, rule, cite) => ({ id, rule, cite, status: "checked" });
const M = (id, rule, cite, why) => ({ id, rule, cite, status: "manual", why });
const G = (id, rule, cite, why) => ({ id, rule, cite, status: "gap", why });

module.exports = [
  // ── Rolling ──
  C("power-count", "Power = +1 per helpful tag, −1 per hindering tag (weakness tags hinder), + the single highest helpful status tier − the single highest hindering status tier, + Might (±3/±6) + other modifiers", "Core Book · Counting Power"),
  C("burn-one", "Only one tag can be burned per roll", "Core Book p.158"),
  C("single-use-no-burn", "Single-use tags (Fellowship power tags, relationship tags, single-use story tags) can't be burned", "Core Book p.158, p.165"),
  C("burn-scratches", "A burned tag gives +3 instead of +1 and is scratched", "Core Book p.158"),
  C("single-use-scratches", "A single-use tag is scratched once invoked", "Core Book p.165"),
  C("outcome-tiers", "2d6 + Power: 10+ success, 7–9 success with Consequences, 6− Consequences; double 6 always succeeds, double 1 always fails (unless Beyond Luck); Rule of Minimum One; a 10+ Reaction spends Power+1 (min 2), 7–9 only lessens, 6− none", "Core Book p.154–162, p.193"),
  C("power-never-negative", "You can't spend more Power than you have", "Core Book p.154"),
  M("might-level", "Whether a task is Favored, Matched or Imperiled", "Core Book · Might", "The Narrator compares the task's Might with the hero's; the bot picks a level and the Power check verifies the math"),
  M("which-tags-apply", "Which tags are relevant to an action", "Core Book · Invoking tags", "Fiction-first judgement at the table"),
  G("push-your-luck", "On a 10+ you may push your luck: accept Consequences for +1 Power", "Core Book p.158", "The bots don't push yet (the walkthrough does)"),
  // ── Spending Power ──
  C("effect-costs", "Effect costs: a status costs its tier; reduce a status 1 per tier; a story tag 2 (1 as single-use); a detail 1; a feat 1; lessening 1 per tier / 2 per tag", "Core Book p.154, p.162"),
  C("feat-after-main", "An extra feat needs at least 1 Power spent on the action's main purpose", "Core Book p.154"),
  C("reaction-lessen-only", "A 7–9 Reaction may only spend Power to lessen the Consequences", "Core Book p.162"),
  // ── Statuses ──
  C("status-stacking", "A status of the same name stacks: mark its tier, spilling into the next free box to the right", "Core Book p.168"),
  C("status-reduce", "Reducing a status shifts its marks left by the amount", "Core Book p.168"),
  C("status-zero-removed", "A status reduced below tier 1 is removed", "Core Book p.168"),
  G("status-limit", "A status at its Limit takes the target out (a hero: 5 overcome, 6 killed or transformed)", "Core Book · Limits", "The app shows the warning; the bots never drive a status to its Limit"),
  // ── Camping ──
  C("camp-activity-limit", "Two camp activities; a third only at the expense of Consequences", "Core Book p.180"),
  C("rest-statuses", "Rest: each own status expires, partly recovers (−1 tier) or persists, as the fiction says", "Core Book p.180"),
  C("rest-recovers-tags", "Rest recovers the hero's own scratched theme power tags (not story tags, not Fellowship)", "Core Book p.180"),
  C("camp-action-half", "A Camp Action may spend half its Power, rounded up, without rolling (needs 1+ Power)", "Core Book p.180"),
  C("camp-fellowship-one", "Fellowship time at camp: one choice — recover a Fellowship tag or create / update a relationship tag", "Core Book · Camping (owner-confirmed)"),
  M("camp-expire-tags", "Which scene story tags expire at camp, and foes' statuses that no longer make sense", "Core Book p.240", "Fictional judgement; the app offers a checklist"),
  // ── Development ──
  C("weakness-marks-improve", "Invoking a weakness tag marks Improve on its theme (once per weakness tag)", "Core Book p.186"),
  C("improve-options", "Improve at 3: reset it and gain a power tag, add/remove a weakness, a Special Improvement, reset Abandon & Milestones, or mark Promise", "Core Book p.187"),
  C("milestone-evolve", "Milestone at 3: the theme evolves, the track resets, mark Promise", "Core Book p.190"),
  C("abandon-replace", "Abandon at 3: the theme is replaced by a nascent theme (title tag only); mark Promise once plus once per power tag beyond 3, weakness beyond 1 and Special Improvement", "Core Book p.192–193"),
  C("moment-of-fulfillment", "Promise reaching 5 brings a Moment of Fulfillment: Fulfillments +1, Promise resets carrying the overflow", "Core Book p.193"),
  M("special-improvements", "What each Special Improvement does in play", "Core Book · Themebooks", "Situational, applied by the player"),
  M("quintessences", "Quintessence effects beyond Beyond Luck", "Core Book p.193", "Once-per-session or contextual choices; recorded as text"),
  // ── Oracle supplement (solo) ──
  C("oracle-yes-no", "Yes/No: 2d6 + Power against the answer bands; double 1 / double 6 are Extreme No / Yes", "The Oracle · Question"),
  C("oracle-conflict", "Conflict: one d66 per column; a single column can be re-rolled", "The Oracle · Conflict"),
  C("oracle-consequences", "Consequences: d66 category + d6 result; \"Roll again twice\" / \"Roll again and also\" roll again", "The Oracle · Consequences"),
  C("oracle-revelations", "Revelations: d66 on the current Act's table", "The Oracle · Revelations"),
  C("pb-mighty", "Profile Builder: Mighty aspects = Adventure themes − 1 + Greatness (with no Adventure, one Greatness moves down)", "The Oracle · Profile Builder (owner-confirmed)"),
  C("pb-profile", "Profile Builder: CR from d6 by phase; Limits CR+1 / CR / CR−1; tags & status tiers = CR; Consequences CR and ⌈CR/2⌉", "The Oracle · Profile Builder"),
  C("pb-track-challenge", "A tracked Challenge's Limits start empty at their caps", "The Oracle · Profile Builder"),
  C("pb-challenge-statuses", "A Challenge enters with its own statuses totalling its CR", "The Oracle · Profile Builder (owner-confirmed)"),
  G("journey-time", "On a journey, time passes as a progress status (a warning at tier 4)", "The Oracle · Consequences", "The bots tick legs, not the time-passes status"),
  // ── The app keeping its own story in step with the dice ──
  C("story-turn", "Each roll adds exactly one turn to the Story, with the roll's total", "App"),
  C("story-conseq", "Writing a Consequence adds a Consequence entry", "App"),
  C("story-camp", "Closing camp adds a camp entry", "App"),
  C("camp-action-power", "The Camp Action Power shown is the Power set", "App"),
  C("journey-legs", "Clearing a vignette advances one leg; the last leg adds one Arrived card", "Core Book · Journeys"),
];
