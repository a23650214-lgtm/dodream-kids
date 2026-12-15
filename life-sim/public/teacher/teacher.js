// 교사 화면: 수업 중 실시간 카드 + 수업 후 리포트
import { lineChart, bindTooltips } from './charts.js';
import { sensoryPanel, sensoryMemoLine } from './sensory.js';
import { loadSettings, stopPreview } from './settings.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const get = (u) => fetch(u).then((r) => r.json());

let students = await get('/api/students');
const scenes = await get('/api/scenes');
const status = await get('/api/status');
const sceneById = Object.fromEntries(scenes.map((s) => [s.id, s]));
const live = new Map();

$('#aiMode').textContent = status.aiMode === 'claude' ? '🤖 AI: Claude 사용 중' : '📴 AI 없이 연습 모드';

// ── 탭 ─────────────────────────────────────────────
for (const t of document.querySelectorAll('.tab')) {
  t.onclick = () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === t));
    $('#tab-live').classList.toggle('hidden', t.dataset.tab !== 'live');
    $('#tab-report').classList.toggle('hidden', t.dataset.tab !== 'report');
    $('#tab-settings').classList.toggle('hidden', t.dataset.tab !== 'settings');
    if (t.dataset.tab === 'report') loadReport();
    if (t.dataset.tab === 'settings') loadSettings(scenes);
    else stopPreview();
  };
}

// ── 수업 중 실시간 ──────────────────────────────────
const MIC_TEXT = {
  npc: '🗣 직원(NPC)이 말하는 중',
  wait: '👂 안내를 듣는 중',
  listening: '🎤 학생 말을 기다리는 중',
  hearing: '🔴 학생이 말하는 중',
  thinking: '💭 AI 분석 중',
  typing: '⌨️ 글자 입력 중',
};

function alertOf(st) {
  if (!st?.online || st.finished || !st.sceneId || st.stepStartedAt == null || st.onBreak) return { level: '', msgs: [] };
  const sec = Math.floor((Date.now() - st.stepStartedAt) / 1000);
  const msgs = [];
  let level = '';
  if (sec >= 60) { level = 'alert'; msgs.push(`같은 단계에 ${sec}초째 머물러 있어요`); }
  else if (sec >= 30) { level = 'warn'; msgs.push(`같은 단계 ${sec}초째`); }
  if (st.hintLevel >= 2) { level = 'alert'; msgs.push('2단계 도움(따라 말하기 예시·반짝이 표시)을 보고 있어요'); }
  else if (st.hintLevel === 1) { level ||= 'warn'; msgs.push('1단계 힌트를 들었어요'); }
  if (st.hintsTotal >= 3) { level = 'alert'; msgs.push(`이번 회차 힌트 ${st.hintsTotal}번`); }
  return { level, msgs };
}

function renderCards() {
  $('#cards').innerHTML = students
    .map((s) => {
      const st = live.get(s.id);
      const a = alertOf(st);
      const online = st?.online;
      let where = '아직 접속 전이에요';
      let stepline = '';
      let pdots = '';
      if (online && st.sceneId) {
        const sc = sceneById[st.sceneId];
        where = `${sc?.emoji || ''} ${st.sceneName}`;
        if (st.finished) stepline = '✔ 장면을 끝까지 마쳤어요';
        else {
          const sec = st.stepStartedAt ? Math.floor((Date.now() - st.stepStartedAt) / 1000) : 0;
          stepline = `${st.stepIndex + 1}/${st.stepCount}단계 · ${esc(st.stepName)} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        }
        const stepList = st.stepNames ? st.stepNames.map((name) => ({ name })) : sc?.steps || [];
        pdots = `<div class="pdots">${stepList
          .map((step, k) => {
            const r = st.results?.[k];
            const cls = r ? 'r-' + r : k === st.stepIndex && !st.finished ? 'now' : '';
            return `<span class="${cls}" data-tip="${esc(step.name)}${r ? ': ' + r : ''}">${r || (k === st.stepIndex && !st.finished ? '지금' : '')}</span>`;
          })
          .join('')}</div>`;
      } else if (online) where = st.sceneName || '장면 고르는 중';
      else if (st) where = '화면을 닫았어요';

      const sensChips = online && st.sceneId && !st.finished
        ? `${st.soundLevel != null ? `<span class="chip">🎧 소리 ${st.soundLevel}단계</span>` : ''}${st.breaks ? `<span class="chip">☕ 쉬기 ${st.breaks}회</span>` : ''}${st.volumeDowns ? `<span class="chip good">👍 스스로 소리 줄임 ${st.volumeDowns}회</span>` : ''}${st.level ? `<span class="chip">🎯 연습 ${st.level}단계</span>` : ''}${st.eventName ? `<span class="chip event">⚡ 깜짝 상황: ${esc(st.eventName)}</span>` : ''}${st.reasks ? `<span class="chip good">🙋 다시 묻기 ${st.reasks}회</span>` : ''}`
        : '';
      const breakLine = online && st.onBreak && !st.finished ? '<div class="breakline">☕ 지금 잠깐 쉬는 중이에요 (소리 꺼짐)</div>' : '';
      const fitChip = st?.lastFit ? `<span class="chip fit-${st.lastFit.split(' ')[0]}">상황 적합: ${st.lastFit}</span>` : '';
      const stats = online && st.sceneId
        ? `<div class="stats">
            <span class="chip">힌트 ${st.hintsTotal || 0}번</span>${fitChip}${sensChips}
            ${st.lastLatency != null ? `<span class="chip">말 시작 ${st.lastLatency}초</span>` : ''}
            ${st.lastVolume ? `<span class="chip">목소리 ${st.lastVolume} <span class="est">추정</span></span>` : ''}
            ${st.lastClarity ? `<span class="chip">명료도 ${st.lastClarity} <span class="est">추정</span></span>` : ''}
          </div>`
        : '';
      const said = st?.lastUtterance && online && st.sceneId ? `<div class="said"><b>방금 한 말 (음성 인식 글자)</b>“${esc(st.lastUtterance)}”</div>` : '';
      const mic = online && st.sceneId && !st.finished && MIC_TEXT[st.micState] ? `<div class="mic">${MIC_TEXT[st.micState]}</div>` : '';
      const alertLine = a.msgs.length ? `<div class="alertline">${a.level === 'alert' ? '🚩' : '⚠️'} <span>${a.msgs.join(' · ')}</span></div>` : '';
      return `<div class="card ${online ? 'online' : ''} ${a.level}">
        <div class="who"><span class="avatar">${s.avatar}</span>${esc(s.name)}<span class="dot"></span></div>
        ${s.demo ? '<span class="badge-demo">시연용 예시</span>' : ''}
        <div class="where">${where}</div>
        <div class="stepline">${stepline}</div>
        ${pdots}${breakLine}${stats}${said}${mic}${alertLine}
      </div>`;
    })
    .join('');
}
setInterval(renderCards, 1000);

const es = new EventSource('/api/events');
es.onopen = () => { $('#conn').textContent = '● 실시간 연결됨'; $('#conn').classList.add('on'); };
es.onerror = () => { $('#conn').textContent = '다시 연결 중…'; $('#conn').classList.remove('on'); };
es.addEventListener('snapshot', (e) => {
  live.clear();
  for (const st of JSON.parse(e.data)) live.set(st.studentId, st);
  renderCards();
});
es.addEventListener('live', (e) => {
  const st = JSON.parse(e.data);
  live.set(st.studentId, st);
  renderCards();
});
let reloadT;
es.addEventListener('record', (e) => {
  const d = JSON.parse(e.data);
  if (!$('#tab-report').classList.contains('hidden') && (!d.studentId || d.studentId === sel.student)) {
    clearTimeout(reloadT);
    reloadT = setTimeout(() => loadReport({ keepSession: true }), 700);
  }
});
renderCards();
bindTooltips(document.body, $('#tooltip'));

// ── 수업 후 리포트 ──────────────────────────────────
const sel = { student: students[0]?.id, scene: 'store', session: null };
const fmtDate = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

function metrics(s) {
  const total = s.steps.length;
  const indep = s.steps.filter((x) => x.result === '혼자').length;
  const done = s.steps.filter((x) => x.result).length;
  const said = s.turns.filter((t) => t.speaker === 'student' && t.analysis);
  const lats = said.map((t) => t.analysis.latencySec).filter((v) => typeof v === 'number');
  const dbs = said.map((t) => t.analysis.volumeDb).filter((v) => typeof v === 'number');
  const cls = said.map((t) => t.analysis.clarity).filter((v) => typeof v === 'number');
  const volCount = {};
  said.forEach((t) => t.analysis.volumeLabel && (volCount[t.analysis.volumeLabel] = (volCount[t.analysis.volumeLabel] || 0) + 1));
  return {
    total, indep, done,
    pct: total ? Math.round((indep / total) * 100) : 0,
    hints: s.steps.filter((x) => x.result === '힌트').length,
    helps: s.steps.filter((x) => x.result === '도움').length,
    latency: r1(avg(lats)), latMin: lats.length ? Math.min(...lats) : null, latMax: lats.length ? Math.max(...lats) : null, latN: lats.length,
    db: dbs.length ? Math.round(avg(dbs)) : null,
    clarity: cls.length ? Math.round(avg(cls)) : null,
    volCount, said,
  };
}
const volWord = (db) => (db == null ? '—' : db < -42 ? '너무 작음' : db > -14 ? '너무 큼' : '적당함');

async function loadReport({ keepSession } = {}) {
  students = await get('/api/students');
  const all = await get(`/api/sessions?studentId=${sel.student}`);
  // 필터 줄
  $('#fStudent').innerHTML = students
    .map((s) => `<button class="pill ${s.id === sel.student ? 'on' : ''}" data-s="${s.id}">${s.avatar} ${esc(s.name)}${s.demo ? ' <small>예시</small>' : ''}</button>`)
    .join('');
  $('#fScene').innerHTML = scenes
    .map((sc) => {
      const n = all.filter((x) => x.sceneId === sc.id).length;
      return `<button class="pill ${sc.id === sel.scene ? 'on' : ''}" data-c="${sc.id}">${sc.emoji} ${sc.name} <small>${n}회</small></button>`;
    })
    .join('');
  $('#fStudent').onclick = (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    sel.student = b.dataset.s;
    sel.session = null;
    loadReport();
  };
  $('#fScene').onclick = (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    sel.scene = b.dataset.c;
    sel.session = null;
    loadReport();
  };

  const student = students.find((s) => s.id === sel.student);
  const scene = sceneById[sel.scene];
  const list = all.filter((x) => x.sceneId === sel.scene).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  if (!list.length) {
    $('#report').innerHTML = `<div class="panel empty">${esc(student.name)} 학생의 ${scene.name} 연습 기록이 아직 없어요.</div>`;
    return;
  }
  if (!keepSession || !list.find((x) => x.id === sel.session)) sel.session = list[list.length - 1].id;
  const ms = list.map(metrics);
  const last = ms[ms.length - 1];
  const lastS = list[list.length - 1];
  const target = student.iepTarget ?? 80;
  const reached = ms.map((m) => m.pct >= target);

  // 요약 칸
  const tiles = `<div class="tiles">
    <div class="tile"><div class="k">연습 회차</div><div class="v">${list.length}회</div><div class="s">${fmtDate(list[0].startedAt)} ~ ${fmtDate(lastS.startedAt)}</div></div>
    <div class="tile"><div class="k">최근 회차 혼자 해낸 단계</div><div class="v">${last.pct}%</div><div class="s">${last.total}단계 중 ${last.indep}단계</div></div>
    <div class="tile"><div class="k">최근 말 시작까지 걸린 시간</div><div class="v">${last.latency ?? '—'}${last.latency != null ? '초' : ''}</div><div class="s">말한 횟수 ${last.latN}번의 평균</div></div>
    <div class="tile"><div class="k">최근 목소리 크기 · 명료도 <span class="est">추정값</span></div><div class="v" style="font-size:22px">${volWord(last.db)} · ${last.clarity ?? '—'}${last.clarity != null ? '점' : ''}</div><div class="s">평균 ${last.db ?? '—'} dB</div></div>
  </div>`;

  // IEP
  const need = Math.max(0, Math.ceil((target / 100) * last.total) - last.indep);
  const iep = `<div class="panel iep">
    <h3>🎯 IEP 목표 달성 정도</h3>
    <div class="goal">${esc(student.iepGoal || `장면 단계 중 ${target}% 이상 혼자 해내기`)}</div>
    <div class="bar" data-tip="최근 회차 혼자 해낸 비율 ${last.pct}%\n목표 기준 ${target}%"><div class="fill" style="width:${last.pct}%"></div><div class="target" style="left:${target}%"><span>목표 ${target}%</span></div></div>
    <div class="line">최근 회차(${fmtDate(lastS.startedAt)}, ${lastS.round}회차): ${last.total}단계 중 <b>${last.indep}단계</b>를 혼자 해냈어요 (${last.pct}%).
      ${reached[reached.length - 1] ? '<b>목표 기준에 도달했어요.</b>' : `목표 기준까지 <b>${need}단계</b> 더 필요해요.`}</div>
    <div class="line">회차별 목표 기준 도달: ${reached.map((r, i) => `<span class="chip" style="background:${r ? '#e7f6ef' : '#f1eee6'};color:${r ? '#17734f' : '#5b6573'}">${list[i].round}회 ${r ? '도달' : '아직'}</span>`).join(' ')}</div>
  </div>`;

  // 단계별 성공 표
  const showN = list.slice(-8);
  const table = `<div class="panel">
    <h3>단계별 수행 (혼자 / 힌트 / 도움)</h3>
    <table class="steptable"><thead><tr><th>단계</th>${showN.map((s) => `<th class="r">${s.round}회<br>${fmtDate(s.startedAt)}</th>`).join('')}</tr></thead>
    <tbody>${scene.steps
      .map((step) => `<tr><td class="name">${esc(step.name)}</td>${showN
        .map((s) => {
          const r = s.steps.find((x) => x.stepId === step.id)?.result;
          return `<td class="res ${r ? 'r-' + r : ''}" data-tip="${s.round}회차 · ${esc(step.name)}\n${r || '하지 않음'}">${r || '—'}</td>`;
        })
        .join('')}</tr>`)
      .join('')}
      <tr class="extra"><td class="name">🎯 연습 단계</td>${showN.map((s) => `<td class="res">${s.level ? s.level + '단계' : '—'}</td>`).join('')}</tr>
      <tr class="extra"><td class="name">⚡ 깜짝 상황</td>${showN
        .map((s) => {
          if (!s.event) return '<td class="res">—</td>';
          const r = s.steps.find((x) => x.stepId === s.event.stepId)?.result;
          return `<td class="res ev ${r ? 'r-' + r : ''}" data-tip="${esc(s.event.name)} → ${esc(s.event.goodAction)}
${r || '하지 않음'}">${esc(s.event.name)}<br>${r === '혼자' ? '✓' : r ? r : '—'}</td>`;
        })
        .join('')}</tr>
      <tr class="extra"><td class="name">🙋 다시 묻기 <small>(좋은 행동)</small></td>${showN
        .map((s) => {
          const n = (s.turns || []).filter((t) => t.speaker === 'student' && t.analysis?.reask).length;
          return `<td class="res">${n ? n + '회' : '—'}</td>`;
        })
        .join('')}</tr></tbody></table>
    <div class="legend"><span style="--c:var(--ok)">혼자: 힌트 없이 해냄</span><span style="--c:#e08a00">힌트: 1단계 힌트(말로 안내) 뒤 해냄</span><span style="--c:#6b7a90">도움: 2단계 도움(따라 말할 예시·반짝이 표시) 뒤 해냄</span></div>
  </div>`;

  const x = (s) => `${s.round}회`;
  const tip = (s, extra) => `${s.round}회차 (${fmtDate(s.startedAt)})\n${extra}`;
  const charts = `<div class="grid2">
    <div class="panel"><h3>회차별 혼자 해낸 비율</h3>${lineChart({
      points: list.map((s, i) => ({ x: x(s), y: ms[i].pct, label: ms[i].pct + '%', tip: tip(s, `혼자 ${ms[i].indep}/${ms[i].total}단계 (${ms[i].pct}%)`) })),
      yMin: 0, yMax: 100, ticks: [0, 25, 50, 75, 100], unit: '%', target: { value: target, label: `IEP 목표 ${target}%` },
    })}</div>
    <div class="panel"><h3>말 시작까지 걸린 시간</h3>${lineChart({
      points: list.map((s, i) => ({ x: x(s), y: ms[i].latency, label: ms[i].latency + '초', tip: tip(s, `평균 ${ms[i].latency ?? '—'}초 (${ms[i].latN}번)`) })),
      yMin: 0, yMax: Math.max(10, Math.ceil(Math.max(...ms.map((m) => m.latency || 0)) / 2) * 2), ticks: [0, 2, 4, 6, 8, 10], unit: '초', color: '#0e7c86',
      invertNote: '직원(또는 안내)의 말이 끝난 뒤 학생이 말을 시작하기까지 걸린 시간이에요. 낮을수록 빨리 대답했어요.',
    })}</div>
    <div class="panel"><h3>목소리 크기 <span class="est">추정값</span></h3>${lineChart({
      points: list.map((s, i) => ({ x: x(s), y: ms[i].db, label: ms[i].db != null ? `${ms[i].db} dB` : '', tip: tip(s, `평균 ${ms[i].db ?? '—'} dB · ${volWord(ms[i].db)}\n${Object.entries(ms[i].volCount).map(([k, v]) => `${k} ${v}번`).join(', ')}`) })),
      yMin: -60, yMax: 0, ticks: [-60, -45, -30, -15, 0], unit: '', color: '#7a5af8',
      band: { from: -42, to: -14, label: '적당함 구간' },
      invertNote: '마이크 소리 크기(dB)를 재서 추정했어요. 마이크와 거리에 따라 달라질 수 있어요.',
    })}</div>
    <div class="panel"><h3>명료도 <span class="est">추정값</span></h3>${lineChart({
      points: list.map((s, i) => ({ x: x(s), y: ms[i].clarity, label: ms[i].clarity != null ? ms[i].clarity + '점' : '', tip: tip(s, `평균 ${ms[i].clarity ?? '—'}점`) })),
      yMin: 0, yMax: 100, ticks: [0, 25, 50, 75, 100], unit: '', color: '#c2410c',
      invertNote: '음성 인식 신뢰도와, 글자로 바뀐 문장이 알아들을 만한지(AI 판단)를 함께 본 추정 점수예요.',
    })}</div>
  </div>`;

  // 대화 기록 + 메모
  const cur = list.find((s) => s.id === sel.session);
  const sessionSelect = `<select id="sessionSel">${list
    .slice()
    .reverse()
    .map((s) => `<option value="${s.id}" ${s.id === sel.session ? 'selected' : ''}>${s.round}회차 · ${fmtDate(s.startedAt)}${s.demo ? ' (시연용 예시)' : ''}${s.completed ? '' : ' · 중단'}</option>`)
    .join('')}</select>`;
  const logHtml = renderLog(cur, scene);
  const memo = buildMemo(student, scene, cur);

  $('#report').innerHTML = `${tiles}<div style="height:16px"></div>${iep}${table}${charts}${sensoryPanel(list, all)}
    <div class="grid2">
      <div class="panel"><h3>대화 기록 (글자) ${sessionSelect}</h3><div class="log">${logHtml}</div></div>
      <div class="panel"><h3>관찰 근거 메모</h3>
        <p class="muted" style="margin-top:0;font-size:14px">기록된 사실만 모았어요. 평가와 해석은 맨 아래에 선생님이 직접 써 주세요.</p>
        <textarea id="memo" class="memo">${esc(memo)}</textarea>
        <div class="memo-actions"><button id="copyMemo" class="btn">📋 메모 복사</button><span id="copied" class="muted"></span></div>
      </div>
    </div>`;
  $('#sessionSel').onchange = (e) => {
    sel.session = e.target.value;
    loadReport({ keepSession: true });
  };
  $('#copyMemo').onclick = async () => {
    const text = $('#memo').value;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      $('#memo').select();
      document.execCommand('copy');
    }
    $('#copied').textContent = '복사했어요!';
    setTimeout(() => ($('#copied').textContent = ''), 2000);
  };
}

function chipsFor(a) {
  if (!a) return '';
  const fitKey = a.fit.split(' ')[0];
  return `<div class="chips">
    <span class="chip fit-${fitKey}" data-tip="근거: ${esc(a.fitReason)}">상황 적합: ${a.fit}</span>
    ${a.latencySec != null ? `<span class="chip">말 시작 ${a.latencySec}초</span>` : ''}
    ${a.hintLevel ? `<span class="chip">${a.hintLevel === 2 ? '도움' : '힌트'} 뒤</span>` : ''}
    ${a.volumeLabel ? `<span class="chip" data-tip="${a.volumeDb} dB">목소리 ${a.volumeLabel} <span class="est">추정</span></span>` : ''}
    ${a.source && a.source.startsWith('offline') ? `<span class="chip" data-tip="AI 대신 미리 정한 낱말 규칙으로 판단했어요">규칙 판단</span>` : ''}
    ${a.clarity != null ? `<span class="chip" data-tip="음성 인식 신뢰도 ${a.confidence ?? '없음'} · ${esc(a.intelligibility)}">명료도 ${a.clarity}점 <span class="est">추정</span></span>` : ''}
  </div>`;
}

function renderLog(s, scene) {
  if (!s) return '';
  let curStep = null;
  return s.turns
    .map((t) => {
      let head = '';
      if (t.stepId !== curStep) {
        curStep = t.stepId;
        const st = scene.steps.find((x) => x.id === t.stepId) || { name: s.steps.find((x) => x.stepId === t.stepId)?.name };
        const r = s.steps.find((x) => x.stepId === t.stepId)?.result;
        const ev = s.event?.stepId === t.stepId ? '⚡ 깜짝 상황: ' : '';
        head = `<div class="steplabel">▸ ${ev}${esc(st?.name || t.stepId)}${r ? ` — ${r}` : ''}</div>`;
      }
      const who = t.speaker === 'student' ? '학생' : t.speaker === 'npc' ? (scene.npcs[scene.steps.find((x) => x.id === t.stepId)?.npc]?.name || Object.values(scene.npcs)[0]?.name || '직원') : t.kind?.startsWith('hint') ? (t.kind === 'hint2' ? '도움' : '힌트') : '안내';
      return `${head}<div class="turn ${t.speaker}"><div class="who">${who}</div><div class="body"><div class="txt">${t.speaker === 'student' ? '“' + esc(t.text) + '”' : esc(t.text)}</div>${chipsFor(t.analysis)}</div></div>`;
    })
    .join('');
}

// 관찰 근거 메모: 기록된 사실만. 진단·단정·평가 표현은 쓰지 않아요.
// 연습 단계 · 깜짝 상황 · 다시 묻기 (사실만)
const MARK = { 혼자: '✓', 힌트: '✓ (힌트 뒤)', 도움: '△ (도움 뒤)' };
export function practiceLines(s) {
  const L = [];
  if (s.level) L.push(`- 연습 단계: ${s.level}단계${s.level >= 3 ? ' (직원이 짧고 빠르게 말함)' : ' (직원이 천천히 끝까지 말함)'}`);
  if (s.event) {
    const r = s.steps.find((x) => x.stepId === s.event.stepId)?.result;
    L.push(`- 깜짝 상황: ${s.event.name} → ${s.event.goodAction} ${r ? MARK[r] : '(수행 기록 없음)'}`);
  }
  const re = (s.turns || []).filter((t) => t.speaker === 'student' && t.analysis?.reask);
  if (re.length) L.push(`- 다시 묻기(스스로 도움 구하기): ${re.length}회 — ${re.map((t) => `"${t.text}"`).join(', ')}`);
  return L;
}

function buildMemo(student, scene, s) {
  if (!s) return '';
  const m = metrics(s);
  const d = new Date(s.startedAt);
  const date = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  const target = student.iepTarget ?? 80;
  const L = [];
  L.push(`[관찰 기록] ${student.name} · ${scene.name} 장면 ${s.round}회차 · ${date}${s.demo ? ' (시연용 예시 자료)' : ''}`);
  L.push('※ 연습 도구가 자동으로 남긴 기록이에요. 목소리 크기와 명료도는 추정값이에요.');
  L.push('');
  L.push('1. 단계별 수행');
  for (const ss of s.steps) {
    const step = scene.steps.find((x) => x.id === ss.stepId) || { id: ss.stepId, name: ss.name, type: 'speak', hint1: '', hint2: '' };
    const r = ss.result;
    const hint1 = s.turns.find((t) => t.stepId === step.id && t.kind === 'hint1');
    const hint2 = s.turns.find((t) => t.stepId === step.id && t.kind === 'hint2');
    let line = `- ${step.name}: `;
    if (!r) line += '수행 기록 없음';
    else if (r === '혼자') line += '힌트 없이 수행';
    else if (r === '힌트') line += `1단계 힌트("${hint1?.text || step.hint1}") 제시 뒤 수행`;
    else line += `2단계 도움(${step.type === 'speak' ? `따라 말할 예시 "${step.hint2}"` : '목표 위치 표시'}) 제시 뒤 수행`;
    L.push(line);
  }
  L.push(`- 힌트 없이 수행한 단계: ${m.total}단계 중 ${m.indep}단계(${m.pct}%) / IEP 목표 기준 ${target}%`);
  for (const x of practiceLines(s)) L.push(x);
  L.push('');
  L.push('2. 학생 발화 (음성 인식으로 바뀐 글자)');
  if (!m.said.length) L.push('- 기록된 발화 없음');
  for (const t of m.said) {
    const step = scene.steps.find((x) => x.id === t.stepId) || { name: s.steps.find((x) => x.stepId === t.stepId)?.name };
    const a = t.analysis;
    L.push(`- [${step?.name}] "${t.text}" → 상황 적합성: ${a.fit} (근거: ${a.fitReason})${a.latencySec != null ? `, 말 시작까지 ${a.latencySec}초` : ''}${a.hintLevel ? `, ${a.hintLevel === 2 ? '2단계 도움' : '1단계 힌트'} 뒤 발화` : ''}`);
  }
  L.push('');
  L.push('3. 말하기 지표');
  if (m.latN) L.push(`- 말 시작까지 걸린 시간: 평균 ${m.latency}초 (가장 짧게 ${m.latMin}초, 가장 길게 ${m.latMax}초, ${m.latN}번)`);
  const vc = Object.entries(m.volCount).map(([k, v]) => `${k} ${v}번`).join(', ');
  L.push(`- 목소리 크기(추정): ${vc || '측정 기록 없음'}${m.db != null ? ` (평균 ${m.db} dB)` : ''}`);
  L.push(`- 명료도(추정): ${m.clarity != null ? `평균 ${m.clarity}점 / 100점` : '기록 없음'}`);
  L.push('');
  const sl = sensoryMemoLine(s);
  if (sl) {
    L.push('4. 감각 기록');
    L.push(sl);
    L.push('');
  }
  L.push(`${sl ? 5 : 4}. 교사 평가 (선생님이 직접 작성해 주세요)`);
  L.push('- ');
  return L.join('\n');
}

$('#resetDemo').onclick = async () => {
  if (!confirm('지금까지의 연습 기록을 지우고 시연용 예시 기록으로 되돌릴까요?')) return;
  await fetch('/api/demo/reset', { method: 'POST' });
  loadReport();
};

// 주소에 #report 가 있으면 리포트 탭으로 시작
if (location.hash === '#report') document.querySelector('.tab[data-tab="report"]').click();
