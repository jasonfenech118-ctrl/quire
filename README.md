# English Coach

A personal English grammar trainer. It's a static site with no build step, and it works on a phone or a computer.

## How it works

1. **Level check**: 25 multiple-choice questions on tenses, prepositions, question tags, articles, conditionals and more. You get a starting level (A1–B2) and a starting difficulty for each topic. You can also skip it and start from scratch at A1.
2. **Practice with Claude**: one button sends your level, your weakest topics and your recent mistakes to Claude. Claude writes a set of exercises for you:
   - **fill in the blanks** (typed answers, alternatives accepted)
   - **build the sentence**: drag and drop (or tap) word tiles into order; harder levels add distractor words
   - **multiple choice**
3. **Gradual difficulty**: each topic has a difficulty from 1 to 10. Score 80% or more and it goes up; score under 50% and it goes down. When every topic at your level reaches 6, your level moves up and new topics open.
4. **Tests**: mixed topics with no hints. Difficulty moves faster after a test.
5. **Writing**: write a text (Claude can give you a task), and Claude corrects it, explains each mistake and suggests topics to practise.

Starter sets for present simple, past simple, prepositions and question tags work without a Claude key.

## Setup

1. Create an API key at console.anthropic.com (API Keys).
2. Open the app, go to **Settings** and paste the key. It is stored only in your browser's localStorage and sent only to Anthropic. Usage is billed to your Anthropic account.

All progress is stored in the browser. Use **Settings → Download backup** to move it to another device.

## Files

- `index.html`, `styles.css`: the page
- `js/app.js`: screens (home, level check, topics, practice player, writing, progress, settings)
- `js/exercises.js`: the three exercise types, including drag and drop
- `js/claude.js`: calls Claude (Opus 5.5) with structured JSON output
- `js/content.js`: topics, the level check and the starter exercises
- `js/store.js`: saved progress and the difficulty rules
- `service-worker.js`: removes the old Quire offline cache

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.
