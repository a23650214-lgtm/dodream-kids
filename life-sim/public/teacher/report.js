// 📊 리포트: 기간 선택 → 학급 히트맵(학생 × 장면) → 학생별 A4 한 장(인쇄·PDF) · 관찰 메모 복사 · 보호자용 요약 초안
import { $, $$, api, app, esc, metrics, indepPct, dateKo, dateShort, sceneName, studentById, periodRange, inRange, factLine, copyText, DEMO, EST, LEVEL_NAMES } from './common.js';
import { stackBars } from './charts.js';
import { SERIES, recommendations } from './students.js';

let root = null;
let sessions = [];
const sel = { period: '4w', from: '', to: '', student: null };

export async function render(el, { studentId }) {
  root = el;
  if (studentId) sel.student = studentId;
  sel.student ||= app.students[0]?.id;
  sessions = (await api.get('/api/sessions')).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  // 이번 주 기록이 없으면 최근 4주로 보여 줘요
  if (sel.period === 'week' && !sessions.some((s) => inRange(s, periodRange('week')))) sel.period = '4w';
  paint();
}
export async function onRecord() {
  if (!root || root.classList.contains('hidden')) return;
  sessions = (await api.get('/api/sessions')).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  paint();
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
    <div class="panel no-print"><div class="panel-head"><h2>📄 학생별 리포트</h2><span class="muted small">학생을 고르면 아래에 A4 한 장 리포트가 만들어져요.</span></div>
      <div class="scene-tabs">${app.students.map((s) => `<button class="${s.id === sel.student ? 'on' : ''}" data-s="${s.id}">${s.avatar} ${esc(s.name)}</button>`).join('')}</div></div>
    ${studentReport(list, r)}`;
  $$('[data-p]', root).forEach((b) => (b.onclick = () => ((sel.period = b.dataset.p), paint())));
  $('#pFrom', root)?.addEventListener('change', (e) => ((sel.from = e.target.value), paint()));
  $('#pTo', root)?.addEventListener('change', (e) => ((sel.to = e.target.value), paint()));
  $$('[data-s]', root).forEach((b) => (b.onclick = () => ((sel.student = b.dataset.s), paint())));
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
const heatColor = (p) => {
  // 한 가지 색(파랑)의 밝기로: 높을수록 진하게. 글자는 배경에 맞춰 흰색/검정
  const steps = ['#eef3fd', '#cfdcf8', '#a3bdf1', '#6f97e6', '#3d6fd6', '#1d4fb0'];
  const k = Math.min(5, Math.floor(p / 20));
  return { bg: steps[k], fg: k >= 4 ? '#fff' : '#1f2a37' };
};
function heatPanel(list) {
  const rows = app.students
    .map((s) => {
      const cells = app.scenes
        .map((sc) => {
          const l = list.filter((x) => x.studentId === s.id && x.sceneId === sc.id);
          if (!l.length) return '<td class="none">기록 없음</td>';
          const p = indepPct(l);
          const c = heatColor(p);
          return `<td style="background:${c.bg};color:${c.fg}" data-tip="${esc(s.name)} · ${esc(sc.name)}\n${l.length}회 연습 · 혼자 해낸 비율 ${p}%">${p}%<small>${l.length}회</small></td>`;
        })
        .join('');
      const p = indepPct(list.filter((x) => x.studentId === s.id));
      return `<tr><th class="rowh"><a href="#student/${s.id}">${s.avatar} ${esc(s.name)}</a></th>${cells}<td class="${p == null ? 'none' : ''}" style="${p == null ? '' : 'background:#f4f6f9'}">${p == null ? '—' : `<b>${p}%</b>`}</td></tr>`;
    })
    .join('');
  return `<div class="panel no-print"><div class="panel-head"><h2>🗺 학급 전체: 학생 × 장면 성취</h2><span class="muted small">칸 숫자 = 혼자 해낸 단계 비율 · 진할수록 높아요</span></div>
    <table class="heat"><thead><tr><th></th>${app.scenes.map((sc) => `<th>${sc.emoji} ${esc(sc.name)}</th>`).join('')}<th>전체</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="legend"><span>0%</span>${['#eef3fd', '#cfdcf8', '#a3bdf1', '#6f97e6', '#3d6fd6', '#1d4fb0'].map((c) => `<i style="background:${c}"></i>`).join('')}<span>100%</span><span class="muted">· 학생 이름을 누르면 학생 페이지로 가요</span></div></div>`;
}

// ── 학생별 A4 리포트 ──
function studentReport(list, r) {
  const st = studentById(sel.student);
  if (!st) return '';
  const mine = list.filter((s) => s.studentId === st.id);
  const memo = mine.length ? mine.map((s) => '- ' + factLine(s)).join('\n') : '- 이 기간에 연습 기록이 없어요.';
  const recs = recommendations(st, sessions.filter((s) => s.studentId === st.id)).filter((x) => !x.decided);
  const nextDraft = [
    ...recs.map((x) => `- (추천·추정) ${x.title.replace(/^[^\s]+\s/, '')}`),
    ...weakScenes(mine).map((t) => `- (기록) ${t}`),
    '- (선생님이 다음 목표를 적어 주세요)',
  ].join('\n');
  const pct = indepPct(mine);
  const bars = mine.map((s) => {
    const m = metrics(s);
    return { x: dateShort(s.startedAt), values: [m.indep, m.hint, m.help], tip: `${dateKo(s.startedAt)} ${app.sceneById[s.sceneId]?.name}\n혼자 ${m.indep} · 힌트 ${m.hint} · 도움 ${m.help}` };
  });
  const sceneRows = app.scenes
    .map((sc) => {
      const l = mine.filter((s) => s.sceneId === sc.id);
      return l.length ? `<tr><td>${sc.emoji} ${esc(sc.name)}</td><td>${l.length}회</td><td>${indepPct(l)}%</td><td>${[...new Set(l.map((s) => s.level ?? 2))].join(', ')}단계</td></tr>` : '';
    })
    .join('');
  const reasks = mine.reduce((a, s) => a + metrics(s).reasks.length, 0);
  const evs = mine.filter((s) => s.event);
  return `
    <div class="panel no-print"><div class="panel-head"><h2>📋 관찰 메모 (사실만)</h2><div class="copy-row"><button class="btn small" id="copyMemo">📋 메모 복사</button></div></div>
      <p class="muted small">도구가 남긴 기록을 사실로만 적었어요. 평가 문장은 선생님이 직접 써 주세요. 고친 내용은 아래 A4에도 그대로 들어가요.</p></div>
    <div class="a4" id="a4">
      <div class="a4-head"><div><div class="a4-title">생활 장면 말하기 연습 리포트</div><div class="a4-sub">${esc(app.classInfo.name)} · ${st.avatar} ${esc(st.name)} (${esc(st.gradeStage || '')}) · ${r.label}</div></div>${st.demo ? '<span class="badge-demo">시연용 예시</span>' : ''}</div>
      <div class="a4-sec"><h4>🎯 목표</h4><div>${esc(st.iepGoal || '')} <span class="muted">(혼자 해내기 기준 ${st.iepTarget ?? 80}%)</span></div>
        <div class="a4-kpis"><span>연습 <b>${mine.length}회</b></span><span>혼자 해낸 비율 <b>${pct ?? '—'}${pct != null ? '%' : ''}</b></span><span>되묻기 <b>${reasks}회</b></span><span>돌발 상황 <b>${evs.length}회</b> (혼자 ${evs.filter((s) => metrics(s).evResult === '혼자').length}회)</span><span>쉬기 <b>${mine.reduce((a, s) => a + (s.breaks || []).length, 0)}회</b></span></div></div>
      <div class="a4-sec a4-grid"><div><h4>📈 성취 그래프 (회차별 혼자 / 힌트 / 도움)</h4>${mine.length ? stackBars({ bars, series: SERIES, height: 200, width: 640 }) : '<div class="muted">기록 없음</div>'}</div>
        <div><h4>장면별</h4><table class="data-table small"><thead><tr><th>장면</th><th>연습</th><th>혼자</th><th>단계</th></tr></thead><tbody>${sceneRows || '<tr><td colspan="4" class="muted">기록 없음</td></tr>'}</tbody></table></div></div>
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
    if (l.length >= 2 && indepPct(l) < 60) out.push(`${sc.name}: ${l.length}회 연습, 혼자 해낸 비율 ${indepPct(l)}%`);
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
  const evOk = mine.filter((s) => s.event && metrics(s).evResult === '혼자');
  const L = [];
  L.push(`안녕하세요. ${st.name} 학생의 말하기 연습 소식을 전해 드려요. (${r.label})`);
  L.push(`${scenes.join(', ')} 장면에서 모두 ${mine.length}번 연습했어요.`);
  L.push(`해야 할 단계 중 ${pct}%를 도움 없이 혼자 해냈어요.`);
  if (best) L.push(`혼자 해낸 비율이 가장 높은 곳은 ${best.sc.name}(${indepPct(best.l)}%)이에요.`);
  if (reasks.length) L.push(`잘 모를 때 "${reasks[0]}"처럼 다시 물어보는 말도 ${reasks.length}번 했어요.`);
  if (evOk.length) L.push(`"${evOk[0].event.name}" 같은 갑작스러운 상황에서도 혼자 대답했어요.`);
  if (st.favorites?.length) L.push(`집에서 ${st.favorites[0]}을(를) 살 때, 직접 "이거 주세요"라고 말해 볼 기회를 주시면 연습에 도움이 돼요.`);
  L.push('궁금한 점은 언제든 말씀해 주세요. 감사합니다.');
  return L.join('\n');
}
void sceneName;
void LEVEL_NAMES;
void DEMO;
