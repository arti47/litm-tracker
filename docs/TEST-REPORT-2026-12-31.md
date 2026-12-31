# Test report — quick test, 2026-12-31

App version 119 (commit f8822f5; the later commit only changed test tools). Tester: `game-tester` (play-bots 1.9.0). No app code was changed.
The rulebook itself was not opened in this run: the project's own files (which cite its pages) were the reference.

## Summary
A whole game can be played from first launch to reading the story back, with no dead end. The test found **2 ways to lose work** and **6 places where the app says or does something wrong**. No bot reported any of these: they came from one AI player and from the lessons check.

## Verified
| Step | Result |
|---|---|
| Specs (`scripts/test.sh`) | ALL SPECS PASSED |
| `npm run bots:quick` | BOTS PASSED — 2/2 modes clean; 32 of 46 rules checked in this run |
| `npm run bots:rules` | exit 0; 7 of 46 rules checked in this run (15%). Status stacking and Rest were *not* exercised (see T3, T5) |
| `npm run bots:ux` | Ease 99/100 · 0 fail · 34 warn · 0 budgets broken |
| `npm run bots:ui` | exit 1: 108/112 pictures as approved, 4 changed. Two of the 4 looked at (`cmp.jpg`): same dialog, the page behind it sits a few pixels differently. Not approved |
| AI play session (1) | Daunt Of House Mattina, first launch to read-back: two scenes, camp, chapter 2, ending. Some dice were staged. Only pictures were saved, no transcript |
| Screens measured | 71 of 73, at 390 px and 320 px (`measure.json`) |
| ✕ / tap outside / Escape | 36 screens with a sheet open: ✕ and outside never changed the save (`close.out`) |

## Not verified
- Balance (not part of a quick test). A real phone. Dark mode in play, a second player, Journey, magic, sacrifice, series.
- `npm test`: the project has no `test` script; `scripts/test.sh` was run instead.
- Screens *journey-meet* and *journey-now* were not measured: the measuring script failed on them.
- JavaScript errors: none in the tester's `extra.out` tests; the AI player said none, but saved no log.
- The coached game (last row of the level table) was not run. It is offered: "play my game with me".

**Labels.** *Observed* = done through the screen. *Simulated* = the starting state or sheet was set in code, then used through the screen. *Predicted* = not seen. Evidence is in `docs/test-evidence/2026-12-31/`; the test scripts are in its `scripts/` folder.

## Findings

**Fixed 2026-12-31 in v120: all 17** (owner: "Fix all"). The text below is what the test found in v119.

**[T1] [Critical] A reload while making a Hero loses the Hero**
Pass: play, lessons | Build: v119 | Confidence: observed (AI player, twice); simulated (tester)
Steps: first launch → *Build my own* → *Half ready* → name, kind, some tags → reload.
Expected: carry on where you were. Actual: all gone. You land in the story of a nameless "your Hero", and nothing says there is no Hero.
Evidence: `s3-01wiz.jpg` (before), `s2-03.jpg`, `s3-02afterreload.jpg`; `dyn.out` R5.
Suggested fix: save the draft as you go; on return ask *Carry on / Start again*.

**[T2] [Critical] A reload with a sheet open loses the words in it**
Pass: play, lessons | v119 | observed for *What's at stake?*; simulated for *What do you do?*, *What goes wrong?*, *End the story here*
Steps: type in the sheet → reload. Expected: words kept, as the Story box does. Actual: sheet closed, words gone. *What do you do?* also loses them on ✕ or a tap outside. The roll page keeps the action but forgets the tapped tags (Power +2 → 0).
Evidence: `s1-04stkhalf.jpg` → `s1-05stkreload.jpg`; `dyn.out` R2–R4; `rep.out` C2; `extra.out` E1–E3.
Suggested fix: keep each sheet's draft in `litm-resume` and reopen the sheet.

**[T3] [Major] The card after a hit states the wrong strength**
Pass: play | v119 | observed (AI player, pictured once); simulated (tester)
Steps: be wounded 3, get wounded again at 3. Expected: "strength 4 of 6". Actual: the bar says **4 of 6**, the card says **3 of 6**, "That is serious: 3 out of 6", and *Keep it* says "stays wounded (strength 3 of 6)".
Source: a status stacks (`docs/RULES-CHECK.md:9`, Core Book pp. 155, 167–169). Evidence: `b1.jpg`, `b1.out`; `s1-50limit.jpg` (bar 5, card 3). The idea cards have the same fault, read in the code (`_build/base.html:5181`): they write the size of the new status, not the total.
The fault is older than v119; v119's new wording ("strength 3 of 6") made it plainer.
Suggested fix: show the total after stacking.

**[T4] [Major] Act writes your next action as a Consequence, without a roll**
Pass: play | v119 | observed (AI player); simulated (tester)
Steps: a failed roll → *Write my own* → ✕ → *Choose what goes wrong* → pick → *This happens* → type an action → *Act*.
Expected: the roll page. Actual: the box still says "What is the Consequence?"; no roll; the story gets a false line, "row across in the old boat", as something that went wrong.
Evidence: `s4-02stale.jpg`, `s4-03stale.jpg`, `b2.jpg`; `rep.out` B2.
Suggested fix: clear the box's mode when the sheet closes or the Consequence is settled.

**[T5] [Major] One night's sleep is set to remove a wound the app has just called permanent**
Pass: play | v119 | observed (AI player); simulated (tester)
Steps: wounded 6 → *End chapter* → *Sleep and heal*. Expected: not *Gone* by default. Actual: preset to **Gone**.
Source: graver harm can heal in a sojourn (`docs/RULES-CHECK.md:18`, Core Book p. 181; `_build/base.html:2220`). The same line says "most statuses expire, some persist", so the rule speaks against the preset, not against ever choosing it.
Evidence: `s1-60.jpg`, `s1-61.jpg`, `b4.jpg`; `rep.out` B4 "wounded-6 → Gone".
Suggested fix: past the Limit, preset *Still there* for a one-night camp and say why.

**[T6] [Major] An overcome or dead Hero carries on without a reminder**
Pass: play, lessons | v119 | observed (AI player)
Steps: a status reaches 5, or 6 → *I understand* → act. Expected: a reminder, and at 6 a way to end the story or change the Hero. Actual: *I understand* is the only button. After it only the number is left (bar "6 of 6", tag "wounded −6"); nothing says the Hero is overcome or dead. At 5, with the Hero overcome, the ideas offer "Wounded gets better … 5 of 6 drops to 4".
Source: above the Limit is permanent (`CLAUDE.md:1167`, p. 169); "overcome at 5" is in `CLAUDE.md:434` without a page, so that page is unconfirmed.
Evidence: `s1-51limit.jpg`, `s1-52.jpg`, `s1-53.jpg`, `s1-54dead.jpg`, `s1-55.jpg`, `s1-56.jpg`.
Suggested fix: at 5 a reminder on the roll page; at 6 three choices: *It ends here* · *It changes <Hero> for good* · *I'll write it*.

**[T7] [Major] A finished story can still be added to from the Scene tab**
Pass: play, lessons | v119 | observed (AI player); simulated (tester)
Steps: end the story → *Scene* → *Act now* → roll. Expected: not possible, or a new story first. Actual: a line lands after the last line and the ending card is gone. A danger added there shows up in the next story.
Evidence: `s1-66.jpg`, `s1-68.jpg`, `b5.jpg`; `rep.out` B5; `extra.out` E4.
Suggested fix: after an ending the Scene tab offers only *A new story*.

**[T8] [Major] A rolled "What goes wrong?" is forgotten if a danger happens first**
Pass: play | v119 | observed (AI player, one picture saved); simulated (tester)
Steps: a failed roll → *Choose what goes wrong* → ✕ → *Scene* → *It happens* on a danger → choose. Expected: the first trouble is asked again. Actual: never asked; the app counts it as settled because another Consequence line follows it.
Evidence: `s3-n-hit.jpg` → `s3-n-long2.jpg` (straight to *Your turn*), `b6.jpg`; `rep.out` B6 "done: true, picks: null".
Suggested fix: count only its own lines.

**[T9] [Minor] Old Man Carlo is called "Old"**
Pass: play | v119 | observed | Steps: pick Old Man Carlo. Expected: *Carlo*. Actual: "Play as Old", "Old's story starts here".
Evidence: `s4-01.jpg`; `rep.out` C1. Fix: a short name for each ready-made Hero.

**[T10] [Minor] Two or more bright buttons at once**
Pass: lessons | v119 | simulated | Steps: open the Story with any card waiting. Expected: one bright button. Actual: *Act* and the card's own button are both filled on 14 of 71 screens; 19 of 71 have more than one in all.
Evidence: `measure.json` (`bright`). Fix: *Act* stays plain until something is typed.

**[T11] [Minor] Text boxes under 16 px**
Pass: lessons | v119 | size simulated, effect **predicted** | Steps: open the screens. Expected: 16 px. Actual: 12–15 px on 34 of 71 screens. iPhones can zoom in when such a box is tapped; the page's `maximum-scale=1` may prevent it.
Evidence: `measure.json` (`small`). Fix: 16 px everywhere.

**[T12] [Minor] "The dice chose the kind of trouble" when no dice were rolled**
Pass: play | v119 | observed | Steps: let a danger happen → close the sheet. Expected: no mention of dice. Actual: that line. Evidence: `s1-32dicelie.jpg`. Fix: own words for a danger.

**[T13] [Minor] A very long one-word name runs off the screen**
Pass: play, lessons | v119 | observed (Heroes list, start card); simulated (Ideas sheet) | Expected: it wraps. Actual: the Ideas sheet is fine at 35 letters, wider than the phone from about 45 (401 of 390), 511 at 58.
Evidence: `s3-n-roster.jpg`, `s3-n-start.jpg`, `c5.jpg`; `extra.out` E5. Fix: let long words break in headings and cards.

**[T14] [Minor] Small language slips**
Pass: play, lessons | v119 | simulated | Actual: "The riders take whetstone." (no *the*); "d'artagnan tries…" but "D'artagnan managed…". Expected: normal sentences.
Evidence: `b6.jpg`; `dyn.out` N1, N3. Fix: add *the*; a capital at the start of a sentence.

**[T15] [Minor] Escape doesn't close sheets**
Pass: lessons | v119 | simulated | Steps: open any of 36 screens with a sheet → Escape. Expected: closes. Actual: stays. Only matters with a keyboard. Evidence: `close.out`.

**[T16] [Minor] Too many words before the first button**
Pass: lessons | v119 | simulated | Expected: about one line (25 words). Actual: over 25 words on 16 of 71 screens, over 40 on 10 (3 of those are reading pages).
Evidence: `measure.json` (`words`). Fix: one line, the rest behind *Why?*.

**[T17] [Minor] The Scene page repeats the tabs**
Pass: lessons | v119 | simulated | Actual: *Oracle* and *Story* tiles sit above the *Oracle* and *Story* tabs on 3 Scene screens. Evidence: `measure.json` (`twins`). Fix: drop the two tiles.

## Top 5 fixes (player impact against effort)
1. **T4** Act writes a false line — small fix; it spoils the story.
2. **T3** Wrong strength after a hit — small fix; players decide on it.
3. **T2 + T1** Keep words, and the Hero being made, on a reload — medium; phones reload apps left in the background.
4. **T5 + T6** Overcome, dead and healing — medium; the biggest moments in a story.
5. **T8 + T7** Forgotten trouble, and adding to a finished story — small to medium.

## Lessons check (34 patterns)
| Pattern | Mark | Evidence or reason |
|---|---|---|
| Ask for the goal first | passed | `s4-01.jpg` leads to *What's at stake?*; `rep.out` C1 |
| Say what a word means | passed | `s1-50limit.jpg`, "3 out of 6"; "Might" is still only a step name (`s1-56.jpg`) |
| Empty screen says how to begin | passed, except after T1 | `rep.out` C1 "Old's story starts here" |
| Help with a blank box | passed | *Ideas* beside the Story box; three ideas in the sheets (`c5.jpg`) |
| One bright button | failed | T10 |
| Every result has a way on | passed | `s1-51limit.jpg`, `b1.jpg` |
| Action near the hand | passed | Story box and *Act* fixed at the bottom (`b1.jpg`) |
| One line above the first button | failed | T16 |
| Order of buttons | not checked | not looked at screen by screen |
| End states stop play | failed | T6, T7 |
| Save half-done work | failed | T1, T2 |
| Write a result at once | passed | the roll (`s1-16resreload.jpg`) and the rolled Consequence (`s1-20cqreload.jpg`) survive a reload |
| Closing changes nothing | failed | save untouched (`close.out`), but T4 |
| Limited resource for nothing | not checked | needs Full mode (burning a tag) |
| Owed things stay visible | failed | T8 |
| Two devices | not applicable | one phone, no shared save |
| Typed words in a dialog | failed | T2 |
| One name per thing | not checked | names were not listed |
| No twin buttons | failed | T17 |
| Deleting is findable | passed | *Delete this hero* in ☰ (`_build/base.html:2329`) and in Heroes; read in code, not tapped |
| Docked card covers nothing | passed | `b1.jpg`; no sideways scroll on 71 screens |
| Inputs themed, 16 px | failed | T11 |
| Zoom | passed | decided by the owner (`CLAUDE.md`, *meta-viewport*) |
| Whole words at 320 px | passed | only "Ravensdale" on the Lore page breaks (`measure.json`) |
| Hidden means hidden | passed | 0 of 71 (`measure.json`, `hid`) |
| Decorations over text | not checked | needs the phone keyboard open |
| Real phone | not checked | none available |
| Names with nicknames | passed | `dyn.out` N0 |
| Capitals | failed | T14 |
| Say what a number is | failed | T3 |
| Level checked later | not checked | needs several sessions |
| Random help automatic | not checked | not compared with the rulebook |
| Practice doesn't count | not checked | the tour was not run |
| True to the source rules | failed | T3, T5 |

## 10-minute script for a real player
1. Open the app for the first time and pick a Hero. Say out loud what you think happens next.
2. Set what's at stake and take one turn. Ask: *what did you get, and what did it cost?*
3. Type half a sentence in a sheet, use another app for a minute, come back. Is it still there?
4. Add a danger and let it happen twice. Ask: *how badly is your Hero hurt now?*
5. End the scene and start the next. Does it feel like the same story?
6. End the story and read it back. Would you show it to a friend?
