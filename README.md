# English Coach

A personal English grammar trainer. It's a static site with no build step, and it works on a phone or a computer.

## How it works

1. **Full grammar check**: 75 questions covering all 25 topics (every tense, questions, question tags, conditionals, relative clauses, reported speech, wishes, pronouns, articles, quantifiers, comparatives, modals, the passive, gerunds and infinitives, and prepositions). Every topic is tested the same way: one easy, one medium and one hard question, one of each exercise type. Answers are shown only at the end, and there is an "I don't know" button so guessing doesn't hide gaps. You can pause and resume. The result shows your strengths first, then the topics to work on.
2. **Built-in bank of 375 exercises**: 15 per topic (5 easy, 5 medium, 5 hard), in three types:
   - **fill in the blanks** (typed answers, alternatives accepted)
   - **build the sentence**: drag and drop (or tap) word tiles into order; some add distractor words
   - **multiple choice** (options are shuffled every time)
3. **Learning cycle with Claude** (the **Cycle** page):
   1. **Send your results**: Claude gets your level, grammar check, every topic's scores and your recent mistakes. It writes an honest analysis (strengths and focus topics) and 3 exercise sets.
   2. **Practise** the 3 sets. Results are saved after each one.
   3. **Send your work**: Claude sees every mistake from the cycle, says what improved and what still needs work, and writes a 15-question checkpoint test.
   4. **Checkpoint test**: its results start the next cycle.
   A topic is **mastered** at difficulty 6+ with 80%+ in a test. When every topic of your level is mastered, the **level-up exam** opens (every topic of the level, easy/medium/hard, 80% to pass).
4. **Strengths & weaknesses** (the **Report** page): every topic grouped as needs work / getting there / strong / mastered, with recent accuracy, trend and last test, plus where to work next. One button asks Claude for an honest written report.
5. **Gradual difficulty**: each topic has a difficulty from 1 to 10. Score 80% or more and it goes up; score under 50% and it goes down. Topics up to one level above yours are open.
6. **Revision plan (spaced repetition)**: every mistake comes back after 1, 3, 7, 14 and 30 days as you keep getting it right. Topics come back sooner when they are hard and later when they are easy. There is a mixed test every week (or after 6 sessions) and the full grammar check every month. The **Plan** page shows the next 14 days.
7. **Writing**: write a text (Claude can give you a task). Feedback starts with what you did well, quoting your own words, then lists what to improve with kind explanations, gives one clear next step and an honest score with a reason.

## Connecting to Claude

Every "Send to Claude" button works in one of two ways:

- **Copy & paste (no key needed)**: the app copies your results as a ready-made request. Paste it into any Claude chat (claude.ai, the Claude app, or Claude Code), then paste Claude's reply back into the app.
- **Automatic**: add a Claude API key in **Settings** (create one at console.anthropic.com). It is stored only in your browser and sent only to Anthropic. API use is billed separately from a Claude subscription.

Every Claude step also has a "without Claude" option that uses the built-in exercises.

All progress is stored in the browser. Use **Settings → Download backup** to move it to another device.

## Files

- `index.html`, `styles.css`: the page
- `js/app.js`: screens (home and today's plan, grammar check, plan, topics, practice player, writing, progress, settings)
- `js/exercises.js`: the three exercise types, including drag and drop
- `js/claude.js`: the connection to Claude (automatic or copy & paste), request formats and checks on Claude's replies
- `js/coach.js`: the learning cycle, level-up exam and the strengths & weaknesses report
- `js/content.js`: the 25 topics
- `js/bank/`: the 375 built-in exercises
- `js/store.js`: saved progress, difficulty rules, the grammar check and the revision plan
- `service-worker.js`: removes the old Quire offline cache

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Claude adds replies for you

Instead of pasting Claude's reply back, you can paste the app's request into the
Claude Code chat where this app was built. Claude writes the reply into
`deliveries.json` and publishes it. The app checks that file each time you open
it (and with the "Check for Claude's reply" button). It adds each reply once,
only when you are at the step it was written for: a plan when a cycle starts, a
checkpoint test after the 3 sets.

## My answers

The **Answers** page shows every check, test and practice session with your
answers: mistakes first (your answer crossed out, the right one in green, and
why), or all of them.
