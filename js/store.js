// Everything is saved in this browser only (localStorage).
import { TOPICS, LEVELS, tierOf } from './content.js';
import { BANK } from './bank/index.js';

const KEY = 'english-coach-v1';
const KEY_API = 'english-coach-api-key';
const DAY = 86400000;

// Spaced repetition: how many days until a wrong answer comes back, per box.
const BOX_DAYS = [1, 3, 7, 14, 30];
// How often the plan asks for a mixed test, and a full grammar check.
export const TEST_EVERY_DAYS = 7;
export const TEST_EVERY_SESSIONS = 6;
export const CHECK_EVERY_DAYS = 30;

function blank() {
  return {
    level: null,            // CEFR estimate, e.g. 'A2'
    placement: null,        // last full grammar check: { date, score, total, byTopic, skipped? }
    checkInProgress: null,  // a grammar check you can resume
    topics: {},             // id -> { difficulty 1..10, attempts, correct, lastPractised, interval, nextReview }
    reviewQueue: [],        // wrong answers to revise: { key, exercise, box, due }
    seen: {},               // bank exercise id -> last date seen
    mistakes: [],           // recent wrong answers, newest first (max 40), sent to Claude
    sessions: [],           // finished practice / revision / test sessions (max 200)
    writings: [],           // writing submissions with feedback (max 30)
    savedSets: [],          // sets made by Claude, to redo (max 30)
    days: [],               // dates (YYYY-MM-DD) with at least one session, for the streak
    cycle: null,            // the current learning cycle with Claude (see coach.js)
    cycles: [],             // finished cycles
    levelHistory: [],       // { level, date } each time you move up
    delivered: [],          // ids from deliveries.json already added (or skipped)
  };
}

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...blank(), ...JSON.parse(raw) } : blank();
  } catch {
    return blank();
  }
}

export function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
export function get() { return state; }
export function reset() { state = blank(); save(); }
export function exportData() { return JSON.stringify(state, null, 2); }
export function importData(text) {
  const data = JSON.parse(text);
  if (typeof data !== 'object' || !data) throw new Error('Not a valid backup file.');
  state = { ...blank(), ...data };
  save();
}

export function apiKey() { return localStorage.getItem(KEY_API) || ''; }
export function setApiKey(k) {
  if (k) localStorage.setItem(KEY_API, k.trim());
  else localStorage.removeItem(KEY_API);
}

// ---------- dates ----------
export function today() { return dayKey(new Date()); }
export function dayKey(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}
function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / DAY);
}

export function topicState(id) {
  if (!state.topics[id]) state.topics[id] = { difficulty: 1, attempts: 0, correct: 0, lastPractised: null, interval: 0, nextReview: null };
  const ts = state.topics[id];
  ts.recent ??= [];          // last 20 answers, 1 = right, 0 = wrong
  ts.lastTestAcc ??= null;   // share right in the last test / check / exam
  return ts;
}

// ---------- full grammar check ----------
// Same for every topic: one easy, one medium and one hard question, and each
// topic gets one fill-in, one drag-and-drop and one multiple-choice question.
// Easy questions come first, then medium, then hard; topics are mixed.
export function buildCheck() {
  const types = ['fill_blank', 'build_sentence', 'multiple_choice'];
  const byTier = [[], [], []];
  for (const t of TOPICS) {
    const pool = BANK.filter(e => e.topic === t.id);
    const order = shuffle(types);
    for (let tier = 0; tier < 3; tier++) {
      const options = pool.filter(e => tierOf(e.d) === tier && e.type === order[tier]);
      byTier[tier].push(pick(options).id);
    }
  }
  return byTier.flatMap(ids => shuffle(ids));
}

export function startCheck() {
  state.checkInProgress = { ids: buildCheck(), answers: [], started: new Date().toISOString() };
  save();
  return state.checkInProgress;
}

export function saveCheckAnswer(ans) {
  state.checkInProgress.answers.push(ans);
  save();
}

export function abandonCheck() { state.checkInProgress = null; save(); }

// answers: [{ id, topic, tier, correct, given, expected }]
export function finishCheck(answers) {
  const byTopic = {};
  for (const a of answers) {
    byTopic[a.topic] ??= { right: 0, total: 0, tiers: [null, null, null] };
    byTopic[a.topic].total++;
    if (a.correct) byTopic[a.topic].right++;
    byTopic[a.topic].tiers[a.tier] = a.correct;
  }
  // Level: highest CEFR level where you got 60%+ of the easy and medium questions
  // on that level's topics, with every level below also at 60%+. Hard questions
  // go beyond a topic's own level, so they set the topic difficulty, not the level.
  let level = 'A1';
  for (const l of LEVELS) {
    const qs = answers.filter(a => a.tier < 2 && TOPICS.find(t => t.id === a.topic)?.level === l);
    if (!qs.length) continue;
    if (qs.filter(a => a.correct).length / qs.length >= 0.6) level = l; else break;
  }
  const t0 = today();
  for (const t of TOPICS) {
    const r = byTopic[t.id];
    if (!r) continue;
    const [e, m, h] = r.tiers;
    const points = (e ? 1 : 0) + (m ? 2 : 0) + (h ? 3 : 0); // 0..6
    const ts = topicState(t.id);
    ts.difficulty = [1, 2, 3, 4, 5, 6, 7][points];
    ts.lastTestAcc = r.right / r.total;
    ts.recent = [...ts.recent, ...r.tiers.filter(v => v !== null).map(v => (v ? 1 : 0))].slice(-20);
    // Weak topics come up first in the plan; strong ones a bit later.
    ts.interval = points <= 2 ? 0 : points <= 4 ? 2 : 5;
    ts.nextReview = addDays(t0, ts.interval);
  }
  // Wrong answers go into the revision queue.
  for (const a of answers.filter(x => !x.correct)) addToReview(BANK.find(e => e.id === a.id));
  for (const a of answers) state.seen[a.id] = t0;

  const score = answers.filter(a => a.correct).length;
  state.level = level;
  state.placement = { date: new Date().toISOString(), score, total: answers.length, byTopic, answers };
  state.checkInProgress = null;
  state.sessions.unshift({ date: new Date().toISOString(), kind: 'check', title: 'Full grammar check', score, total: answers.length, changes: {},
    answers: answers.map(a => answerRecord({ ...a, exercise: BANK.find(e => e.id === a.id) || {} })) });
  markDay();
  save();
  return level;
}

export function skipToBeginner() {
  for (const t of TOPICS) {
    const ts = topicState(t.id);
    ts.difficulty = 1;
    ts.interval = 0;
    ts.nextReview = t.level === 'A1' ? today() : null;
  }
  state.level = 'A1';
  state.placement = { date: new Date().toISOString(), score: 0, total: 0, byTopic: {}, skipped: true };
  save();
}

// ---------- sessions ----------
// items: [{ topic, correct, exercise, given, expected, reviewKey? }]
export function recordSession({ kind, title, items }) {
  const perTopic = {};
  const t0 = today();
  for (const it of items) {
    if (TOPICS.some(t => t.id === it.topic)) {
      const tsr = topicState(it.topic);
      tsr.recent = [...tsr.recent, it.correct ? 1 : 0].slice(-20);
    }
    perTopic[it.topic] ??= [0, 0];
    perTopic[it.topic][1]++;
    if (it.correct) perTopic[it.topic][0]++;
    if (it.exercise.id && BANK.some(b => b.id === it.exercise.id)) state.seen[it.exercise.id] = t0;
    // Revision queue: right answers move up a box, wrong ones go back to box 0.
    const key = reviewKey(it.exercise);
    const existing = state.reviewQueue.find(r => r.key === key);
    if (it.correct && existing) {
      existing.box++;
      if (existing.box >= BOX_DAYS.length) state.reviewQueue = state.reviewQueue.filter(r => r !== existing);
      else existing.due = addDays(t0, BOX_DAYS[existing.box]);
    }
    if (!it.correct) {
      addToReview(it.exercise);
      state.mistakes.unshift({ date: new Date().toISOString(), topic: it.topic, text: it.exercise.text || it.exercise.instruction, given: it.given, expected: it.expected });
    }
  }
  state.mistakes = state.mistakes.slice(0, 40);
  const changes = {};
  for (const [id, [ok, n]] of Object.entries(perTopic)) {
    if (!TOPICS.some(t => t.id === id)) continue;
    const ts = topicState(id);
    ts.attempts += n;
    ts.correct += ok;
    ts.lastPractised = new Date().toISOString();
    const acc = ok / n;
    const before = ts.difficulty;
    const isTest = TEST_KINDS.includes(kind);
    const step = isTest ? 2 : 1;
    if (isTest) ts.lastTestAcc = acc;
    if (acc >= 0.8) {
      ts.difficulty = Math.min(10, ts.difficulty + step);
      ts.interval = Math.min(30, Math.max(1, ts.interval * 2 || 1));
    } else if (acc < 0.5) {
      ts.difficulty = Math.max(1, ts.difficulty - 1);
      ts.interval = 1;
    } else {
      ts.interval = Math.max(1, ts.interval);
    }
    ts.nextReview = addDays(t0, ts.interval);
    changes[id] = [before, ts.difficulty];
  }
  const score = items.filter(i => i.correct).length;
  state.sessions.unshift({ date: new Date().toISOString(), kind, title, score, total: items.length, changes, answers: items.map(answerRecord) });
  state.sessions = state.sessions.slice(0, 200);
  // Keep every answer for the 60 most recent sessions (enough to look back, small enough to store).
  state.sessions.slice(60).forEach(x => delete x.answers);
  markDay();
  save();
  return changes;
}

// What we keep of one answer, so you can look at it again later.
export function answerRecord(it) {
  const ex = it.exercise;
  return {
    topic: it.topic, correct: it.correct, given: it.given, expected: it.expected,
    type: ex.type, instruction: ex.instruction, text: ex.text || '', explanation: ex.explanation || '',
    blanks: ex.type === 'fill_blank' ? ex.blanks : undefined,
  };
}

function reviewKey(ex) { return ex.id || (ex.text + '|' + ex.instruction + '|' + (ex.words || []).join(' ')); }

function addToReview(ex) {
  if (!ex) return;
  const key = reviewKey(ex);
  const existing = state.reviewQueue.find(r => r.key === key);
  const due = addDays(today(), BOX_DAYS[0]);
  if (existing) { existing.box = 0; existing.due = due; return; }
  state.reviewQueue.push({ key, exercise: ex, box: 0, due });
  state.reviewQueue = state.reviewQueue.slice(-200);
}

function markDay() {
  const t = today();
  if (!state.days.includes(t)) state.days.push(t);
  state.days = state.days.slice(-400);
}

export function streak() {
  let n = 0;
  let d = today();
  if (!state.days.includes(d)) d = addDays(d, -1); // today not done yet: count up to yesterday
  while (state.days.includes(d)) { n++; d = addDays(d, -1); }
  return n;
}

export const TEST_KINDS = ['test', 'check', 'exam'];

// ---------- mastery and levels ----------
// A topic is mastered when you work at difficulty 6+ AND scored 80%+ on it in
// your last test. Practice alone is not enough: a test has to confirm it.
export function isMastered(id) {
  const ts = topicState(id);
  return ts.difficulty >= 6 && ts.lastTestAcc !== null && ts.lastTestAcc >= 0.8;
}

export function topicsForLevel(level = state.level || 'A1') {
  const idx = LEVELS.indexOf(level);
  return TOPICS.filter(t => LEVELS.indexOf(t.level) <= idx);
}

export function levelProgress(level = state.level || 'A1') {
  const list = topicsForLevel(level);
  const mastered = list.filter(t => isMastered(t.id));
  return { level, total: list.length, mastered: mastered.length, missing: list.filter(t => !isMastered(t.id)) };
}

export function nextLevel() {
  const idx = LEVELS.indexOf(state.level || 'A1');
  // B2 is the highest level the topic list covers.
  return idx < LEVELS.indexOf('B2') ? LEVELS[idx + 1] : null;
}

export function levelReady() {
  const p = levelProgress();
  return Boolean(nextLevel()) && p.total > 0 && p.mastered === p.total;
}

// Level-up exam: every topic of your current level, tested the same balanced
// way as the grammar check (easy, medium, hard; one of each type).
export function buildExam() {
  const level = state.level || 'A1';
  const list = TOPICS.filter(t => t.level === level);
  const types = ['fill_blank', 'build_sentence', 'multiple_choice'];
  const byTier = [[], [], []];
  for (const t of list) {
    const pool = BANK.filter(e => e.topic === t.id);
    const order = shuffle(types);
    for (let tier = 0; tier < 3; tier++) {
      const unseen = pool.filter(e => tierOf(e.d) === tier && e.type === order[tier]);
      byTier[tier].push(pick(unseen));
    }
  }
  return byTier.flatMap(x => shuffle(x));
}

export const EXAM_PASS = 0.8;

export function levelUp() {
  const next = nextLevel();
  if (!next) return null;
  state.level = next;
  state.levelHistory.push({ level: next, date: new Date().toISOString() });
  save();
  return next;
}

// ---------- the plan ----------
export function unlockedTopics() {
  const idx = LEVELS.indexOf(state.level || 'A1');
  return TOPICS.filter(t => LEVELS.indexOf(t.level) <= idx + 1);
}

// New learning: unlocked topics, weakest first.
export function suggestedTopics(n = 3) {
  return unlockedTopics()
    .map(t => ({ t, s: topicState(t.id) }))
    .sort((a, b) => a.s.difficulty - b.s.difficulty || LEVELS.indexOf(a.t.level) - LEVELS.indexOf(b.t.level))
    .slice(0, n)
    .map(x => x.t);
}

export function dueReviews(on = today()) {
  return state.reviewQueue.filter(r => r.due <= on);
}

export function dueTopics(on = today()) {
  return unlockedTopics().filter(t => {
    const s = topicState(t.id);
    return s.nextReview && s.nextReview <= on;
  });
}

export function testDue() {
  const last = state.sessions.find(s => s.kind === 'test' || s.kind === 'check');
  if (!last) return state.sessions.length >= 3;
  const since = state.sessions.indexOf(last);
  return since >= TEST_EVERY_SESSIONS || daysBetween(dayKey(last.date), today()) >= TEST_EVERY_DAYS;
}

export function nextTestDate() {
  const last = state.sessions.find(s => s.kind === 'test' || s.kind === 'check');
  return last ? addDays(dayKey(last.date), TEST_EVERY_DAYS) : today();
}

export function nextCheckDate() {
  return state.placement && !state.placement.skipped ? addDays(dayKey(state.placement.date), CHECK_EVERY_DAYS) : today();
}

// ---------- picking exercises from the bank ----------
export function pickFromBank(topicId, n) {
  const ts = topicState(topicId);
  const pool = BANK.filter(e => e.topic === topicId);
  const scored = pool.map(e => ({
    e,
    // Close to your difficulty, not seen recently, a little randomness.
    score: Math.abs(e.d - ts.difficulty) * 2 + (state.seen[e.id] ? 3 - Math.min(3, daysBetween(state.seen[e.id], today()) / 3) : 0) + Math.random() * 1.5,
  }));
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, n).map(x => x.e).sort((a, b) => a.d - b.d);
}

export function addSavedSet(set, meta) {
  state.savedSets.unshift({ id: Date.now().toString(36), date: new Date().toISOString(), meta, set });
  state.savedSets = state.savedSets.slice(0, 30);
  save();
}

export function addWriting(entry) {
  state.writings.unshift({ date: new Date().toISOString(), ...entry });
  state.writings = state.writings.slice(0, 30);
  markDay();
  save();
}

// ---------- utils ----------
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
export { shuffle };
