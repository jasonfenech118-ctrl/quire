# English Coach

A personal English grammar trainer. It's a static site with no build step, and it works on a phone or a computer.

## How it works

1. **Full grammar check**: 75 questions covering all 25 topics (every tense, questions, question tags, conditionals, relative clauses, reported speech, wishes, pronouns, articles, quantifiers, comparatives, modals, the passive, gerunds and infinitives, and prepositions). Every topic is tested the same way: one easy, one medium and one hard question, one of each exercise type. Answers are shown only at the end, and there is an "I don't know" button so guessing doesn't hide gaps. You can pause and resume. The result shows your strengths first, then the topics to work on.
2. **Built-in bank of 375 exercises**: 15 per topic (5 easy, 5 medium, 5 hard), in three types:
   - **fill in the blanks** (typed answers, alternatives accepted)
   - **build the sentence**: drag and drop (or tap) word tiles into order; some add distractor words
   - **multiple choice** (options are shuffled every time)
3. **Claude**: one button makes a fresh set of exercises or a test, aimed at your level, your weakest topics and your recent mistakes.
4. **Gradual difficulty**: each topic has a difficulty from 1 to 10. Score 80% or more and it goes up; score under 50% and it goes down. When every topic at your level reaches 6, your level moves up and new topics open.
5. **Revision plan (spaced repetition)**: every mistake comes back after 1, 3, 7, 14 and 30 days as you keep getting it right. Topics come back sooner when they are hard and later when they are easy. There is a mixed test every week (or after 6 sessions) and the full grammar check every month. The **Plan** page shows the next 14 days.
6. **Writing**: write a text (Claude can give you a task). Feedback starts with what you did well, quoting your own words, then lists what to improve with kind explanations, gives one clear next step and an honest score with a reason.

## Setup

1. Create an API key at console.anthropic.com (API Keys).
2. Open the app, go to **Settings** and paste the key. It is stored only in your browser's localStorage and sent only to Anthropic. Usage is billed to your Anthropic account.

All progress is stored in the browser. Use **Settings → Download backup** to move it to another device.

## Files

- `index.html`, `styles.css`: the page
- `js/app.js`: screens (home and today's plan, grammar check, plan, topics, practice player, writing, progress, settings)
- `js/exercises.js`: the three exercise types, including drag and drop
- `js/claude.js`: calls Claude (Opus 5.5) with structured JSON output
- `js/content.js`: the 25 topics
- `js/bank/`: the 375 built-in exercises
- `js/store.js`: saved progress, difficulty rules, the grammar check and the revision plan
- `service-worker.js`: removes the old Quire offline cache

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.
