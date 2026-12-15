(() => {
'use strict';
// A plain reader for your own PDF. The file stays on this device (IndexedDB); nothing is uploaded.
const LS = 'my-book-v1';
const S = Object.assign({ page:0, mode:'read', color:'#1d4ed8', tool:'pen', keyStart:null }, JSON.parse(localStorage.getItem(LS) || '{}'));
const save = () => localStorage.setItem(LS, JSON.stringify(S));
const $ = id => document.getElementById(id);
const stage = $('stage'), sheet = $('sheet'), content = $('content'), canvas = $('ink'), ctx = canvas.getContext('2d');
const toast = (m, ms = 2400) => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); };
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
async function openPdf(buf) { await loadLib(); pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise; }
async function renderPageTo(n, width) {
  const page = await pdf.getPage(n + 1), base = page.getViewport({ scale:1 });
  const vp = page.getViewport({ scale: width / base.width * dpr() });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c;
}
const textCache = {};
async function pageText(n) {
  if (textCache[n] != null) return textCache[n];
  const tc = await (await pdf.getPage(n + 1)).getTextContent();
  return (textCache[n] = tc.items.map(i => i.str).join(' ').replace(/\s+/g, ' '));
}

// ---------- rendering ----------
let token = 0;
function showStart() {
  $('pageNo').textContent = '–';
  content.innerHTML = `<div class="start"><p style="font-size:44px;margin:0">📖</p>
    <p><b>Open your book</b><br>Choose your PDF. It stays on this device and opens where you left off.</p>
    <p><button class="btn" id="startOpen">📂 Choose PDF</button></p>
    <p class="muted">Swipe to turn pages · write with your pen · tap ✅ Answers to see the key for the unit you're on.</p></div>`;
  $('startOpen').onclick = () => $('pdfFile').click();
  sizeInk();
}
async function render() {
  const t = ++token;
  if (!pdf) return showStart();
  if (S.page >= pdf.numPages) S.page = 0;
  $('pageNo').textContent = (S.page + 1) + ' / ' + pdf.numPages;
  const c = await renderPageTo(S.page, sheet.clientWidth);
  if (t !== token) return;
  content.innerHTML = ''; content.appendChild(c);
  stage.scrollTop = 0;
  loadInk();
}

// ---------- page turning ----------
let busy = false;
function turn(d) {
  if (!pdf || busy) return;
  const np = S.page + d; if (np < 0 || np >= pdf.numPages) return;
  busy = true;
  sheet.classList.add(d > 0 ? 'out-next' : 'out-prev');
  setTimeout(async () => {
    S.page = np; save(); await render();
    sheet.classList.remove('out-next', 'out-prev'); sheet.classList.add(d > 0 ? 'in-next' : 'in-prev');
    setTimeout(() => { sheet.classList.remove('in-next', 'in-prev'); busy = false; }, 270);
  }, 200);
}
$('prev').onclick = () => turn(-1);
$('next').onclick = () => turn(1);
$('pageNo').onclick = () => { if (!pdf) return; const n = parseInt(prompt('Go to page (1–' + pdf.numPages + '):', S.page + 1), 10);
  if (n >= 1 && n <= pdf.numPages) { S.page = n - 1; save(); render(); } };
document.addEventListener('keydown', e => { if (!$('answers').hidden) { if (e.key === 'Escape') closeAnswers(); return; }
  if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); });

// ---------- pen writing (saved per page) ----------
let strokes = [], inkKey = null, stroke = null, swipe = null, saveT;
function sizeInk() {
  const w = sheet.clientWidth, h = sheet.scrollHeight, r = dpr();
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); redraw();
}
function drawStroke(s, W) {
  if (!s.pts.length) return;
  ctx.strokeStyle = s.c; ctx.lineWidth = s.c.startsWith('rgba') ? 14 : 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(s.pts[0][0] * W, s.pts[0][1] * W);
  if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] * W + .1, s.pts[0][1] * W);
  for (const p of s.pts) ctx.lineTo(p[0] * W, p[1] * W);
  ctx.stroke();
}
function redraw() { const r = dpr(), W = sheet.clientWidth; ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); strokes.forEach(s => drawStroke(s, W)); }
function loadInk() { const k = 'ink:' + S.page; inkKey = k; strokes = []; sizeInk(); idbGet(k).then(v => { if (inkKey === k) { strokes = v || []; redraw(); } }); }
function saveInk() { clearTimeout(saveT); const k = inkKey, d = strokes.slice(); saveT = setTimeout(() => idbSet(k, d), 300); }
new ResizeObserver(() => sizeInk()).observe(content);
let lastW = sheet.clientWidth;
window.addEventListener('resize', () => { if (pdf && Math.abs(sheet.clientWidth - lastW) > 30) { lastW = sheet.clientWidth; render(); } });

const pt = e => { const r = canvas.getBoundingClientRect(), W = sheet.clientWidth; return [+((e.clientX - r.left) / W).toFixed(4), +((e.clientY - r.top) / W).toFixed(4)]; };
function eraseAt(p) { const rad = 14 / sheet.clientWidth, n = strokes.length;
  strokes = strokes.filter(s => !s.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < rad)); if (strokes.length !== n) { redraw(); saveInk(); } }

sheet.addEventListener('pointerdown', e => {
  if (busy || !pdf) return;
  if (S.mode === 'draw' || e.pointerType === 'pen') {
    e.preventDefault(); try { sheet.setPointerCapture(e.pointerId); } catch (_) {}
    const erase = S.tool === 'eraser' || (e.buttons & 32) || e.button === 5;
    stroke = { id:e.pointerId, erase, s:{ c:S.color, pts:[pt(e)] } };
    if (erase) eraseAt(stroke.s.pts[0]); else { strokes.push(stroke.s); redraw(); }
    return;
  }
  swipe = { x:e.clientX, y:e.clientY, t:Date.now(), id:e.pointerId };
});
sheet.addEventListener('pointermove', e => {
  if (!stroke || e.pointerId !== stroke.id) return;
  e.preventDefault();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of evs) { const p = pt(ev); if (stroke.erase) eraseAt(p); else stroke.s.pts.push(p); }
  if (!stroke.erase) { const s = stroke.s, n = s.pts.length; drawStroke({ c:s.c, pts:s.pts.slice(Math.max(0, n - evs.length - 1)) }, sheet.clientWidth); }
});
function end(e) {
  if (stroke && e.pointerId === stroke.id) { if (!stroke.erase) saveInk(); stroke = null; return; }
  if (swipe && e.pointerId === swipe.id && e.type === 'pointerup') {
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - swipe.t < 800) turn(dx < 0 ? 1 : -1);
  }
  swipe = null;
}
sheet.addEventListener('pointerup', end);
sheet.addEventListener('pointercancel', end);
sheet.addEventListener('touchstart', e => { const t = e.touches[0]; if (t && t.touchType === 'stylus') e.preventDefault(); }, { passive:false });
sheet.addEventListener('touchmove', e => { const t = e.touches[0]; if ((t && t.touchType === 'stylus') || S.mode === 'draw') e.preventDefault(); }, { passive:false });

function syncBar() {
  document.body.classList.toggle('draw', S.mode === 'draw');
  $('btnMode').textContent = S.mode === 'draw' ? '✏️ Draw' : '👆 Read';
  $('btnMode').classList.toggle('on', S.mode === 'draw');
  $('btnEraser').classList.toggle('on', S.tool === 'eraser');
  document.querySelectorAll('.color').forEach(b => b.classList.toggle('on', S.tool === 'pen' && b.dataset.c === S.color));
}
$('btnMode').onclick = () => { S.mode = S.mode === 'draw' ? 'read' : 'draw'; save(); syncBar();
  toast(S.mode === 'draw' ? 'Draw: finger and pen write. Turn pages with ‹ ›' : 'Read: swipe to turn pages. Your pen still writes.'); };
document.querySelectorAll('.color').forEach(b => b.onclick = () => { S.color = b.dataset.c; S.tool = 'pen'; save(); syncBar(); });
$('btnEraser').onclick = () => { S.tool = S.tool === 'eraser' ? 'pen' : 'eraser'; save(); syncBar(); };
$('btnClear').onclick = () => { if (strokes.length && confirm('Clear your writing on this page?')) { strokes = []; redraw(); idbSet(inkKey, []); } };

// ---------- answers: find the book's own key for the current unit ----------
async function findKeyStart() {
  if (S.keyStart != null && S.keyStart < pdf.numPages) return S.keyStart;
  toast('Finding the answer key in your book…', 6000);
  const from = Math.floor(pdf.numPages * 0.6);
  for (let n = from; n < pdf.numPages; n++) {
    if (/key to exercises/i.test(await pageText(n))) { S.keyStart = n; save(); return n; }
  }
  const v = parseInt(prompt('I could not find the answer key. Which page does it start on? (Use the page number at the bottom of this app.)'), 10);
  if (v >= 1 && v <= pdf.numPages) { S.keyStart = v - 1; save(); return S.keyStart; }
  return null;
}
async function detectUnit(n) {
  const txt = await pageText(n), counts = {};
  for (const m of txt.matchAll(/(?:^|\s)(\d{1,3})\.(\d{1,2})(?=\s)/g)) counts[m[1]] = (counts[m[1]] || 0) + 1;
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] >= 2) return +best[0];
  const u = txt.match(/\bUnit\s+(\d{1,3})\b/i);
  return u ? +u[1] : null;
}
async function findUnitKey(unit, start) {
  const end = Math.min(pdf.numPages, start + 45);
  const head = new RegExp('\\bUNIT\\s*' + unit + '\\b'), ex1 = new RegExp('(?:^|\\s)' + unit + '\\.1(?=\\s)');
  for (let n = start; n < end; n++) if (head.test(await pageText(n))) return n;
  for (let n = start; n < end; n++) if (ex1.test(await pageText(n))) return n;
  return start;
}
let aPage = 0;
async function showAnswerPage() {
  $('aTitle').textContent = 'Answers · page ' + (aPage + 1);
  const c = await renderPageTo(aPage, Math.min(900, window.innerWidth - 16));
  $('aBody').innerHTML = ''; $('aBody').appendChild(c); $('aBody').scrollTop = 0;
}
function closeAnswers() { $('answers').hidden = true; }
$('btnAnswers').onclick = async () => {
  if (!pdf) return toast('Open your book first');
  const start = await findKeyStart(); if (start == null) return;
  let unit = await detectUnit(S.page);
  if (S.page >= start) { aPage = S.page; } else {
    if (!unit) { unit = parseInt(prompt('Which unit are you on?'), 10); if (!unit) return; }
    aPage = await findUnitKey(unit, start);
  }
  $('answers').hidden = false;
  await showAnswerPage();
  if (unit) $('aTitle').textContent = 'Answers · Unit ' + unit;
  toast('Tap ✕ Close to go back to your page');
};
$('aClose').onclick = closeAnswers;
$('aPrev').onclick = () => { if (aPage > 0) { aPage--; showAnswerPage(); } };
$('aNext').onclick = () => { if (aPage < pdf.numPages - 1) { aPage++; showAnswerPage(); } };

// ---------- open / remember the file ----------
$('btnOpen').onclick = () => $('pdfFile').click();
$('pdfFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  toast('Opening ' + f.name + '…');
  try { const buf = await f.arrayBuffer(); await openPdf(buf); await idbSet('pdf', buf);
    const name = await idbGet('pdfName'); if (name !== f.name) { S.page = 0; S.keyStart = null; await idbSet('pdfName', f.name); }
    save(); render(); toast('Saved on this device. It will open where you left off.');
  } catch (err) { toast('Sorry, that PDF could not be opened.'); }
};

syncBar();
showStart();
idbGet('pdf').then(async buf => { if (!buf) return; content.querySelector('.start p:nth-child(2)').innerHTML = 'Opening your book…';
  try { await openPdf(buf); render(); } catch (e) { showStart(); } });
})();
