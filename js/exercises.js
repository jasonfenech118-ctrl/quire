// Renders one exercise and checks the answer.
// Each renderer returns { el, check() -> {correct, given, expected}, reveal() }.

export function normalize(s) {
  return String(s ?? '')
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*([?.!,])\s*$/g, '')
    .trim();
}

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) el.append(c);
  return el;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function render(ex) {
  if (ex.type === 'fill_blank') return fillBlank(ex);
  if (ex.type === 'build_sentence') return buildSentence(ex);
  return multipleChoice(ex);
}

// ---------- Fill in the blanks ----------
function fillBlank(ex) {
  const parts = String(ex.text).split(/_{3,}/);
  const inputs = [];
  const line = h('p', { class: 'fb-line' });
  parts.forEach((p, i) => {
    line.append(p);
    if (i < parts.length - 1) {
      const longest = Math.max(4, ...(ex.blanks[i] || ['']).map(a => a.length));
      const inp = h('input', {
        class: 'fb-input', type: 'text', autocomplete: 'off', autocapitalize: 'off',
        spellcheck: 'false', 'aria-label': `Blank ${i + 1}`, size: String(longest + 2),
      });
      inputs.push(inp);
      line.append(inp);
    }
  });
  const el = h('div', { class: 'ex ex-fb' }, line);
  return {
    el,
    focus: () => inputs[0]?.focus(),
    check() {
      const given = inputs.map(i => i.value.trim());
      const results = inputs.map((inp, i) => {
        const ok = (ex.blanks[i] || []).some(a => normalize(a) === normalize(inp.value));
        inp.classList.toggle('right', ok);
        inp.classList.toggle('wrong', !ok);
        return ok;
      });
      inputs.forEach(i => (i.disabled = true));
      return {
        correct: results.every(Boolean),
        given: given.join(' / '),
        expected: ex.blanks.map(b => b[0]).join(' / '),
      };
    },
  };
}

// ---------- Drag and drop sentence builder ----------
function buildSentence(ex) {
  const answer = h('div', { class: 'bs-zone bs-answer', 'data-zone': 'answer' });
  const bank = h('div', { class: 'bs-zone bs-bank', 'data-zone': 'bank' });
  const placeholder = h('span', { class: 'bs-placeholder' }, 'Drag or tap the words to build the sentence');
  answer.append(placeholder);
  let locked = false;

  const tiles = shuffle([...ex.words, ...(ex.extra_words || [])]);
  // Avoid showing the tiles already in the right order.
  if (tiles.length > 2 && tiles.join(' ') === ex.words.join(' ')) tiles.reverse();
  tiles.forEach(w => bank.append(makeTile(w)));

  function updatePlaceholder() {
    placeholder.hidden = answer.querySelectorAll('.tile').length > 0;
  }

  function makeTile(word) {
    const t = h('button', { class: 'tile', type: 'button' }, word);
    t.addEventListener('pointerdown', e => startDrag(e, t));
    // A tap, click or Enter/Space moves the tile; a drag is handled in startDrag.
    t.addEventListener('click', () => {
      if (t.dataset.dragged) { delete t.dataset.dragged; return; }
      toggle(t);
    });
    return t;
  }

  function toggle(t) {
    if (locked) return;
    if (t.parentElement === answer) bank.append(t); else answer.append(t);
    updatePlaceholder();
  }

  function insertIndex(zone, x, y) {
    const items = [...zone.querySelectorAll('.tile:not(.dragging)')];
    for (const it of items) {
      const r = it.getBoundingClientRect();
      const sameRow = y >= r.top - 4 && y <= r.bottom + 4;
      if ((sameRow && x < r.left + r.width / 2) || y < r.top - 4) return it;
    }
    return null;
  }

  function startDrag(e, t) {
    if (locked || e.button > 0) return;
    const startX = e.clientX, startY = e.clientY;
    let ghost = null;
    let moved = false;
    t.setPointerCapture(e.pointerId);

    const move = ev => {
      if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      if (!moved) {
        moved = true;
        const r = t.getBoundingClientRect();
        ghost = t.cloneNode(true);
        ghost.classList.add('ghost');
        ghost.style.width = r.width + 'px';
        document.body.append(ghost);
        t.classList.add('dragging');
      }
      ghost.style.left = ev.clientX + 'px';
      ghost.style.top = ev.clientY + 'px';
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.bs-zone');
      answer.classList.toggle('over', over === answer);
      bank.classList.toggle('over', over === bank);
    };
    const up = ev => {
      t.removeEventListener('pointermove', move);
      t.removeEventListener('pointerup', up);
      t.removeEventListener('pointercancel', up);
      answer.classList.remove('over');
      bank.classList.remove('over');
      if (!moved) return; // the click handler moves it
      t.dataset.dragged = '1'; // ignore the click that follows a drag
      setTimeout(() => delete t.dataset.dragged, 0);
      ghost?.remove();
      t.classList.remove('dragging');
      const zone = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.bs-zone');
      if (zone === answer || zone === bank) {
        const before = insertIndex(zone, ev.clientX, ev.clientY);
        if (before) zone.insertBefore(t, before); else zone.append(t);
      }
      updatePlaceholder();
    };
    t.addEventListener('pointermove', move);
    t.addEventListener('pointerup', up);
    t.addEventListener('pointercancel', up);
  }

  const el = h('div', { class: 'ex ex-bs' },
    ex.text ? h('p', { class: 'bs-meaning' }, ex.text) : null,
    answer, bank);

  return {
    el,
    focus: () => bank.querySelector('.tile')?.focus(),
    check() {
      locked = true;
      const given = [...answer.querySelectorAll('.tile')].map(t => t.textContent);
      const correct = normalize(given.join(' ')) === normalize(ex.words.join(' '));
      answer.classList.add(correct ? 'right' : 'wrong');
      el.querySelectorAll('.tile').forEach(t => (t.disabled = true));
      return { correct, given: given.join(' ') || '(empty)', expected: ex.words.join(' ') };
    },
  };
}

// ---------- Multiple choice ----------
function multipleChoice(ex) {
  let chosen = -1;
  const order = shuffle(ex.options.map((_, i) => i)); // screen position -> original index
  const buttons = order.map(orig =>
    h('button', {
      class: 'mc-option', type: 'button',
      onclick: () => {
        chosen = orig;
        buttons.forEach((b, j) => b.classList.toggle('selected', order[j] === orig));
      },
    }, ex.options[orig]));
  const el = h('div', { class: 'ex ex-mc' },
    ex.text ? h('p', { class: 'mc-q' }, ex.text) : null,
    h('div', { class: 'mc-options' }, buttons));
  return {
    el,
    focus: () => buttons[0]?.focus(),
    check() {
      buttons.forEach((b, j) => {
        b.disabled = true;
        if (order[j] === ex.correct_option) b.classList.add('right');
        else if (order[j] === chosen) b.classList.add('wrong');
      });
      return {
        correct: chosen === ex.correct_option,
        given: chosen >= 0 ? ex.options[chosen] : '(no answer)',
        expected: ex.options[ex.correct_option],
      };
    },
  };
}

export { h };
