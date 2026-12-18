# Syllabus Quest — Brain and Behavior 2027

A short quiz game that gets students to read the course syllabus. Eight typed questions, every answer in the syllabus; a wrong answer gives a hint pointing to the right section. Finishing all eight asks for the student ID, which is saved to the instructor's Google Form, and shows a personal finish code (`BB-XXXXXX`) as a backup.

Live: https://gapnapats.github.io/bb-syllabus-quest/

## How it works
- Static page (GitHub Pages). Answers are stored only as SHA-256 hashes of the normalised answer, so the source doesn't show them in plain text. (The answers are small numbers, so a determined student could brute-force them; it's a prize game, not an exam.)
- Finish code = hash(student ID + all answers). It can't be produced without the answers, so the checker can tell real finishers from rows posted straight to the form.
- No student data in this repo. IDs go only to the form's response Sheet.

## Files
- `index.html`, `style.css`, `quest.js` — the game. `config.js` — the form's submit URL and field ids.
- `checker/check.py` — run on the responses CSV: drops repeats and wrong codes, writes the valid list to `~/Downloads`. Needs `checker/answers.local.json` (git-ignored).
- `test.js` — answer-normalisation and hash tests (`node test.js`, needs the local answers file).

## Changing the questions
The syllabus is the source of truth. If a fact changes, update the question, re-hash (`sha256("bbsq27|q<n>|<normalised answer>")`), update `answers.local.json`, and re-run `node test.js`.
