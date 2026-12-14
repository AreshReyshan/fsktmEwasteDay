# PlugOff — E-Waste Awareness Quiz

The interactive mini-quiz for **PlugOff: Campus E-Waste Collection & Tech Swap**
(FS KTM E-Waste Day). Visitors scan a QR code, answer **5 randomly drawn questions**
from a **10-question bank**, and winners get a claim code to show at the booth.

Static site — no database, no accounts, no tracking, no build step.

## Run locally

```bash
python -m http.server 8080
# open http://localhost:8080
```

## Deploy

```bash
vercel deploy --prod
```

## How it works

| Piece | Detail |
|---|---|
| Question bank | `assets/app.js` → `QUESTION_BANK` (10 items, each with the correct answer, 3 distractors and a "why it matters" fact) |
| Round | 5 questions picked at random, options reshuffled every round |
| Pass mark | `CONFIG.passMark` (default **4 of 5**) — change it in one place |
| Prize | A random claim code like `PLG-7K2M-14-4`, checked once by booth staff |
| Progress | Nothing is stored anywhere; refreshing starts a new round |

## Editing the quiz

Open `assets/app.js` and edit the top two blocks:

- `CONFIG` — questions per round, pass mark, prize prefix.
- `QUESTION_BANK` — add or change questions. Shape: `{ q, a, d: [3 distractors], fact }`.

Adding a question is safe: rounds always draw `CONFIG.questionsPerRound` from the pool.

## Files

```
index.html          screens: intro → quiz → result
assets/styles.css   theme, layout, animations
assets/app.js       question bank, quiz logic, canvas background, confetti
assets/favicon.svg
vercel.json         clean URLs + basic security headers
```
