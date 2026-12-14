// The learning cycle with Claude:
//   1. "start"      send your results → Claude writes a study plan (3 exercise sets)
//   2. "practice"   do the sets (saved as you go)
//   3. "review"     send your work → Claude gives feedback and a checkpoint test
//   4. "checkpoint" take the test → back to 1 with the new results
// When every topic of your level is mastered, a level-up exam unlocks the next level.
import * as store from './store.js?v=6';
import { TOPICS, topicById, TIERS } from './content.js';
import { BANK } from './bank/index.js';
import { SET, EXERCISE, sanitizeSet } from './claude.js';

const TOPIC_IDS = TOPICS.map(t => t.id);

export function cycle() {
  const s = store.get();
  if (!s.cycle) {
    s.cycle = { n: s.cycles.length + 1, stage: store.levelReady() ? 'levelup' : 'start', startedAt: new Date().toISOString() };
    store.save();
  }
  return s.cycle;
}

// ---------- what we send to Claude ----------
function pct(x) { return x === null || x === undefined ? '–' : Math.round(x * 100) + '%'; }

export function resultsSummary() {
  const s = store.get();
  const lines = [];
  const lp = store.levelProgress();
  lines.push(`Level: ${s.level || 'A1'}. Topics mastered at this level: ${lp.mastered} of ${lp.total}. This is learning cycle ${cycle().n}.`);
  if (s.placement && !s.placement.skipped) {
    lines.push('', `Last full grammar check (${new Date(s.placement.date).toLocaleDateString()}): ${s.placement.score}/${s.placement.total}. Per topic (easy / medium / hard):`);
    for (const t of TOPICS) {
      const r = s.placement.byTopic[t.id];
      if (r) lines.push(`- ${t.id}: ${r.tiers.map(v => (v === true ? 'right' : v === false ? 'wrong' : '-')).join(' / ')}`);
    }
  }
  lines.push('', 'All topics now (id | level | difficulty 1-10 | accuracy in practice | last test | mastered):');
  for (const t of TOPICS) {
    const ts = store.topicState(t.id);
    lines.push(`- ${t.id} | ${t.level} | ${ts.difficulty} | ${ts.attempts ? pct(ts.correct / ts.attempts) + ` of ${ts.attempts}` : 'not practised'} | ${pct(ts.lastTestAcc)} | ${store.isMastered(t.id) ? 'yes' : 'no'}`);
  }
  if (s.mistakes.length) {
    lines.push('', 'My most recent mistakes:');
    for (const m of s.mistakes.slice(0, 25)) lines.push(`- [${m.topic}] "${m.text}" — I answered "${m.given}", correct: "${m.expected}"`);
  }
  if (s.cycles.length) {
    lines.push('', 'Earlier cycles:');
    for (const c of s.cycles.slice(-5)) lines.push(`- cycle ${c.n}: focus ${c.focus.join(', ') || '-'}; practice ${c.practiceScore}; checkpoint ${c.checkpointScore}`);
  }
  return lines.join('\n');
}

function setsSummary(c) {
  return (c.sets || []).map((set, i) => {
    const r = set.result;
    if (!r) return `Set ${i + 1} "${set.title}": not done`;
    const per = Object.entries(r.perTopic).map(([id, [ok, n]]) => `${id} ${ok}/${n}`).join(', ');
    const wrong = r.wrong.map(w => `    - [${w.topic}] "${w.text}" — I answered "${w.given}", correct: "${w.expected}"`).join('\n');
    return `Set ${i + 1} "${set.title}": ${r.score}/${r.total} (${per})${wrong ? '\n  Mistakes:\n' + wrong : ''}`;
  }).join('\n');
}

// ---------- requests ----------
const ANALYSIS = {
  type: 'object', additionalProperties: false,
  required: ['summary', 'strengths', 'focus', 'message'],
  properties: {
    summary: { type: 'string', description: '2-3 honest sentences about where I am now.' },
    strengths: { type: 'array', items: { type: 'string' }, description: '2-4 real strengths, specific.' },
    focus: {
      type: 'array', description: '2-4 topics to work on in this cycle, most important first.',
      items: { type: 'object', additionalProperties: false, required: ['topic', 'why'], properties: { topic: { type: 'string', enum: TOPIC_IDS }, why: { type: 'string' } } },
    },
    message: { type: 'string', description: 'One short encouraging sentence.' },
  },
};

const PLAN_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['analysis', 'sets'],
  properties: { analysis: ANALYSIS, sets: { type: 'array', items: SET } },
};

export function planRequest() {
  return {
    schema: PLAN_SCHEMA,
    prompt: `Here are my English results so far:

${resultsSummary()}

Please make my study plan for this cycle.
1. analysis: be honest and kind. What am I good at, and what should I focus on now? Choose 2-4 focus topics: my weakest topics at or below my level first, then the next topics I'm ready for. Don't choose topics I have mastered.
2. sets: exactly 3 exercise sets of 8 exercises each.
   - Set 1: the most important focus topic, at its current difficulty.
   - Set 2: the next focus topic(s), at their current difficulty.
   - Set 3: all focus topics mixed, one step harder.
   Each set needs a short intro reminding me of the rule with 2 examples.
Use my mistakes to target exactly what I get wrong, without copying the same sentences.
Exercise rules:
- Mix the three types: about 50% fill_blank, 30% build_sentence (drag and drop), 20% multiple_choice.
- For build_sentence, give 4-14 tiles, punctuation attached to words, and make sure only one order is correct.
- For fill_blank, list every accepted answer (contractions and full forms).
- For multiple_choice, only one option may be correct.`,
  };
}

const CHECKPOINT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['feedback', 'test'],
  properties: {
    feedback: {
      type: 'object', additionalProperties: false,
      required: ['summary', 'improved', 'still_working_on', 'message'],
      properties: {
        summary: { type: 'string', description: '2-3 honest sentences about how this cycle went.' },
        improved: { type: 'array', items: { type: 'string' }, description: 'What got better, specific. Empty if nothing did.' },
        still_working_on: { type: 'array', items: { type: 'string' }, description: 'What still needs work, specific and kind.' },
        message: { type: 'string' },
      },
    },
    test: SET,
  },
};

export function checkpointRequest() {
  const c = cycle();
  return {
    schema: CHECKPOINT_SCHEMA,
    prompt: `I finished the exercises of learning cycle ${c.n}. The focus was: ${(c.analysis?.focus || []).map(f => f.topic).join(', ') || 'my weak topics'}.

My results in this cycle:
${setsSummary(c)}

Background, all my results:
${resultsSummary()}

Please:
1. feedback: an honest, encouraging review of this cycle: what improved, what I'm still working on.
2. test: a checkpoint test of 15 exercises to see where I need to continue. About 10 on this cycle's focus topics (especially what I got wrong) and about 5 on other topics at my level, to check I haven't forgotten them. Start a little easier, end a little harder. The intro is one encouraging sentence. Hints can be empty: the test has no hints.
Exercise rules:
- Mix the three types: about 50% fill_blank, 30% build_sentence (drag and drop), 20% multiple_choice.
- For build_sentence, give 4-14 tiles, punctuation attached to words, and make sure only one order is correct.
- For fill_blank, list every accepted answer (contractions and full forms).
- For multiple_choice, only one option may be correct.`,
  };
}

const REPORT_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['summary', 'strengths', 'weaknesses', 'next_steps', 'message'],
  properties: {
    summary: { type: 'string' },
    strengths: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['topic', 'evidence'], properties: { topic: { type: 'string' }, evidence: { type: 'string' } } } },
    weaknesses: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['topic', 'evidence', 'advice'], properties: { topic: { type: 'string' }, evidence: { type: 'string' }, advice: { type: 'string' } } } },
    next_steps: { type: 'array', items: { type: 'string' }, description: '2-4 concrete next steps, most important first.' },
    message: { type: 'string' },
  },
};

export function reportRequest() {
  return {
    schema: REPORT_SCHEMA,
    prompt: `Here are all my English results:

${resultsSummary()}

Write me an honest report on my strengths and weaknesses. Base every point on the evidence above (scores, test results, the kind of mistakes I make), and say what the evidence is. For each weakness, give one practical piece of advice. Then 2-4 next steps. Be encouraging, but don't hide problems.`,
  };
}

// ---------- applying Claude's replies ----------
function cleanAnalysis(a) {
  a = a || {};
  return {
    summary: String(a.summary || ''),
    strengths: (a.strengths || []).map(String),
    focus: (a.focus || []).filter(f => f && TOPIC_IDS.includes(f.topic)).map(f => ({ topic: f.topic, why: String(f.why || '') })),
    message: String(a.message || ''),
  };
}

export function applyPlan(json) {
  const sets = (json?.sets || []).map(x => { try { return sanitizeSet(x); } catch { return null; } }).filter(Boolean);
  if (!sets.length) throw new Error('Claude\'s reply had no usable exercise sets. Please try again.');
  const c = cycle();
  c.analysis = cleanAnalysis(json.analysis);
  c.sets = sets.map(x => ({ ...x, result: null }));
  c.stage = 'practice';
  store.save();
}

export function applyCheckpoint(json) {
  const test = sanitizeSet(json?.test);
  const f = json?.feedback || {};
  const c = cycle();
  c.feedback = {
    summary: String(f.summary || ''), improved: (f.improved || []).map(String),
    still_working_on: (f.still_working_on || []).map(String), message: String(f.message || ''),
  };
  c.checkpoint = { ...test, result: null };
  c.stage = 'checkpoint';
  store.save();
}

// Built-in versions, for when Claude isn't available.
export function builtInPlan() {
  const focus = store.suggestedTopics(3);
  const c = cycle();
  c.analysis = {
    summary: 'This plan was made by the app from your results (without Claude).',
    strengths: TOPICS.filter(t => store.isMastered(t.id) || (store.topicState(t.id).lastTestAcc ?? 0) >= 0.8).slice(0, 4).map(t => t.name),
    focus: focus.map(t => ({ topic: t.id, why: `Your difficulty here is ${store.topicState(t.id).difficulty}/10.` })),
    message: 'Step by step, every set counts.',
  };
  const mk = (list, per, title) => ({ title, intro: list.map(t => t.about).join(' '), exercises: list.flatMap(t => store.pickFromBank(t.id, per)), result: null });
  c.sets = [
    mk([focus[0]], 8, focus[0].name),
    mk(focus.slice(1, 3).length ? focus.slice(1, 3) : [focus[0]], 4, focus.slice(1, 3).map(t => t.name).join(' + ') || focus[0].name),
    mk(focus, 3, 'Mixed practice'),
  ];
  c.stage = 'practice';
  store.save();
}

export function builtInCheckpoint() {
  const c = cycle();
  const focus = (c.analysis?.focus || []).map(f => topicById(f.topic)).filter(Boolean);
  const others = store.unlockedTopics().filter(t => !focus.includes(t)).sort(() => Math.random() - 0.5).slice(0, 3);
  const exercises = [...focus.flatMap(t => store.pickFromBank(t.id, 3)), ...others.flatMap(t => store.pickFromBank(t.id, 2))];
  c.feedback = { summary: 'Made by the app from your results (without Claude).', improved: [], still_working_on: [], message: 'Do your best, and take your time.' };
  c.checkpoint = { title: `Checkpoint test, cycle ${c.n}`, intro: 'Focus topics and a few others, to check what has stuck.', exercises: store.shuffle(exercises), result: null };
  c.stage = 'checkpoint';
  store.save();
}

// ---------- recording results ----------
function summarise(items) {
  const perTopic = {};
  for (const it of items) {
    perTopic[it.topic] ??= [0, 0];
    perTopic[it.topic][1]++;
    if (it.correct) perTopic[it.topic][0]++;
  }
  return {
    score: items.filter(i => i.correct).length, total: items.length, perTopic,
    wrong: items.filter(i => !i.correct).map(i => ({ topic: i.topic, text: i.exercise.text || i.exercise.instruction, given: i.given, expected: i.expected })),
  };
}

export function setDone(index, items) {
  const c = cycle();
  c.sets[index].result = summarise(items);
  if (c.sets.every(x => x.result)) c.stage = 'review';
  store.save();
}

export function checkpointDone(items) {
  const s = store.get();
  const c = cycle();
  c.checkpoint.result = summarise(items);
  const practice = c.sets.reduce((a, x) => [a[0] + x.result.score, a[1] + x.result.total], [0, 0]);
  s.cycles.push({
    n: c.n, startedAt: c.startedAt, endedAt: new Date().toISOString(),
    focus: (c.analysis?.focus || []).map(f => f.topic),
    practiceScore: `${practice[0]}/${practice[1]}`,
    checkpointScore: `${c.checkpoint.result.score}/${c.checkpoint.result.total}`,
    analysis: c.analysis, feedback: c.feedback, checkpoint: c.checkpoint.result, level: s.level,
  });
  s.cycle = null;
  store.save();
  return cycle(); // the next cycle: 'start', or 'levelup' when you've mastered your level
}

export function examDone(items) {
  const r = summarise(items);
  const passed = r.score / r.total >= store.EXAM_PASS;
  const s = store.get();
  s.cycles.push({
    n: cycle().n, startedAt: cycle().startedAt, endedAt: new Date().toISOString(), focus: [],
    practiceScore: '-', checkpointScore: '-', exam: { level: s.level, score: r.score, total: r.total, passed }, level: s.level,
  });
  const newLevel = passed ? store.levelUp() : null;
  s.cycle = null;
  store.save();
  if (!passed) {
    // Back to a normal cycle, focused on what the exam showed.
    const c = cycle();
    c.stage = 'start';
    store.save();
  }
  return { ...r, passed, newLevel };
}

// ---------- strengths and weaknesses (no Claude needed) ----------
export function topicReport() {
  return TOPICS.map(t => {
    const ts = store.topicState(t.id);
    const recent = ts.recent.length ? ts.recent.reduce((a, b) => a + b, 0) / ts.recent.length : null;
    const evidence = ts.recent.length;
    let status;
    if (!evidence) status = 'new';
    else if (store.isMastered(t.id)) status = 'mastered';
    else if (recent >= 0.8 && (ts.lastTestAcc ?? 1) >= 0.67) status = 'strong';
    else if (recent >= 0.5) status = 'developing';
    else status = 'weak';
    // Trend: compare the last 5 answers with the 5 before.
    const last = ts.recent.slice(-5), before = ts.recent.slice(-10, -5);
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const trend = last.length >= 3 && before.length >= 3 ? Math.sign(Math.round((avg(last) - avg(before)) * 10)) : 0;
    return { t, ts, recent, evidence, status, trend };
  });
}

export const STATUS = {
  mastered: { label: 'Mastered', icon: '🏆', note: 'Confirmed by a test at difficulty 6+.' },
  strong: { label: 'Strong', icon: '💪', note: 'You usually get these right.' },
  developing: { label: 'Getting there', icon: '🌱', note: 'Right more often than not; keep practising.' },
  weak: { label: 'Needs work', icon: '🎯', note: 'Where you will improve fastest.' },
  new: { label: 'Not started', icon: '⏳', note: 'No answers yet.' },
};

export { TIERS, BANK, EXERCISE };

// ---------- Claude's replies added straight to the app ----------
// deliveries.json (next to index.html) holds replies Claude wrote for you in a
// chat, so you don't have to paste them back. Each one is added once, and only
// when the app is at the step it was written for.
// Returns 'added', 'skip' (too late: that step is done) or 'wait' (not yet).
export function applyDelivery(d) {
  const s = store.get();
  if (!s.level || !s.placement) return 'wait';   // do the grammar check first
  const c = cycle();
  if (d.level && s.level && d.level !== s.level) return c.n > d.cycle ? 'skip' : 'wait';
  if (c.n > d.cycle) return 'skip';
  if (c.n < d.cycle) return 'wait';
  if (d.kind === 'plan') {
    if (c.stage !== 'start') return c.stage === 'levelup' ? 'wait' : 'skip';
    applyPlan(d.reply);
    return 'added';
  }
  if (d.kind === 'checkpoint') {
    if (c.stage === 'review') { applyCheckpoint(d.reply); return 'added'; }
    return c.stage === 'checkpoint' ? 'skip' : 'wait';
  }
  return 'skip';
}
