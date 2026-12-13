import { TOPICS, LEVELS, TIERS, topicById, tierOf } from './content.js';
import { BANK, bankById } from './bank/index.js';
import * as store from './store.js';
import * as claude from './claude.js';
import { render, h } from './exercises.js';

const main = document.getElementById('main');

// Clear the old Quire offline cache that GitHub Pages may still serve.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
  if (window.caches) caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(() => {});
}

// ---------- helpers ----------
function view(...children) {
  main.replaceChildren(...children.flat().filter(Boolean));
  window.scrollTo(0, 0);
}
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
function card(...c) { return h('section', { class: 'card' }, ...c); }
function btn(label, onclick, cls = 'btn') { return h('button', { class: cls, type: 'button', onclick }, label); }
function difficultyBar(d) {
  return h('span', { class: 'diff', title: `Difficulty ${d}/10` },
    h('span', { class: 'diff-fill', style: `width:${d * 10}%` }), h('span', { class: 'diff-label' }, `${d}/10`));
}
function fmtDate(iso) { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
function fmtDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
function needKey() {
  if (store.apiKey()) return false;
  view(card(
    h('h2', {}, 'Connect Claude first'),
    h('p', {}, 'New exercises from Claude and writing feedback need your Claude API key. It is saved only in this browser. Everything else (the grammar check, built-in practice, revision and tests) works without it.'),
    btn('Open settings', () => go('#/settings'), 'btn primary'), ' ',
    btn('Back', () => history.back()),
  ));
  return true;
}
function topicsWithDifficulty(list) {
  return list.map(t => ({ ...t, difficulty: store.topicState(t.id).difficulty }));
}
function plural(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }

// ---------- Home ----------
function home() {
  const s = store.get();
  if (s.checkInProgress) {
    const done = s.checkInProgress.answers.length;
    const total = s.checkInProgress.ids.length;
    return view(card(
      h('h1', {}, 'Your grammar check is waiting'),
      h('p', { class: 'lead' }, `You have answered ${done} of ${total} questions. Carry on where you stopped.`),
      h('div', { class: 'progress' }, h('div', { class: 'progress-fill', style: `width:${(done / total) * 100}%` })),
      h('div', { class: 'actions' },
        btn('Continue the check', () => go('#/check'), 'btn primary big'),
        btn('Start again', () => { store.startCheck(); go('#/check'); }, 'btn ghost'),
        s.placement ? btn('Cancel it', () => { store.abandonCheck(); go('#/home'); }, 'btn ghost') : null),
    ));
  }
  if (!s.placement) {
    return view(
      card(
        h('h1', {}, 'Welcome to your English Coach'),
        h('p', { class: 'lead' }, `First, a full grammar check: ${TOPICS.length * 3} questions covering all ${TOPICS.length} topics: every tense, prepositions, question tags, articles, conditionals, the passive and more.`),
        h('ul', { class: 'bullets' },
          h('li', {}, 'Every topic gets exactly the same test: one easy, one medium and one hard question, one of each exercise type. No topic counts more than another.'),
          h('li', {}, 'You won\'t see the answers until the end, so the result shows what you really know.'),
          h('li', {}, 'If you don\'t know, press "I don\'t know". It is better than guessing, and nobody is judging.'),
          h('li', {}, 'It takes about 30–40 minutes. You can stop at any time and continue later.')),
        btn('Start the grammar check', () => { store.startCheck(); go('#/check'); }, 'btn primary big'),
      ),
      card(
        h('h3', {}, 'Prefer to start from the very beginning?'),
        h('p', {}, 'Skip the check and start at A1 with the basics. You can take the check later from the Progress page.'),
        btn('Start from scratch (A1)', () => { store.skipToBeginner(); go('#/home'); }),
      ),
    );
  }

  const reviews = store.dueReviews();
  const due = store.dueTopics();
  const next = store.suggestedTopics(2);
  const testDue = store.testDue();
  const checkDue = store.nextCheckDate() <= store.today();
  const streak = store.streak();
  const recent = s.sessions.slice(0, 5);

  const tasks = [];
  if (reviews.length || due.length) {
    tasks.push(h('li', { class: 'task' },
      h('div', {}, h('strong', {}, '🔁 Revision'),
        h('div', { class: 'muted small' }, [
          reviews.length ? plural(reviews.length, 'earlier mistake') + ' to try again' : null,
          due.length ? 'topics due: ' + due.slice(0, 4).map(t => t.name).join(', ') + (due.length > 4 ? '…' : '') : null,
        ].filter(Boolean).join(' · '))),
      btn('Start', () => startRevision(), 'btn primary')));
  }
  tasks.push(h('li', { class: 'task' },
    h('div', {}, h('strong', {}, '✏️ Learn and practise'),
      h('div', { class: 'muted small' }, next.map(t => `${t.name} (${store.topicState(t.id).difficulty}/10)`).join(' · '))),
    h('div', { class: 'topic-actions' },
      btn('Practise', () => startBank(next), 'btn primary'),
      btn('✨ New from Claude', () => startGenerated(next, 'practice'), 'btn'))));
  if (testDue) {
    tasks.push(h('li', { class: 'task' },
      h('div', {}, h('strong', {}, '📝 Weekly test'), h('div', { class: 'muted small' }, 'Mixed topics, no hints. It shows what has really stuck.')),
      h('div', { class: 'topic-actions' },
        btn('Take test', () => startBankTest(), 'btn primary'),
        btn('✨ From Claude', () => startClaudeTest(), 'btn'))));
  }
  if (checkDue) {
    tasks.push(h('li', { class: 'task' },
      h('div', {}, h('strong', {}, '🧭 Monthly grammar check'), h('div', { class: 'muted small' }, 'The full check again, to measure your progress across every topic.')),
      btn('Start', () => { store.startCheck(); go('#/check'); }, 'btn primary')));
  }

  view(
    card(
      h('div', { class: 'stats' },
        stat('Level', s.level),
        stat('Day streak', streak ? `🔥 ${streak}` : '0'),
        stat('Sessions', s.sessions.length)),
    ),
    card(
      h('div', { class: 'row-between' }, h('h2', {}, 'Today\'s plan'), h('a', { href: '#/plan', class: 'small' }, 'See the next 14 days →')),
      h('ul', { class: 'tasks' }, tasks),
      !reviews.length && !due.length ? h('p', { class: 'muted small' }, 'No revision due today. Nice!') : null,
    ),
    card(
      h('h2', {}, 'Write something'),
      h('p', {}, 'Write a short text. Claude tells you what you did well, what to improve, and one clear next step.'),
      btn('✍️ Writing practice', () => go('#/write')),
    ),
    recent.length ? card(
      h('h2', {}, 'Recent'),
      h('ul', { class: 'list' }, recent.map(r => h('li', {},
        h('span', {}, `${kindIcon(r.kind)} ${r.title}`),
        h('span', { class: 'muted' }, `${r.score}/${r.total} · ${fmtDate(r.date)}`)))),
    ) : null,
  );
}
function kindIcon(k) { return { test: '📝', check: '🧭', revision: '🔁' }[k] || '✏️'; }

// ---------- Full grammar check ----------
function check() {
  const s = store.get();
  if (!s.checkInProgress) store.startCheck();
  const run = s.checkInProgress || store.get().checkInProgress;
  const total = run.ids.length;

  const show = () => {
    const i = run.answers.length;
    if (i >= total) return finish();
    const ex = bankById(run.ids[i]);
    const r = render(ex);
    const tier = tierOf(ex.d);
    let answered = false;
    const answer = (dontKnow) => {
      if (answered) return;
      answered = true;
      const res = dontKnow ? { correct: false, given: "(I don't know)", expected: expectedOf(ex) } : r.check();
      store.saveCheckAnswer({ id: ex.id, topic: ex.topic, tier, correct: res.correct, given: res.given, expected: res.expected });
      show();
    };
    view(card(
      h('div', { class: 'row-between' },
        h('span', { class: 'muted small' }, `Question ${i + 1} of ${total} · ${TIERS[tier]}`),
        btn('Pause', () => go('#/home'), 'btn small ghost')),
      h('div', { class: 'progress' }, h('div', { class: 'progress-fill', style: `width:${(i / total) * 100}%` })),
      h('p', { class: 'instruction' }, ex.instruction),
      r.el,
      h('div', { class: 'actions' },
        btn("I don't know", () => answer(true), 'btn ghost'),
        btn(i === total - 1 ? 'Finish' : 'Next →', () => answer(false), 'btn primary')),
    ));
    r.el.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); answer(false); }
    });
    r.focus?.();
  };
  const finish = () => {
    store.finishCheck(run.answers);
    checkResults();
  };
  show();
}
function expectedOf(ex) {
  if (ex.type === 'fill_blank') return ex.blanks.map(b => b[0]).join(' / ');
  if (ex.type === 'build_sentence') return ex.words.join(' ');
  return ex.options[ex.correct_option];
}

function checkResults() {
  const s = store.get();
  const p = s.placement;
  if (!p || p.skipped) return go('#/progress');
  const pct = Math.round((p.score / p.total) * 100);
  const rows = TOPICS.map(t => ({ t, r: p.byTopic[t.id] })).filter(x => x.r);
  const strong = rows.filter(x => x.r.right === 3 || (x.r.right === 2 && x.r.tiers[2]));
  const weak = rows.filter(x => x.r.right <= 1);
  const middle = rows.filter(x => !strong.includes(x) && !weak.includes(x));
  const wrong = (p.answers || []).filter(a => !a.correct);
  const tierCell = v => v === true ? '✅' : v === false ? '❌' : '–';
  const groups = [...new Set(TOPICS.map(t => t.group))];

  view(
    card(
      h('h1', {}, 'Your grammar check result'),
      h('p', { class: 'lead' }, `You answered ${p.score} of ${p.total} correctly (${pct}%). Your level is `, h('strong', {}, s.level), '.'),
      h('p', {}, levelMessage(s.level)),
    ),
    strong.length ? card(
      h('h2', {}, '💪 Your strengths'),
      h('p', { class: 'muted small' }, 'You got these right, including harder questions. Keep them fresh with light revision.'),
      h('ul', { class: 'pill-list ok' }, strong.map(x => h('li', {}, x.t.name))),
    ) : null,
    middle.length ? card(
      h('h2', {}, '🌱 Getting there'),
      h('p', { class: 'muted small' }, 'You know the basics here. Practice will make them solid.'),
      h('ul', { class: 'pill-list' }, middle.map(x => h('li', {}, x.t.name))),
    ) : null,
    weak.length ? card(
      h('h2', {}, '🎯 Focus areas'),
      h('p', { class: 'muted small' }, 'This is where you will improve fastest. They are first in your plan.'),
      h('ul', { class: 'pill-list warn' }, weak.map(x => h('li', {}, x.t.name))),
    ) : null,
    card(
      h('h2', {}, 'Every topic'),
      h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Topic'), h('th', {}, 'Easy'), h('th', {}, 'Medium'), h('th', {}, 'Hard'))),
        h('tbody', {}, groups.flatMap(g => [
          h('tr', { class: 'group-row' }, h('td', { colspan: '4' }, g)),
          ...rows.filter(x => x.t.group === g).map(x => h('tr', {},
            h('td', {}, x.t.name), ...x.r.tiers.map(v => h('td', {}, tierCell(v))))),
        ]))),
    ),
    wrong.length ? card(
      h('details', { class: 'review' },
        h('summary', {}, `See the ${plural(wrong.length, 'answer')} to learn from`),
        h('ul', {}, wrong.map(a => {
          const ex = bankById(a.id);
          return h('li', {},
            h('p', {}, h('span', { class: 'tag' }, topicById(a.topic).name), ' ', ex.text || ex.instruction),
            h('p', { class: 'small' }, 'You: ', h('span', { class: 'bad-text' }, a.given), ' · Correct: ', h('span', { class: 'ok-text' }, a.expected)),
            h('p', { class: 'small muted' }, ex.explanation));
        }))),
      h('p', { class: 'muted small' }, 'These questions are now in your revision queue. They come back tomorrow, then less often as you get them right.'),
    ) : null,
    card(
      h('h2', {}, 'What happens next'),
      h('p', {}, 'Your plan starts with your focus areas. Each day you\'ll revise earlier mistakes, practise a little, and every week there\'s a short test. In a month the app will ask you to take this check again, so you can see how far you\'ve come.'),
      h('div', { class: 'actions' },
        btn('Go to today\'s plan', () => go('#/home'), 'btn primary big'),
        btn('✨ Send my results to Claude for exercises', () => startGenerated(store.suggestedTopics(2), 'practice'))),
    ),
  );
}
function levelMessage(level) {
  return {
    A1: 'A1 is the foundation level. We\'ll build the basics step by step: present tenses, simple questions, in / on / at. Small, steady practice works best here.',
    A2: 'A2 means you can handle everyday English. Next we\'ll make your past and future forms solid and work on questions and articles.',
    B1: 'B1 means you are an independent user of English. Your next big steps are the perfect tenses, conditionals and question tags used naturally.',
    B2: 'B2 is a strong level. We\'ll polish the advanced structures (past perfect, reported speech, wishes) and remove small, persistent mistakes.',
    C1: 'C1 is an advanced level. We\'ll keep everything sharp and focus on precision and style.',
  }[level] || '';
}

// ---------- Topics ----------
function topics() {
  const s = store.get();
  const levelIdx = LEVELS.indexOf(s.level || 'A1');
  const groups = {};
  for (const t of TOPICS) (groups[t.group] ??= []).push(t);
  view(
    h('h1', {}, 'Topics'),
    h('p', { class: 'muted' }, `${BANK.length} built-in exercises, plus as many new ones from Claude as you like. Topics up to one level above yours are open. The bar shows your difficulty (1–10).`),
    Object.entries(groups).map(([g, list]) => card(
      h('h2', {}, g),
      h('ul', { class: 'topic-list' }, list.map(t => {
        const ts = store.topicState(t.id);
        const locked = LEVELS.indexOf(t.level) > levelIdx + 1;
        return h('li', { class: locked ? 'locked' : '' },
          h('div', {},
            h('div', {}, h('strong', {}, t.name), ' ', h('span', { class: 'tag' }, t.level)),
            h('div', { class: 'muted small' }, t.about),
            ts.nextReview ? h('div', { class: 'muted small' }, `Next revision: ${ts.nextReview <= store.today() ? 'today' : fmtDay(ts.nextReview)}`) : null),
          h('div', { class: 'topic-actions' },
            difficultyBar(ts.difficulty),
            btn(locked ? '🔒 Practise' : 'Practise', () => startBank([t]), 'btn small'),
            btn('✨ Claude', () => startGenerated([t], 'practice'), 'btn small ghost')));
      })),
    )),
  );
}

// ---------- Plan ----------
function plan() {
  const s = store.get();
  if (!s.placement) return go('#/home');
  const t0 = store.today();
  const testDate = store.testDue() ? t0 : store.nextTestDate();
  const checkDate = store.nextCheckDate();
  const days = [];
  for (let i = 0; i < 14; i++) {
    const d = store.addDays(t0, i);
    const prev = i === 0 ? '0000-00-00' : store.addDays(t0, i - 1);
    // Count only what becomes due on this day (today includes anything overdue).
    const reviews = s.reviewQueue.filter(r => r.due <= d && r.due > prev).length;
    const topicsDue = store.unlockedTopics().filter(t => {
      const n = store.topicState(t.id).nextReview;
      return n && n <= d && n > prev;
    });
    const items = [];
    if (reviews) items.push(`🔁 ${plural(reviews, 'mistake')} to revise`);
    if (topicsDue.length) items.push(`📚 Revise: ${topicsDue.map(t => t.name).join(', ')}`);
    if (d === testDate) items.push('📝 Weekly test');
    if (d === checkDate) items.push('🧭 Full grammar check');
    if (!items.length) items.push('✏️ Practise something new (about 10 minutes)');
    days.push(h('li', { class: i === 0 ? 'today' : '' }, h('div', { class: 'day' }, i === 0 ? 'Today' : fmtDay(d)), h('ul', {}, items.map(x => h('li', {}, x)))));
  }
  view(
    h('h1', {}, 'Your plan'),
    card(
      h('p', {}, 'The plan uses spaced repetition. A mistake comes back after 1 day, then 3, 7, 14 and 30 days as you keep getting it right. Topics you know well come back less often; topics you find hard come back sooner. There is a mixed test every week (or after 6 sessions), and the full grammar check every month.'),
      h('ul', { class: 'plan' }, days),
    ),
  );
}

// ---------- Starting sessions ----------
function startBank(topicList) {
  const per = Math.max(3, Math.round(10 / topicList.length));
  const exercises = topicList.flatMap(t => store.pickFromBank(t.id, per));
  play({
    title: topicList.map(t => t.name).join(' + '),
    intro: topicList.map(t => t.about).join(' '),
    exercises,
  }, 'practice');
}

function startRevision() {
  const reviews = store.dueReviews().slice(0, 12).map(r => r.exercise);
  const due = store.dueTopics().slice(0, 3);
  const extra = due.flatMap(t => store.pickFromBank(t.id, 3)).filter(e => !reviews.some(r => r.id && r.id === e.id));
  let exercises = [...reviews, ...extra];
  if (!exercises.length) exercises = store.suggestedTopics(3).flatMap(t => store.pickFromBank(t.id, 3));
  play({
    title: 'Revision',
    intro: 'Earlier mistakes and topics that are due again. Getting them right now pushes them further into the future.',
    exercises: store.shuffle(exercises),
  }, 'revision');
}

function testTopics() {
  const practised = store.unlockedTopics().filter(t => store.topicState(t.id).attempts > 0);
  return [...new Set([...practised, ...store.suggestedTopics(4)])].slice(0, 8);
}

function startBankTest() {
  const tops = testTopics();
  const exercises = tops.flatMap(t => store.pickFromBank(t.id, 2));
  play({
    title: 'Weekly test',
    intro: `${exercises.length} questions on ${tops.length} topics. No hints, and the answers come at the end. Take your time.`,
    exercises: store.shuffle(exercises).sort((a, b) => tierOf(a.d) - tierOf(b.d)),
  }, 'test');
}

function startClaudeTest() { startGenerated(testTopics().slice(0, 6), 'test', 15); }

async function startGenerated(topicList, mode, count = 10) {
  if (needKey()) return;
  const topicsD = topicsWithDifficulty(topicList);
  view(card(
    h('div', { class: 'spinner' }),
    h('h2', { class: 'center' }, mode === 'test' ? 'Claude is writing your test…' : 'Claude is writing your exercises…'),
    h('p', { class: 'center muted' }, topicsD.map(t => `${t.name} (level ${t.difficulty})`).join(' · ')),
    h('p', { class: 'center muted small' }, 'This usually takes 20–60 seconds.'),
  ));
  try {
    const set = await claude.generateExercises({
      level: store.get().level, topics: topicsD, mistakes: store.get().mistakes, count, mode,
    });
    if (!set.exercises?.length) throw new Error('Claude returned no exercises. Please try again.');
    set.exercises.forEach((e, i) => { e.id = `claude-${Date.now().toString(36)}-${i}`; });
    store.addSavedSet(set, { mode, topics: topicsD.map(t => t.id) });
    play(set, mode);
  } catch (err) {
    view(card(
      h('h2', {}, 'Something went wrong'),
      h('p', { class: 'error' }, err.message || String(err)),
      h('div', { class: 'actions' },
        btn('Try again', () => startGenerated(topicList, mode, count), 'btn primary'),
        btn('Use built-in exercises instead', () => mode === 'test' ? startBankTest() : startBank(topicList)),
        btn('Settings', () => go('#/settings'))),
    ));
  }
}

// ---------- Exercise player ----------
// practice / revision: feedback after each question. test: answers at the end.
function play(set, mode) {
  const items = [];
  const quiet = mode === 'test';
  let i = 0;
  const label = { practice: 'Practice', revision: 'Revision', test: 'Test' }[mode];
  const intro = () => view(card(
    h('p', { class: 'muted' }, label),
    h('h1', {}, set.title),
    h('p', { class: 'lead' }, set.intro),
    h('p', { class: 'muted' }, `${plural(set.exercises.length, 'exercise')}${quiet ? ' · no hints · answers at the end' : ''}`),
    btn('Start', show, 'btn primary big'),
  ));

  const show = () => {
    const ex = set.exercises[i];
    const r = render(ex);
    const feedback = h('div', { class: 'feedback', hidden: true });
    const hintBox = h('p', { class: 'hint', hidden: true }, '💡 ', ex.hint);
    let checked = false;
    const last = i === set.exercises.length - 1;
    const goNext = () => { i++; if (i < set.exercises.length) show(); else finish(); };
    const checkBtn = btn(quiet ? (last ? 'Finish' : 'Next →') : 'Check', () => {
      if (checked) return;
      checked = true;
      const res = r.check();
      items.push({ topic: ex.topic, correct: res.correct, exercise: ex, given: res.given, expected: res.expected });
      if (quiet) return goNext();
      feedback.hidden = false;
      feedback.className = 'feedback ' + (res.correct ? 'ok' : 'bad');
      feedback.replaceChildren(
        h('strong', {}, res.correct ? '✅ Correct!' : '❌ Not quite.'),
        res.correct ? null : h('p', {}, 'Answer: ', h('strong', {}, res.expected)),
        h('p', {}, ex.explanation));
      checkBtn.hidden = true;
      hintBtn.hidden = true;
      nextBtn.hidden = false;
      nextBtn.focus();
    }, 'btn primary');
    const hintBtn = btn('Hint', () => { hintBox.hidden = false; }, 'btn ghost');
    hintBtn.hidden = quiet || !ex.hint;
    const nextBtn = btn(last ? 'See results' : 'Next →', goNext, 'btn primary');
    nextBtn.hidden = true;
    const topic = topicById(ex.topic);
    view(card(
      h('div', { class: 'progress' }, h('div', { class: 'progress-fill', style: `width:${(i / set.exercises.length) * 100}%` })),
      h('p', { class: 'muted small' }, `${i + 1} / ${set.exercises.length}${topic ? ' · ' + topic.name : ''}`),
      h('p', { class: 'instruction' }, ex.instruction),
      r.el,
      hintBox,
      feedback,
      h('div', { class: 'actions' }, hintBtn, checkBtn, nextBtn),
    ));
    r.el.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); checked ? nextBtn.click() : checkBtn.click(); }
    });
    r.focus?.();
  };

  const finish = () => {
    const changes = store.recordSession({ kind: mode, title: set.title, items });
    const score = items.filter(x => x.correct).length;
    const pct = Math.round((score / items.length) * 100);
    const wrong = items.filter(x => !x.correct);
    const right = items.filter(x => x.correct);
    const goodTopics = [...new Set(right.map(x => topicById(x.topic)?.name).filter(Boolean))];
    view(card(
      h('h1', {}, pct >= 80 ? 'Great work! 🎉' : pct >= 50 ? 'Good effort 👍' : 'Keep going 💪'),
      h('p', { class: 'lead' }, `You scored ${score} out of ${items.length} (${pct}%).`),
      goodTopics.length ? h('p', {}, '✅ You got right: ', goodTopics.join(', '), '.') : null,
      wrong.length ? h('p', { class: 'muted' }, `The ${plural(wrong.length, 'question')} you missed ${wrong.length === 1 ? 'goes' : 'go'} into your revision plan, so ${wrong.length === 1 ? 'it' : 'they'}'ll come back tomorrow.`) : null,
      h('ul', { class: 'list' }, Object.entries(changes).map(([id, [a, b]]) => h('li', {},
        h('span', {}, topicById(id)?.name || id),
        h('span', {}, b > a ? `⬆️ difficulty ${a} → ${b}` : b < a ? `⬇️ difficulty ${a} → ${b} (we'll consolidate first)` : `difficulty stays ${a}`)))),
      wrong.length ? h('details', { class: 'review', open: quiet },
        h('summary', {}, `Review ${plural(wrong.length, 'answer')}`),
        h('ul', {}, wrong.map(w => h('li', {},
          h('p', {}, w.exercise.text || w.exercise.instruction),
          h('p', { class: 'small' }, 'You: ', h('span', { class: 'bad-text' }, w.given), ' · Correct: ', h('span', { class: 'ok-text' }, w.expected)),
          h('p', { class: 'small muted' }, w.exercise.explanation))))) : null,
      h('div', { class: 'actions' },
        btn('Back to today\'s plan', () => go('#/home'), 'btn primary'),
        btn('Redo this set', () => play(set, mode))),
    ));
  };
  intro();
}

// ---------- Writing ----------
function write() {
  const s = store.get();
  const task = h('textarea', { class: 'task', rows: '2', placeholder: 'Your writing task (or get one from Claude)…' });
  const text = h('textarea', { class: 'writing', rows: '10', placeholder: 'Write here…' });
  const count = h('span', { class: 'muted small' }, '0 words');
  text.addEventListener('input', () => {
    const n = text.value.trim() ? text.value.trim().split(/\s+/).length : 0;
    count.textContent = plural(n, 'word');
  });
  const out = h('div', {});
  const getTask = btn('✨ Give me a task', async () => {
    if (needKey()) return;
    getTask.disabled = true; getTask.textContent = 'Thinking…';
    try { task.value = await claude.writingPrompt({ level: s.level, topics: store.suggestedTopics(2) }); }
    catch (e) { out.replaceChildren(h('p', { class: 'error' }, e.message)); }
    getTask.disabled = false; getTask.textContent = '✨ Give me a task';
  }, 'btn small');
  const submit = btn('Get feedback', async () => {
    if (!text.value.trim()) return;
    if (needKey()) return;
    submit.disabled = true; submit.textContent = 'Claude is reading…';
    try {
      const fb = await claude.reviewWriting({ level: s.level, task: task.value, text: text.value });
      store.addWriting({ task: task.value, text: text.value, feedback: fb });
      out.replaceChildren(writingFeedback(fb));
      out.scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      out.replaceChildren(h('p', { class: 'error' }, e.message));
    }
    submit.disabled = false; submit.textContent = 'Get feedback';
  }, 'btn primary');
  view(
    h('h1', {}, 'Writing practice'),
    card(
      h('div', { class: 'row-between' }, h('label', {}, 'Task'), getTask),
      task,
      h('div', { class: 'row-between' }, h('label', {}, 'Your text'), count),
      text,
      h('div', { class: 'actions' }, submit),
    ),
    out,
    s.writings.length ? card(
      h('h2', {}, 'Earlier writing'),
      h('ul', { class: 'list' }, s.writings.map(w => h('li', {},
        h('a', { href: '#', onclick: e => { e.preventDefault(); out.replaceChildren(writingFeedback(w.feedback, w.text)); out.scrollIntoView({ behavior: 'smooth' }); } },
          (w.task || w.text).slice(0, 60) + '…'),
        h('span', { class: 'muted' }, `${w.feedback.score}/10 · ${fmtDate(w.date)}`)))),
    ) : null,
  );
}

function writingFeedback(fb, original) {
  const strengths = fb.strengths || [];
  return card(
    h('div', { class: 'row-between' }, h('h2', {}, 'Feedback'), h('div', { class: 'big-num' }, `${fb.score}/10`)),
    h('p', {}, fb.overall_comment),
    fb.score_reason ? h('p', { class: 'muted small' }, fb.score_reason) : null,
    original ? h('details', {}, h('summary', {}, 'Your original text'), h('p', { class: 'pre' }, original)) : null,
    strengths.length ? h('div', { class: 'strengths' },
      h('h3', {}, '💪 What you did well'),
      h('ul', {}, strengths.map(x => h('li', {}, h('q', {}, x.quote), ' ', h('span', {}, x.why))))) : null,
    h('h3', {}, fb.mistakes.length ? '🔧 What to improve' : '🔧 What to improve: nothing to fix. Excellent!'),
    h('ul', { class: 'mistakes' }, fb.mistakes.map(m => h('li', {},
      h('div', {}, h('span', { class: 'bad-text strike' }, m.original), ' → ', h('span', { class: 'ok-text' }, m.correction)),
      h('div', { class: 'small muted' }, m.explanation, topicById(m.topic) ? ` (${topicById(m.topic).name})` : '')))),
    fb.next_step ? h('div', { class: 'next-step' }, h('strong', {}, '👉 Next step: '), fb.next_step) : null,
    h('h3', {}, 'Corrected text'),
    h('p', { class: 'pre corrected' }, fb.corrected_text),
    fb.next_focus?.length ? h('div', { class: 'actions' },
      btn(`Practise: ${fb.next_focus.map(id => topicById(id)?.name).filter(Boolean).join(', ')}`,
        () => startBank(fb.next_focus.map(topicById).filter(Boolean)), 'btn primary')) : null,
  );
}

// ---------- Progress ----------
function progress() {
  const s = store.get();
  if (!s.placement) return go('#/home');
  const tests = s.sessions.filter(x => x.kind === 'test');
  const checks = s.sessions.filter(x => x.kind === 'check');
  view(
    h('h1', {}, 'Progress'),
    card(
      h('div', { class: 'stats' },
        stat('Level', s.level),
        stat('Day streak', store.streak()),
        stat('Sessions', s.sessions.length),
        stat('Tests', tests.length),
        stat('To revise', s.reviewQueue.length),
        stat('Texts written', s.writings.length)),
      h('div', { class: 'actions' },
        !s.placement.skipped ? btn('See grammar check result', () => checkResults(), 'btn small') : null,
        btn(s.placement.skipped ? 'Take the full grammar check' : 'Retake the grammar check', () => { store.startCheck(); go('#/check'); }, 'btn small ghost')),
    ),
    checks.length > 1 ? card(
      h('h2', {}, 'Grammar check history'),
      h('ul', { class: 'list' }, checks.map(c => h('li', {}, h('span', {}, fmtDate(c.date)), h('span', {}, `${c.score}/${c.total} (${Math.round(c.score / c.total * 100)}%)`)))),
    ) : null,
    card(
      h('h2', {}, 'Topics'),
      h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Topic'), h('th', {}, 'Level'), h('th', {}, 'Difficulty'), h('th', {}, 'Accuracy'))),
        h('tbody', {}, TOPICS.map(t => {
          const ts = store.topicState(t.id);
          return h('tr', {}, h('td', {}, t.name), h('td', {}, t.level), h('td', {}, difficultyBar(ts.difficulty)),
            h('td', {}, ts.attempts ? `${Math.round((ts.correct / ts.attempts) * 100)}% (${ts.attempts})` : '–'));
        }))),
    ),
    s.mistakes.length ? card(
      h('h2', {}, 'Recent mistakes'),
      h('p', { class: 'muted small' }, 'Claude uses these to target your next exercises.'),
      h('ul', { class: 'mistakes' }, s.mistakes.slice(0, 15).map(m => h('li', {},
        h('div', {}, m.text),
        h('div', { class: 'small' }, 'You: ', h('span', { class: 'bad-text' }, m.given), ' · Correct: ', h('span', { class: 'ok-text' }, m.expected)))))) : null,
    s.savedSets.length ? card(
      h('h2', {}, 'Sets from Claude'),
      h('ul', { class: 'list' }, s.savedSets.map(x => h('li', {},
        h('a', { href: '#', onclick: e => { e.preventDefault(); play(x.set, x.meta.mode); } }, `${kindIcon(x.meta.mode)} ${x.set.title}`),
        h('span', { class: 'muted' }, fmtDate(x.date)))))) : null,
  );
}
function stat(label, value) {
  return h('div', { class: 'stat' }, h('div', { class: 'muted small' }, label), h('div', { class: 'big-num' }, String(value)));
}

// ---------- Settings ----------
function settings() {
  const key = h('input', { type: 'password', class: 'input', placeholder: 'sk-ant-…', value: store.apiKey(), autocomplete: 'off' });
  const msg = h('p', { class: 'small' });
  const file = h('input', { type: 'file', accept: 'application/json', hidden: true });
  file.addEventListener('change', async () => {
    try { store.importData(await file.files[0].text()); msg.textContent = 'Backup restored.'; }
    catch (e) { msg.textContent = 'Could not read that file: ' + e.message; }
  });
  view(
    h('h1', {}, 'Settings'),
    card(
      h('h2', {}, 'Claude API key'),
      h('p', {}, 'Create a key at console.anthropic.com (API Keys). It is stored only in this browser and sent only to Anthropic. Usage is billed to your Anthropic account; one set of exercises costs roughly a few cents.'),
      key,
      h('div', { class: 'actions' },
        btn('Save key', () => { store.setApiKey(key.value); msg.textContent = key.value ? 'Key saved.' : 'Key removed.'; }, 'btn primary'),
        btn('Remove key', () => { store.setApiKey(''); key.value = ''; msg.textContent = 'Key removed.'; })),
      msg,
    ),
    card(
      h('h2', {}, 'Your data'),
      h('p', {}, 'Your progress lives in this browser. Download a backup to move it to another device.'),
      h('div', { class: 'actions' },
        btn('Download backup', () => {
          const a = h('a', { href: URL.createObjectURL(new Blob([store.exportData()], { type: 'application/json' })), download: 'english-coach-backup.json' });
          a.click();
        }),
        btn('Restore backup', () => file.click()),
        btn('Reset everything', () => {
          if (confirm('Delete all your progress and start again?')) { store.reset(); go('#/home'); }
        }, 'btn danger')),
      file,
    ),
  );
}

// ---------- router ----------
const routes = { home, check, topics, plan, write, progress, settings };
function route() {
  const name = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#/' + name));
  (routes[name] || home)();
}
window.addEventListener('hashchange', route);
route();
