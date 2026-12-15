// 📊 리포트: 기간 선택 → 학급 히트맵(학생 × 장면) → 학생별 A4 한 장(인쇄·PDF) · 관찰 메모 복사 · 보호자용 요약 초안
import { $, $$, api, app, esc, metrics, indepPct, dateKo, dateShort, sceneName, studentById, periodRange, inRange, factLine, copyText, DEMO, EST, LEVEL_NAMES, RESULTS, RESULT_INFO, resultOf, PHASE_INFO, STRATEGY_NAMES, badge, checklistRate } from './common.js';
import { stackBars } from './charts.js';
import { help } from './help.js';
import { SERIES, recommendations } from './students.js';

let root = null;
let sessions = [];
let lessonLog = [];
let teach = null; // 고른 학생의 교수 방법 정보 (목표 · 단계 · 일반화)
const sel = { period: '4w', from: '', to: '', student: null };

export async function render(el, { studentId }) {
  root = el;
  if (studentId) sel.student = studentId;
  sel.student ||= app.students[0]?.id;
  await load();
  // 이번 주 기록이 없으면 최근 4주로 보여 줘요
  if (sel.period === 'week' && !sessions.some((s) => inRange(s, periodRange('week')))) sel.period = '4w';
  paint();
}
export async function onRecord() {
  if (!root || root.classList.contains('hidden')) return;
  await load();
  paint();
}
async function load() {
  const [ss, lg, t] = await Promise.all([api.get('/api/sessions'), api.get('/api/lesson/log'), sel.student ? api.get(`/api/students/${sel.student}/teaching`) : null]);
  sessions = ss.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  lessonLog = lg.log || [];
  teach = t;
}

function paint() {
  const r = periodRange(sel.period, sel);
  const list = sessions.filter((s) => inRange(s, r));
  root.innerHTML = `
    <header class="page-head no-print"><div><h1>📊 리포트</h1><div class="sub">${esc(app.classInfo.name)} · ${r.label}</div></div>
      <div class="period" role="group" aria-label="기간">
        ${[['week', '이번 주'], ['month', '이번 달'], ['4w', '최근 4주'], ['custom', '직접 선택']].map(([k, t]) => `<button class="btn ${sel.period === k ? '' : 'secondary'} small" data-p="${k}">${t}</button>`).join('')}
        ${sel.period === 'custom' ? `<input type="date" id="pFrom" value="${sel.from}" aria-label="시작 날짜"> ~ <input type="date" id="pTo" value="${sel.to}" aria-label="끝 날짜">` : ''}
      </div></header>
    ${heatPanel(list)}
    ${checkPanel(r)}
    <div class="panel no-print"><div class="panel-head"><h2>📄 학생별 리포트</h2><span class="muted small">학생을 고르면 아래에 A4 한 장 리포트가 만들어져요.</span></div>
      <div class="scene-tabs">${app.students.map((s) => `<button class="${s.id === sel.student ? 'on' : ''}" data-s="${s.id}">${s.avatar} ${esc(s.name)}</button>`).join('')}</div></div>
    ${studentReport(list, r)}`;
  $$('[data-p]', root).forEach((b) => (b.onclick = () => ((sel.period = b.dataset.p), paint())));
  $('#pFrom', root)?.addEventListener('change', (e) => ((sel.from = e.target.value), paint()));
  $('#pTo', root)?.addEventListener('change', (e) => ((sel.to = e.target.value), paint()));
  $$('[data-s]', root).forEach((b) => (b.onclick = async () => {
    sel.student = b.dataset.s;
    teach = await api.get(`/api/students/${sel.student}/teaching`);
    paint();
  }));
  $('#printBtn', root)?.addEventListener('click', () => window.print());
  $('#copyMemo', root)?.addEventListener('click', () => copyText($('#memo', root).value));
  $('#copyParent', root)?.addEventListener('click', () => copyText($('#parent', root).value));
  // A4 안의 글 칸은 고친 대로 인쇄돼요 (textarea 높이 맞추기)
  $$('.a4 textarea', root).forEach((t) => {
    const fit = () => ((t.style.height = 'auto'), (t.style.height = t.scrollHeight + 4 + 'px'));
    t.oninput = fit;
    fit();
  });
}

// ── 학급 전체: 학생 × 장면 히트맵 ──
// 칸 배경 = 독립 수행 비율 (한 가지 색의 밝기). 칸 안에는 받은 도움 4가지를 아이콘 + 숫자로 함께 적어요 (색만으로 구분하지 않게).
const HEAT = ['#eef3fd', '#cfdcf8', '#a3bdf1', '#6f97e6', '#3d6fd6', '#1d4fb0'];
const heatColor = (p) => {
  const k = Math.min(5, Math.floor(p / 20));
  return { bg: HEAT[k], fg: k >= 4 ? '#fff' : '#1f2a37' };
};
const countSteps = (l) => RESULTS.map((r) => l.reduce((a, s) => a + s.steps.filter((k) => resultOf(k) === r).length, 0));
const countLine = (c) => RESULTS.map((r, i) => (c[i] || i < 4 ? `${i === 4 ? '미수행 ' : RESULT_INFO[r].icon}${c[i]}` : '')).filter(Boolean).join(' · ');
function heatPanel(list) {
  const rows = app.students
    .map((s) => {
      const cells = app.scenes
        .map((sc) => {
          const l = list.filter((x) => x.studentId === s.id && x.sceneId === sc.id);
          if (!l.length) return '<td class="none">기록 없음</td>';
          const p = indepPct(l);
          const c = heatColor(p);
          const cnt = countSteps(l);
          return `<td style="background:${c.bg};color:${c.fg}" data-tip="${esc(s.name)} · ${esc(sc.name)}\n${l.length}회 연습 · 독립 수행 비율 ${p}%\n${RESULTS.map((r, i) => `${RESULT_INFO[r].icon} ${r} ${cnt[i]}단계`).join('\n')}">✓ ${p}%<small>${l.length}회</small><span class="heat-cnt">${countLine(cnt)}</span></td>`;
        })
        .join('');
      const p = indepPct(list.filter((x) => x.studentId === s.id));
      return `<tr><th class="rowh"><a href="#student/${s.id}">${s.avatar} ${esc(s.name)}</a></th>${cells}<td class="${p == null ? 'none' : ''}" style="${p == null ? '' : 'background:#f4f6f9'}">${p == null ? '—' : `<b>✓ ${p}%</b>`}</td></tr>`;
    })
    .join('');
  return `<div class="panel no-print"><div class="panel-head"><h2>🗺 학급 전체: 학생 × 장면 성취 ${help('독립 수행 비율')}</h2><span class="muted small">큰 숫자 = 독립 수행 비율 · 진할수록 높아요 · 작은 줄 = 받은 도움별 단계 수</span></div>
    <table class="heat"><thead><tr><th></th>${app.scenes.map((sc) => `<th>${sc.emoji} ${esc(sc.name)}</th>`).join('')}<th>전체</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="legend"><span>독립 0%</span>${HEAT.map((c) => `<i style="background:${c}"></i>`).join('')}<span>100%</span><span class="muted">· ${RESULTS.map((r) => `${RESULT_INFO[r].icon} ${r}`).join(' · ')} · 학생 이름을 누르면 학생 페이지로 가요</span></div></div>`;
}

// ── 수업 진행 점검표 실행률 (학급) ──
function checkPanel(r) {
  const inR = lessonLog.filter((l) => {
    const t = new Date(l.startedAt || l.date + 'T09:00:00');
    return t >= r.from && t < r.to;
  });
  const c = checklistRate(inR);
  const rows = inR
    .slice(-8)
    .reverse()
    .map((l) => `<tr><td>${dateKo(l.startedAt || l.date + 'T09:00:00')}</td>${['preview', 'fidelity', 'praise', 'sensory', 'mission'].map((k) => `<td class="c">${{ 예: '✓ 예', 아니요: '✗ 아니요', '해당 없음': '— 해당 없음' }[l.checklist?.[k]] || '<span class="muted">·</span>'}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="panel no-print"><div class="panel-head"><h2>☑️ 수업 진행 점검표 실행률 ${help('점검표 실행률')}</h2><span class="muted small">${r.label}</span></div>
    <div class="check-kpi"><b>${c.pct ?? '—'}${c.pct != null ? '%' : ''}</b><span>점검한 수업 ${c.lessons}회 · '예' ${c.yes} / ${c.n}항목 ('해당 없음' 빼고)</span></div>
    ${rows ? `<table class="data-table small"><thead><tr><th>수업</th><th class="c">미리 보기</th><th class="c">촉진 방식대로</th><th class="c">바로 칭찬</th><th class="c">감각 설정</th><th class="c">실제 미션</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="muted">이 기간에 점검한 수업이 없어요. 오늘 수업 화면의 점검표에서 체크해요.</p>'}</div>`;
}

// ── 학생별 A4 리포트 ──
function studentReport(list, r) {
  const st = studentById(sel.student);
  if (!st) return '';
  const mine = list.filter((s) => s.studentId === st.id);
  const memo = mine.length ? mine.map((s) => '- ' + factLine(s, { steps: 'helped' })).join('\n') : '- 이 기간에 연습 기록이 없어요.';
  const recs = recommendations(st, sessions.filter((s) => s.studentId === st.id)).filter((x) => !x.decided);
  const nextDraft = [
    ...recs.map((x) => `- (추천·추정) ${x.title.replace(/^[^\s]+\s/, '')}`),
    ...weakScenes(mine).map((t) => `- (기록) ${t}`),
    '- (선생님이 다음 목표를 적어 주세요)',
  ].join('\n');
  const pct = indepPct(mine);
  const bars = mine.map((s) => {
    const m = metrics(s);
    return { x: dateShort(s.startedAt), values: m.counts, tip: `${dateKo(s.startedAt)} ${app.sceneById[s.sceneId]?.name}${s.phase ? ` (${PHASE_INFO[s.phase].name})` : ''}\n✓ 독립 ${m.indep} · 💬 말 ${m.verbal} · 🖼 그림 ${m.picture} · 👤 시범 ${m.model}${m.none ? ` · — 미수행 ${m.none}` : ''}` };
  });
  const sceneRows = app.scenes
    .map((sc) => {
      const l = mine.filter((s) => s.sceneId === sc.id);
      const ph = teach?.scenes.find((x) => x.id === sc.id);
      return l.length ? `<tr><td>${sc.emoji} ${esc(sc.name)}</td><td>${l.length}회</td><td>${indepPct(l)}%</td><td>${ph ? `${PHASE_INFO[ph.phase].icon} ${PHASE_INFO[ph.phase].name}` : ''}</td></tr>` : '';
    })
    .join('');
  const reasks = mine.reduce((a, s) => a + metrics(s).reasks.length, 0);
  const evs = mine.filter((s) => s.event);
  const chk = checklistRate(lessonLog.filter((l) => {
    const t = new Date(l.startedAt || l.date + 'T09:00:00');
    return t >= r.from && t < r.to;
  }));
  const P = teach?.prompting;
  const goals = (teach?.goals || []).map((g) => `<li>${esc(g.sentence)} <b>${g.achieved ? `✅ 달성 (${dateKo(g.achievedAt)})` : `진행 중 · 지금 ${g.run}회 연속`}</b></li>`).join('');
  const gens = (teach?.general || []).filter((g) => {
    const t = new Date(g.date + 'T12:00:00');
    return t >= r.from && t < r.to;
  });
  const genLines = gens.map((g) => {
    const sc = app.sceneById[g.sceneId];
    const v = Object.values(g.steps);
    return `<li>${dateKo(g.date + 'T12:00:00')} ${esc(sc?.name || g.sceneId)}${g.place ? ` (${esc(g.place)})` : ''}: ${v.length}단계 중 ${v.filter((x) => x === '독립').length}단계 독립 · ${Object.entries(g.steps).filter(([, x]) => x !== '독립').map(([id, x]) => `'${esc(sc?.steps?.find((k) => k.id === id)?.name || id)}' ${x === '미수행' ? '수행하지 않음' : x + ' 후 수행'}`).join(', ') || '모든 단계 독립'}</li>`;
  }).join('');
  return `
    <div class="panel no-print"><div class="panel-head"><h2>📋 관찰 메모 (사실만)</h2><div class="copy-row"><button class="btn small" id="copyMemo">📋 메모 복사</button></div></div>
      <p class="muted small">도구가 남긴 기록을 사실로만 적었어요. 평가 문장은 선생님이 직접 써 주세요. 고친 내용은 아래 A4에도 그대로 들어가요.</p></div>
    <div class="a4" id="a4">
      <div class="a4-head"><div><div class="a4-title">생활 장면 말하기 연습 리포트</div><div class="a4-sub">${esc(app.classInfo.name)} · ${st.avatar} ${esc(st.name)} (${esc(st.gradeStage || '')}) · ${r.label}</div></div>${st.demo ? '<span class="badge-demo">시연용 예시</span>' : ''}</div>
      <div class="a4-sec"><h4>🎯 IEP 목표</h4>${goals ? `<ul class="a4-goals">${goals}</ul>` : `<div>${esc(st.iepGoal || '')}</div>`}
        <div class="a4-kpis"><span>연습 <b>${mine.length}회</b></span><span>독립 수행 비율 <b>${pct ?? '—'}${pct != null ? '%' : ''}</b></span>${P ? `<span>촉진 방식 <b>${STRATEGY_NAMES[P.strategy]}</b></span>` : ''}<span>되묻기 <b>${reasks}회</b></span><span>돌발 상황 <b>${evs.length}회</b> (독립 ${evs.filter((s) => metrics(s).evResult === '독립').length}회)</span><span>점검표 실행률 <b>${chk.pct ?? '—'}${chk.pct != null ? '%' : ''}</b></span></div></div>
      <div class="a4-sec a4-grid"><div><h4>📊 회차별 받은 도움 (단계 수)</h4>${mine.length ? stackBars({ bars, series: SERIES, height: 200, width: 640 }) : '<div class="muted">기록 없음</div>'}</div>
        <div><h4>장면별</h4><table class="data-table small"><thead><tr><th>장면</th><th>연습</th><th>독립</th><th>지금 단계</th></tr></thead><tbody>${sceneRows || '<tr><td colspan="4" class="muted">기록 없음</td></tr>'}</tbody></table></div></div>
      ${genLines ? `<div class="a4-sec"><h4>🏬 실제 가게 기록 (일반화)</h4><ul class="a4-goals">${genLines}</ul></div>` : ''}
      <div class="a4-sec"><h4>📝 관찰 메모 (기록된 사실)</h4><textarea id="memo" class="memo">${esc(memo)}</textarea></div>
      <div class="a4-sec"><h4>✍️ 교사 의견 (선생님이 직접 작성)</h4><textarea class="memo" placeholder="관찰한 내용을 바탕으로 선생님이 직접 적어 주세요." style="min-height:60px"></textarea></div>
      <div class="a4-sec"><h4>➡️ 다음 목표 제안 ${EST}</h4><textarea class="memo" style="min-height:60px">${esc(nextDraft)}</textarea></div>
      <div class="a4-foot">음성은 저장하지 않아요. 음성 인식 글자와 분석 결과만 사용했어요. 목소리 크기 등 AI·마이크로 잰 값은 추정이에요. 직원 이미지는 Google Flow로 만든 가상 인물이에요. 실제 인물이 아니에요.</div>
    </div>
    <div class="copy-row no-print a4-actions"><button class="btn" id="printBtn">🖨 인쇄 / PDF로 저장</button><span class="muted small">인쇄 창에서 "PDF로 저장"을 고르면 PDF 파일이 돼요. (A4 한 장)</span></div>
    <div class="panel no-print" style="margin-top:18px"><div class="panel-head"><h2>💌 보호자용 요약 (초안)</h2><button class="btn small" id="copyParent">📋 복사</button></div>
      <p class="muted small">쉬운 말로 짧게 써 둔 초안이에요. 선생님이 고친 뒤 복사해서 보내 주세요.</p>
      <textarea id="parent" class="memo">${esc(parentDraft(st, mine, r))}</textarea></div>`;
}

function weakScenes(mine) {
  const out = [];
  for (const sc of app.scenes) {
    const l = mine.filter((s) => s.sceneId === sc.id);
    if (l.length >= 2 && indepPct(l) < 60) out.push(`${sc.name}: ${l.length}회 연습, 독립 수행 비율 ${indepPct(l)}%`);
  }
  return out;
}

// 보호자용: 쉬운 말, 사실 위주, 짧게 (진단·평가 표현 없이)
function parentDraft(st, mine, r) {
  if (!mine.length) return `${st.name} 학생은 이 기간(${r.label})에 말하기 연습 기록이 없어요.`;
  const scenes = [...new Set(mine.map((s) => app.sceneById[s.sceneId]?.name))];
  const pct = indepPct(mine);
  const best = app.scenes
    .map((sc) => ({ sc, l: mine.filter((s) => s.sceneId === sc.id) }))
    .filter((x) => x.l.length)
    .sort((a, b) => indepPct(b.l) - indepPct(a.l))[0];
  const reasks = mine.flatMap((s) => metrics(s).reasks.map((t) => t.text));
  const evOk = mine.filter((s) => s.event && metrics(s).evResult === '독립');
  const L = [];
  L.push(`안녕하세요. ${st.name} 학생의 말하기 연습 소식을 전해 드려요. (${r.label})`);
  L.push(`${scenes.join(', ')} 장면에서 모두 ${mine.length}번 연습했어요.`);
  L.push(`해야 할 단계 중 ${pct}%를 도움 없이 혼자 해냈어요.`);
  if (best) L.push(`도움 없이 해낸 비율이 가장 높은 곳은 ${best.sc.name}(${indepPct(best.l)}%)이에요.`);
  if (reasks.length) L.push(`잘 모를 때 "${reasks[0]}"처럼 다시 물어보는 말도 ${reasks.length}번 했어요.`);
  if (evOk.length) L.push(`"${evOk[0].event.name}" 같은 갑작스러운 상황에서도 혼자 대답했어요.`);
  if (st.favorites?.length) L.push(`집에서 ${st.favorites[0]}을(를) 살 때, 직접 "이거 주세요"라고 말해 볼 기회를 주시면 연습에 도움이 돼요.`);
  L.push('궁금한 점은 언제든 말씀해 주세요. 감사합니다.');
  return L.join('\n');
}
void sceneName;
void LEVEL_NAMES;
void DEMO;
void badge;
void factLine;
