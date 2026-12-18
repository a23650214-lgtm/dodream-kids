/* RC Part 5 1000제
   - 문제 데이터: questions.js 의 QS (문장, 보기 4개, 정답 번호, 유형, 해설)
   - 풀이 기록: 이 기기 브라우저 localStorage('toeic900_p5_v1')
   - 필기: 애플펜슬은 언제나 필기, 손가락은 스크롤·버튼 누르기 (설정하면 손가락으로도 필기) */
'use strict';

const $ = id => document.getElementById(id);
const KEY = 'toeic900_p5_v1';
const LETTERS = ['A', 'B', 'C', 'D'];
const PAGE = 100;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 1. 저장 ---------- */
function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
  return { ans: s.ans || {}, star: s.star || {}, cat: s.cat || 'all', page: s.page || 0, tool: s.tool || 'ink', finger: !!s.finger };
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 부족해서 기록을 저장하지 못했어요.'); }
}
window.addEventListener('storage', e => { if (e.key === KEY) { S = load(); render(); } });

let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- 2. 목록 화면 ---------- */
const ALL = QS.map((_, i) => i);
const inCat = i => S.cat === 'all' || QS[i][3] === S.cat;
const filtered = () => ALL.filter(inCat);

function stats(list) {
  let done = 0, first = 0, wrong = 0, star = 0;
  list.forEach(i => {
    const a = S.ans[i];
    if (a) { done++; if (a.first) first++; if (!a.ok) wrong++; }
    if (S.star[i]) star++;
  });
  return { done, first, wrong, star, total: list.length };
}

function renderHome() {
  const list = filtered(), st = stats(list);
  const rate = st.done ? Math.round(st.first / st.done * 100) + '%' : '-';
  $('cards').innerHTML = `
    <div class="card"><b>${st.done}<small style="font-size:15px;color:var(--mut)"> / ${st.total}</small></b><span>푼 문제</span></div>
    <div class="card"><b>${rate}</b><span>첫 시도 정답률</span></div>
    <div class="card"><b>${st.wrong}</b><span>지금 틀린 상태</span></div>
    <div class="card"><b>${st.star}</b><span>별표 문제</span></div>`;

  const next = list.find(i => !S.ans[i]);
  $('btnGo').textContent = next === undefined ? '처음부터 다시 보기' : `이어서 풀기 · ${next + 1}번`;
  $('btnWrong').textContent = `틀린 문제 ${st.wrong}`;
  $('btnStar').textContent = `별표 문제 ${st.star}`;

  const counts = {};
  ALL.forEach(i => { counts[QS[i][3]] = (counts[QS[i][3]] || 0) + 1; });
  $('cats').innerHTML = [['all', '전체', QS.length], ...Object.keys(CATS).map(k => [k, CATS[k], counts[k] || 0])]
    .map(([k, name, n]) => `<button type="button" data-cat="${k}" aria-pressed="${S.cat === k}">${name}<small>${n}</small></button>`).join('');

  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  if (S.page >= pages) S.page = 0;
  $('pages').innerHTML = Array.from({ length: pages }, (_, p) => {
    const a = list[p * PAGE], b = list[Math.min(list.length, (p + 1) * PAGE) - 1];
    return `<button type="button" data-page="${p}" aria-pressed="${S.page === p}">${a + 1}~${b + 1}</button>`;
  }).join('');

  const shown = list.slice(S.page * PAGE, (S.page + 1) * PAGE);
  $('grid').innerHTML = shown.length ? shown.map(i => {
    const a = S.ans[i], cls = [a ? (a.ok ? 'ok' : 'no') : '', S.star[i] ? 'st' : ''].join(' ');
    return `<button type="button" class="${cls}" data-q="${i}" aria-label="${i + 1}번${a ? (a.ok ? ' 맞힘' : ' 틀림') : ''}${S.star[i] ? ' 별표' : ''}">${i + 1}</button>`;
  }).join('') : '<p class="empty">문제가 없어요.</p>';
}

$('cats').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  S.cat = b.dataset.cat; S.page = 0; save(); renderHome();
});
$('pages').addEventListener('click', e => {
  const b = e.target.closest('[data-page]'); if (!b) return;
  S.page = +b.dataset.page; save(); renderHome();
});
$('grid').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const list = filtered(); openSet(list, list.indexOf(+b.dataset.q), '');
});
$('btnGo').addEventListener('click', () => {
  const list = filtered(), next = list.findIndex(i => !S.ans[i]);
  openSet(list, Math.max(0, next), '');
});
$('btnRand').addEventListener('click', () => {
  const list = filtered();
  let pool = list.filter(i => !S.ans[i]);
  if (pool.length < 10) pool = list.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  openSet(pool.slice(0, 10), 0, '랜덤 10문제');
});
$('btnWrong').addEventListener('click', () => {
  const list = filtered().filter(i => S.ans[i] && !S.ans[i].ok);
  if (!list.length) return toast('지금 틀린 상태인 문제가 없어요.');
  openSet(list, 0, '틀린 문제');
});
$('btnStar').addEventListener('click', () => {
  const list = filtered().filter(i => S.star[i]);
  if (!list.length) return toast('별표한 문제가 없어요. 풀이 화면 오른쪽 위 ☆을 누르면 별표가 붙어요.');
  openSet(list, 0, '별표 문제');
});

/* ---------- 3. 풀이 화면 ---------- */
let set = [], pos = 0, setName = '';
const qi = () => set[pos];
let reveal = false;   // 이번에 화면에서 답을 골랐는지 (다시 풀기를 누르면 false)

function openSet(list, start, name) {
  if (!list.length) return;
  set = list; pos = Math.min(Math.max(0, start), list.length - 1); setName = name;
  reveal = !!S.ans[qi()];
  history.pushState({ solve: 1 }, '', '#q' + (qi() + 1));
  showSolve();
}
function showSolve() { document.body.dataset.view = 'solve'; renderQ(); }
function showHome() { document.body.dataset.view = 'home'; renderHome(); window.scrollTo(0, 0); }
window.addEventListener('popstate', () => { if (document.body.dataset.view === 'solve') showHome(); });
$('btnList').addEventListener('click', () => { if (history.state && history.state.solve) history.back(); else showHome(); });

function go(d) {
  const n = pos + d;
  if (n < 0) return toast('첫 문제예요.');
  if (n >= set.length) return toast(setName ? `${setName}를 다 봤어요. ‹ 목록으로 돌아가세요.` : '마지막 문제예요.');
  pos = n; reveal = !!S.ans[qi()];
  history.replaceState({ solve: 1 }, '', '#q' + (qi() + 1));
  renderQ(); $('sheet').scrollTop = 0;
}
$('btnPrev').addEventListener('click', () => go(-1));
$('btnNext').addEventListener('click', () => go(1));

function renderQ() {
  const i = qi(), [text, ch, ans, cat, why, trans, notes] = QS[i], a = S.ans[i];
  $('where').innerHTML = `${i + 1}번<small>${setName ? setName + ' · ' : ''}${pos + 1} / ${set.length}</small>`;
  $('btnFav').setAttribute('aria-pressed', !!S.star[i]);
  $('btnFav').textContent = S.star[i] ? '★ 별표' : '☆ 별표';

  const shown = reveal && a;
  const [pre, post] = text.split('___');
  const fill = shown ? esc(ch[ans]) : '&nbsp;';
  const btns = ch.map((c, k) => {
    let cls = '';
    if (shown && k === ans) cls = 'right';
    else if (shown && k === a.p) cls = 'pick';
    return `<button type="button" class="${cls}" data-c="${k}"><b>${LETTERS[k]}</b>${esc(c)}</button>`;
  }).join('');
  let res = '';
  if (shown) {
    res = `<div class="result ${a.ok ? '' : 'no'}">
      <h3>${a.ok ? '정답이에요!' : `아쉬워요. 정답은 (${LETTERS[ans]}) ${esc(ch[ans])}`}</h3>
      <p class="full">${esc(pre)}<b>${esc(ch[ans])}</b>${esc(post)}</p>
      ${trans ? `<p class="trans"><span>해석</span>${esc(trans)}</p>` : ''}
      <p class="why"><span>정답 이유</span>${esc(why)}</p>
      ${notes ? `<details class="wrongs"${a.ok ? '' : ' open'}><summary>${a.ok ? '나머지 보기가 틀린 이유 보기' : '나머지 보기가 틀린 이유'}</summary><ul>${
        ch.map((c, k) => k === ans ? '' : `<li class="${k === a.p ? 'mine' : ''}"><b>(${LETTERS[k]}) ${esc(c)}</b>${k === a.p ? '<em>내가 고른 답</em>' : ''}<span>${esc(notes[k].startsWith(c + ':') ? notes[k].slice(c.length + 1).trim() : notes[k])}</span></li>`).join('')
      }</ul></details>` : ''}
      <button type="button" class="again" data-again>다시 풀기</button>
    </div>`;
  }
  $('qbox').innerHTML = `
    <div class="qno">No. ${i + 1}${shown ? `<span class="cat">${CATS[cat]}</span>` : ''}${a && !shown ? `<span class="cat">전에 ${a.ok ? '맞힘' : '틀림'}</span>` : ''}</div>
    <p class="qtext">${esc(pre)}<span class="blank">${fill}</span>${esc(post)}</p>
    <div class="choices">${btns}</div>
    ${res || '<p class="hint">보기를 누르면 바로 채점하고 해설을 보여줘요. 빈 곳에 자유롭게 필기하세요.</p>'}`;
  sizeCanvas();
}

$('qbox').addEventListener('click', e => {
  if (e.target.closest('[data-again]')) { reveal = false; renderQ(); return; }
  const b = e.target.closest('[data-c]'); if (!b || (reveal && S.ans[qi()])) return;
  pick(+b.dataset.c);
});
function pick(k) {
  const i = qi(), ok = k === QS[i][2], old = S.ans[i];
  S.ans[i] = { p: k, ok, first: old ? old.first : ok, n: (old ? old.n : 0) + 1, t: Date.now() };
  reveal = true; save(); renderQ();
}
$('btnFav').addEventListener('click', () => {
  const i = qi();
  if (S.star[i]) delete S.star[i]; else S.star[i] = 1;
  save(); renderQ();
});

/* 키보드 (컴퓨터용): 1~4 또는 A~D 고르기, ← → 이동 */
document.addEventListener('keydown', e => {
  if (document.body.dataset.view !== 'solve' || e.metaKey || e.ctrlKey) return;
  const k = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
  if (k >= 0 && e.key.length === 1 && !(reveal && S.ans[qi()])) pick(k);
  else if (e.key === 'ArrowRight') go(1);
  else if (e.key === 'ArrowLeft') go(-1);
});

/* ---------- 4. 애플펜슬 필기 ---------- */
const canvas = $('ink'), ctx = canvas.getContext('2d', { desynchronized: true }), paper = $('paper'), sheet = $('sheet');
const inks = new Map();          // 문제 번호 → 필기 선들 (앱을 닫으면 지워져요)
const strokes = () => { const i = qi(); if (!inks.has(i)) inks.set(i, []); return inks.get(i); };
let cur = null, down = null;

function color(tool) {
  const dark = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() !== '#fff';
  return tool === 'red' ? '#e3120b' : tool === 'hl' ? 'rgba(255,212,0,.38)' : (dark ? '#eef1f4' : '#1b1b1b');
}
function sizeCanvas() {
  const dpr = window.devicePixelRatio || 1, w = paper.clientWidth, h = paper.scrollHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  redraw();
}
/* 부드러운 선: 점과 점 사이를 곡선으로 잇고(중간점 곡선), 굵기는 필압을 천천히 따라가게 해요 */
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
function seg(a, ctrl, b, w) {
  ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(ctrl[0], ctrl[1], b[0], b[1]); ctx.stroke();
}
function style(tool) { ctx.strokeStyle = color(tool); ctx.lineCap = ctx.lineJoin = 'round'; }
function drawStroke(s) {
  const p = s.pts; if (!p.length) return;
  style(s.tool);
  if (s.tool === 'hl') {          // 형광펜: 한 번에 그려야 겹친 곳이 진해지지 않아요
    ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
    for (let k = 1; k < p.length - 1; k++) { const m = mid(p[k], p[k + 1]); ctx.quadraticCurveTo(p[k][0], p[k][1], m[0], m[1]); }
    const l = p[p.length - 1]; ctx.lineTo(l[0] + (p.length === 1 ? .1 : 0), l[1]);
    ctx.stroke(); return;
  }
  if (p.length < 3) { seg(p[0], p[0], [p[p.length - 1][0] + .1, p[p.length - 1][1]], p[0][2]); return; }
  seg(p[0], p[0], mid(p[0], p[1]), p[0][2]);
  for (let k = 1; k < p.length - 1; k++) seg(mid(p[k - 1], p[k]), p[k], mid(p[k], p[k + 1]), p[k][2]);
  const n = p.length; seg(mid(p[n - 2], p[n - 1]), p[n - 1], p[n - 1], p[n - 1][2]);
}
function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (document.body.dataset.view !== 'solve' || qi() === undefined) return;
  strokes().forEach(drawStroke);
}
new ResizeObserver(sizeCanvas).observe(paper);

/* 펜슬(또는 손가락 모드)일 때만 그리기. 손가락은 원래대로 스크롤·누르기 */
const drawable = e => e.pointerType === 'pen' || (S.finger && (e.pointerType === 'touch' || e.pointerType === 'mouse'));
const at = e => { const r = paper.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pressure || 0.5]; };
const BASE = { ink: 2.1, red: 2.3, hl: 20 };
const widthOf = (tool, pr) => BASE[tool] * (0.6 + Math.min(1, pr) * 0.8);

function eraseAt(x, y) {
  const list = strokes(), r = 14;
  const keep = list.filter(s => !s.pts.some(p => Math.abs(p[0] - x) < r && Math.abs(p[1] - y) < r));
  if (keep.length !== list.length) { inks.set(qi(), keep); redraw(); }
}
sheet.addEventListener('pointerdown', e => {
  if (!drawable(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
  e.preventDefault();
  try { sheet.setPointerCapture(e.pointerId); } catch (err) { /* 잡지 못해도 그리기는 계속 */ }
  const p = at(e);
  down = { x: e.clientX, y: e.clientY, t: Date.now(), moved: 0 };
  if (S.tool === 'eraser') { cur = { tool: 'eraser' }; eraseAt(p[0], p[1]); return; }
  cur = { tool: S.tool, pts: [[p[0], p[1], widthOf(S.tool, p[2])]], sx: p[0], sy: p[1], sp: p[2] };
  strokes().push(cur); drawStroke(cur);
});
sheet.addEventListener('pointermove', e => {
  if (!cur) return;
  e.preventDefault();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) {
    const p = at(ev);
    down.moved = Math.max(down.moved, Math.hypot(ev.clientX - down.x, ev.clientY - down.y));
    if (cur.tool === 'eraser') { eraseAt(p[0], p[1]); continue; }
    // 손떨림을 살짝 줄이고(위치), 굵기는 필압을 천천히 따라가요
    cur.rx = p[0]; cur.ry = p[1];
    cur.sx += (p[0] - cur.sx) * 0.6; cur.sy += (p[1] - cur.sy) * 0.6; cur.sp += (p[2] - cur.sp) * 0.25;
    const pts = cur.pts, last = pts[pts.length - 1];
    if (Math.hypot(cur.sx - last[0], cur.sy - last[1]) < 0.7) continue;
    pts.push([cur.sx, cur.sy, widthOf(cur.tool, cur.sp)]);
    if (cur.tool === 'hl') { redraw(); continue; }
    const n = pts.length; style(cur.tool);
    if (n === 2) seg(pts[0], pts[0], mid(pts[0], pts[1]), pts[0][2]);
    else seg(mid(pts[n - 3], pts[n - 2]), pts[n - 2], mid(pts[n - 2], pts[n - 1]), pts[n - 2][2]);
  }
});
function endStroke(e) {
  if (!cur) return;
  if (cur.pts && cur.rx !== undefined) {
    // 손떨림 보정 때문에 살짝 덜 그려진 끝부분을 펜을 뗀 자리까지 이어 줘요
    const p = cur.pts, l = p[p.length - 1];
    if (Math.hypot(cur.rx - l[0], cur.ry - l[1]) > 0.5) p.push([cur.rx, cur.ry, l[2]]);
    if (cur.tool === 'hl') redraw();
    else if (p.length > 1) {
      const n = p.length; style(cur.tool);
      if (n > 2) seg(mid(p[n - 3], p[n - 2]), p[n - 2], mid(p[n - 2], p[n - 1]), p[n - 2][2]);
      seg(mid(p[n - 2], p[n - 1]), p[n - 1], p[n - 1], p[n - 1][2]);
    }
  }
  const tap = down && down.moved < 6 && Date.now() - down.t < 350;
  if (tap) {
    // 펜슬로 톡 누르면: 보기·버튼 위라면 그 버튼을 누른 것으로 처리
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const btn = el && el.closest('#qbox button');
    if (btn) {
      if (cur.tool !== 'eraser') { const list = strokes(); list.splice(list.indexOf(cur), 1); }
      cur = null; down = null; redraw(); btn.click(); return;
    }
  }
  cur = null; down = null;
}
sheet.addEventListener('pointerup', endStroke);
sheet.addEventListener('pointercancel', endStroke);

/* 아이패드 사파리: 펜슬로 그을 때 화면이 같이 움직이지 않게 막기 (손가락 스크롤은 그대로) */
const stopTouch = e => {
  if (S.finger || [...e.changedTouches].some(t => t.touchType === 'stylus')) e.preventDefault();
};
sheet.addEventListener('touchstart', stopTouch, { passive: false });
sheet.addEventListener('touchmove', stopTouch, { passive: false });

/* 도구 버튼 */
function renderTools() {
  document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === S.tool));
  $('chkFinger').checked = S.finger;
  document.body.classList.toggle('draw-finger', S.finger);
}
$('tools').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]'); if (!b) return;
  S.tool = b.dataset.tool; save(); renderTools();
});
$('btnUndo').addEventListener('click', () => { strokes().pop(); redraw(); });
$('btnClear').addEventListener('click', () => {
  if (!strokes().length) return;
  inks.set(qi(), []); redraw(); toast('이 문제의 필기를 모두 지웠어요.');
});
$('chkFinger').addEventListener('change', e => {
  S.finger = e.target.checked; save(); renderTools();
  toast(S.finger ? '손가락으로도 필기해요. 화면 넘기기는 아래 이전·다음 버튼을 쓰세요.' : '손가락은 스크롤, 펜슬은 필기예요.');
});

/* 손가락 두 개로 확대 막기 (아이폰·아이패드 사파리) */
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));

/* ---------- 5. 시작 ---------- */
function render() { if (document.body.dataset.view === 'solve' && set.length) renderQ(); else renderHome(); }
renderTools();
const m = /^#q(\d+)$/.exec(location.hash);
if (m && +m[1] >= 1 && +m[1] <= QS.length) {
  // 주소에 문제 번호가 있으면(새로고침 등) 그 문제를 바로 열어요. 목록 버튼으로 돌아갈 수 있게 목록 기록을 먼저 깔아 둬요.
  history.replaceState(null, '', location.pathname + location.search);
  openSet(ALL, +m[1] - 1, '');
} else renderHome();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('../sw.js').catch(() => {});
}
