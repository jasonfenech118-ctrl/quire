import { TOPICS, LEVELS, TIERS, topicById, tierOf } from './content.js';
import { BANK, bankById } from './bank/index.js';
import * as store from './store.js?v=6';
import * as claude from './claude.js';
import * as coach from './coach.js?v=6';
import { render, h, normalize } from './exercises.js';

const main = document.getElementById('main');

// The old Quire app installed an offline cache that can serve its old files.
// Remove it, and if it was controlling this page, reload once to get fresh files.
(async () => {
  try {
    const controlled = Boolean(navigator.serviceWorker?.controller);
    const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
    await Promise.all(regs.map(r => r.unregister()));
    if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k)));
    if ((controlled || regs.length) && !sessionStorage.getItem('cleared-old-cache')) {
      sessionStorage.setItem('cleared-old-cache', '1');
      location.reload();
    }
  } catch { /* nothing to clean up */ }
})();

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
// The "send to Claude" screen. With an API key it goes automatically; without
// one, you copy the request into any Claude chat and paste the reply back.
// onResult(json) may throw if the reply is unusable; the error is shown.
function sendToClaude({ title, what, request, onResult, fallback, fallbackLabel, back }) {
  const backBtn = () => btn('Back', back || (() => history.back()), 'btn ghost');
  const fallbackBtn = () => fallback ? btn(fallbackLabel || 'Use built-in exercises instead', fallback) : null;
  const auto = async () => {
    view(card(
      h('div', { class: 'spinner' }),
      h('h2', { class: 'center' }, 'Claude is working on it…'),
      h('p', { class: 'center muted' }, what),
      h('p', { class: 'center muted small' }, 'This usually takes 20–90 seconds. Please keep this page open.'),
    ));
    try {
      onResult(await claude.ask(request));
    } catch (err) {
      view(card(
        h('h2', {}, 'Something went wrong'),
        h('p', { class: 'error' }, err.message || String(err)),
        h('div', { class: 'actions' },
          btn('Try again', auto, 'btn primary'),
          btn('Copy & paste instead', manual),
          fallbackBtn(), backBtn()),
      ));
    }
  };
  const manual = () => {
    const text = claude.manualPrompt(request);
    const status = h('p', { class: 'small ok-text', hidden: true }, 'Copied! Now paste it into a Claude chat and send it.');
    const preview = h('textarea', { class: 'input mono', rows: '8', readonly: true }, text);
    const reply = h('textarea', { class: 'input', rows: '6', placeholder: "Paste Claude's whole reply here…" });
    const err = h('p', { class: 'error', hidden: true });
    const copy = async () => {
      try { await navigator.clipboard.writeText(text); }
      catch { preview.select(); document.execCommand('copy'); }
      status.hidden = false;
    };
    view(
      h('h1', {}, title),
      card(
        h('h2', {}, '1. Copy and send to Claude'),
        h('p', {}, what),
        h('p', { class: 'muted small' }, 'Paste it into any Claude chat: claude.ai, the Claude app, or the Claude Code chat where this app was built.'),
        h('p', { class: 'small tip' }, '⭐ Easiest: paste it in the Claude Code chat where this app was built. Claude adds the reply to the app itself, so you don\'t paste anything back. Come back to the app a few minutes later and it appears on its own.'),
        h('div', { class: 'actions' },
          btn('📋 Copy for Claude', copy, 'btn primary big'),
          h('a', { class: 'btn', href: 'https://claude.ai/new', target: '_blank', rel: 'noopener' }, 'Open Claude ↗')),
        status,
        h('details', {}, h('summary', { class: 'small' }, 'See exactly what will be shared'), preview),
      ),
      card(
        h('h2', {}, '2. Did Claude add it to the app?'),
        h('p', { class: 'muted small' }, 'If you sent it to the Claude Code chat, press this once Claude says it is done.'),
        h('div', { class: 'actions' }, btn("🔄 Check for Claude's reply", async () => {
          const added = await checkDeliveries();
          if (!added.length) { err.textContent = 'Nothing new yet. It can take a few minutes after Claude says it is done. Try again soon.'; err.hidden = false; }
        })),
      ),
      card(
        h('h2', {}, "Or paste Claude's reply"),
        h('p', { class: 'muted small' }, "Copy Claude's whole answer (the copy button under the reply works best) and paste it here."),
        reply, err,
        h('div', { class: 'actions' },
          btn('Import', () => {
            err.hidden = true;
            try { onResult(claude.parseReply(reply.value)); }
            catch (e) { err.textContent = e.message; err.hidden = false; }
          }, 'btn primary'),
          fallbackBtn(), backBtn()),
      ),
      h('p', { class: 'muted small center' }, 'Tip: with a Claude API key in Settings, this happens automatically in one click.'),
    );
  };
  if (claude.isAutomatic()) auto(); else manual();
}
// ---------- Claude's replies added straight to the app ----------
// See deliveries.json and coach.applyDelivery.
async function checkDeliveries() {
  let data;
  try {
    const res = await fetch('deliveries.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return [];
    data = await res.json();
  } catch { return []; }
  const s = store.get();
  s.delivered ??= [];
  const added = [];
  for (const d of data.items || []) {
    if (s.delivered.includes(d.id)) continue;
    let r;
    try { r = coach.applyDelivery(d); } catch (e) { console.warn('Could not add', d.id, e); r = 'skip'; }
    if (r === 'wait') continue;
    s.delivered.push(d.id);
    if (r === 'added') added.push(d);
  }
  store.save();
  if (added.length) {
    toast(`📬 Claude added: ${added.map(d => d.title || 'a reply').join(', ')}`, 'Open', () => go('#/coach'));
    go('#/coach');
  }
  return added;
}
function toast(text, label, action) {
  document.querySelector('.toast')?.remove();
  const el = h('div', { class: 'toast', role: 'status' }, h('span', {}, text),
    label ? btn(label, () => { el.remove(); action(); }, 'btn small') : null,
    btn('✕', () => el.remove(), 'btn small ghost'));
  document.body.append(el);
  setTimeout(() => el.remove(), 12000);
}

// ---------- Looking at your answers ----------
// a: { topic, correct, given, expected, type, instruction, text, explanation, blanks? }
function answerView(a) {
  const topic = topicById(a.topic);
  let body;
  const dontKnow = a.given === "(I don't know)";
  if (a.type === 'fill_blank' && a.text.includes('___') && a.blanks) {
    const givenParts = dontKnow ? [] : String(a.given).split(' / ');
    const pieces = a.text.split('___');
    const out = [];
    pieces.forEach((p, i) => {
      out.push(p);
      if (i === pieces.length - 1) return;
      const g = givenParts[i] || '';
      const alts = a.blanks[i] || [];
      const ok = g && alts.some(x => normalize(x) === normalize(g));
      out.push(ok
        ? h('span', { class: 'fill right' }, g)
        : h('span', { class: 'fill wrong' }, g ? h('s', {}, g) : h('span', { class: 'empty' }, dontKnow ? '?' : '—'), h('span', { class: 'fix' }, alts[0] || '')));
    });
    body = [h('p', { class: 'ans-sentence' }, out),
      !a.correct && dontKnow ? h('p', { class: 'small muted' }, 'You chose "I don\'t know".') : null];
  } else {
    body = [
      a.text ? h('p', { class: 'ans-sentence' }, a.text) : null,
      a.correct
        ? h('p', { class: 'small' }, 'Your answer: ', h('span', { class: 'ok-text' }, a.given))
        : h('div', { class: 'ans-compare' },
          h('div', {}, h('span', { class: 'muted small' }, 'You wrote'), h('div', { class: 'bad-text' }, dontKnow ? 'I don\'t know' : a.given)),
          h('div', {}, h('span', { class: 'muted small' }, 'Correct'), h('div', { class: 'ok-text' }, a.expected))),
    ];
  }
  return h('li', { class: 'ans ' + (a.correct ? 'right' : 'wrong') },
    h('div', { class: 'ans-head' }, h('span', { class: 'ans-mark' }, a.correct ? '✅' : '❌'),
      topic ? h('span', { class: 'tag' }, topic.name) : null,
      h('span', { class: 'muted small' }, a.instruction)),
    body,
    !a.correct && a.explanation ? h('p', { class: 'why' }, '💡 ', a.explanation) : null);
}
function checkRecord(a) {
  const ex = bankById(a.id) || {};
  return { ...a, type: ex.type, instruction: ex.instruction, text: ex.text || '', explanation: ex.explanation || '', blanks: ex.blanks };
}
// A list of answers with a "mistakes only / everything" switch.
function answerList(records, { startWrongOnly = true } = {}) {
  let wrongOnly = startWrongOnly;
  const wrongCount = records.filter(a => !a.correct).length;
  const list = h('ul', { class: 'answers' });
  const toggle = h('div', { class: 'segmented' });
  const draw = () => {
    const shown = wrongOnly ? records.filter(a => !a.correct) : records;
    list.replaceChildren(...(shown.length ? shown.map(answerView) : [h('li', { class: 'muted' }, 'No mistakes here. 🎉')]));
    toggle.replaceChildren(
      btn(`❌ Mistakes (${wrongCount})`, () => { wrongOnly = true; draw(); }, 'btn small' + (wrongOnly ? ' on' : '')),
      btn(`All answers (${records.length})`, () => { wrongOnly = false; draw(); }, 'btn small' + (!wrongOnly ? ' on' : '')));
  };
  draw();
  return h('div', {}, toggle, list);
}
function answers() {
  const s = store.get();
  const latestCheck = s.sessions.findIndex(x => x.kind === 'check');
  const blocks = s.sessions.map((x, i) => {
    let recs = x.answers;
    if (!recs && i === latestCheck && s.placement?.answers) recs = s.placement.answers.map(checkRecord);
    return { x, recs };
  });
  view(
    hero({ kicker: 'Look back', title: 'My answers', chips: ['❌ where you went wrong', '✅ the right answer', '💡 why'] }),
    blocks.length ? null : card(h('p', {}, 'Nothing here yet. Finish a check, a test or some practice and your answers appear here.')),
    blocks.map(({ x, recs }, i) => {
      const wrong = recs ? recs.filter(a => !a.correct).length : null;
      return card(h('details', { class: 'session-answers', open: i < 2 },
        h('summary', {},
          h('span', {}, `${kindIcon(x.kind)} ${x.title}`),
          h('span', { class: 'muted small' }, ` ${x.score}/${x.total} · ${fmtDate(x.date)}${wrong ? ` · ${plural(wrong, 'mistake')}` : ''}`)),
        recs ? answerList(recs) : h('p', { class: 'muted small' }, 'The answers for this one weren\'t saved (it was before this page existed).')));
    }),
  );
}

function topicsWithDifficulty(list) {
  return list.map(t => ({ ...t, difficulty: store.topicState(t.id).difficulty }));
}
// Decorative picture for the header band: speech bubbles and word tiles.
const HERO_ART = `<svg viewBox="0 0 340 260" aria-hidden="true">
  <g transform="rotate(-8 120 80)"><rect x="40" y="30" width="150" height="96" rx="26" fill="#ffc93c"/><path d="M78 122 L70 156 L108 124Z" fill="#ffc93c"/>
  <text x="115" y="97" text-anchor="middle" font-family="Sora, sans-serif" font-size="54" font-weight="800" fill="#1b1d2e">Aa</text></g>
  <g transform="rotate(7 250 90)"><rect x="205" y="50" width="110" height="78" rx="24" fill="#ff6b57"/><path d="M285 124 L300 152 L262 126Z" fill="#ff6b57"/>
  <text x="260" y="104" text-anchor="middle" font-family="Sora, sans-serif" font-size="40" font-weight="800" fill="#fff">-ing</text></g>
  <g font-family="Sora, sans-serif" font-weight="800" font-size="22" text-anchor="middle">
    <g transform="rotate(-6 95 205)"><rect x="40" y="180" width="70" height="46" rx="10" fill="#fff8e6" stroke="#e9c66a" stroke-width="2"/><text x="75" y="211" fill="#1b1d2e">have</text></g>
    <g transform="rotate(4 160 210)"><rect x="120" y="186" width="74" height="46" rx="10" fill="#fff8e6" stroke="#e9c66a" stroke-width="2"/><text x="157" y="217" fill="#1b1d2e">been</text></g>
    <g transform="rotate(-3 240 205)"><rect x="204" y="180" width="96" height="46" rx="10" fill="#fff8e6" stroke="#e9c66a" stroke-width="2"/><text x="252" y="211" fill="#1b1d2e">waiting</text></g>
  </g>
  <circle cx="22" cy="150" r="7" fill="#ffffff" opacity=".5"/><circle cx="320" cy="20" r="10" fill="#ffffff" opacity=".35"/><circle cx="190" cy="16" r="5" fill="#ffc93c"/>
</svg>`;

function hero({ kicker, title, text, actions = [], side = null, chips = [] }) {
  const art = document.createElement('div');
  art.className = 'hero-art';
  art.innerHTML = HERO_ART;
  return h('section', { class: 'hero' }, art,
    h('div', { class: 'hero-inner' },
      h('div', {},
        kicker ? h('p', { class: 'kicker' }, kicker) : null,
        h('h1', {}, title),
        text ? h('p', {}, text) : null,
        chips.length ? h('div', { class: 'hero-stats' }, chips.map(c => h('span', { class: 'hero-chip' }, c))) : null,
        actions.length ? h('div', { class: 'actions' }, actions) : null),
      side));
}

function levelRing() {
  const lp = store.levelProgress();
  const r = 52, c = 2 * Math.PI * r, frac = lp.total ? lp.mastered / lp.total : 0;
  const ring = document.createElement('div');
  ring.className = 'ring';
  ring.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="12"/>` +
    `<circle cx="60" cy="60" r="${r}" fill="none" stroke="#ffc93c" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c * frac} ${c}"/></svg>`;
  ring.append(h('div', { class: 'ring-label' }, h('div', {}, h('div', { class: 'ring-level' }, lp.level), h('div', { class: 'ring-sub' }, `${lp.mastered}/${lp.total} mastered`))));
  ring.title = `Level ${lp.level}: ${lp.mastered} of ${lp.total} topics mastered`;
  return ring;
}

function greeting() {
  const hr = new Date().getHours();
  return hr < 12 ? 'Good morning!' : hr < 18 ? 'Good afternoon!' : 'Good evening!';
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
      hero({
        kicker: 'Your personal English coach',
        title: 'Rebuild your English, one step at a time.',
        text: 'Tenses, prepositions, question tags and more, with exercises that start easy and grow with you.',
        actions: [btn('Start the grammar check', () => { store.startCheck(); go('#/check'); }, 'btn primary big')],
      }),
      card(
        h('h2', {}, 'First, a full grammar check'),
        h('p', { class: 'lead' }, `${TOPICS.length * 3} questions covering all ${TOPICS.length} topics: every tense, prepositions, question tags, articles, conditionals, the passive and more.`),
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
    hero({
      kicker: greeting(),
      title: streak > 1 ? `${streak} days in a row. Keep it going!` : 'Ready for today\'s English?',
      chips: [`🔥 ${streak}-day streak`, `✏️ ${plural(s.sessions.length, 'session')}`, `📚 ${plural(s.reviewQueue.length, 'item')} to revise`],
      actions: [btn('📊 My strengths & weaknesses', () => go('#/report'))],
      side: levelRing(),
    }),
    cycleCard(),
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
      h('div', { class: 'row-between' }, h('h2', {}, 'Recent'), h('a', { href: '#/answers', class: 'small' }, 'See my answers →')),
      h('ul', { class: 'list' }, recent.map(r => h('li', {},
        h('span', {}, `${kindIcon(r.kind)} ${r.title}`),
        h('span', { class: 'muted' }, `${r.score}/${r.total} · ${fmtDate(r.date)}`)))),
    ) : null,
  );
}
function kindIcon(k) { return { test: '📝', check: '🧭', revision: '🔁', exam: '🎓' }[k] || '✏️'; }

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
    (p.answers || []).length ? card(
      h('h2', {}, wrong.length ? '🔍 Where you went wrong' : '🔍 Your answers'),
      h('p', { class: 'muted small' }, 'Your answer is crossed out in red, the right one is in green, and the 💡 tells you why. These questions are now in your revision queue: they come back tomorrow, then less often as you get them right.'),
      answerList(p.answers.map(checkRecord)),
    ) : null,
    card(
      h('h2', {}, 'What happens next'),
      h('p', {}, 'Send these results to Claude. Claude will look at your strengths and weaknesses and write your first exercise sets. When you finish them, you send your work back and get a checkpoint test, and so on, until you master your level.'),
      h('div', { class: 'actions' },
        btn('📤 Send my results to Claude', () => sendPlan(), 'btn primary big'),
        btn('📊 My strengths & weaknesses', () => go('#/report')),
        btn('Go to today\'s plan', () => go('#/home'))),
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
    card(h('h2', {}, 'Daily reading and vocabulary'), h('p', {}, 'Read for 10–15 minutes, save unfamiliar words and complete a comprehension checkpoint. Review due vocabulary before starting a new article.'), h('a', {class:'btn primary', href:'reading.html'}, 'Open Reading Room')),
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

function startGenerated(topicList, mode, count = 10) {
  const topicsD = topicsWithDifficulty(topicList);
  sendToClaude({
    title: mode === 'test' ? 'A test from Claude' : 'New exercises from Claude',
    what: `${mode === 'test' ? 'A test' : 'Exercises'} on: ${topicsD.map(t => `${t.name} (level ${t.difficulty})`).join(', ')}, aimed at your recent mistakes.`,
    request: claude.exercisesRequest({ level: store.get().level, topics: topicsD, mistakes: store.get().mistakes, count, mode }),
    onResult: json => {
      const set = claude.sanitizeSet(json);
      store.addSavedSet(set, { mode, topics: topicsD.map(t => t.id) });
      play(set, mode);
    },
    fallback: () => (mode === 'test' ? startBankTest() : startBank(topicList)),
  });
}

// ---------- Exercise player ----------
// practice / revision: feedback after each question. test: answers at the end.
function play(set, mode, opts = {}) {
  const items = [];
  const quiet = mode === 'test' || mode === 'exam';
  let i = 0;
  const label = opts.label || { practice: 'Practice', revision: 'Revision', test: 'Test', exam: 'Level-up exam' }[mode];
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
    const extra = opts.onDone ? opts.onDone(items) : null;
    const score = items.filter(x => x.correct).length;
    const pct = Math.round((score / items.length) * 100);
    const wrong = items.filter(x => !x.correct);
    const right = items.filter(x => x.correct);
    const goodTopics = [...new Set(right.map(x => topicById(x.topic)?.name).filter(Boolean))];
    view(extra, card(
      h('h1', {}, pct >= 80 ? 'Great work! 🎉' : pct >= 50 ? 'Good effort 👍' : 'Keep going 💪'),
      h('p', { class: 'lead' }, `You scored ${score} out of ${items.length} (${pct}%).`),
      goodTopics.length ? h('p', {}, '✅ You got right: ', goodTopics.join(', '), '.') : null,
      wrong.length ? h('p', { class: 'muted' }, `The ${plural(wrong.length, 'question')} you missed ${wrong.length === 1 ? 'goes' : 'go'} into your revision plan, so ${wrong.length === 1 ? 'it' : 'they'}'ll come back tomorrow.`) : null,
      h('ul', { class: 'list' }, Object.entries(changes).map(([id, [a, b]]) => h('li', {},
        h('span', {}, topicById(id)?.name || id),
        h('span', {}, b > a ? `⬆️ difficulty ${a} → ${b}` : b < a ? `⬇️ difficulty ${a} → ${b} (we'll consolidate first)` : `difficulty stays ${a}`)))),
      h('h2', {}, wrong.length ? '🔍 Where you went wrong' : '🔍 Your answers'),
      answerList(items.map(store.answerRecord)),
      h('div', { class: 'actions' },
        opts.after
          ? btn(opts.afterLabel || 'Continue', opts.after, 'btn primary')
          : btn('Back to today\'s plan', () => go('#/home'), 'btn primary'),
        opts.onDone ? null : btn('Redo this set', () => play(set, mode))),
    ));
  };
  intro();
}

// ---------- Writing ----------
function write(preset = {}) {
  const s = store.get();
  const task = h('textarea', { class: 'task', rows: '2', placeholder: 'Your writing task (or get one from Claude)…' });
  const text = h('textarea', { class: 'writing', rows: '10', placeholder: 'Write here…' });
  task.value = preset.task || '';
  text.value = preset.text || '';
  const count = h('span', { class: 'muted small' }, '0 words');
  const updateCount = () => {
    const n = text.value.trim() ? text.value.trim().split(/\s+/).length : 0;
    count.textContent = plural(n, 'word');
  };
  text.addEventListener('input', updateCount);
  updateCount();
  const out = h('div', {}, preset.feedback ? writingFeedback(preset.feedback) : null);
  const getTask = btn('✨ Give me a task', () => sendToClaude({
    title: 'A writing task from Claude',
    what: `A short writing task for level ${s.level}, practising ${store.suggestedTopics(2).map(t => t.name).join(' and ')}.`,
    request: claude.writingTaskRequest({ level: s.level, topics: store.suggestedTopics(2) }),
    onResult: json => write({ task: String(json.task || ''), text: text.value }),
    back: () => write({ task: task.value, text: text.value }),
  }), 'btn small');
  const submit = btn('Get feedback', () => {
    if (!text.value.trim()) return;
    const t = task.value, x = text.value;
    sendToClaude({
      title: 'Feedback on your writing',
      what: 'Your text and task, for honest feedback: what you did well, what to improve, and one next step.',
      request: claude.writingRequest({ level: s.level, task: t, text: x }),
      onResult: fb => {
        if (!fb || !Array.isArray(fb.mistakes)) throw new Error("This doesn't look like writing feedback. Copy Claude's whole reply and try again.");
        fb.strengths ??= [];
        store.addWriting({ task: t, text: x, feedback: fb });
        write({ task: t, text: x, feedback: fb });
        setTimeout(() => document.querySelector('.feedback-card')?.scrollIntoView({ behavior: 'smooth' }), 50);
      },
      back: () => write({ task: t, text: x }),
    });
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
  return h('section', { class: 'card feedback-card' },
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
      h('h2', {}, 'Connection to Claude'),
      h('p', {}, 'Every "Send to Claude" button works in one of two ways:'),
      h('ul', { class: 'bullets' },
        h('li', {}, h('strong', {}, 'Copy & paste (no key needed): '), 'the app copies your results; you paste them into a Claude chat (claude.ai, the Claude app, or Claude Code) and paste the reply back.'),
        h('li', {}, h('strong', {}, 'Automatic: '), 'add a Claude API key below and it happens in one click. Create a key at console.anthropic.com (API Keys). API use is billed separately from a Claude subscription, roughly a few cents per request. The key is stored only in this browser and sent only to Anthropic.')),
      h('p', { class: 'small' }, 'Current mode: ', h('strong', {}, store.apiKey() ? 'automatic' : 'copy & paste')),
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

// ---------- Learning cycle with Claude ----------
const STEPS = [
  ['start', '📤 Send results'],
  ['practice', '✏️ Practise'],
  ['review', '📤 Send work'],
  ['checkpoint', '📝 Checkpoint test'],
];

function stepper(stage) {
  const idx = STEPS.findIndex(x => x[0] === stage);
  return h('ol', { class: 'stepper' }, STEPS.map(([id, label], i) =>
    h('li', { class: i < idx ? 'done' : i === idx ? 'current' : '' }, label)));
}

function sendPlan() {
  const c = coach.cycle();
  sendToClaude({
    title: `Cycle ${c.n}: send your results`,
    what: 'Your level, your grammar check, every topic\'s scores and your recent mistakes. Claude will tell you your strengths and what to focus on, and write 3 exercise sets for you.',
    request: coach.planRequest(),
    onResult: json => { coach.applyPlan(json); go('#/coach'); },
    fallback: () => { coach.builtInPlan(); go('#/coach'); },
    fallbackLabel: 'Make the plan without Claude',
    back: () => go('#/coach'),
  });
}

function sendWork() {
  const c = coach.cycle();
  sendToClaude({
    title: `Cycle ${c.n}: send your exercises`,
    what: 'Your results from this cycle\'s 3 sets, including every mistake. Claude will tell you what improved and what still needs work, and write a checkpoint test.',
    request: coach.checkpointRequest(),
    onResult: json => { coach.applyCheckpoint(json); go('#/coach'); },
    fallback: () => { coach.builtInCheckpoint(); go('#/coach'); },
    fallbackLabel: 'Make the test without Claude',
    back: () => go('#/coach'),
  });
}

function startExam() {
  const level = store.get().level;
  const exercises = store.buildExam();
  play({
    title: `Level-up exam: ${level} → ${store.nextLevel()}`,
    intro: `${exercises.length} questions on every ${level} topic: easy, medium and hard. You need ${Math.round(store.EXAM_PASS * 100)}% to move up. No hints; the answers come at the end. Good luck, you've earned this!`,
    exercises,
  }, 'exam', {
    onDone: items => {
      const r = coach.examDone(items);
      return card(
        h('h1', {}, r.passed ? `🎓 Congratulations! You are now ${r.newLevel || level}!` : r.score / r.total >= 0.6 ? 'Not quite yet, but close' : 'Not yet, and that\'s okay'),
        h('p', { class: 'lead' }, r.passed
          ? `You passed with ${r.score}/${r.total}. New topics are open, and your next cycle will start on them.`
          : `You scored ${r.score}/${r.total}; you need ${Math.round(store.EXAM_PASS * 100)}%. Your next cycle will focus on what this exam showed, and then you can try again.`),
      );
    },
    after: () => go('#/coach'), afterLabel: 'Go to my next cycle',
  });
}

function levelCard() {
  const lp = store.levelProgress();
  const next = store.nextLevel();
  return card(
    h('div', { class: 'row-between' },
      h('h2', {}, `Level ${lp.level}: ${lp.mastered} of ${lp.total} topics mastered`),
      next ? h('span', { class: 'tag' }, `next: ${next}`) : null),
    h('div', { class: 'progress big' }, h('div', { class: 'progress-fill', style: `width:${lp.total ? (lp.mastered / lp.total) * 100 : 0}%` })),
    h('p', { class: 'muted small' }, 'A topic is mastered when you work on it at difficulty 6 or more and score 80%+ on it in a test. When every topic is mastered, the level-up exam opens.'),
    lp.missing.length ? h('details', {}, h('summary', { class: 'small' }, 'Still to master'),
      h('ul', { class: 'pill-list' }, lp.missing.map(t => {
        const ts = store.topicState(t.id);
        return h('li', {}, `${t.name} (${ts.difficulty}/10${ts.lastTestAcc !== null ? `, test ${Math.round(ts.lastTestAcc * 100)}%` : ''})`);
      }))) : null,
  );
}

function cycleCard() {
  const s = store.get();
  if (!s.placement) return null;
  const c = coach.cycle();
  const doneSets = (c.sets || []).filter(x => x.result).length;
  const body = {
    start: ['Share your latest results with Claude to get your next exercises.', btn('📤 Send my results to Claude', sendPlan, 'btn primary')],
    practice: [`${doneSets} of ${c.sets?.length || 3} exercise sets done.`, btn('Continue', () => go('#/coach'), 'btn primary')],
    review: ['All sets done! Send your work to Claude for feedback and a checkpoint test.', btn('📤 Send my exercises to Claude', sendWork, 'btn primary')],
    checkpoint: ['Your checkpoint test is ready.', btn('Take the test', () => go('#/coach'), 'btn primary')],
    levelup: [`You've mastered every ${s.level} topic. Time for the level-up exam!`, btn('🎓 Take the exam', () => go('#/coach'), 'btn primary')],
  }[c.stage];
  return card(
    h('div', { class: 'row-between' }, h('h2', {}, `🔄 Learning cycle ${c.n}`), h('a', { href: '#/coach', class: 'small' }, 'Open →')),
    c.stage !== 'levelup' ? stepper(c.stage) : null,
    h('div', { class: 'task' }, h('div', {}, body[0]), body[1]),
  );
}

function coachView() {
  const s = store.get();
  if (!s.placement) return go('#/home');
  const c = coach.cycle();
  const parts = [h('h1', {}, `Learning cycle ${c.n}`), levelCard()];

  if (c.stage === 'levelup') {
    parts.push(card(
      h('h2', {}, `🎉 You've mastered every ${s.level} topic!`),
      h('p', {}, `The level-up exam tests every ${s.level} topic the same way: one easy, one medium and one hard question each. Score ${Math.round(store.EXAM_PASS * 100)}% and you move up to ${store.nextLevel()}.`),
      h('div', { class: 'actions' },
        btn('🎓 Take the level-up exam', startExam, 'btn primary big'),
        btn('Do another cycle first', () => { c.stage = 'start'; store.save(); go('#/coach'); }, 'btn ghost')),
    ));
  } else {
    parts.push(card(stepper(c.stage), h('p', { class: 'muted small' }, 'Each cycle: Claude looks at your results and writes 3 exercise sets → you practise → you send your work → Claude writes a checkpoint test → its results start the next cycle.')));
  }

  if (c.stage === 'start') {
    parts.push(card(
      h('h2', {}, 'Step 1: share your results'),
      h('p', {}, 'Claude will look at all your results (grammar check, practice, tests and mistakes), tell you honestly what you\'re good at and what to focus on, and write 3 exercise sets for this cycle.'),
      h('div', { class: 'actions' },
        btn('📤 Send my results to Claude', sendPlan, 'btn primary big'),
        btn('📊 See my strengths & weaknesses first', () => go('#/report'))),
    ));
  }

  if (c.analysis && (c.stage === 'practice' || c.stage === 'review' || c.stage === 'checkpoint')) {
    const a = c.analysis;
    parts.push(card(
      h('h2', {}, 'Claude\'s view'),
      h('p', {}, a.summary),
      a.strengths.length ? h('div', { class: 'strengths' }, h('h3', {}, '💪 Strengths'), h('ul', {}, a.strengths.map(x => h('li', {}, x)))) : null,
      a.focus.length ? h('div', { class: 'next-step' }, h('h3', { class: 'flush' }, '🎯 This cycle\'s focus'),
        h('ul', {}, a.focus.map(f => h('li', {}, h('strong', {}, topicById(f.topic)?.name || f.topic), f.why ? ': ' + f.why : '')))) : null,
      a.message ? h('p', { class: 'muted' }, a.message) : null,
    ));
  }

  if (c.stage === 'practice' || c.stage === 'review') {
    const nextIdx = c.sets.findIndex(x => !x.result);
    parts.push(card(
      h('h2', {}, 'Step 2: your exercise sets'),
      h('ul', { class: 'tasks' }, c.sets.map((set, i) => h('li', { class: 'task' },
        h('div', {}, h('strong', {}, `${set.result ? '✅' : i === nextIdx ? '▶️' : '⏳'} Set ${i + 1}: ${set.title}`),
          h('div', { class: 'muted small' }, set.result ? `Done: ${set.result.score}/${set.result.total}` : plural(set.exercises.length, 'exercise'))),
        set.result
          ? btn('Redo', () => play(set, 'practice', { after: () => go('#/coach'), afterLabel: 'Back to my cycle' }), 'btn small ghost')
          : btn(i === nextIdx ? 'Start' : 'Start', () => play(set, 'practice', {
            label: `Cycle ${c.n} · set ${i + 1} of ${c.sets.length}`,
            onDone: items => { coach.setDone(i, items); return null; },
            after: () => go('#/coach'), afterLabel: 'Back to my cycle',
          }), i === nextIdx ? 'btn primary' : 'btn')))),
      h('p', { class: 'muted small' }, 'Your answers are saved after each set.'),
    ));
  }

  if (c.stage === 'review') {
    parts.push(card(
      h('h2', {}, 'Step 3: send your work to Claude'),
      h('p', {}, 'Claude will see your results and every mistake from this cycle, tell you what improved, and write a checkpoint test to see where you need to keep working.'),
      btn('📤 Send my exercises to Claude', sendWork, 'btn primary big'),
    ));
  }

  if (c.stage === 'checkpoint') {
    const f = c.feedback || {};
    parts.push(card(
      h('h2', {}, 'Claude\'s feedback on this cycle'),
      h('p', {}, f.summary),
      f.improved?.length ? h('div', { class: 'strengths' }, h('h3', {}, '✅ What improved'), h('ul', {}, f.improved.map(x => h('li', {}, x)))) : null,
      f.still_working_on?.length ? h('div', { class: 'next-step' }, h('h3', { class: 'flush' }, '🎯 Still working on'), h('ul', {}, f.still_working_on.map(x => h('li', {}, x)))) : null,
      f.message ? h('p', { class: 'muted' }, f.message) : null,
    ));
    parts.push(card(
      h('h2', {}, 'Step 4: checkpoint test'),
      h('p', {}, `${plural(c.checkpoint.exercises.length, 'question')}, no hints, answers at the end. The results start your next cycle.`),
      btn('📝 Take the checkpoint test', () => play(c.checkpoint, 'test', {
        label: `Cycle ${c.n} · checkpoint test`,
        onDone: items => {
          const next = coach.checkpointDone(items);
          return card(
            h('h2', {}, `Cycle ${c.n} complete ✅`),
            h('p', {}, next.stage === 'levelup'
              ? `You've now mastered every ${store.get().level} topic. The level-up exam is open!`
              : 'Next: send these results to Claude to start your next cycle.'),
          );
        },
        after: () => go('#/coach'), afterLabel: 'Go to my next cycle',
      }), 'btn primary big'),
    ));
  }

  if (s.cycles.length) {
    parts.push(card(
      h('h2', {}, 'Earlier cycles'),
      h('ul', { class: 'list' }, s.cycles.slice().reverse().map(x => h('li', {},
        h('span', {}, x.exam ? `🎓 Level-up exam (${x.exam.level})` : `Cycle ${x.n}: ${x.focus.map(id => topicById(id)?.name || id).join(', ') || 'mixed'}`),
        h('span', { class: 'muted' }, x.exam ? `${x.exam.score}/${x.exam.total} ${x.exam.passed ? '✅ passed' : ''}` : `practice ${x.practiceScore} · test ${x.checkpointScore}`)))),
    ));
  }
  view(parts);
}

// ---------- Strengths & weaknesses ----------
function report() {
  const s = store.get();
  if (!s.placement) return go('#/home');
  const rows = coach.topicReport();
  const order = ['weak', 'developing', 'strong', 'mastered', 'new'];
  const trendIcon = t => (t > 0 ? ' ↗' : t < 0 ? ' ↘' : '');
  const pctText = x => (x === null || x === undefined ? '–' : Math.round(x * 100) + '%');
  const byStatus = st => rows.filter(r => r.status === st);
  const mistakeCounts = {};
  for (const m of s.mistakes) mistakeCounts[m.topic] = (mistakeCounts[m.topic] || 0) + 1;
  const topMistakes = Object.entries(mistakeCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const next = store.suggestedTopics(3);

  const section = st => {
    const list = byStatus(st);
    if (!list.length) return null;
    const info = coach.STATUS[st];
    return card(
      h('h2', {}, `${info.icon} ${info.label} (${list.length})`),
      h('p', { class: 'muted small' }, info.note),
      h('ul', { class: 'topic-list' }, list.map(r => h('li', {},
        h('div', {},
          h('div', {}, h('strong', {}, r.t.name), ' ', h('span', { class: 'tag' }, r.t.level)),
          h('div', { class: 'muted small' }, r.evidence
            ? `Last ${r.evidence} answers: ${pctText(r.recent)}${trendIcon(r.trend)} · last test: ${pctText(r.ts.lastTestAcc)}`
            : 'No answers yet')),
        h('div', { class: 'topic-actions' },
          difficultyBar(r.ts.difficulty),
          st === 'weak' || st === 'developing' ? btn('Practise', () => startBank([r.t]), 'btn small') : null)))),
    );
  };

  const claudeBox = h('div', {}, s.lastReport ? claudeReport(s.lastReport) : null);
  view(
    h('h1', {}, 'My strengths & weaknesses'),
    card(
      h('h2', {}, '👉 Where to work next'),
      h('ul', { class: 'tasks' }, next.map(t => h('li', { class: 'task' },
        h('div', {}, h('strong', {}, t.name), h('div', { class: 'muted small' }, t.about)),
        btn('Practise', () => startBank([t]), 'btn primary')))),
      topMistakes.length ? h('p', { class: 'small' }, 'Most of your recent mistakes are in: ',
        topMistakes.map(([id, n]) => `${topicById(id)?.name || id} (${n})`).join(', '), '.') : null,
      h('div', { class: 'actions' },
        btn('✨ Ask Claude for an honest report', () => sendToClaude({
          title: 'Ask Claude for a report',
          what: 'All your results (grammar check, every topic\'s scores, tests and recent mistakes) for an honest report on your strengths and weaknesses.',
          request: coach.reportRequest(),
          onResult: json => {
            if (!json || !Array.isArray(json.weaknesses)) throw new Error("This doesn't look like a report. Copy Claude's whole reply and try again.");
            s.lastReport = { ...json, date: new Date().toISOString() };
            store.save();
            go('#/report');
          },
          back: () => go('#/report'),
        })),
        btn('🔄 My learning cycle', () => go('#/coach'))),
    ),
    claudeBox,
    order.map(section),
  );
}

function claudeReport(r) {
  return card(
    h('div', { class: 'row-between' }, h('h2', {}, '✨ Claude\'s report'), h('span', { class: 'muted small' }, fmtDate(r.date))),
    h('p', {}, r.summary),
    r.strengths?.length ? h('div', { class: 'strengths' }, h('h3', {}, '💪 Strengths'),
      h('ul', {}, r.strengths.map(x => h('li', {}, h('strong', {}, topicById(x.topic)?.name || x.topic), ': ', x.evidence)))) : null,
    r.weaknesses?.length ? h('div', {}, h('h3', {}, '🎯 To work on'),
      h('ul', { class: 'mistakes' }, r.weaknesses.map(x => h('li', {},
        h('div', {}, h('strong', {}, topicById(x.topic)?.name || x.topic), ': ', x.evidence),
        h('div', { class: 'small' }, '💡 ', x.advice))))) : null,
    r.next_steps?.length ? h('div', { class: 'next-step' }, h('h3', { class: 'flush' }, '👉 Next steps'), h('ol', {}, r.next_steps.map(x => h('li', {}, x)))) : null,
    r.message ? h('p', { class: 'muted' }, r.message) : null,
  );
}

// ---------- router ----------
const routes = { home, check, coach: coachView, report, answers, topics, plan, write, progress, settings };
function route() {
  const name = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#/' + name));
  (routes[name] || home)();
}
window.addEventListener('hashchange', route);
route();
checkDeliveries();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkDeliveries(); });
