// 교사 화면 공통: 서버 부르기, 작은 도우미, 기록 계산
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function call(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || '저장하지 못했어요');
  return data;
}
export const api = {
  get: (u) => call('GET', u),
  post: (u, b = {}) => call('POST', u, b),
  put: (u, b = {}) => call('PUT', u, b),
  del: (u) => call('DELETE', u),
};

// 화면 전체가 함께 쓰는 정보
export const app = {
  students: [],
  scenes: [],
  sceneById: {},
  classInfo: { name: '' },
  lesson: null,
  live: new Map(), // studentId → 학생 화면이 보낸 '지금 상태'
  status: {},
};
export async function reloadBase() {
  const [students, scenes, cls, status] = await Promise.all([api.get('/api/students'), api.get('/api/scenes'), api.get('/api/class'), api.get('/api/status')]);
  app.students = students;
  app.scenes = scenes;
  app.sceneById = Object.fromEntries(scenes.map((s) => [s.id, s]));
  app.classInfo = cls;
  app.lesson = cls.lesson;
  app.status = status;
}
export const studentById = (id) => app.students.find((s) => s.id === id);
export const sceneName = (id) => (app.sceneById[id] ? `${app.sceneById[id].emoji} ${app.sceneById[id].name}` : id);

export function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast ${kind}`;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.add('hidden'), 2600);
}

// ── 날짜 ──
const KO_DAY = ['일', '월', '화', '수', '목', '금', '토'];
export const dayKey = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const dateKo = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
};
export const dateShort = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};
export const dateLong = (d = new Date()) => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${KO_DAY[d.getDay()]})`;
export const addDays = (d, n) => new Date(d.getTime() + n * 86400000);

// ── 회차 하나의 숫자 ──
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
export function metrics(s) {
  const total = s.steps.length;
  const cnt = (r) => s.steps.filter((x) => resultOf(x) === r).length;
  const said = (s.turns || []).filter((t) => t.speaker === 'student' && t.analysis);
  const lats = said.map((t) => t.analysis.latencySec).filter((v) => typeof v === 'number');
  const dbs = said.map((t) => t.analysis.volumeDb).filter((v) => typeof v === 'number');
  const cls = said.map((t) => t.analysis.clarity).filter((v) => typeof v === 'number');
  const indep = cnt('독립');
  const evStep = s.event ? s.steps.find((x) => x.stepId === s.event.stepId) : null;
  const evResult = evStep ? resultOf(evStep) : null;
  const counts = RESULTS.map(cnt);
  return {
    total, indep, verbal: cnt('말 촉진'), picture: cnt('그림 촉진'), model: cnt('시범 촉진'), none: cnt('미수행'), counts,
    done: s.steps.filter((x) => x.result).length,
    pct: total ? Math.round((indep / total) * 100) : 0,
    latency: r1(avg(lats)), latN: lats.length,
    db: dbs.length ? Math.round(avg(dbs)) : null,
    clarity: cls.length ? Math.round(avg(cls)) : null,
    reasks: said.filter((t) => t.analysis.reask),
    breaks: (s.breaks || []).length,
    teacher: (s.teacherActions || []).length,
    evResult, said,
  };
}
export const volWord = (db) => (db == null ? '—' : db < -42 ? '작은 편' : db > -14 ? '큰 편' : '알맞은 편');

// 여러 회차를 합친 독립 수행 비율
export function indepPct(list) {
  const total = list.reduce((a, s) => a + s.steps.length, 0);
  const indep = list.reduce((a, s) => a + s.steps.filter((x) => resultOf(x) === '독립').length, 0);
  return total ? Math.round((indep / total) * 100) : null;
}

// ── 단계 결과: 실제로 받은 가장 높은 도움 (독립 → 말 → 그림 → 시범), 기초선·유지에서 못 하면 미수행 ──
// 색만으로 구분하지 않게 아이콘과 글자를 늘 함께 써요.
export const RESULTS = ['독립', '말 촉진', '그림 촉진', '시범 촉진', '미수행'];
const LEGACY = { 혼자: '독립', 힌트: '말 촉진', 도움: '시범 촉진' };
export const resultOf = (step) => (step?.result ? LEGACY[step.result] || step.result : null);
export const RESULT_INFO = {
  독립: { icon: '✓', short: '독립', color: '#0d5537', fg: '#fff', cls: 'r-indep' },
  '말 촉진': { icon: '💬', short: '말', color: '#2b8657', fg: '#fff', cls: 'r-verbal' },
  '그림 촉진': { icon: '🖼', short: '그림', color: '#71bf96', fg: '#0d2a1c', cls: 'r-picture' },
  '시범 촉진': { icon: '👤', short: '시범', color: '#bfe6d0', fg: '#0d2a1c', cls: 'r-model' },
  미수행: { icon: '—', short: '미수행', color: '#d9dde3', fg: '#39414d', cls: 'r-none' },
};
export const badge = (r) => {
  const k = LEGACY[r] || r;
  const i = RESULT_INFO[k];
  return i ? `<span class="res-badge ${i.cls}">${i.icon} ${k}</span>` : '';
};
export const RESULT_BADGE = new Proxy({}, { get: (_, k) => badge(k) });
// 그래프 범례·쌓은 막대 계열 (독립이 가장 진하고, 도움이 클수록 옅어요)
export const RESULT_SERIES = RESULTS.map((r) => ({ name: `${RESULT_INFO[r].icon} ${r}`, color: RESULT_INFO[r].color }));
export const PHASE_INFO = {
  baseline: { name: '기초선', icon: '📏', short: 'A' },
  intervention: { name: '중재', icon: '🤝', short: 'B' },
  maintenance: { name: '유지 확인', icon: '🔁', short: 'M' },
};
export const STRATEGY_NAMES = { L2M: '최소-최대 촉진', M2L: '최대-최소 촉진', TD: '시간 지연' };
// 단계 하나의 결과를 문장으로: "그림 촉진 후 수행"
export const resultPhrase = (r) => (r === '독립' ? '독립 수행' : r === '미수행' ? '수행하지 않음' : r ? `${r} 후 수행` : '기록 없음');

export const EST = '<span class="est" title="AI·마이크로 잰 값이라 실제와 다를 수 있어요">추정</span>';
export const DEMO = '<span class="badge-demo">시연용 예시</span>';

// 관찰 메모 (사실만)
// 첫 줄: "12월 15일 편의점 (2단계 연습 · 중재 · 최소-최대 촉진), 소리 2단계, 6단계 중 4단계 독립 수행, 되묻기 1회"
// 단계 줄: "12월 15일 편의점 2단계 '물건 찾기': 그림 촉진 후 수행"
export function stepLines(s, { helpedOnly = false } = {}) {
  const sc = app.sceneById[s.sceneId]?.name || s.sceneId;
  return s.steps.filter((k) => !helpedOnly || resultOf(k) !== '독립').map((k, i) => `${dateKo(s.startedAt)} ${sc} ${i + 1}단계 '${k.name || k.stepId}'${s.event?.stepId === k.stepId ? '(돌발 상황)' : ''}: ${resultPhrase(resultOf(k))}`);
}
// steps: true = 모든 단계 줄, 'helped' = 도움을 받았거나 못 한 단계만
export function factLine(s, { steps = false } = {}) {
  const m = metrics(s);
  const sc = app.sceneById[s.sceneId]?.name || s.sceneId;
  const tag = [`${s.level ?? 2}단계 연습`];
  if (s.phase) tag.push(PHASE_INFO[s.phase]?.name || s.phase);
  if (s.phase === 'intervention' && s.strategy) tag.push(STRATEGY_NAMES[s.strategy] || s.strategy);
  const parts = [`${dateKo(s.startedAt)} ${sc} (${tag.join(' · ')})`];
  if (s.sensory) parts.push(`소리 ${s.sensory.soundLevel}단계`);
  if (s.previewed) parts.push('미리 보기 시청');
  parts.push(`${m.total}단계 중 ${m.indep}단계 독립 수행`);
  for (const r of ['말 촉진', '그림 촉진', '시범 촉진']) {
    const n = s.steps.filter((k) => resultOf(k) === r).length;
    if (n) parts.push(`${r} 후 ${n}단계`);
  }
  if (m.none) parts.push(`미수행 ${m.none}단계`);
  if (s.event) parts.push(`돌발 상황 '${s.event.name}' ${m.evResult ? resultPhrase(m.evResult) : '기록 없음'}`);
  parts.push(`되묻기 ${m.reasks.length}회`);
  if (m.breaks) parts.push(`쉬기 ${m.breaks}회`);
  if (m.teacher) parts.push(`교사 도움 ${m.teacher}회`);
  const head = parts.join(', ');
  if (!steps) return head;
  return [head, ...stepLines(s, { helpedOnly: steps === 'helped' }).map((t) => '   · ' + t)].join('\n');
}

// 수업 진행 점검표 실행률: '해당 없음'을 뺀 항목 중 '예' 비율
export function checklistRate(log) {
  let yes = 0, n = 0;
  for (const l of log) for (const v of Object.values(l.checklist || {})) {
    if (v === '해당 없음') continue;
    n++;
    if (v === '예') yes++;
  }
  return { pct: n ? Math.round((yes / n) * 100) : null, yes, n, lessons: log.filter((l) => Object.keys(l.checklist || {}).length).length };
}

// 기간
export function periodRange(kind, custom = {}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (kind === 'week') {
    const mon = addDays(today, -((today.getDay() + 6) % 7));
    return { from: mon, to: addDays(mon, 7), label: `이번 주 (${dateShort(mon)} ~ ${dateShort(addDays(mon, 6))})` };
  }
  if (kind === 'month') {
    const a = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: a, to: new Date(today.getFullYear(), today.getMonth() + 1, 1), label: `이번 달 (${today.getMonth() + 1}월)` };
  }
  if (kind === '4w') return { from: addDays(today, -27), to: addDays(today, 1), label: `최근 4주 (${dateShort(addDays(today, -27))} ~ ${dateShort(today)})` };
  const from = custom.from ? new Date(custom.from + 'T00:00:00') : addDays(today, -27);
  const to = custom.to ? addDays(new Date(custom.to + 'T00:00:00'), 1) : addDays(today, 1);
  return { from, to, label: `${dateShort(from)} ~ ${dateShort(addDays(to, -1))}` };
}
export const inRange = (s, r) => {
  const t = new Date(s.startedAt);
  return t >= r.from && t < r.to;
};

// 툴팁 (data-tip)
export function bindTooltips(root, tipEl) {
  root.addEventListener('pointermove', (e) => {
    const t = e.target.closest?.('[data-tip]');
    if (!t) return tipEl.classList.add('hidden');
    tipEl.innerHTML = esc(t.getAttribute('data-tip')).replace(/\n/g, '<br>');
    tipEl.classList.remove('hidden');
    tipEl.style.left = `${Math.min(innerWidth - tipEl.offsetWidth - 10, e.clientX + 14)}px`;
    tipEl.style.top = `${e.clientY + 14}px`;
  });
  root.addEventListener('pointerleave', () => tipEl.classList.add('hidden'));
}

export function seg(name, options, value, labels = options) {
  return `<div class="seg" data-name="${name}" role="group">${options
    .map((o, i) => `<button type="button" class="${String(o) === String(value) ? 'on' : ''}" data-v="${o}" aria-pressed="${String(o) === String(value)}">${labels[i]}</button>`)
    .join('')}</div>`;
}
export function segValue(b) {
  const v = b.dataset.v;
  if (v === 'true' || v === 'false') return v === 'true';
  if (/^\d+$/.test(v)) return Number(v);
  return v;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast('📋 복사했어요');
}

export const LEVEL_NAMES = { 1: '1단계 · 천천히', 2: '2단계 · 또박또박', 3: '3단계 · 실제처럼', 4: '4단계 · 바쁜 가게' };
