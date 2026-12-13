// Everything is saved in this browser only (localStorage).
import { TOPICS, LEVELS } from './content.js';

const KEY = 'english-coach-v1';
const KEY_API = 'english-coach-api-key';

function blank() {
  return {
    level: null,            // CEFR estimate from the placement test, e.g. 'A2'
    placement: null,        // { date, score, total, byTopic: {id: [right, total]} }
    topics: {},             // id -> { difficulty 1..10, attempts, correct, lastPractised }
    mistakes: [],           // recent wrong answers, newest first (max 40)
    sessions: [],           // finished practice / test sessions (max 100)
    writings: [],           // writing submissions with feedback (max 30)
    savedSets: [],          // generated sets you can redo (max 30)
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

export function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function get() { return state; }

export function reset() {
  state = blank();
  save();
}

export function exportData() {
  return JSON.stringify(state, null, 2);
}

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

export function topicState(id) {
  if (!state.topics[id]) state.topics[id] = { difficulty: 1, attempts: 0, correct: 0, lastPractised: null };
  return state.topics[id];
}

// Placement result -> level and starting difficulty per topic.
export function applyPlacement(results) {
  // results: [{topic, level, correct}]
  const byLevel = {};
  const byTopic = {};
  for (const r of results) {
    byLevel[r.level] ??= [0, 0];
    byLevel[r.level][1]++;
    if (r.correct) byLevel[r.level][0]++;
    byTopic[r.topic] ??= [0, 0];
    byTopic[r.topic][1]++;
    if (r.correct) byTopic[r.topic][0]++;
  }
  // Highest level where you got at least 60%, and every level below it too.
  let level = 'A1';
  for (const l of LEVELS) {
    const [ok, n] = byLevel[l] || [0, 0];
    if (!n) continue;
    if (ok / n >= 0.6) level = l; else break;
  }
  const levelIdx = LEVELS.indexOf(level);
  for (const t of TOPICS) {
    const ts = topicState(t.id);
    const tIdx = LEVELS.indexOf(t.level);
    const [ok, n] = byTopic[t.id] || [0, 0];
    let d = tIdx <= levelIdx ? 3 : 1;
    if (n) d = ok === n ? Math.max(d, 4) : Math.min(d, 2);
    ts.difficulty = d;
  }
  const score = results.filter(r => r.correct).length;
  state.level = level;
  state.placement = { date: new Date().toISOString(), score, total: results.length, byTopic };
  save();
  return level;
}

// After a session: move difficulty up or down per topic.
export function recordSession({ kind, title, items }) {
  // items: [{topic, correct, exercise, given}]
  const perTopic = {};
  for (const it of items) {
    perTopic[it.topic] ??= [0, 0];
    perTopic[it.topic][1]++;
    if (it.correct) perTopic[it.topic][0]++;
    if (!it.correct) {
      state.mistakes.unshift({
        date: new Date().toISOString(),
        topic: it.topic,
        text: it.exercise.text || it.exercise.instruction,
        given: it.given,
        expected: it.expected,
      });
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
    const step = kind === 'test' ? 2 : 1;
    if (acc >= 0.8) ts.difficulty = Math.min(10, ts.difficulty + step);
    else if (acc < 0.5) ts.difficulty = Math.max(1, ts.difficulty - 1);
    changes[id] = [before, ts.difficulty];
  }
  const score = items.filter(i => i.correct).length;
  state.sessions.unshift({ date: new Date().toISOString(), kind, title, score, total: items.length, changes });
  state.sessions = state.sessions.slice(0, 100);
  maybeLevelUp();
  save();
  return changes;
}

// If every topic at your level is at difficulty 6+, move your level up.
function maybeLevelUp() {
  if (!state.level) return;
  const idx = LEVELS.indexOf(state.level);
  if (idx >= LEVELS.length - 1) return;
  const atLevel = TOPICS.filter(t => LEVELS.indexOf(t.level) <= idx);
  if (atLevel.every(t => topicState(t.id).difficulty >= 6)) state.level = LEVELS[idx + 1];
}

// The topics to practise next: unlocked, weakest first.
export function suggestedTopics(n = 3) {
  const idx = LEVELS.indexOf(state.level || 'A1');
  const unlocked = TOPICS.filter(t => LEVELS.indexOf(t.level) <= idx + 1);
  return unlocked
    .map(t => ({ t, s: topicState(t.id) }))
    .sort((a, b) => a.s.difficulty - b.s.difficulty || LEVELS.indexOf(a.t.level) - LEVELS.indexOf(b.t.level))
    .slice(0, n)
    .map(x => x.t);
}

export function addSavedSet(set, meta) {
  state.savedSets.unshift({ id: Date.now().toString(36), date: new Date().toISOString(), meta, set });
  state.savedSets = state.savedSets.slice(0, 30);
  save();
}

export function addWriting(entry) {
  state.writings.unshift({ date: new Date().toISOString(), ...entry });
  state.writings = state.writings.slice(0, 30);
  save();
}
