// 👤 학생: 목록 → 학생 페이지 (프로필 바로 고치기 · 최근 4주 요약 · 그래프 · 일반화 표 · 돌발 상황 · 대화 기록 · 추천 알림)
import { $, $$, api, app, esc, toast, metrics, indepPct, dateShort, dateKo, dayKey, sceneName, studentById, periodRange, inRange, seg, segValue, RESULT_BADGE, RESULT_SERIES, EST, DEMO, LEVEL_NAMES, volWord, r1, resultOf, PHASE_INFO, STRATEGY_NAMES } from './common.js';
import { teachingPanels } from './teaching.js';
import { help } from './help.js';
import { barChart, stackBars, lineChart } from './charts.js';
import { soundRecommendation } from './sensory.js';
import { studentTownPanel } from './town-admin.js';

let root = null;
let sid = null;
let all = []; // 이 학생의 모든 회차
const logSel = { day: '', scene: '' };

export const SERIES = RESULT_SERIES;

export async function render(el, { studentId }) {
  root = el;
  sid = studentId;
  if (!sid) return renderList();
  if (!studentById(sid)) {
    root.innerHTML = '<div class="panel">학생을 찾을 수 없어요. <a href="#students">학생 목록으로</a></div>';
    return;
  }
  all = (await api.get(`/api/sessions?studentId=${sid}`)).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  renderDetail();
}
export function onRecord(d) {
  if (!root || root.classList.contains('hidden')) return;
  if (d.students || !sid || d.studentId === sid) render(root, { studentId: sid });
}

// ── 추천 (기록을 보고 계산한 '추정'이에요. 교사가 승인해야 바뀌어요) ──
export function recommendations(st, sessions) {
  const out = [];
  const decided = new Set((st.recs || []).map((r) => r.key));
  const lv = st.settings.practice.level;
  const done = sessions.filter((s) => s.completed && s.phase !== 'baseline' && s.phase !== 'maintenance');
  const atLv = done.filter((s) => (s.level ?? 2) === lv).slice(-2);
  if (lv < 4 && atLv.length === 2 && atLv.every((s) => metrics(s).pct >= 80)) {
    out.push({ key: `level:${st.id}:${lv}`, kind: 'level', to: lv + 1, title: `⬆️ 다음 연습 단계 추천: ${lv}단계 → ${lv + 1}단계`, why: atLv.map((s) => `${dateKo(s.startedAt)} ${sceneName(s.sceneId)} ${lv}단계 · 독립 ${metrics(s).pct}%`).join('\n') + '\n(같은 단계에서 2회 연속 독립 수행 80% 이상)' });
  }
  const last2 = done.slice(-2);
  if (lv > 1 && last2.length === 2 && last2.every((s) => metrics(s).pct < 30)) {
    out.push({ key: `down:${st.id}:${lv}:${last2[1].id}`, kind: 'level', to: lv - 1, title: `⬇️ 연습 단계 낮추기 검토: ${lv}단계 → ${lv - 1}단계`, why: last2.map((s) => `${dateKo(s.startedAt)} 독립 ${metrics(s).pct}%`).join('\n') + '\n(최근 2회 연속 독립 수행 30% 미만)' });
  }
  const sr = soundRecommendation(st, sessions);
  if (sr) out.push({ key: `sound:${st.id}:${sr.from}`, kind: 'sound', to: sr.to, title: `🎧 소리 단계 올리기 추천: ${sr.from}단계 → ${sr.to}단계${sr.beyondGoal ? ' (목표보다 높음)' : ''}`, why: sr.reason + '\n(같은 소리 단계에서 2회 연속 독립 수행 80% 이상 · 쉬기 없음)' });
  return out.map((r) => ({ ...r, decided: decided.has(r.key) }));
}

// ── 목록 ──
async function renderList() {
  const sessions = await api.get('/api/sessions');
  const r = periodRange('4w');
  root.innerHTML = `
    <header class="page-head"><div><h1>👤 학생</h1><div class="sub">학생을 누르면 프로필, 기록, 추천을 한 화면에서 봐요.</div></div>
      <div class="head-actions"><a class="btn secondary" href="#settings">＋ 학생 추가·삭제</a></div></header>
    <div class="stu-list">${app.students
      .map((s) => {
        const mine = sessions.filter((x) => x.studentId === s.id);
        const recent = mine.filter((x) => inRange(x, r));
        const last = mine.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
        const recs = recommendations(s, mine.sort((a, b) => a.startedAt.localeCompare(b.startedAt))).filter((x) => !x.decided);
        const pct = indepPct(recent);
        return `<a class="stu-tile" href="#student/${s.id}">
          <div class="top"><span class="avatar">${s.avatar}</span>${esc(s.name)}</div>
          ${s.demo ? DEMO : ''}
          <div class="meta">${esc(s.gradeStage || '')} · 💬 ${esc(s.commMode || '말하기')} · 🎯 연습 ${s.settings.practice.level}단계 · 🎧 소리 ${s.settings.sensory.soundLevel}단계</div>
          <div class="meta">최근 4주 <b>${recent.length}회</b> 연습 · 독립 수행 비율 <b>${pct ?? '—'}${pct != null ? '%' : ''}</b></div>
          <div class="meta">마지막 연습: ${last ? `${dateShort(last.startedAt)} ${sceneName(last.sceneId)}` : '없음'}</div>
          ${recs.length ? `<div class="rec-dot">💡 확인할 추천 ${recs.length}개</div>` : ''}
        </a>`;
      })
      .join('')}</div>`;
}

// ── 학생 페이지 ──
function renderDetail() {
  const st = studentById(sid);
  const r = periodRange('4w');
  const recent = all.filter((s) => inRange(s, r));
  const recs = recommendations(st, all);
  root.innerHTML = `
    <a class="back" href="#students">◀ 학생 목록</a>
    <header class="page-head"><div><h1>${st.avatar} ${esc(st.name)} ${st.demo ? DEMO : ''}</h1><div class="sub">${esc(st.gradeStage || '')} · 기록 ${all.length}회 · ${r.label}</div></div>
      <div class="head-actions"><a class="btn secondary" href="#report/${st.id}">📄 A4 리포트</a></div></header>
    ${recsPanel(recs)}
    ${profilePanel(st)}
    <div id="teachPanels"><div class="panel muted">교수 방법 정보를 불러오는 중…</div></div>
    <div id="townPanel"></div>
    ${tilesPanel(st, recent)}
    ${chartsPanel(st, recent)}
    <div class="grid2">${genPanel(st, recent)}${eventsPanel(all)}</div>
    ${logPanel()}`;
  bindRecs(st, recs);
  bindProfile(st);
  bindLog();
  studentTownPanel($('#townPanel', root), st);
  teachingPanels($('#teachPanels', root), st, all);
}

function recsPanel(recs) {
  if (!recs.length) return `<div class="panel"><h2>💡 추천 알림 ${EST}</h2><p class="muted">지금은 추천이 없어요. 기록이 쌓이면 다음 단계나 소리 단계를 추천해요.</p></div>`;
  return `<div class="panel"><div class="panel-head"><h2>💡 추천 알림 ${EST}</h2><span class="muted small">기록으로 계산한 추정이에요. 선생님이 승인해야 바뀌어요.</span></div>
    ${recs
      .map((x, i) => `<div class="rec-card ${x.decided ? 'done' : ''}"><div class="rec-title">${esc(x.title)}</div><div class="rec-why">${esc(x.why).replace(/\n/g, '<br>')}</div>
        ${x.decided ? '<div class="muted">✔ 이미 결정했어요</div>' : `<div class="rec-actions"><button class="btn small" data-rec="${i}" data-d="승인">✔ 승인 (바로 적용)</button><button class="btn secondary small" data-rec="${i}" data-d="넘김">↷ 넘기기</button></div>`}</div>`)
      .join('')}</div>`;
}
function bindRecs(st, recs) {
  $$('[data-rec]', root).forEach((b) => {
    b.onclick = async () => {
      const x = recs[Number(b.dataset.rec)];
      if (b.dataset.d === '승인') {
        if (x.kind === 'level') await api.put(`/api/students/${st.id}/settings`, { practice: { level: x.to } });
        else await api.put(`/api/students/${st.id}/settings`, { sensory: { soundLevel: x.to } });
      }
      await api.post(`/api/students/${st.id}/recs`, { key: x.key, decision: b.dataset.d, text: x.title });
      toast(b.dataset.d === '승인' ? '✔ 승인했어요. 다음 연습부터 적용돼요.' : '↷ 이번 추천은 넘겼어요.', 'ok');
    };
  });
}

// ── 프로필 (바로 고치기) ──
function profilePanel(st) {
  const p = st.settings.practice;
  const x = st.settings.sensory;
  return `<div class="panel"><div class="panel-head"><h2>📝 프로필 · 설정</h2><span id="pSaved" class="saved-msg"></span></div>
    <p class="muted small">고르면 바로 저장돼요. 학생이 다음에 장면을 시작할 때 적용돼요.</p>
    <div class="profile">
      <div class="field"><label>학년 단계</label>${seg('gradeStage', ['중1', '중2', '중3', '고1', '고2', '고3', '전공과'], st.gradeStage)}</div>
      <div class="field"><label>의사소통 방식</label>${seg('commMode', ['말하기', '그림 카드', '둘 다'], st.commMode, ['🗣 말하기', '🖼 그림 카드', '🗣🖼 둘 다'])}</div>
      <div class="field"><label>좋아하는 물건</label><div class="fav-row" id="favs">${(st.favorites || []).map((f, i) => `<span class="fav">${esc(f)} <button data-del="${i}" aria-label="${esc(f)} 지우기">✕</button></span>`).join('')}
        <input type="text" id="favIn" placeholder="+ 추가 (Enter)" size="10"></div></div>
      <div class="field wide"><label for="iepGoal">IEP 목표 ${help('IEP 목표')} <span class="muted small">— 아래 '🎯 IEP 목표 만들기'로 만들 수도 있어요</span></label><textarea id="iepGoal" rows="2">${esc(st.iepGoal || '')}</textarea></div>
      <div class="field"><label for="iepTarget">독립 수행 기준 (%) ${help('독립 수행 비율')}</label><input type="number" id="iepTarget" min="10" max="100" step="5" value="${st.iepTarget ?? 80}"></div>
      <div class="field wide"><label>난이도 (연습 단계) ${help('연습 단계')}</label>${seg('level', [1, 2, 3, 4], p.level, [1, 2, 3, 4].map((v) => LEVEL_NAMES[v]))}</div>
      <div class="field"><label>돌발 상황 (3~4단계)</label>${seg('events', [true, false], p.events, ['나오게', '안 나오게'])}</div>
      <div class="field"><label>배경 소리 단계</label>${seg('soundLevel', [0, 1, 2, 3], x.soundLevel, ['0 없음', '1 조용', '2 보통', '3 시끄러움'])}</div>
      <div class="field"><label>목표 소리 단계</label>${seg('goalSound', [0, 1, 2, 3], x.goalSound)}</div>
      <div class="field"><label>자막 크기</label>${seg('caption', ['보통', '크게', '아주 크게'], x.caption)}</div>
      <div class="field"><label>화면 밝기</label>${seg('brightness', ['기본', '어둡게'], x.brightness)}</div>
      <div class="field"><label>움직임 줄이기</label>${seg('reduceMotion', [false, true], x.reduceMotion, ['끄기', '켜기'])}</div>
      <div class="field"><label>화면 단순하게</label>${seg('simplify', [false, true], x.simplify, ['끄기', '켜기'])}</div>
    </div></div>`;
}
function bindProfile(st) {
  const saved = () => {
    const m = $('#pSaved', root);
    m.textContent = '✔ 저장했어요';
    clearTimeout(m._t);
    m._t = setTimeout(() => (m.textContent = ''), 2000);
  };
  const PROFILE = ['gradeStage', 'commMode'];
  const PRACTICE = ['level', 'events'];
  $$('.profile .seg', root).forEach((g) => {
    g.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const name = g.dataset.name;
      const v = segValue(b);
      g.querySelectorAll('button').forEach((k) => {
        k.classList.toggle('on', k === b);
        k.setAttribute('aria-pressed', k === b);
      });
      if (PROFILE.includes(name)) await api.put(`/api/students/${st.id}/profile`, { [name]: v });
      else if (PRACTICE.includes(name)) await api.put(`/api/students/${st.id}/settings`, { practice: { [name]: v } });
      else await api.put(`/api/students/${st.id}/settings`, { sensory: { [name]: v } });
      saved();
    };
  });
  const saveText = async () => {
    await api.put(`/api/students/${st.id}/profile`, { iepGoal: $('#iepGoal', root).value, iepTarget: Number($('#iepTarget', root).value) });
    saved();
  };
  $('#iepGoal', root).onchange = saveText;
  $('#iepTarget', root).onchange = saveText;
  const favs = [...(st.favorites || [])];
  $('#favIn', root).onkeydown = async (e) => {
    if (e.key !== 'Enter' || !e.target.value.trim()) return;
    favs.push(e.target.value.trim());
    await api.put(`/api/students/${st.id}/profile`, { favorites: favs });
  };
  $$('[data-del]', root).forEach((b) => {
    b.onclick = async () => {
      favs.splice(Number(b.dataset.del), 1);
      await api.put(`/api/students/${st.id}/profile`, { favorites: favs });
    };
  });
}

// ── 요약 카드 4개 (최근 4주) ──
function tilesPanel(st, recent) {
  if (!recent.length) return '<div class="panel muted">최근 4주 연습 기록이 없어요.</div>';
  const half = Math.ceil(recent.length / 2);
  const a = recent.slice(0, half);
  const b = recent.slice(half);
  const pct = indepPct(recent);
  const pa = indepPct(a);
  const pb = indepPct(b);
  const lats = recent.map((s) => metrics(s).latency).filter((v) => v != null);
  const avgLat = lats.length ? r1(lats.reduce((x, y) => x + y, 0) / lats.length) : null;
  const dbOf = (list) => {
    const v = list.map((s) => metrics(s).db).filter((x) => x != null);
    return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null;
  };
  const da = dbOf(a);
  const dbb = dbOf(b);
  const breaks = recent.reduce((x, s) => x + (s.breaks || []).length, 0);
  const vd = recent.reduce((x, s) => x + (s.volumeDowns || []).length, 0);
  const arrow = (d, goodUp = true) => (d == null || d === 0 ? '→ 비슷해요' : (d > 0) === goodUp ? `▲ ${Math.abs(d)}` : `▼ ${Math.abs(d)}`);
  return `<div class="tiles">
    <div class="tile"><div class="k">✓ 독립 수행 비율 ${help('독립 수행 비율')}</div><div class="v">${pct}%</div><div class="s">IEP 기준 ${st.iepTarget ?? 80}% · ${recent.length}회 연습</div><div class="trend">앞 2주 ${pa}% → 뒤 2주 ${pb}% (${arrow(pb - pa)}%p)</div></div>
    <div class="tile"><div class="k">⏱ 평균 반응 시간 ${help('반응 시간')}</div><div class="v">${avgLat ?? '—'}${avgLat != null ? '초' : ''}</div><div class="s">직원 말이 끝나고 말을 시작하기까지</div><div class="trend">짧을수록 빨리 대답했어요</div></div>
    <div class="tile"><div class="k">🔊 목소리 크기 추이 ${EST}</div><div class="v" style="font-size:26px">${volWord(dbb)}</div><div class="s">앞 2주 ${da ?? '—'} dB → 뒤 2주 ${dbb ?? '—'} dB</div><div class="trend">알맞은 구간: −42 ~ −14 dB</div></div>
    <div class="tile"><div class="k">☕ 쉬기 사용</div><div class="v">${breaks}회</div><div class="s">스스로 소리 줄이기 ${vd}회</div><div class="trend">스스로 쉬기·소리 줄이기는 좋은 행동이에요</div></div>
  </div>`;
}

// ── 그래프 3개 ──
function chartsPanel(st, recent) {
  if (!recent.length) return '';
  const bars = recent.map((s) => {
    const m = metrics(s);
    const ph = s.phase ? `${PHASE_INFO[s.phase]?.name}${s.phase === 'intervention' && s.strategy ? ' · ' + STRATEGY_NAMES[s.strategy] : ''}` : '';
    return { x: dateShort(s.startedAt), values: m.counts, tip: `${dateKo(s.startedAt)} ${app.sceneById[s.sceneId]?.name} ${s.level ?? 2}단계${ph ? ` (${ph})` : ''}\n✓ 독립 ${m.indep} · 💬 말 ${m.verbal} · 🖼 그림 ${m.picture} · 👤 시범 ${m.model}${m.none ? ` · — 미수행 ${m.none}` : ''} (${m.total}단계 중)` };
  });
  const byScene = app.scenes.map((sc) => {
    const l = recent.filter((s) => s.sceneId === sc.id);
    const p = indepPct(l);
    return { x: `${sc.emoji} ${sc.name.split(/[ ·]/)[0]}`, y: p, label: p != null ? `${p}%` : '', tip: `${sc.name}: ${l.length}회 · 독립 ${p ?? '—'}%` };
  });
  const bySound = [0, 1, 2, 3].map((lv) => {
    const l = recent.filter((s) => s.sensory?.soundLevel === lv);
    const p = indepPct(l);
    return { x: `소리 ${lv}단계`, y: p, label: p != null ? `${p}%` : '', tip: `소리 ${lv}단계: ${l.length}회 · 독립 ${p ?? '—'}%` };
  });
  const target = { value: st.iepTarget ?? 80, label: `IEP 기준 ${st.iepTarget ?? 80}%` };
  return `<div class="panel"><h2>📊 회차별 받은 도움 ${help('촉진')}</h2><p class="muted small">막대 하나가 연습 한 번이고, 칸 하나가 단계 하나예요. 단계마다 실제로 받은 가장 큰 도움으로 나눴어요. 막대에 마우스를 올리면 자세히 보여요.</p>${stackBars({ bars, series: SERIES })}</div>
    <div class="grid2">
      <div class="panel"><h2>🏪 장면별 성취</h2><p class="muted small">장면별로 독립 수행한 단계 비율이에요.</p>${barChart({ bars: byScene, target, color: '#2f6fde' })}</div>
      <div class="panel"><h2>🎧 소리 단계별 독립 수행 비율</h2><p class="muted small">회차를 시작할 때의 배경 소리 단계로 나눴어요.</p>${barChart({ bars: bySound, target, color: '#2f6fde' })}</div>
    </div>`;
}

// ── 일반화 표: 조건별 성공 여부 ──
function genPanel(st, recent) {
  const target = st.iepTarget ?? 80;
  const mark = (p) => (p == null ? '<span class="muted">—</span>' : p >= target ? '<span class="mark-ok">✓ 성공</span>' : p >= target - 30 ? '<span class="mark-mid">△ 조금 더</span>' : '<span class="mark-no">✗ 연습 필요</span>');
  const groups = [
    ['장소', (s) => app.sceneById[s.sceneId]?.name],
    ['물건', (s) => s.conditions?.item],
    ['직원 성격', (s) => s.conditions?.staff],
    ['말 빠르기', (s) => LEVEL_NAMES[s.level ?? 2]],
    ['배경 소리', (s) => (s.sensory ? `소리 ${s.sensory.soundLevel}단계` : null)],
  ];
  let rows = '';
  for (const [g, f] of groups) {
    const vals = [...new Set(recent.map(f).filter(Boolean))];
    vals.forEach((v, i) => {
      const l = recent.filter((s) => f(s) === v);
      const p = indepPct(l);
      rows += `<tr>${i === 0 ? `<th rowspan="${vals.length}">${g}</th>` : ''}<td>${esc(v)}</td><td class="c">${l.length}회</td><td class="c">${p}%</td><td>${mark(p)}</td></tr>`;
    });
  }
  // 돌발 상황: 그 단계를 독립 수행했는지
  const evs = recent.filter((s) => s.event);
  const evNames = [...new Set(evs.map((s) => s.event.name))];
  evNames.forEach((v, i) => {
    const l = evs.filter((s) => s.event.name === v);
    const ok = l.filter((s) => metrics(s).evResult === '독립').length;
    rows += `<tr>${i === 0 ? `<th rowspan="${evNames.length}">돌발 상황</th>` : ''}<td>${esc(v)}</td><td class="c">${l.length}회</td><td class="c">독립 ${ok}회</td><td>${ok === l.length ? '<span class="mark-ok">✓ 성공</span>' : ok ? '<span class="mark-mid">△ 조금 더</span>' : '<span class="mark-no">✗ 연습 필요</span>'}</td></tr>`;
  });
  return `<div class="panel"><h2>🔁 조건별 성취 (최근 4주)</h2><p class="muted small">조건이 바뀌어도 해내는지 봐요. 판정 기준: 독립 ${target}% 이상 ✓ · ${target - 30}% 이상 △ · 그 밑 ✗</p>
    <table class="data-table gen-table"><thead><tr><th>조건</th><th>값</th><th class="c">연습</th><th class="c">독립</th><th>판정</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="muted">기록이 없어요</td></tr>'}</tbody></table></div>`;
}

// ── 돌발 상황 대처 기록 ──
function eventsPanel(list) {
  const evs = list.filter((s) => s.event).reverse();
  return `<div class="panel"><h2>⚡ 돌발 상황 대처 기록 ${help('돌발 상황')}</h2><p class="muted small">"상황 → 바람직한 행동" 과 그 단계의 결과예요.</p>
    ${evs.length
      ? `<ul class="ev-list">${evs
          .map((s) => {
            const r = metrics(s).evResult;
            return `<li>${dateShort(s.startedAt)} ${sceneName(s.sceneId)} · <b>${esc(s.event.name)} → ${esc(s.event.goodAction)}</b> ${r ? RESULT_BADGE[r] : '<span class="muted">기록 없음</span>'}</li>`;
          })
          .join('')}</ul>`
      : '<p class="muted">아직 돌발 상황 기록이 없어요. (연습 3~4단계에서 나와요)</p>'}</div>`;
}

// ── 대화 기록: 날짜·장면으로 찾아서 글자로 다시 읽기 ──
function logPanel() {
  const days = [...new Set(all.map((s) => dayKey(s.startedAt)))].reverse();
  return `<div class="panel"><h2>💬 대화 기록 (글자)</h2>
    <div class="log-filter"><label>날짜 <select id="logDay"><option value="">전체</option>${days.map((d) => `<option ${d === logSel.day ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
      <label>장면 <select id="logScene"><option value="">전체</option>${app.scenes.map((sc) => `<option value="${sc.id}" ${sc.id === logSel.scene ? 'selected' : ''}>${sc.emoji} ${esc(sc.name)}</option>`).join('')}</select></label>
      <span class="muted small">음성은 저장하지 않아요. 음성 인식으로 바뀐 글자만 보여요.</span></div>
    <div id="logList" class="log-list"></div></div>`;
}
function bindLog() {
  const paint = () => {
    const list = all.filter((s) => (!logSel.day || dayKey(s.startedAt) === logSel.day) && (!logSel.scene || s.sceneId === logSel.scene)).reverse();
    $('#logList', root).innerHTML = list.length
      ? list
          .slice(0, 30)
          .map((s, i) => {
            const m = metrics(s);
            return `<details class="log-sess" ${i === 0 && (logSel.day || logSel.scene) ? 'open' : ''} data-id="${s.id}"><summary>${dateKo(s.startedAt)} ${sceneName(s.sceneId)} · ${s.level ?? 2}단계${s.phase ? ` · ${PHASE_INFO[s.phase]?.icon} ${PHASE_INFO[s.phase]?.name}` : ''} · 독립 ${m.indep}/${m.total}${s.previewed ? ' · 👀 미리 보기' : ''}${s.event ? ` · ⚡ ${esc(s.event.name)}` : ''}${m.reasks.length ? ` · 🙋 되묻기 ${m.reasks.length}` : ''}${m.teacher ? ` · 👩‍🏫 ${m.teacher}` : ''}</summary><div class="log-body"></div></details>`;
          })
          .join('')
      : '<p class="muted">조건에 맞는 기록이 없어요.</p>';
    $$('.log-sess', root).forEach((d) => {
      const fill = () => {
        const s = all.find((x) => x.id === d.dataset.id);
        d.querySelector('.log-body').innerHTML = turnsHtml(s);
      };
      if (d.open) fill();
      d.ontoggle = () => d.open && fill();
    });
  };
  $('#logDay', root).onchange = (e) => {
    logSel.day = e.target.value;
    paint();
  };
  $('#logScene', root).onchange = (e) => {
    logSel.scene = e.target.value;
    paint();
  };
  paint();
}
export function turnsHtml(s) {
  let cur = null;
  const WHO = { student: '학생', npc: '직원', guide: '안내', teacher: '👩‍🏫 교사' };
  return s.turns
    .filter((t) => t.kind !== 'task')
    .map((t) => {
      let head = '';
      if (t.stepId !== cur) {
        cur = t.stepId;
        const ss = s.steps.find((x) => x.stepId === t.stepId);
        head = `<div class="steplabel">▸ ${s.event?.stepId === t.stepId ? '⚡ 돌발 상황: ' : ''}${esc(ss?.name || t.stepId)} ${ss?.result ? RESULT_BADGE[resultOf(ss)] : ''}</div>`;
      }
      const who = t.speaker === 'guide' && t.kind?.startsWith('hint') ? '촉진' : WHO[t.speaker] || t.speaker;
      const a = t.analysis;
      const chips = a ? ` <span class="tag ${a.reask ? 'good' : ''}">${a.reask ? '🙋 되묻기' : `상황 적합: ${esc(a.fit)}`}</span>${a.latencySec != null ? ` <span class="tag">${a.latencySec}초</span>` : ''}${a.volumeLabel ? ` <span class="tag">목소리 ${esc(a.volumeLabel)} 추정</span>` : ''}` : '';
      return `${head}<div class="cap cap-${t.speaker}"><span class="cap-who">${who}</span><span class="cap-txt">${t.speaker === 'student' ? `“${esc(t.text)}”` : esc(t.text)}${chips}</span><span></span></div>`;
    })
    .join('');
}
void lineChart;
