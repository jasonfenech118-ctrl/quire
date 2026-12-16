(() => {
'use strict';
// A reader for YOUR OWN PDF. The file, your writing and your answers stay on this device (IndexedDB + localStorage).
// Answers are checked against the answer key found inside your PDF, on your device.
const LS = 'my-book-v1';
const S = Object.assign({ page:0, mode:'read', color:'#1d4ed8', tool:'pen', keyStart:null, answers:{}, results:{}, exPage:{} },
  JSON.parse(localStorage.getItem(LS) || '{}'));
S.answers = S.answers || {}; S.results = S.results || {}; S.exPage = S.exPage || {};
const save = () => localStorage.setItem(LS, JSON.stringify(S));
const $ = id => document.getElementById(id);
const stage = $('stage'), book = $('book'), sheet = $('sheet'), content = $('content'), canvas = $('ink'), ctx = canvas.getContext('2d'), panel = $('panel');
const toast = (m, ms = 2600) => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const dpr = () => window.devicePixelRatio || 1;

// ---------- storage ----------
const dbp = new Promise((res, rej) => { const r = indexedDB.open('my-book', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbGet = async k => { const d = await dbp; return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); }); };
const idbSet = async (k, v) => { const d = await dbp; return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; }); };

// ---------- PDF ----------
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdf = null;
function loadLib() {
  if (window.pdfjsLib) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(); }; s.onerror = rej; document.head.appendChild(s); });
}
async function openPdf(buf) { await loadLib(); pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; cache.clear(); }
async function renderPageTo(n, width) {
  const page = await pdf.getPage(n + 1), base = page.getViewport({ scale:1 });
  const vp = page.getViewport({ scale: width / base.width * dpr() });
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c;
}
const cache = new Map(); let cacheW = 0;
function pageCanvas(n) {
  const w = sheet.clientWidth;
  if (w !== cacheW) { cache.clear(); cacheW = w; }
  if (!cache.has(n)) cache.set(n, renderPageTo(n, w));
  if (cache.size > 7) for (const k of [...cache.keys()]) if (Math.abs(k - S.page) > 2) cache.delete(k);
  return cache.get(n);
}
const textCache = {};
async function pageText(n) {
  if (textCache[n] != null) return textCache[n];
  const tc = await (await pdf.getPage(n + 1)).getTextContent();
  return (textCache[n] = ' ' + tc.items.map(i => i.str).join(' ').replace(/\s+/g, ' ') + ' ');
}

// ---------- drawing (saved per page) ----------
let strokes = [], inkKey = null, stroke = null, saveT;
const inkCache = new Map();
const inkFor = n => { if (!inkCache.has(n)) inkCache.set(n, idbGet('ink:' + n).then(v => v || [])); return inkCache.get(n); };
function drawStroke(g, s, W, scale) {
  if (!s.pts.length) return;
  g.strokeStyle = s.c; g.lineWidth = (s.c.startsWith('rgba') ? 14 : 2.4) * scale; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(s.pts[0][0] * W, s.pts[0][1] * W);
  if (s.pts.length === 1) g.lineTo(s.pts[0][0] * W + .1, s.pts[0][1] * W);
  for (const p of s.pts) g.lineTo(p[0] * W, p[1] * W);
  g.stroke();
}
function sizeInk() {
  const w = sheet.clientWidth, h = sheet.offsetHeight, r = dpr();
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); redraw();
}
function redraw() { const r = dpr(), W = sheet.clientWidth; ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); strokes.forEach(s => drawStroke(ctx, s, W, 1)); }
function loadInk() { const n = S.page, k = 'ink:' + n; inkKey = k; strokes = []; sizeInk(); inkFor(n).then(v => { if (inkKey === k) { strokes = v.slice(); redraw(); } }); }
function saveInk() { clearTimeout(saveT); const k = inkKey, d = strokes.slice(); inkCache.set(+k.slice(4), Promise.resolve(d)); saveT = setTimeout(() => idbSet(k, d), 300); }
new ResizeObserver(() => sizeInk()).observe(content);

// ---------- showing a page ----------
function showStart() {
  $('pageNo').textContent = '–'; panel.hidden = true;
  content.innerHTML = `<div class="start"><p style="font-size:44px;margin:0">📖</p>
    <p id="startMsg"><b>Open your book</b><br>Choose your PDF. It stays on this device and opens where you left off.</p>
    <p><button class="btn" id="startOpen">📂 Choose PDF</button></p>
    <p class="muted">Drag the page to turn it · write with your pen · answer the exercises under each page and press <b>Check</b>.</p></div>`;
  $('startOpen').onclick = () => $('pdfFile').click();
  sizeInk();
}
let showTok = 0;
async function showPage(n) {
  const t = ++showTok;
  const c = await pageCanvas(n);
  if (t !== showTok) return;
  S.page = n; save();
  content.innerHTML = ''; content.appendChild(c);
  $('pageNo').textContent = (n + 1) + ' / ' + pdf.numPages;
  loadInk();
  renderPanel(n);
  [n + 1, n - 1].forEach(m => { if (m >= 0 && m < pdf.numPages) { pageCanvas(m); inkFor(m); } });
}

// ---------- realistic page turn ----------
function snapshot(pc, inkStrokes) {
  const c = document.createElement('canvas'); c.width = pc.width; c.height = pc.height;
  const g = c.getContext('2d'); g.drawImage(pc, 0, 0);
  inkStrokes.forEach(s => drawStroke(g, s, pc.width, pc.width / sheet.clientWidth));
  return c;
}
let flip = null;
function setAngle(f, a) {
  f.angle = a;
  f.el.style.transform = `rotateY(${a}deg)`;
  f.el.querySelector('.shade').style.opacity = Math.min(1, Math.abs(a) / 90);
}
async function beginFlip(dir) {
  if (flip || !pdf) return null;
  const target = S.page + dir; if (target < 0 || target >= pdf.numPages) return null;
  const f = flip = { dir, target, old:S.page, ready:null };
  f.ready = (async () => {
    const el = document.createElement('div'); el.className = 'flip';
    const shade = document.createElement('div'); shade.className = 'shade';
    if (dir > 0) {
      el.appendChild(snapshot(await pageCanvas(S.page), strokes)); el.appendChild(shade);
      f.el = el; book.appendChild(el); setAngle(f, 0);
      await showPage(target);
    } else {
      el.appendChild(snapshot(await pageCanvas(target), await inkFor(target))); el.appendChild(shade);
      f.el = el; setAngle(f, -179.9); book.appendChild(el);
    }
  })();
  await f.ready; return f;
}
function animateTo(f, a1, ms) {
  return new Promise(res => {
    const a0 = f.angle, t0 = performance.now();
    const step = now => { const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      setAngle(f, a0 + (a1 - a0) * e); if (p < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
}
async function finishFlip(complete) {
  const f = flip; if (!f) return; await f.ready;
  const end = complete ? (f.dir > 0 ? -179.9 : 0) : (f.dir > 0 ? 0 : -179.9);
  await animateTo(f, end, 120 + 380 * Math.abs(end - f.angle) / 180);
  if (f.dir > 0 && !complete) await showPage(f.old);
  if (f.dir < 0 && complete) await showPage(f.target);
  f.el.remove(); flip = null;
  if (complete) stage.scrollTop = 0;
}
async function turn(dir) {
  if (flip) return;
  stage.scrollTop = 0;
  if (await beginFlip(dir)) await finishFlip(true);
}
$('prev').onclick = () => turn(-1);
$('next').onclick = () => turn(1);
$('pageNo').onclick = () => { if (!pdf) return; const n = parseInt(prompt('Go to page (1–' + pdf.numPages + '):', S.page + 1), 10);
  if (n >= 1 && n <= pdf.numPages) { stage.scrollTop = 0; showPage(n - 1); } };
document.addEventListener('keydown', e => {
  if (!$('answers').hidden || !$('mistakes').hidden) { if (e.key === 'Escape') { $('answers').hidden = $('mistakes').hidden = true; } return; }
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1);
});

// ---------- pointer: pen writes, finger drags the page ----------
const pt = e => { const r = canvas.getBoundingClientRect(), W = sheet.clientWidth; return [+((e.clientX - r.left) / W).toFixed(4), +((e.clientY - r.top) / W).toFixed(4)]; };
function eraseAt(p) { const rad = 14 / sheet.clientWidth, n = strokes.length;
  strokes = strokes.filter(s => !s.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < rad)); if (strokes.length !== n) { redraw(); saveInk(); } }
let drag = null;
sheet.addEventListener('pointerdown', e => {
  if (!pdf || flip) return;
  if (S.mode === 'draw' || e.pointerType === 'pen') {
    e.preventDefault(); try { sheet.setPointerCapture(e.pointerId); } catch (_) {}
    const erase = S.tool === 'eraser' || (e.buttons & 32) || e.button === 5;
    stroke = { id:e.pointerId, erase, s:{ c:S.color, pts:[pt(e)] } };
    if (erase) eraseAt(stroke.s.pts[0]); else { strokes.push(stroke.s); redraw(); }
    return;
  }
  drag = { id:e.pointerId, x:e.clientX, y:e.clientY, t:Date.now(), started:false, p:0 };
});
sheet.addEventListener('pointermove', e => {
  if (stroke && e.pointerId === stroke.id) {
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) { const p = pt(ev); if (stroke.erase) eraseAt(p); else stroke.s.pts.push(p); }
    if (!stroke.erase) { const s = stroke.s, n = s.pts.length; drawStroke(ctx, { c:s.c, pts:s.pts.slice(Math.max(0, n - evs.length - 1)) }, sheet.clientWidth, 1); }
    return;
  }
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.started) {
    if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.3) { if (Math.abs(dy) > 30) drag = null; return; }
    drag.started = true; drag.dir = dx < 0 ? 1 : -1;
    try { sheet.setPointerCapture(e.pointerId); } catch (_) {}
    drag.flip = beginFlip(drag.dir);
  }
  drag.p = Math.max(0, Math.min(1, (drag.dir > 0 ? -dx : dx) / (sheet.clientWidth * 0.9)));
  drag.lastX = e.clientX; drag.lastT = Date.now();
  if (flip && flip.el && !flip.settling) setAngle(flip, drag.dir > 0 ? -179.9 * drag.p : -179.9 * (1 - drag.p));
});
async function endPointer(e) {
  if (stroke && e.pointerId === stroke.id) { if (!stroke.erase) saveInk(); stroke = null; return; }
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (!d.started) return;
  const f = await d.flip; if (!f) return;
  const speed = Math.abs(e.clientX - d.x) / Math.max(1, Date.now() - d.t);
  await finishFlip(e.type === 'pointerup' && (d.p > 0.3 || (speed > 0.6 && d.p > 0.05)));
}
sheet.addEventListener('pointerup', endPointer);
sheet.addEventListener('pointercancel', endPointer);
sheet.addEventListener('touchstart', e => { const t = e.touches[0]; if (t && t.touchType === 'stylus') e.preventDefault(); }, { passive:false });
sheet.addEventListener('touchmove', e => { const t = e.touches[0]; if ((t && t.touchType === 'stylus') || S.mode === 'draw' || (drag && drag.started)) e.preventDefault(); }, { passive:false });

// ---------- toolbar ----------
function syncBar() {
  document.body.classList.toggle('draw', S.mode === 'draw');
  $('btnMode').textContent = S.mode === 'draw' ? '✏️ Draw' : '👆 Read';
  $('btnMode').classList.toggle('on', S.mode === 'draw');
  $('btnEraser').classList.toggle('on', S.tool === 'eraser');
  document.querySelectorAll('.color').forEach(b => b.classList.toggle('on', S.tool === 'pen' && b.dataset.c === S.color));
}
$('btnMode').onclick = () => { S.mode = S.mode === 'draw' ? 'read' : 'draw'; save(); syncBar();
  toast(S.mode === 'draw' ? 'Draw: finger and pen write. Turn pages with ‹ ›' : 'Read: drag the page to turn it. Your pen still writes.'); };
document.querySelectorAll('.color').forEach(b => b.onclick = () => { S.color = b.dataset.c; S.tool = 'pen'; save(); syncBar(); });
$('btnEraser').onclick = () => { S.tool = S.tool === 'eraser' ? 'pen' : 'eraser'; save(); syncBar(); };
$('btnClear').onclick = () => { if (strokes.length && confirm('Clear your writing on this page?')) { strokes = []; redraw(); saveInk(); } };

// ---------- the answer key inside the book ----------
async function findKeyStart() {
  if (S.keyStart != null && S.keyStart < pdf.numPages) return S.keyStart;
  const from = Math.floor(pdf.numPages * 0.6);
  for (let n = from; n < pdf.numPages; n++) if (/key to exercises/i.test(await pageText(n))) { S.keyStart = n; save(); return n; }
  return null;
}
let keyTextP = null;
function getKeyText() {
  if (!keyTextP) keyTextP = (async () => {
    const start = await findKeyStart(); if (start == null) return null;
    const parts = [];
    for (let n = start; n < Math.min(pdf.numPages, start + 45); n++) {
      const t = await pageText(n), cut = t.search(/key to additional exercises/i);
      if (n > start && cut >= 0) { parts.push(t.slice(0, cut)); break; }
      parts.push(n === start ? t.slice(Math.max(0, t.search(/key to exercises/i))) : t);
    }
    return ' ' + parts.join(' ').replace(/\s+/g, ' ') + ' ';
  })();
  return keyTextP;
}
function keySegment(kt, u, e) {
  const head = new RegExp('\\s' + u + '\\.' + e + '\\s'), m = head.exec(kt); if (!m) return null;
  const rest = kt.slice(m.index + m[0].length);
  const nxt = new RegExp('\\s(?:' + u + '\\.' + (e + 1) + '|' + (u + 1) + '\\.1)\\s|\\sUNIT\\s+' + (u + 1) + '\\s').exec(rest);
  return rest.slice(0, nxt ? nxt.index : 1200).replace(/\s*UNIT\s+\d+\s*$/i, '').trim();
}
function parseItems(seg) {
  const s = ' ' + seg + ' ', first = /^\s(\d{1,2})\s/.exec(s);
  if (!first) return null;
  let k = +first[1], pos = first[0].length - 1; const items = [];
  while (items.length < 30) {
    const marker = ' ' + (k + 1) + ' ', idx = s.indexOf(marker, pos);
    items.push({ n:String(k), text:s.slice(pos, idx < 0 ? undefined : idx).trim() });
    if (idx < 0) break;
    k++; pos = idx + marker.length - 1;
  }
  // items with a / b parts (e.g. "1 a … b …")
  const lettered = items.filter(it => /^a\s.+\sb\s/.test(it.text));
  if (lettered.length >= 2) {
    const out = [];
    for (const it of items) {
      if (!/^a\s.+\sb\s/.test(it.text)) { out.push(it); continue; }
      it.text.split(/\s(?=[b-f]\s)/).forEach(p => out.push({ n:it.n + p[0], text:p.slice(2).trim() }));
    }
    return out;
  }
  return items;
}

// ---------- comparing answers ----------
const PRON = 'i|you|he|she|it|we|they|that|there|what|who|where|here|how';
function canon(s) {
  s = String(s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”"]/g, ' ');
  s = s.replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'cannot').replace(/\bshan't\b/g, 'shall not').replace(/n't\b/g, ' not')
       .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/\bcan not\b/g, 'cannot');
  s = s.replace(new RegExp('\\b(' + PRON + ') (is|has)\\b', 'g'), "$1's").replace(new RegExp('\\b(' + PRON + ') (would|had)\\b', 'g'), "$1'd");
  return s.replace(/[^a-z0-9'£$€%\- ]/g, ' ').replace(/(^|\s)[-']+|[-']+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
}
function variants(text) {
  let t = text.replace(/\([^)]*(correct|possible|also|example)[^)]*\)/gi, ' ').replace(/…|\.\.\./g, ' ');
  const out = new Set();
  for (const alt of t.split(/\s+or\s+|\s*;\s*/i)) {
    const forms = [alt];
    if (alt.includes('/')) {
      alt.split(/\s*\/\s*/).forEach(p => forms.push(p));
      forms.push(alt.replace(/(\S+)\s*\/\s*\S+/g, '$1'), alt.replace(/\S+\s*\/\s*(\S+)/g, '$1'));
    }
    for (const f of forms) { out.add(canon(f.replace(/[()]/g, ''))); out.add(canon(f.replace(/\([^)]*\)/g, ' '))); }
  }
  out.delete(''); return [...out];
}
function lcs(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length:m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  return d;
}
function diffHtml(user, right) {
  const a = user.split(' '), b = right.split(' '), d = lcs(a, b); let i = 0, j = 0, h = [];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { h.push(esc(a[i])); i++; j++; }
    else if (j < b.length && (i >= a.length || d[i][j + 1] >= d[i + 1][j])) { h.push('<ins>' + esc(b[j]) + '</ins>'); j++; }
    else { h.push('<del>' + esc(a[i]) + '</del>'); i++; }
  }
  return h.join(' ');
}
function grade(userRaw, keyText, open) {
  const u = canon(userRaw), vs = variants(keyText);
  if (!u) return { status:'empty' };
  if (vs.includes(u)) return { status:'ok' };
  let best = vs[0] || '', bestScore = -1;
  for (const v of vs) { const a = u.split(' '), b = v.split(' '), s = lcs(a, b)[0][0] / Math.max(a.length, b.length); if (s > bestScore) { bestScore = s; best = v; } }
  if (open) return { status:'open', best };
  return { status: bestScore >= 0.75 ? 'near' : 'bad', best, diff: diffHtml(u, best) };
}

// ---------- exercises under the page ----------
async function detectExercises(n) {
  const ks = S.keyStart; if (ks != null && n >= ks) return null;
  const txt = await pageText(n), byUnit = {};
  for (const m of txt.matchAll(/\s(\d{1,3})\.(\d{1,2})(?=\s)/g)) (byUnit[m[1]] = byUnit[m[1]] || new Set()).add(+m[2]);
  const best = Object.entries(byUnit).sort((a, b) => b[1].size - a[1].size)[0];
  if (!best) return null;
  const unit = +best[0], exs = [...best[1]].sort((a, b) => a - b);
  if (exs.length < 2 && !/exercises/i.test(txt)) return null;
  return { unit, exs };
}
let panelTok = 0;
async function renderPanel(n) {
  const t = ++panelTok;
  const found = await detectExercises(n);
  if (t !== panelTok) return;
  if (!found) { panel.hidden = true; panel.innerHTML = ''; return; }
  panel.hidden = false;
  panel.innerHTML = '<p class="muted">Reading the answer key in your book…</p>';
  const kt = await getKeyText();
  if (t !== panelTok) return;
  let html = `<p class="muted">✍️ Write your answers here (the pen writes straight into the boxes on iPad/Samsung, or use the keyboard). Then press <b>Check</b>.</p>`;
  for (const e of found.exs) {
    const id = found.unit + '.' + e, seg = kt ? keySegment(kt, found.unit, e) : null;
    let items = seg ? parseItems(seg) : null;
    const open = !!(seg && /example answer/i.test(seg));
    if (open) items = parseItems(seg.replace(/^.*?example answers?:?\s*/i, '')) || items;
    S.exPage[id] = n;
    const noKey = !items || !items.length;
    if (noKey) items = Array.from({ length:8 }, (_, i) => ({ n:String(i + 2), text:'' }));
    html += `<div class="exbox" data-ex="${id}" data-open="${open ? 1 : ''}" data-nokey="${noKey ? 1 : ''}"><h3>Exercise ${id}</h3>
      ${noKey ? '<p class="muted">I couldn\'t read the key for this exercise — you can still write your answers and tap 🔑 Key to compare.</p>' : ''}
      ${open ? '<p class="muted">Free answers: compare yours with the book\'s example.</p>' : ''}` +
      items.map(it => { const iid = id + '.' + it.n;
        return `<div class="item" data-id="${iid}" data-key="${esc(it.text)}"><span class="num">${esc(it.n)}</span><div class="col">
          <input value="${esc(S.answers[iid] || '')}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next">
          <div class="fb"></div></div></div>`; }).join('') +
      `<div class="exactions"><button class="btn small" data-check>Check exercise ${id}</button><button class="btn small light" data-reset>Try again</button></div>
      <div class="summary" hidden></div></div>`;
  }
  panel.innerHTML = html;
  save();
  panel.querySelectorAll('.exbox').forEach(box => { if ([...box.querySelectorAll('.item')].some(it => S.results[it.dataset.id])) checkExercise(box, true); });
}
function checkExercise(box, quiet) {
  const open = !!box.dataset.open, noKey = !!box.dataset.nokey, ex = box.dataset.ex;
  let ok = 0, total = 0, wrong = [];
  box.querySelectorAll('.item').forEach(it => {
    const id = it.dataset.id, inp = it.querySelector('input'), fb = it.querySelector('.fb'), key = it.dataset.key;
    S.answers[id] = inp.value.trim();
    it.classList.remove('ok', 'near', 'bad'); fb.innerHTML = '';
    if (noKey) return;
    total++;
    let g = grade(inp.value, key, open);
    if (S.results[id] === 'override' && g.status !== 'empty') g = { status:'ok', overridden:true };
    if (g.status === 'empty') { delete S.results[id]; fb.innerHTML = `<span class="lab">Answer:</span> ${esc(key)}`; wrong.push(it.dataset.id.split('.').pop()); return; }
    if (g.status === 'open') { fb.innerHTML = `<span class="lab">Example answer:</span> ${esc(key)}`; ok++; S.results[id] = 'open'; return; }
    S.results[id] = g.overridden ? 'override' : g.status;
    it.classList.add(g.status);
    if (g.status === 'ok') { ok++; fb.innerHTML = `<span class="lab">✓ Correct</span>${g.overridden ? ' (you marked it right)' : ''} · Book's answer: ${esc(key)}`; return; }
    wrong.push(it.dataset.id.split('.').pop());
    fb.innerHTML = `<span class="lab">${g.status === 'near' ? '≈ Almost' : '✗ Not quite'}:</span> ${g.diff}<br><span class="lab">Book's answer:</span> ${esc(key)}
      <button class="override" data-override>I was right</button>`;
  });
  save();
  const sum = box.querySelector('.summary');
  if (noKey) { sum.hidden = true; return; }
  const pct = total ? ok / total : 0;
  sum.hidden = false; sum.className = 'summary ' + (pct >= .85 ? 'good' : pct >= .6 ? 'mid' : 'low');
  sum.innerHTML = `<b>Exercise ${ex}: ${ok} / ${total}</b><br>` + (wrong.length
    ? `Look again at number${wrong.length > 1 ? 's' : ''} ${wrong.join(', ')}. <del>Red</del> = words you wrote that are wrong, <ins>green</ins> = words you need. ` +
      (pct < .6 ? 'Read the explanation page for this unit again before you try once more.' : 'Fix them, then press Check again.')
    : (pct === 1 ? 'Perfect! 🌟 Go on to the next exercise.' : ''));
  if (!quiet) sum.scrollIntoView({ behavior:'smooth', block:'nearest' });
}
panel.addEventListener('click', e => {
  const box = e.target.closest('.exbox'); if (!box) return;
  if (e.target.matches('[data-check]')) checkExercise(box);
  if (e.target.matches('[data-reset]')) { box.querySelectorAll('.item').forEach(it => { it.querySelector('input').value = ''; delete S.answers[it.dataset.id]; delete S.results[it.dataset.id]; it.classList.remove('ok', 'near', 'bad'); it.querySelector('.fb').innerHTML = ''; });
    box.querySelector('.summary').hidden = true; save(); }
  if (e.target.matches('[data-override]')) { const it = e.target.closest('.item'); S.results[it.dataset.id] = 'override'; save(); checkExercise(box, true); }
});
panel.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  e.preventDefault(); const it = e.target.closest('.item'), nx = it.nextElementSibling;
  S.answers[it.dataset.id] = e.target.value.trim(); save();
  if (nx && nx.classList.contains('item')) nx.querySelector('input').focus(); else { e.target.blur(); checkExercise(e.target.closest('.exbox')); }
});
panel.addEventListener('input', e => { const it = e.target.closest('.item'); if (it) { S.answers[it.dataset.id] = e.target.value.trim(); clearTimeout(panel.t); panel.t = setTimeout(save, 400); } });

// ---------- mistakes list ----------
function mistakeRows() {
  const rows = [];
  for (const [id, r] of Object.entries(S.results)) if (r === 'bad' || r === 'near') rows.push({ id, r, ans:S.answers[id] || '' });
  return rows.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric:true }));
}
$('btnMistakes').onclick = () => {
  const rows = mistakeRows();
  $('mBody').innerHTML = rows.length ? rows.map(m => { const ex = m.id.split('.').slice(0, 2).join('.');
    return `<div class="mrow"><b>${esc(m.id)}</b> — you wrote “${esc(m.ans)}” ${m.r === 'near' ? '(almost)' : ''}
      <button class="btn small light" data-goto="${S.exPage[ex] ?? ''}">Go to exercise ${esc(ex)}</button></div>`; }).join('')
    : '<p class="mrow">No mistakes saved yet. Do some exercises and press Check. 🙂</p>';
  $('mistakes').hidden = false;
};
$('mBody').onclick = e => { const b = e.target.closest('[data-goto]'); if (b && b.dataset.goto !== '') { $('mistakes').hidden = true; stage.scrollTop = 0; showPage(+b.dataset.goto); } };
$('mClose').onclick = () => { $('mistakes').hidden = true; };
$('mCopy').onclick = async () => {
  const rows = mistakeRows();
  const txt = 'Hi Claude, please be my teacher. These are my mistakes in English Grammar in Use. Explain why each is wrong and give me 3 new practice sentences for each grammar point:\n' +
    rows.map(m => `Exercise ${m.id}: I wrote "${m.ans}"`).join('\n');
  try { await navigator.clipboard.writeText(txt); toast('Copied. Paste it to Claude and I\'ll explain your mistakes.'); } catch (_) { prompt('Copy this:', txt); }
};

// ---------- key viewer ----------
let aPage = 0;
async function showAnswerPage() {
  $('aTitle').textContent = 'Answer key · page ' + (aPage + 1);
  const c = await renderPageTo(aPage, Math.min(900, window.innerWidth - 16));
  $('aBody').innerHTML = ''; $('aBody').appendChild(c); $('aBody').scrollTop = 0;
}
$('btnAnswers').onclick = async () => {
  if (!pdf) return toast('Open your book first');
  toast('Finding the answer key…');
  let start = await findKeyStart();
  if (start == null) { const v = parseInt(prompt('Which page does the answer key start on?'), 10); if (!(v >= 1 && v <= pdf.numPages)) return; start = S.keyStart = v - 1; save(); }
  const found = await detectExercises(S.page);
  aPage = start;
  if (found) { const re = new RegExp('\\s(?:UNIT\\s+' + found.unit + '|' + found.unit + '\\.1)\\s');
    for (let n = start; n < Math.min(pdf.numPages, start + 45); n++) if (re.test(await pageText(n))) { aPage = n; break; } }
  $('answers').hidden = false; await showAnswerPage();
  if (found) $('aTitle').textContent = 'Answer key · Unit ' + found.unit;
};
$('aClose').onclick = () => { $('answers').hidden = true; };
$('aPrev').onclick = () => { if (aPage > 0) { aPage--; showAnswerPage(); } };
$('aNext').onclick = () => { if (aPage < pdf.numPages - 1) { aPage++; showAnswerPage(); } };

// ---------- open / remember the file ----------
$('btnOpen').onclick = () => $('pdfFile').click();
$('pdfFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  toast('Opening ' + f.name + '…');
  try { const buf = await f.arrayBuffer(); await openPdf(buf); await idbSet('pdf', buf);
    if ((await idbGet('pdfName')) !== f.name) { S.page = 0; S.keyStart = null; keyTextP = null; await idbSet('pdfName', f.name); }
    save(); showPage(S.page); toast('Saved on this device. It will open where you left off.');
  } catch (err) { toast('Sorry, that PDF could not be opened.'); }
};
let lastW = 0;
window.addEventListener('resize', () => { if (pdf && Math.abs(sheet.clientWidth - lastW) > 30) { lastW = sheet.clientWidth; showPage(S.page); } });

syncBar();
showStart();
idbGet('pdf').then(async buf => { if (!buf) return; $('startMsg').innerHTML = 'Opening your book…';
  try { await openPdf(buf); lastW = sheet.clientWidth; showPage(Math.min(S.page, pdf.numPages - 1)); } catch (e) { showStart(); } });
})();
