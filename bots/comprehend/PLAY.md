# Playing on the phone

You have a phone. You use it only through this command (run it from any folder):

    node /home/user/litm-tracker/bots/comprehend/play.js <your session> <command>

`open` first launch · `see` look again · `answer '<json>'` say what you understand (needed before you touch anything on a new screen; keys and meanings are in READER.md; it tells you which keys it wants) · `tap <n>` · `type <n> "<text>"` · `pick <n> "<option>"` · `down` / `up` scroll · `after '{"as_expected":true|false,"what":"…"}'` needed after every tap · `nextday` close the app and open it tomorrow · `note "<thought>"` · `end '<json>'`.

Every look gives a PICTURE path: open it with the Read tool (always on a new screen; you may skip it when only a little changed). In JSON, avoid single quotes (use ’) so the shell doesn't break. Add `"unclear":[…]` and `"help":true` to an answer when they apply. Numbers change on every look: use the newest.
Do not open any other file. Do not run anything else.
If you are lost, do what your person would really do (press something, open help, go back), and say so. If after 5 honest tries you can't go on, write a note saying where and why, and go to the next goal.
