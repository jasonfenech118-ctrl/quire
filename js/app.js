import { TOPICS, LEVELS, PLACEMENT, STARTER_SETS, topicById } from './content.js';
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
function go(hash) { location.hash = hash; }
function card(...c) { return h('section', { class: 'card' }, ...c); }
function btn(label, onclick, cls = 'btn') { return h('button', { class: cls, type: 'button', onclick }, label); }
function difficultyBar(d) {
  return h('span', { class: 'diff', title: `Difficulty ${d}/10` },
    h('span', { class: 'diff-fill', style: `width:${d * 10}%` }), h('span', { class: 'diff-label' }, `${d}/10`));
}
function fmtDate(iso) { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
function needKey() {
  if (store.apiKey()) return false;
  view(card(
    h('h2', {}, 'Connect Claude first'),
    h('p', {}, 'To generate new exercises, tests and writing feedback, the app needs your Claude API key. It is saved only in this browser.'),
    btn('Open settings', () => go('#/settings'), 'btn primary'),
    ' ',
    btn('Back', () => history.back()),
  ));
  return true;
}
function topicsWithDifficulty(list) {
  return list.map(t => ({ ...t, difficulty: store.topicState(t.id).difficulty }));
}

// ---------- Home ----------
function home() {
  const s = store.get();
  if (!s.placement) {
    return view(
      card(
        h('h1', {}, 'Welcome to your English Coach'),
        h('p', { class: 'lead' }, 'We start with a short level check: 25 quick questions on tenses, prepositions, question tags and more. It takes about 10 minutes. Then Claude builds exercises just for you, starting easy and getting harder as you improve.'),
        btn('Start the level check', () => go('#/placement'), 'btn primary big'),
      ),
      card(
        h('h3', {}, 'Prefer to start from the very beginning?'),
        h('p', {}, 'Skip the check and start at A1 with the basics.'),
        btn('Start from scratch (A1)', () => {
          store.applyPlacement(PLACEMENT.map(q => ({ ...q, correct: false })));
          store.get().placement.skipped = true;
          store.save();
          go('#/home');
        }),
      ),
    );
  }
  const next = store.suggestedTopics(2);
  const recent = s.sessions.slice(0, 5);
  view(
    card(
      h('div', { class: 'row-between' },
        h('div', {}, h('p', { class: 'muted' }, 'Your level'), h('div', { class: 'level-badge' }, s.level)),
        h('div', { class: 'right-text' }, h('p', { class: 'muted' }, 'Sessions done'), h('div', { class: 'big-num' }, String(s.sessions.length)))),
    ),
    card(
      h('h2', {}, 'Next up'),
      h('ul', { class: 'topic-chips' }, next.map(t => h('li', {}, h('strong', {}, t.name), ' ', difficultyBar(store.topicState(t.id).difficulty)))),
      h('div', { class: 'actions' },
        btn('✨ Generate practice with Claude', () => startGenerated(next, 'practice'), 'btn primary big'),
        btn('📝 Take a test', () => startTest()),
        btn('Choose a topic', () => go('#/topics'))),
    ),
    card(
      h('h2', {}, 'Write something'),
      h('p', {}, 'Write a short text and Claude corrects it and explains every mistake.'),
      btn('✍️ Writing practice', () => go('#/write')),
    ),
    recent.length ? card(
      h('h2', {}, 'Recent'),
      h('ul', { class: 'list' }, recent.map(r => h('li', {},
        h('span', {}, `${r.kind === 'test' ? '📝' : '✏️'} ${r.title}`),
        h('span', { class: 'muted' }, `${r.score}/${r.total} · ${fmtDate(r.date)}`)))),
    ) : null,
  );
}

// ---------- Placement test ----------
function placement() {
  const answers = [];
  let i = 0;
  const show = () => {
    const q = PLACEMENT[i];
    let chosen = -1;
    const opts = q.options.map((o, j) => btn(o, () => {
      chosen = j;
      opts.forEach((b, k) => b.classList.toggle('selected', k === j));
      nextBtn.disabled = false;
    }, 'mc-option'));
    const nextBtn = btn(i === PLACEMENT.length - 1 ? 'Finish' : 'Next →', () => {
      answers.push({ topic: q.topic, level: q.level, correct: chosen === q.answer });
      i++;
      if (i < PLACEMENT.length) show(); else finish();
    }, 'btn primary');
    nextBtn.disabled = true;
    view(card(
      h('div', { class: 'progress' }, h('div', { class: 'progress-fill', style: `width:${(i / PLACEMENT.length) * 100}%` })),
      h('p', { class: 'muted' }, `Question ${i + 1} of ${PLACEMENT.length} · choose the best answer`),
      h('p', { class: 'mc-q' }, q.q),
      h('div', { class: 'mc-options' }, opts),
      h('div', { class: 'actions' }, nextBtn),
    ));
  };
  const finish = () => {
    const level = store.applyPlacement(answers);
    const s = store.get();
    const rows = Object.entries(s.placement.byTopic).map(([id, [ok, n]]) =>
      h('tr', {}, h('td', {}, topicById(id).name), h('td', {}, `${ok}/${n}`), h('td', {}, ok === n ? '✅' : ok === 0 ? '❌' : '➖')));
    view(card(
      h('h1', {}, 'Your result'),
      h('p', { class: 'lead' }, `You got ${s.placement.score} out of ${s.placement.total}. Your starting level is `, h('strong', {}, level), '.'),
      h('table', { class: 'table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Topic'), h('th', {}, 'Score'), h('th', {}, ''))), h('tbody', {}, rows)),
      h('p', {}, 'Claude will now make your first exercises, focused on the topics you found hardest.'),
      h('div', { class: 'actions' },
        btn('✨ Send to Claude and make my exercises', () => startGenerated(store.suggestedTopics(2), 'practice'), 'btn primary big'),
        btn('Go to home', () => go('#/home'))),
    ));
  };
  show();
}

// ---------- Topics ----------
function topics() {
  const s = store.get();
  const levelIdx = LEVELS.indexOf(s.level || 'A1');
  const groups = {};
  for (const t of TOPICS) (groups[t.group] ??= []).push(t);
  view(
    h('h1', {}, 'Topics'),
    h('p', { class: 'muted' }, 'Topics up to one level above yours are open. The bar shows the difficulty you have reached (1–10).'),
    Object.entries(groups).map(([g, list]) => card(
      h('h2', {}, g),
      h('ul', { class: 'topic-list' }, list.map(t => {
        const ts = store.topicState(t.id);
        const locked = LEVELS.indexOf(t.level) > levelIdx + 1;
        return h('li', { class: locked ? 'locked' : '' },
          h('div', {},
            h('div', {}, h('strong', {}, t.name), ' ', h('span', { class: 'tag' }, t.level)),
            h('div', { class: 'muted small' }, t.about)),
          h('div', { class: 'topic-actions' },
            difficultyBar(ts.difficulty),
            btn(locked ? '🔒 Practise anyway' : '✨ Practise', () => startGenerated([t], 'practice'), 'btn small'),
            STARTER_SETS[t.id] ? btn('Starter set', () => play(STARTER_SETS[t.id], 'practice'), 'btn small ghost') : null));
      })),
    )),
  );
}

// ---------- Generate with Claude ----------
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
    store.addSavedSet(set, { mode, topics: topicsD.map(t => t.id) });
    play(set, mode);
  } catch (err) {
    view(card(
      h('h2', {}, 'Something went wrong'),
      h('p', { class: 'error' }, err.message || String(err)),
      h('div', { class: 'actions' },
        btn('Try again', () => startGenerated(topicList, mode, count), 'btn primary'),
        btn('Settings', () => go('#/settings')),
        btn('Home', () => go('#/home'))),
    ));
  }
}

function startTest() {
  const s = store.get();
  const idx = LEVELS.indexOf(s.level || 'A1');
  // Test the topics you have practised, plus your weakest unlocked ones.
  const practised = TOPICS.filter(t => store.topicState(t.id).attempts > 0 && LEVELS.indexOf(t.level) <= idx + 1);
  const pool = [...new Set([...practised, ...store.suggestedTopics(4)])].slice(0, 6);
  startGenerated(pool, 'test', 15);
}

// ---------- Exercise player ----------
function play(set, mode) {
  const items = [];
  let i = 0;
  const intro = () => view(card(
    h('p', { class: 'muted' }, mode === 'test' ? 'Test' : 'Practice'),
    h('h1', {}, set.title),
    h('p', { class: 'lead' }, set.intro),
    h('p', { class: 'muted' }, `${set.exercises.length} exercises${mode === 'test' ? ' · no hints · your difficulty moves faster in tests' : ''}`),
    btn('Start', show, 'btn primary big'),
  ));

  const show = () => {
    const ex = set.exercises[i];
    const r = render(ex);
    const feedback = h('div', { class: 'feedback', hidden: true });
    const hintBox = h('p', { class: 'hint', hidden: true }, '💡 ', ex.hint);
    let checked = false;
    const checkBtn = btn('Check', () => {
      if (checked) return;
      checked = true;
      const res = r.check();
      items.push({ topic: ex.topic, correct: res.correct, exercise: ex, given: res.given, expected: res.expected });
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
    hintBtn.hidden = mode === 'test' || !ex.hint;
    const nextBtn = btn(i === set.exercises.length - 1 ? 'See results' : 'Next →', () => {
      i++;
      if (i < set.exercises.length) show(); else finish();
    }, 'btn primary');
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
    view(card(
      h('h1', {}, pct >= 80 ? 'Great work! 🎉' : pct >= 50 ? 'Good effort 👍' : 'Keep going 💪'),
      h('p', { class: 'lead' }, `You scored ${score} out of ${items.length} (${pct}%).`),
      h('ul', { class: 'list' }, Object.entries(changes).map(([id, [a, b]]) => h('li', {},
        h('span', {}, topicById(id)?.name || id),
        h('span', {}, b > a ? `⬆️ difficulty ${a} → ${b}` : b < a ? `⬇️ difficulty ${a} → ${b}` : `difficulty stays ${a}`)))),
      wrong.length ? h('details', { class: 'review' },
        h('summary', {}, `Review your ${wrong.length} mistake${wrong.length > 1 ? 's' : ''}`),
        h('ul', {}, wrong.map(w => h('li', {},
          h('p', {}, w.exercise.text || w.exercise.instruction),
          h('p', { class: 'small' }, 'You: ', h('span', { class: 'bad-text' }, w.given), ' · Correct: ', h('span', { class: 'ok-text' }, w.expected)),
          h('p', { class: 'small muted' }, w.exercise.explanation))))) : null,
      h('div', { class: 'actions' },
        btn('✨ Next set with Claude', () => startGenerated(store.suggestedTopics(2), 'practice'), 'btn primary'),
        btn('Redo this set', () => play(set, mode)),
        btn('Home', () => go('#/home'))),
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
    count.textContent = `${n} word${n === 1 ? '' : 's'}`;
  });
  const out = h('div', {});
  const getTask = btn('✨ Give me a task', async () => {
    if (needKey()) return;
    getTask.disabled = true; getTask.textContent = 'Thinking…';
    try { task.value = await claude.writingPrompt({ level: s.level, topics: store.suggestedTopics(2) }); }
    catch (e) { out.replaceChildren(h('p', { class: 'error' }, e.message)); }
    getTask.disabled = false; getTask.textContent = '✨ Give me a task';
  }, 'btn small');
  const submit = btn('Check my writing', async () => {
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
    submit.disabled = false; submit.textContent = 'Check my writing';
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
  return card(
    h('div', { class: 'row-between' }, h('h2', {}, 'Feedback'), h('div', { class: 'big-num' }, `${fb.score}/10`)),
    h('p', {}, fb.overall_comment),
    original ? h('details', {}, h('summary', {}, 'Your original text'), h('p', { class: 'pre' }, original)) : null,
    h('h3', {}, 'Corrected text'),
    h('p', { class: 'pre corrected' }, fb.corrected_text),
    fb.mistakes.length ? h('h3', {}, 'Mistakes') : h('p', {}, 'No mistakes found. Excellent!'),
    h('ul', { class: 'mistakes' }, fb.mistakes.map(m => h('li', {},
      h('div', {}, h('span', { class: 'bad-text strike' }, m.original), ' → ', h('span', { class: 'ok-text' }, m.correction)),
      h('div', { class: 'small muted' }, m.explanation, topicById(m.topic) ? ` (${topicById(m.topic).name})` : '')))),
    fb.next_focus?.length ? h('div', { class: 'actions' },
      btn(`✨ Practise: ${fb.next_focus.map(id => topicById(id)?.name).filter(Boolean).join(', ')}`,
        () => startGenerated(fb.next_focus.map(topicById).filter(Boolean), 'practice'), 'btn primary')) : null,
  );
}

// ---------- Progress ----------
function progress() {
  const s = store.get();
  if (!s.placement) return go('#/home');
  const tested = s.sessions.filter(x => x.kind === 'test');
  view(
    h('h1', {}, 'Progress'),
    card(
      h('div', { class: 'stats' },
        stat('Level', s.level),
        stat('Level check', s.placement.skipped ? 'skipped' : `${s.placement.score}/${s.placement.total}`),
        stat('Sessions', s.sessions.length),
        stat('Tests', tested.length),
        stat('Texts written', s.writings.length)),
      btn('Retake the level check', () => go('#/placement'), 'btn small ghost'),
    ),
    card(
      h('h2', {}, 'Topics'),
      h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Topic'), h('th', {}, 'Level'), h('th', {}, 'Difficulty'), h('th', {}, 'Accuracy'))),
        h('tbody', {}, TOPICS.map(t => {
          const ts = store.topicState(t.id);
          return h('tr', {}, h('td', {}, t.name), h('td', {}, t.level), h('td', {}, difficultyBar(ts.difficulty)),
            h('td', {}, ts.attempts ? `${Math.round((ts.correct / ts.attempts) * 100)}% (${ts.attempts})` : '—'));
        }))),
    ),
    s.mistakes.length ? card(
      h('h2', {}, 'Recent mistakes'),
      h('p', { class: 'muted small' }, 'Claude uses these to target your next exercises.'),
      h('ul', { class: 'mistakes' }, s.mistakes.slice(0, 15).map(m => h('li', {},
        h('div', {}, m.text),
        h('div', { class: 'small' }, 'You: ', h('span', { class: 'bad-text' }, m.given), ' · Correct: ', h('span', { class: 'ok-text' }, m.expected)))))) : null,
    s.savedSets.length ? card(
      h('h2', {}, 'Saved exercise sets'),
      h('ul', { class: 'list' }, s.savedSets.map(x => h('li', {},
        h('a', { href: '#', onclick: e => { e.preventDefault(); play(x.set, x.meta.mode); } }, `${x.meta.mode === 'test' ? '📝' : '✏️'} ${x.set.title}`),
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
const routes = { home, placement, topics, write, progress, settings };
function route() {
  const name = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#/' + name));
  (routes[name] || home)();
}
window.addEventListener('hashchange', route);
route();
