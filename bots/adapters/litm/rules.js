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
  C("dice-2d6", "Actions, Reactions and the Oracle's Yes/No roll two six-sided dice (2d6)", "Rulebook — Taking Action, p. 150–151"),
  C("hero-creation", "A starting Hero has four themes, each with a title tag, two power tags and one weakness tag; Promise and Fulfillments start at 0", "Rulebook — Making Heroes"),
  C("power-count", "Power = +1 per helpful tag, −1 per hindering tag (weakness tags hinder), + the single highest helpful status tier − the single highest hindering status tier, + Might (±3/±6) + other modifiers", "Rulebook — Taking Action · Counting Power"),
  C("burn-one", "Only one tag can be burned per roll", "Rulebook — Tags · Burning a tag, p. 158"),
  C("single-use-no-burn", "Single-use tags (Fellowship power tags, relationship tags, single-use story tags) can't be burned", "Rulebook — Tags · Single-use tags, p. 158, p. 165"),
  C("burn-scratches", "A burned tag gives +3 instead of +1 and is scratched", "Rulebook — Tags · Burning a tag, p. 158"),
  C("single-use-scratches", "A single-use tag is scratched once invoked", "Rulebook — Tags · Single-use tags, p. 165"),
  C("outcome-tiers", "2d6 + Power: 10+ success, 7–9 success with Consequences, 6− Consequences; double 6 always succeeds, double 1 always fails (unless Beyond Luck); Rule of Minimum One; a 10+ Reaction spends Power+1 (min 2), 7–9 only lessens, 6− none", "Rulebook — Taking Action, p. 150–151; Effects, p. 154; Reactions, p. 162; Moments of Fulfillment (Beyond Luck), p. 193"),
  C("power-never-negative", "You can't spend more Power than you have", "Rulebook — Effects, p. 154"),
  M("might-level", "Whether a task is Favored, Matched or Imperiled", "Rulebook — Taking Action · Might", "The Narrator compares the task's Might with the hero's; the bot picks a level and the Power check verifies the math"),
  M("which-tags-apply", "Which tags are relevant to an action", "Rulebook — Taking Action · Invoking tags", "Fiction-first judgement at the table"),
  G("push-your-luck", "On a 10+ you may push your luck: accept Consequences for +1 Power", "Rulebook — Effects · Pushing your luck, p. 158", "The bots don't push yet (the walkthrough does)"),
  // ── Spending Power ──
  C("effect-costs", "Effect costs: a status costs its tier; reduce a status 1 per tier; a story tag 2 (1 as single-use); a detail 1; a feat 1; lessening 1 per tier / 2 per tag", "Rulebook — Effects, p. 154; Reactions, p. 162"),
  C("feat-after-main", "An extra feat needs at least 1 Power spent on the action's main purpose", "Rulebook — Effects, p. 154"),
  C("reaction-lessen-only", "A 7–9 Reaction may only spend Power to lessen the Consequences", "Rulebook — Reactions, p. 162"),
  // ── Statuses ──
  C("status-stacking", "A status of the same name stacks: mark its tier, spilling into the next free box to the right", "Rulebook — Statuses, p. 168"),
  C("status-reduce", "Reducing a status shifts its marks left by the amount", "Rulebook — Statuses, p. 168"),
  C("status-zero-removed", "A status reduced below tier 1 is removed", "Rulebook — Statuses, p. 168"),
  G("status-limit", "A status at its Limit takes the target out (a hero: 5 overcome, 6 killed or transformed)", "Rulebook — Statuses · Limits", "The app shows the warning; the bots never drive a status to its Limit"),
  // ── Camping ──
  C("camp-activity-limit", "Two camp activities; a third only at the expense of Consequences", "Rulebook — Camping, p. 180"),
  C("rest-statuses", "Rest: each own status expires, partly recovers (−1 tier) or persists, as the fiction says", "Rulebook — Camping · Rest, p. 180"),
  C("rest-recovers-tags", "Rest recovers the hero's own scratched theme power tags (not story tags, not Fellowship)", "Rulebook — Camping · Rest, p. 180"),
  C("camp-action-half", "A Camp Action may spend half its Power, rounded up, without rolling (needs 1+ Power)", "Rulebook — Camping · Camp Action, p. 180"),
  C("camp-fellowship-one", "Fellowship time at camp: one choice — recover a Fellowship tag or create / update a relationship tag", "Rulebook — Camping · Fellowship"),
  M("camp-expire-tags", "Which scene story tags expire at camp, and foes' statuses that no longer make sense", "Rulebook — Glossary, p. 240", "Fictional judgement; the app offers a checklist"),
  // ── Development ──
  C("weakness-marks-improve", "Invoking a weakness tag marks Improve on its theme (once per weakness tag)", "Rulebook — Hero Development · Improve, p. 186"),
  C("improve-options", "Improve at 3: reset it and gain a power tag, add/remove a weakness, a Special Improvement, reset Abandon & Milestones, or mark Promise", "Rulebook — Hero Development · Improve, p. 187"),
  C("milestone-evolve", "Milestone at 3: the theme evolves, the track resets, mark Promise", "Rulebook — Hero Development · Milestones, p. 190"),
  C("abandon-replace", "Abandon at 3: the theme is replaced by a nascent theme (title tag, a weakness, a Quest; its next two Improve marks give a power tag each); mark Promise once plus once per power tag beyond 3, weakness beyond 1 and Special Improvement", "Rulebook — Hero Development · Abandon, p. 192–193"),
  C("moment-of-fulfillment", "Promise reaching 5 brings a Moment of Fulfillment: Fulfillments +1, Promise resets carrying the overflow", "Rulebook — Hero Development · Moments of Fulfillment, p. 193"),
  M("special-improvements", "What each Special Improvement does in play", "Rulebook — Themebooks · Special Improvements", "Situational, applied by the player"),
  M("quintessences", "Quintessence effects beyond Beyond Luck", "Rulebook — Moments of Fulfillment · Quintessences, p. 193", "Once-per-session or contextual choices; recorded as text"),
  // ── Oracle supplement (solo) ──
  C("oracle-yes-no", "Yes/No: 2d6 + Power against the answer bands; double 1 / double 6 are Extreme No / Yes", "The Oracle (supplement) — Question · Yes/No"),
  C("oracle-conflict", "Conflict: one d66 per column; a single column can be re-rolled", "The Oracle (supplement) — Conflict"),
  C("oracle-consequences", "Consequences: d66 category + d6 result; \"Roll again twice\" / \"Roll again and also\" roll again", "The Oracle (supplement) — Consequences"),
  C("oracle-revelations", "Revelations: d66 on the current Act's table", "The Oracle (supplement) — Revelations"),
  C("pb-mighty", "Profile Builder: Mighty aspects = Adventure themes − 1 + Greatness (with no Adventure, one Greatness moves down)", "The Oracle (supplement) — Profile Builder"),
  C("pb-profile", "Profile Builder: CR from d6 by phase; Limits CR+1 / CR / CR−1; tags & status tiers = CR; Consequences CR and ⌈CR/2⌉", "The Oracle (supplement) — Profile Builder"),
  C("pb-track-challenge", "A tracked Challenge's Limits start empty at their caps", "The Oracle (supplement) — Profile Builder"),
  C("pb-challenge-statuses", "A Challenge enters with its own statuses totalling its CR", "The Oracle (supplement) — Profile Builder"),
  G("journey-time", "On a journey, time passes as a progress status (a warning at tier 4)", "The Oracle (supplement) — Consequences (time passes)", "The bots tick legs, not the time-passes status"),
  // ── The app keeping its own story in step with the dice ──
  C("story-turn", "Each roll adds exactly one turn to the Story, with the roll's total", "App"),
  C("story-conseq", "Writing a Consequence adds a Consequence entry", "App"),
  C("story-camp", "Closing camp adds a camp entry", "App"),
  C("camp-action-power", "The Camp Action Power shown is the Power set", "App"),
  C("journey-legs", "Clearing a vignette advances one leg; the last leg adds one Arrived card", "Rulebook — Journeys"),
];
