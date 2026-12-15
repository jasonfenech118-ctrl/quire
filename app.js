(() => {
'use strict';
const LS = 'grammar-book-v1';
const S = Object.assign({ book:'lessons', page:0, pdfPage:0, answers:{}, results:{}, mode:'read', color:'#1d4ed8', tool:'pen' },
  JSON.parse(localStorage.getItem(LS) || '{}'));
const save = () => localStorage.setItem(LS, JSON.stringify(S));

const $ = id => document.getElementById(id);
const stage = $('stage'), sheet = $('sheet'), content = $('content'), canvas = $('ink'), ctx = canvas.getContext('2d');
const toast = msg => { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); };
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---------- storage for drawings + PDF (IndexedDB) ----------
const dbp = new Promise((res, rej) => { const r = indexedDB.open('grammar-book', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbGet = async k => { const d = await dbp; return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }); };
const idbSet = async (k, v) => { const d = await dbp; return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; }); };

// ---------- answer checking ----------
const CONTR = [[/\bwon't\b/g,'will not'],[/\bcan't\b/g,'cannot'],[/\bshan't\b/g,'shall not'],[/n't\b/g,' not'],
  [/'m\b/g,' am'],[/'re\b/g,' are'],[/'ve\b/g,' have'],[/'ll\b/g,' will'],[/\bcan not\b/g,'cannot']];
function norm(s) {
  s = String(s).toLowerCase().replace(/[’‘`´]/g, "'").trim().replace(/[.!?,;]+$/, '').replace(/\s+/g, ' ');
  if (/^(–|—|-|x|0|ø|none|nothing|no article|zero)$/.test(s)) return '-';
  for (const [r, v] of CONTR) s = s.replace(r, v);
  return s.replace(/\s+/g, ' ').trim();
}
const SUBJ = /^(i|you|he|she|it|we|they) /;
const isRight = (item, v) => { const n = norm(v), n2 = n.replace(SUBJ, '');
  return item.slice(1).some(a => { const t = norm(a); return t === n || t === n2; }); };

// ---------- pages ----------
const PAGES = [{ t:'cover' }, { t:'contents' }, ...UNITS.flatMap((u, i) => [{ t:'lesson', u:i }, { t:'ex', u:i }]), { t:'end' }];
let pdfDoc = null;
const total = () => S.book === 'pdf' ? (pdfDoc ? pdfDoc.numPages : 1) : PAGES.length;
const cur = () => S.book === 'pdf' ? S.pdfPage : S.page;
const setCur = n => { if (S.book === 'pdf') S.pdfPage = n; else S.page = n; save(); };
const pageKey = () => S.book === 'pdf' ? 'P:' + S.pdfPage : (() => { const p = PAGES[S.page]; return 'L:' + p.t + ':' + (p.u != null ? UNITS[p.u].id : ''); })();
const unitScore = i => { const u = UNITS[i]; let ok = 0, done = 0;
  u.ex.forEach((_, j) => { const r = S.results[u.id + '-' + j]; if (r != null) { done++; if (r) ok++; } }); return { ok, done, n:u.ex.length }; };

let renderToken = 0;
async function render() {
  const tok = ++renderToken;
  stage.scrollTop = 0;
  content.className = '';
  $('pageNo').textContent = (cur() + 1) + ' / ' + total();
  $('btnBook').textContent = S.book === 'pdf' ? '📘 Lessons' : '📕 PDF';
  $('btnKey').hidden = S.book !== 'pdf';
  $('btnKey').textContent = S.keyReturn != null ? '↩ Back' : '🔑 Key';
  if (S.book === 'pdf') await renderPdf(tok); else renderLesson();
  if (tok !== renderToken) return;
  loadInk();
}

function renderLesson() {
  const p = PAGES[S.page];
  if (p.t === 'cover') {
    const started = Object.keys(S.results).length > 0;
    content.innerHTML = `<div class="cover"><div class="big">📖</div><h1>My Grammar Book</h1>
      <p>${UNITS.length} short units. Read the lesson, then turn the page and practise.</p>
      <p><button class="btn" data-go="${started ? 'resume' : 2}">${started ? 'Continue where I left off' : 'Start Unit 1'}</button>
      <button class="btn light" data-go="1">Contents</button></p>
      <p><button class="btn" id="openPdf">📕 Open my own PDF book (original pages)</button></p>
      <p class="hint">Swipe with your finger to turn pages · write with your pen<br>
      In the practice pages, write each answer in the box — it is checked straight away.<br>Everything is saved on this device.</p></div>`;
  } else if (p.t === 'contents') {
    content.innerHTML = `<div class="unit-tag">Contents</div><h2>Units</h2><ul class="contents">` + UNITS.map((u, i) => {
      const s = unitScore(i);
      return `<li data-go="${2 + i * 2}"><span>${i + 1}. ${esc(u.title)}</span><span class="sc ${s.done === s.n ? 'done' : ''}">${s.done ? s.ok + '/' + s.n : ''}${s.done === s.n && s.ok === s.n ? ' ✓' : ''}</span></li>`;
    }).join('') + '</ul>';
  } else if (p.t === 'lesson') {
    const u = UNITS[p.u];
    content.innerHTML = `<div class="unit-tag">Unit ${p.u + 1}</div><h2>${esc(u.title)}</h2>${u.explain}
      <p class="hint">Turn the page to practise →</p>`;
  } else if (p.t === 'ex') {
    const u = UNITS[p.u];
    content.innerHTML = `<div class="unit-tag">Unit ${p.u + 1} · Practice</div><h2>${esc(u.title)}</h2><ol class="ex">` +
      u.ex.map((item, j) => { const id = u.id + '-' + j; const [a, b] = item[0].split('___');
        return `<li data-id="${id}" data-j="${j}">${esc(a)}<input data-j="${j}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${esc(S.answers[id] || '')}">${esc(b || '')}<span class="fb"></span></li>`; }).join('') +
      `</ol><div class="score"></div><div class="actions">
      <button class="btn light" data-act="show">Show answers</button><button class="btn light" data-act="reset">Try again</button></div>
      <p class="hint">Next page: Unit ${p.u + 2 <= UNITS.length ? p.u + 2 : '—'} →</p>`;
    content.querySelectorAll('ol.ex li').forEach(li => { if (S.answers[li.dataset.id]) mark(li); });
    updateScore();
  } else {
    content.innerHTML = `<div class="cover"><div class="big">🎉</div><h1>The end</h1><p>You reached the last page.</p>
      <p><button class="btn" data-go="1">See my scores</button></p></div>`;
  }
}

function currentUnit() { return UNITS[PAGES[S.page].u]; }
function mark(li, reveal) {
  const u = currentUnit(), j = +li.dataset.j, item = u.ex[j], id = li.dataset.id, inp = li.querySelector('input'), fb = li.querySelector('.fb');
  const v = inp.value.trim();
  S.answers[id] = v;
  li.classList.remove('ok', 'bad');
  if (!v) { delete S.results[id]; fb.textContent = reveal ? 'Answer: ' + item[1] : ''; save(); return; }
  const ok = isRight(item, v);
  S.results[id] = ok;
  li.classList.add(ok ? 'ok' : 'bad');
  fb.textContent = ok ? '✓ Correct' : '✗ Correct answer: ' + item[1];
  save();
}
function updateScore() {
  const s = unitScore(PAGES[S.page].u), el = content.querySelector('.score');
  if (el) el.textContent = s.done ? `Score: ${s.ok} / ${s.n}` + (s.done === s.n ? (s.ok === s.n ? ' — perfect! 🌟' : ' — look at the red ones again') : '') : '';
}

content.addEventListener('keydown', e => {
  if (e.target.tagName !== 'INPUT' || e.key !== 'Enter') return;
  e.preventDefault(); const li = e.target.closest('li'); mark(li); updateScore();
  const nextLi = li.nextElementSibling; if (nextLi) nextLi.querySelector('input').focus(); else e.target.blur();
});
content.addEventListener('change', e => { if (e.target.tagName === 'INPUT' && e.target.dataset.j != null) { mark(e.target.closest('li')); updateScore(); } });
content.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { const v = g.dataset.go; let n = v === 'resume' ? firstUnfinished() : +v; jump(n); return; }
  const a = e.target.closest('[data-act]');
  if (a && a.dataset.act === 'show') { content.querySelectorAll('ol.ex li').forEach(li => mark(li, true)); updateScore(); }
  if (a && a.dataset.act === 'reset') { const u = currentUnit(); u.ex.forEach((_, j) => { delete S.answers[u.id + '-' + j]; delete S.results[u.id + '-' + j]; }); save(); render(); }
  if (e.target.id === 'openPdf') choosePdf(true);
});
function firstUnfinished() {
  for (let i = 0; i < UNITS.length; i++) { const s = unitScore(i); if (s.done < s.n) return 2 + i * 2 + (s.done ? 1 : 0); }
  return PAGES.length - 1;
}

// ---------- page turning ----------
let busy = false;
function turn(delta) {
  const np = cur() + delta;
  if (busy || np < 0 || np >= total()) return;
  busy = true;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  sheet.classList.add(delta > 0 ? 'out-next' : 'out-prev');
  setTimeout(() => {
    setCur(np); render();
    sheet.classList.remove('out-next', 'out-prev'); sheet.classList.add(delta > 0 ? 'in-next' : 'in-prev');
    setTimeout(() => { sheet.classList.remove('in-next', 'in-prev'); busy = false; }, 290);
  }, 220);
}
function jump(n) { if (n === cur()) return; turn(n - cur()); }
$('prev').onclick = () => turn(-1);
$('next').onclick = () => turn(1);
$('btnContents').onclick = () => { if (S.book === 'pdf') { S.book = 'lessons'; save(); } S.page = 1; save(); render(); };
$('pageNo').onclick = () => { const v = prompt('Go to page (1–' + total() + '):', cur() + 1); const n = parseInt(v, 10); if (n >= 1 && n <= total()) { setCur(n - 1); render(); } };
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1);
});

// ---------- drawing ----------
const dpr = () => window.devicePixelRatio || 1;
let strokes = [], inkKey = null, stroke = null, swipe = null, saveT;
function sizeInk() {
  const w = sheet.clientWidth, h = sheet.scrollHeight, r = dpr();
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
  redraw();
}
function drawStroke(s, W) {
  if (!s.pts.length) return;
  ctx.strokeStyle = s.c; ctx.lineWidth = s.c.startsWith('rgba') ? 14 : 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(s.pts[0][0] * W, s.pts[0][1] * W);
  if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] * W + .1, s.pts[0][1] * W);
  for (const p of s.pts) ctx.lineTo(p[0] * W, p[1] * W);
  ctx.stroke();
}
function redraw() {
  const r = dpr(), W = sheet.clientWidth;
  ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  strokes.forEach(s => drawStroke(s, W));
}
function loadInk() {
  const key = pageKey(); inkKey = key; strokes = []; sizeInk();
  idbGet(key).then(v => { if (inkKey === key) { strokes = v || []; redraw(); } });
}
function saveInk() { clearTimeout(saveT); const k = inkKey, data = strokes.slice(); saveT = setTimeout(() => idbSet(k, data), 300); }
new ResizeObserver(() => sizeInk()).observe(content);

function pt(e) { const r = canvas.getBoundingClientRect(), W = sheet.clientWidth; return [(e.clientX - r.left) / W, (e.clientY - r.top) / W]; }
function eraseAt(p) {
  const W = sheet.clientWidth, rad = 14 / W, before = strokes.length;
  strokes = strokes.filter(s => !s.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < rad));
  if (strokes.length !== before) { redraw(); saveInk(); }
}
const isControl = el => !!el.closest('input,button,a,textarea,select,label,[data-go]');

sheet.addEventListener('pointerdown', e => {
  if (busy) return;
  const wantsDraw = S.mode === 'draw' || e.pointerType === 'pen';
  if (wantsDraw && !e.target.closest('input,textarea')) {
    if (S.mode !== 'draw' && isControl(e.target)) return;
    e.preventDefault();
    try { sheet.setPointerCapture(e.pointerId); } catch (_) {}
    const erasing = S.tool === 'eraser' || (e.buttons & 32) || e.button === 5;
    stroke = { id:e.pointerId, erase:erasing, s:{ c:S.color, pts:[pt(e)] } };
    if (erasing) eraseAt(stroke.s.pts[0]); else strokes.push(stroke.s);
    redraw();
    return;
  }
  if (!wantsDraw && !isControl(e.target)) swipe = { x:e.clientX, y:e.clientY, t:Date.now(), id:e.pointerId };
});
sheet.addEventListener('pointermove', e => {
  if (!stroke || e.pointerId !== stroke.id) return;
  e.preventDefault();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of evs) { const p = pt(ev); if (stroke.erase) eraseAt(p); else stroke.s.pts.push([+p[0].toFixed(4), +p[1].toFixed(4)]); }
  if (!stroke.erase) { const s = stroke.s, W = sheet.clientWidth, n = s.pts.length;
    if (n > 1) { drawStroke({ c:s.c, pts:s.pts.slice(Math.max(0, n - evs.length - 1)) }, W); } }
});
function endPointer(e) {
  if (stroke && e.pointerId === stroke.id) { if (!stroke.erase) saveInk(); stroke = null; return; }
  if (swipe && e.pointerId === swipe.id && e.type === 'pointerup') {
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, dt = Date.now() - swipe.t;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < 800) turn(dx < 0 ? 1 : -1);
  }
  swipe = null;
}
sheet.addEventListener('pointerup', endPointer);
sheet.addEventListener('pointercancel', endPointer);
// iPad + Apple Pencil: stop the pencil from scrolling the page while drawing
sheet.addEventListener('touchstart', e => { const t = e.touches[0];
  if (t && t.touchType === 'stylus' && !e.target.closest('input,textarea')) e.preventDefault(); }, { passive:false });
sheet.addEventListener('touchmove', e => { const t = e.touches[0];
  if ((t && t.touchType === 'stylus' && stroke) || S.mode === 'draw') e.preventDefault(); }, { passive:false });

// ---------- toolbar ----------
function syncBar() {
  document.body.classList.toggle('draw', S.mode === 'draw');
  $('btnMode').textContent = S.mode === 'draw' ? '✏️ Draw' : '👆 Read';
  $('btnMode').classList.toggle('on', S.mode === 'draw');
  $('btnEraser').classList.toggle('on', S.tool === 'eraser');
  document.querySelectorAll('.color').forEach(b => b.classList.toggle('on', S.tool === 'pen' && b.dataset.c === S.color));
}
$('btnMode').onclick = () => { S.mode = S.mode === 'draw' ? 'read' : 'draw'; save(); syncBar();
  toast(S.mode === 'draw' ? 'Draw mode: finger and pen write. Use ‹ › to turn pages.' : 'Read mode: swipe to turn pages, pen still writes.'); };
document.querySelectorAll('.color').forEach(b => b.onclick = () => { S.color = b.dataset.c; S.tool = 'pen'; save(); syncBar(); });
$('btnEraser').onclick = () => { S.tool = S.tool === 'eraser' ? 'pen' : 'eraser'; save(); syncBar(); };
$('btnClear').onclick = () => { if (strokes.length && confirm('Clear all drawings on this page?')) { strokes = []; redraw(); idbSet(inkKey, []); } };

// ---------- your own PDF (stays on this device) ----------
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function loadPdfLib() {
  if (window.pdfjsLib) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(); }; s.onerror = rej; document.head.appendChild(s); });
}
async function openPdf(buf) { await loadPdfLib(); pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; }
async function choosePdf(fromCover) {
  if (!fromCover) {
    if (S.book === 'pdf') { S.book = 'lessons'; save(); return render(); }
    if (!pdfDoc) { const buf = await idbGet('pdf:file'); if (buf) { toast('Opening your book…'); try { await openPdf(buf); } catch (e) { toast('Could not open the saved PDF'); } } }
    if (pdfDoc) { S.book = 'pdf'; save(); return render(); }
  }
  $('pdfFile').click();
}
$('btnBook').onclick = () => choosePdf(false);
$('btnKey').onclick = () => {
  if (S.keyReturn != null) { const back = S.keyReturn; S.keyReturn = null; S.pdfPage = back; save(); return render(); }
  if (!S.keyPage) { const v = parseInt(prompt('Which page of the PDF does the Answer Key start on? (Look at the page number at the bottom of the screen when you find it.)', ''), 10);
    if (!(v >= 1 && v <= total())) return; S.keyPage = v - 1; }
  S.keyReturn = S.pdfPage; S.pdfPage = S.keyPage; save(); render();
  toast('Answer key. Tap ↩ Back to return to your page.');
};
$('btnKey').oncontextmenu = e => { e.preventDefault(); S.keyPage = null; S.keyReturn = null; save(); render(); toast('Key page reset'); };
$('pdfFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  toast('Loading ' + f.name + '…');
  try { const buf = await f.arrayBuffer(); await openPdf(buf); await idbSet('pdf:file', buf);
    S.book = 'pdf'; S.pdfPage = 0; save(); render(); toast('Saved on this device — it will open where you left off.'); }
  catch (err) { toast('Sorry, that PDF could not be opened.'); }
};
async function renderPdf(tok) {
  if (!pdfDoc) { content.innerHTML = '<p class="hint">Opening your book…</p>';
    const buf = await idbGet('pdf:file'); if (!buf) { S.book = 'lessons'; save(); return renderLesson(); }
    try { await openPdf(buf); } catch (e) { S.book = 'lessons'; save(); return renderLesson(); }
    if (tok !== renderToken) return; $('pageNo').textContent = (cur() + 1) + ' / ' + total(); }
  if (S.pdfPage >= pdfDoc.numPages) S.pdfPage = 0;
  content.className = 'pdf';
  const page = await pdfDoc.getPage(S.pdfPage + 1);
  if (tok !== renderToken) return;
  const cssW = sheet.clientWidth - 20, base = page.getViewport({ scale:1 }), vp = page.getViewport({ scale: cssW / base.width * dpr() });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  const wrap = document.createElement('div'); wrap.className = 'pdfwrap'; wrap.appendChild(c);
  content.innerHTML = ''; content.appendChild(wrap);
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
}

syncBar();
render();
})();
