# Marking a beginner's answers

You get the screens, each beginner's answers and the **truth** (what a player should understand). For each screen and each beginner give one mark:

- **stuck** — `next` or `button` is wrong or missing, or they would go on with a wrong idea of what it does, or the extra question can't be answered from the screen.
- **guessed** — right, but `sure` is below 70, or `help` is true, or `proof` isn't really on the screen or doesn't say it.
- **rough** — right and sure, but something was named unclear, or words were clumsy, cut off or hard to read.
- **clear** — none of these.

A different but sensible choice is not wrong (three good ideas: any of them is fine). Say what caused it: `words`, `question`, `buttons`, `writing`, `memory`, `result`, `finding`, `next`. Give the smallest fix that would have helped, as what the screen should say or show. Don't mark kindly, and don't add problems the beginner didn't have.

Output: a JSON list of `{ "id", "who", "mark", "cause", "thought", "truth", "fix" }`.
