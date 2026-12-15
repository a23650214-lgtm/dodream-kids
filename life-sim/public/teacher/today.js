// 📋 오늘 수업: 미션 배정 → 수업 시작 → 학생 카드(막힘은 위로) → 카드 누르면 실시간 자막 + 바로 돕기 → 수업 끝
import { $, $$, api, app, esc, toast, dateLong, dateShort, dateKo, dayKey, metrics, sceneName, studentById, LEVEL_NAMES, indepPct, RESULT_BADGE, DEMO, RESULT_INFO, checklistRate } from './common.js';
import { help } from './help.js';

let root = null;
let sessions = []; // 모든 회차 (미션 표의 '최근 기록', 오늘 요약용)
let selected = null; // 자막을 보고 있는 학생
let editMissions = false;
let capSession = null; // 자막으로 보고 있는 회차
let alerts = []; // 유지 확인할 때가 된 학생 · 장면
let lessonLog = { checklist: [], current: {}, log: [] }; // 수업 진행 점검표

const MIC_TEXT = {
  npc: '🗣 직원이 말하는 중',
  wait: '👂 안내를 듣는 중',
  listening: '🎤 학생 말을 기다리는 중',
  hearing: '🔴 학생이 말하는 중',
  thinking: '💭 대답을 살펴보는 중',
  typing: '⌨️ 글자 입력을 기다리는 중',
  off: '👆 화면에서 움직이는 중',
};

// ── 상태: 진행 중 / 막힘 / 쉬는 중 / 완료 ──
// 막힘 기준: 30초 넘게 대답 없음 · (최소-최대 촉진에서) 시범 촉진까지 받음 · 같은 단계 3번 어려워함
export function statusOf(st) {
  if (!st?.online) return { key: 'off', icon: '⚪', text: st ? '화면 닫음' : '접속 전', reasons: [] };
  if (!st.sceneId) return { key: 'choose', icon: '🧭', text: '장면 고르는 중', reasons: [] };
  if (st.finished) return { key: 'done', icon: '✅', text: '완료', reasons: [] };
  if (st.onBreak) return { key: 'break', icon: '☕', text: '쉬는 중', reasons: [] };
  const now = Date.now();
  const reasons = [];
  const waitFrom = st.stepType === 'speak' ? st.waitingSince : st.stepStartedAt;
  if (waitFrom && now - waitFrom >= 30000) {
    const sec = Math.floor((now - waitFrom) / 1000);
    reasons.push(st.stepType === 'speak' ? `${sec}초째 대답이 없어요` : `${sec}초째 다음 행동이 없어요`);
  }
  // 최대-최소 촉진은 처음부터 시범으로 시작하니까, 최소-최대 촉진일 때만 막힘으로 봐요
  if (st.strategy === 'L2M' && (st.hintLevel || 0) >= 3) reasons.push('시범 촉진까지 받았어요');
  if ((st.misses || 0) >= 3) reasons.push(`같은 단계에서 ${st.misses}번 어려워했어요`);
  if (reasons.length) return { key: 'stuck', icon: '⚠️', text: '막힘', reasons };
  return { key: 'go', icon: '▶', text: '진행 중', reasons: [] };
}
const ORDER = { stuck: 0, go: 1, break: 2, choose: 3, done: 4, off: 5 };

export function tickStuck() {
  const n = app.students.filter((s) => statusOf(app.live.get(s.id)).key === 'stuck').length;
  window.__paintStuck?.(n);
  if (root && !root.classList.contains('hidden') && app.lesson?.active) paintCards();
}

export async function render(el) {
  root = el;
  [sessions, alerts, lessonLog] = await Promise.all([api.get('/api/sessions'), api.get('/api/teaching/alerts'), api.get('/api/lesson/log')]);
  paint();
}
export function leave() {}
export function onLive(st) {
  if (!app.lesson?.active) return;
  paintCards();
  if (selected && (!st || st.studentId === selected)) paintDrawerHead();
  if (st && st.studentId === selected && st.sessionId && st.sessionId !== capSession?.id) loadCaptions();
}
export async function onLesson() {
  if (!root || root.classList.contains('hidden')) return;
  lessonLog = await api.get('/api/lesson/log');
  paint();
}
export async function onRecord(d) {
  if (d.students) {
    alerts = await api.get('/api/teaching/alerts');
    return paint();
  }
  if (selected && d.studentId === selected) loadCaptions();
  if (!app.lesson?.active && d.sessionId) {
    sessions = await api.get('/api/sessions');
    if (!root.classList.contains('hidden')) paint();
  }
}

function lessonSessions() {
  const L = app.lesson;
  if (!L?.startedAt) return [];
  return sessions.filter((s) => s.lessonId === L.startedAt);
}

function paint() {
  const L = app.lesson || {};
  const active = Boolean(L.active);
  const started = L.startedAt ? new Date(L.startedAt) : null;
  const pill = active
    ? `<span class="lesson-pill on">● 수업 중 · ${started.getHours()}:${String(started.getMinutes()).padStart(2, '0')} 시작</span>`
    : L.endedAt && dayKey(L.endedAt) === dayKey(new Date().toISOString())
      ? '<span class="lesson-pill end">■ 오늘 수업 끝</span>'
      : '<span class="lesson-pill">○ 수업 전</span>';
  root.innerHTML = `
    <header class="page-head">
      <div><h1>📋 오늘 수업</h1><div class="sub">${dateLong()} · ${esc(app.classInfo.name)}</div></div>
      <div class="head-actions">${pill}
        ${active
          ? `<button class="btn secondary" id="toggleMissions">🎯 미션 ${editMissions ? '닫기' : '바꾸기'}</button><button class="btn danger" id="endLesson">■ 수업 끝</button>`
          : '<button class="btn go" id="startLesson">▶ 수업 시작</button>'}
      </div>
    </header>
    ${alertPanel()}
    ${!active && L.endedAt ? summaryPanel() : ''}
    ${active || (L.endedAt && dayKey(L.endedAt) === dayKey(new Date().toISOString())) ? checklistPanel(active) : ''}
    ${!active || editMissions ? missionPanel() : ''}
    ${active ? `<div id="stuckBanner"></div><div class="today-grid"><div id="cards" class="cards"></div><aside id="drawer" class="drawer ${selected ? '' : 'hidden'}"></aside></div>` : ''}`;
  $('#startLesson', root)?.addEventListener('click', async () => {
    const n = Object.keys(app.lesson?.missions || {}).length;
    if (!n && !confirm('아직 오늘 미션을 정하지 않았어요. 그래도 수업을 시작할까요?\n(학생은 원하는 장면을 골라 연습해요)')) return;
    app.lesson = await api.post('/api/lesson/start');
    editMissions = false;
    toast('▶ 수업을 시작했어요. 학생 화면에 오늘 미션이 보여요.');
    paint();
  });
  $('#endLesson', root)?.addEventListener('click', async () => {
    if (!confirm('수업을 끝낼까요? 오늘 기록은 리포트에서 볼 수 있어요.')) return;
    app.lesson = await api.post('/api/lesson/end');
    selected = null;
    [sessions, lessonLog] = await Promise.all([api.get('/api/sessions'), api.get('/api/lesson/log')]);
    paint();
    if (!Object.keys(lessonLog.log.at(-1)?.checklist || {}).length) toast('☑️ 아래 수업 진행 점검표도 체크해 주세요.', 'warn');
  });
  $('#toggleMissions', root)?.addEventListener('click', () => {
    editMissions = !editMissions;
    paint();
  });
  if (!active || editMissions) bindMissions();
  bindChecklist(active);
  if (active) {
    paintCards();
    if (selected) openDrawer(selected);
  }
}

// ── 미션 배정 ──
function missionPanel() {
  const M = app.lesson?.missions || {};
  const rows = app.students
    .map((s) => {
      const m = M[s.id] || {};
      const lv = m.level ?? s.settings.practice.level;
      const last = sessions.filter((x) => x.studentId === s.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
      const lastM = last && metrics(last);
      return `<tr data-s="${s.id}">
        <td class="m-who"><span class="avatar">${s.avatar}</span><b>${esc(s.name)}</b>${s.demo ? '<small class="demo-mini">시연용 예시</small>' : ''}</td>
        <td><div class="scene-pick">${app.scenes
          .map((sc) => `<button type="button" class="${m.sceneId === sc.id ? 'on' : ''}" data-scene="${sc.id}" aria-pressed="${m.sceneId === sc.id}"><span>${sc.emoji}</span>${esc(sc.name)}</button>`)
          .join('')}</div></td>
        <td><select class="lv-pick" aria-label="${esc(s.name)} 연습 단계">${[1, 2, 3, 4].map((v) => `<option value="${v}" ${v === lv ? 'selected' : ''}>${LEVEL_NAMES[v]}</option>`).join('')}</select></td>
        <td class="m-last">${last ? `${dateShort(last.startedAt)} ${sceneName(last.sceneId)}<br><b>${last.level ?? 2}단계 · 독립 ${lastM.pct}%</b>` : '<span class="muted">기록 없음</span>'}</td>
      </tr>`;
    })
    .join('');
  return `<div class="panel mission-panel">
    <div class="panel-head"><h2>🎯 오늘 미션 배정</h2><span id="missionSaved" class="saved-msg"></span></div>
    <p class="muted">학생마다 오늘 연습할 장면과 연습 단계를 골라요. 고르면 바로 저장되고, 학생 화면에 <b>⭐ 오늘 미션</b>으로 보여요.</p>
    <div class="all-row"><b>모두 같게:</b>
      <select id="allScene">${app.scenes.map((sc) => `<option value="${sc.id}">${sc.emoji} ${esc(sc.name)}</option>`).join('')}</select>
      <select id="allLevel">${[1, 2, 3, 4].map((v) => `<option value="${v}" ${v === 2 ? 'selected' : ''}>${LEVEL_NAMES[v]}</option>`).join('')}</select>
      <button class="btn secondary small" id="allApply">모두에게 적용</button>
      <button class="btn secondary small" id="allClear">미션 비우기</button>
    </div>
    <table class="mission-table"><thead><tr><th>학생</th><th>장면</th><th>연습 단계</th><th>최근 기록</th></tr></thead><tbody>${rows}</tbody></table>
  </div>`;
}
function bindMissions() {
  const save = async (missions) => {
    app.lesson = await api.put('/api/lesson/missions', { missions });
    const m = $('#missionSaved', root);
    if (m) {
      m.textContent = '✔ 저장했어요';
      clearTimeout(m._t);
      m._t = setTimeout(() => (m.textContent = ''), 2000);
    }
  };
  const current = () => ({ ...(app.lesson?.missions || {}) });
  $$('.mission-table tr[data-s]', root).forEach((tr) => {
    const sid = tr.dataset.s;
    tr.querySelector('.scene-pick').onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const M = current();
      const lv = Number(tr.querySelector('.lv-pick').value);
      if (M[sid]?.sceneId === b.dataset.scene) delete M[sid];
      else M[sid] = { sceneId: b.dataset.scene, level: lv };
      await save(M);
      tr.querySelectorAll('.scene-pick button').forEach((x) => {
        const on = M[sid]?.sceneId === x.dataset.scene;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on);
      });
    };
    tr.querySelector('.lv-pick').onchange = async (e) => {
      const M = current();
      if (!M[sid]) return toast('먼저 장면을 골라 주세요');
      M[sid] = { ...M[sid], level: Number(e.target.value) };
      await save(M);
    };
  });
  $('#allApply', root).onclick = async () => {
    const M = {};
    for (const s of app.students) M[s.id] = { sceneId: $('#allScene', root).value, level: Number($('#allLevel', root).value) };
    await save(M);
    paint();
  };
  $('#allClear', root).onclick = async () => {
    if (!confirm('오늘 미션을 모두 비울까요?')) return;
    await save({});
    paint();
  };
}

// ── 수업 끝 요약 ──
function summaryPanel() {
  const list = lessonSessions();
  const rows = app.students
    .map((s) => {
      const mine = list.filter((x) => x.studentId === s.id);
      if (!mine.length) return `<tr><td>${s.avatar} ${esc(s.name)}</td><td colspan="4" class="muted">오늘 연습 기록이 없어요</td></tr>`;
      const pct = indepPct(mine);
      const ev = mine.filter((x) => x.event).map((x) => `${x.event.name} → ${metrics(x).evResult ? `${RESULT_INFO[metrics(x).evResult]?.icon || ''} ${metrics(x).evResult}` : '—'}`);
      const t = mine.reduce((a, x) => a + (x.teacherActions || []).length, 0);
      return `<tr><td>${s.avatar} ${esc(s.name)}</td><td>${mine.map((x) => `${sceneName(x.sceneId)} ${x.level ?? 2}단계`).join('<br>')}</td><td><b>${pct}%</b></td><td>${ev.join('<br>') || '—'}</td><td>${t ? `👩‍🏫 ${t}회` : '—'}</td></tr>`;
    })
    .join('');
  return `<div class="panel"><div class="panel-head"><h2>■ 오늘 수업 요약</h2><a class="btn secondary small" href="#report">📊 리포트로 가기</a></div>
    <table class="data-table"><thead><tr><th>학생</th><th>연습한 장면</th><th>독립 수행 비율</th><th>돌발 상황</th><th>교사 도움</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

// ── 🔔 유지 확인 알림 ──
function alertPanel() {
  if (!alerts.length) return '';
  return `<div class="alert-due" role="status"><div><b>🔔 유지 확인할 때가 됐어요</b> ${help('유지 확인')}<ul>${alerts
    .map((a) => {
      const s = studentById(a.studentId);
      return `<li><a href="#student/${a.studentId}">${s?.avatar || ''} ${esc(s?.name || a.studentId)}</a> · ${sceneName(a.sceneId)}: ${dateKo(a.achievedAt)}에 목표 달성, ${a.weeks}주 지났어요</li>`;
    })
    .join('')}</ul><span class="small">학생 페이지에서 '유지 확인 시작'을 누르면 다음 연습을 도움 없이 해요.</span></div></div>`;
}

// ── ☑️ 수업 진행 점검표 (수업을 마칠 때 기록에 저장돼요) ──
function checklistPanel(active) {
  const cur = active ? lessonLog.current || {} : lessonLog.log.at(-1)?.checklist || {};
  const items = lessonLog.checklist || [];
  const done = items.filter((c) => cur[c.id]).length;
  const rate = checklistRate(lessonLog.log.slice(-20));
  return `<div class="panel check-panel"><div class="panel-head"><h2>☑️ 수업 진행 점검표 ${help('수업 진행 점검표')}</h2><span class="muted small">${done}/${items.length} 체크 · ${active ? '수업을 마칠 때 기록에 저장돼요' : '방금 끝난 수업에 저장돼요'}${rate.pct != null ? ` · 최근 실행률 ${rate.pct}%` : ''}</span></div>
    <div class="check-list">${items
      .map(
        (c, i) => `<div class="check-row"><span class="q">${i + 1}. ${esc(c.text)}${c.id === 'preview' ? ' ' + help('미리 보기') : c.id === 'fidelity' ? ' ' + help('촉진') : ''}</span>
        <div class="seg" data-check="${c.id}" role="group" aria-label="${esc(c.text)}">${['예', '아니요', '해당 없음'].map((a) => `<button type="button" class="${cur[c.id] === a ? 'on' : ''}" data-v="${a}" aria-pressed="${cur[c.id] === a}">${a}</button>`).join('')}</div></div>`
      )
      .join('')}</div></div>`;
}
function bindChecklist() {
  $$('[data-check]', root).forEach((g) => {
    g.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      lessonLog = { ...lessonLog, ...(await api.put('/api/lesson/checklist', { checklist: { [g.dataset.check]: b.dataset.v } })) };
      g.querySelectorAll('button').forEach((k) => {
        k.classList.toggle('on', k === b);
        k.setAttribute('aria-pressed', k === b);
      });
      const head = g.closest('.check-panel').querySelector('.panel-head .muted');
      const n = $$('[data-check] .on', root).length;
      head.textContent = head.textContent.replace(/^\d+\//, `${n}/`);
    };
  });
}

// ── 학생 카드 ──
function paintCards() {
  const box = $('#cards', root);
  if (!box) return;
  const M = app.lesson?.missions || {};
  const list = app.students
    .map((s) => ({ s, st: app.live.get(s.id), stat: statusOf(app.live.get(s.id)) }))
    .sort((a, b) => ORDER[a.stat.key] - ORDER[b.stat.key]);
  const stuck = list.filter((x) => x.stat.key === 'stuck');
  $('#stuckBanner', root).innerHTML = stuck.length
    ? `<div class="stuck-banner" role="alert">⚠️ 막힌 학생 ${stuck.length}명: ${stuck.map((x) => `<button class="link-btn" data-open="${x.s.id}">${x.s.avatar} ${esc(x.s.name)}</button>`).join(', ')} — 카드를 눌러 도와주세요.</div>`
    : '';
  const html = list
    .map(({ s, st, stat }) => {
      const m = M[s.id];
      let where = '<span class="muted">아직 접속 전이에요</span>';
      let bar = '';
      if (st?.online && st.sceneId) {
        const done = (st.results || []).length;
        const total = st.stepCount || 1;
        where = `<b>${sceneName(st.sceneId)}</b> · ${st.level || 2}단계${st.eventName ? ' · ⚡ 돌발 상황' : ''}<div class="step-now">${st.finished ? '모든 단계를 마쳤어요' : `${st.stepIndex + 1}/${total} · ${esc(st.stepName)}`}</div>`;
        const pr = st.phaseName ? `<div class="teach-line">${st.phase === 'intervention' ? '🤝' : st.phase === 'baseline' ? '📏' : '🔁'} ${esc(st.phaseName)}${st.phase === 'intervention' && st.strategyName ? ` · ${esc(st.strategyName)}` : ' · 도움 없이'}${st.previewed ? ' · 👀 미리 보기 봄' : ''}${st.phase === 'intervention' && !st.finished && st.promptName ? ` · 지금 ${RESULT_INFO[st.promptName]?.icon || ''} ${esc(st.promptName)}` : ''}</div>` : '';
        const dots = (st.results || []).map((r) => `<span class="rdot" title="${esc(r)}">${RESULT_INFO[r]?.icon || '·'}</span>`).join('');
        bar = `${pr}<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="진행 ${done}/${total}단계"><div style="width:${Math.round((done / total) * 100)}%"></div></div><div class="prog-text">${done}/${total}단계 마침${dots ? ` <span class="rdots">${dots}</span>` : ''}${st.reasks ? ` · 🙋 되묻기 ${st.reasks}회` : ''}${st.teacherHelps ? ` · 👩‍🏫 ${st.teacherHelps}회` : ''}</div>`;
      } else if (st?.online) where = '장면을 고르는 중이에요';
      const reasons = stat.reasons.length ? `<ul class="reasons">${stat.reasons.map((r) => `<li>⚠️ ${esc(r)}</li>`).join('')}</ul>` : '';
      const mic = st?.online && st.sceneId && !st.finished && !st.onBreak && MIC_TEXT[st.micState] ? `<div class="mic">${MIC_TEXT[st.micState]}</div>` : '';
      return `<button class="scard st-${stat.key} ${selected === s.id ? 'sel' : ''}" data-open="${s.id}" aria-label="${esc(s.name)}, ${stat.text}. 눌러서 실시간 자막 보기">
        <div class="scard-top"><span class="avatar">${s.avatar}</span><span class="nm">${esc(s.name)}</span><span class="status s-${stat.key}">${stat.icon} ${stat.text}</span></div>
        <div class="mission-line">${m ? `🎯 미션: ${sceneName(m.sceneId)} ${m.level}단계` : '<span class="muted">🎯 미션 없음</span>'}</div>
        <div class="where">${where}</div>${bar}${reasons}${mic}
      </button>`;
    })
    .join('');
  // 바뀐 것이 있을 때만 다시 그려요 (누르는 중에 카드가 바뀌지 않게)
  if (box._html !== html) {
    box._html = html;
    // 순서가 바뀐 카드는 제자리에서 부드럽게 옮겨 가요 (막힌 학생이 맨 위로 올라오는 게 눈에 보이게)
    const before = new Map([...box.querySelectorAll('[data-open]')].map((el) => [el.dataset.open, el.getBoundingClientRect()]));
    box.innerHTML = html;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still && before.size) {
      for (const el of box.querySelectorAll('[data-open]')) {
        const a = before.get(el.dataset.open);
        if (!a) continue;
        const b = el.getBoundingClientRect();
        const dx = a.left - b.left;
        const dy = a.top - b.top;
        if (Math.abs(dx) < 2 && Math.abs(dy) < 2) continue;
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
  }
  root.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openDrawer(b.dataset.open)));
}

// ── 오른쪽: 실시간 자막 + 바로 돕기 ──
function openDrawer(sid) {
  selected = sid;
  const d = $('#drawer', root);
  if (!d) return;
  d.classList.remove('hidden');
  const s = studentById(sid);
  d.innerHTML = `
    <div class="drawer-head"><div id="dHead"></div><button class="icon-btn" id="dClose" aria-label="닫기">✕</button></div>
    <h3>💬 실시간 자막 <small class="muted">(음성 인식으로 바뀐 글자)</small></h3>
    <div id="captions" class="captions" aria-live="polite"></div>
    <div class="help-box">
      <h3>👩‍🏫 바로 돕기</h3>
      <label for="hintText" class="lbl">말로 돕기 (말 촉진) ${help('말 촉진')} <span class="muted">— 쓴 문장을 안내 목소리가 말해 줘요</span></label>
      <div id="hintChips" class="hint-chips"></div>
      <textarea id="hintText" rows="2" placeholder="예: 천천히 해도 돼요. &quot;우유 주세요&quot; 하고 말해 볼까요?"></textarea>
      <div class="help-row">
        <button class="btn" id="sendHint">💬 말로 돕기</button>
        <button class="btn secondary" id="sendBreak">☕ 쉬기 권하기</button>
        <button class="btn secondary" id="sendEasier">⬇ 난이도 한 단계 낮추기</button>
      </div>
      <p class="muted small">선생님이 도운 것은 기록에 "교사 도움"으로 남아요. 이 단계는 적어도 '말 촉진'으로 기록돼요.</p>
      <div id="helpLog"></div>
    </div>`;
  $('#dClose', d).onclick = () => {
    selected = null;
    d.classList.add('hidden');
    paintCards();
  };
  const send = async (kind, text) => {
    try {
      const r = await api.post('/api/teacher/command', { studentId: sid, kind, text });
      toast(r.delivered ? `✔ ${s.name} 학생에게 보냈어요` : '기록은 남겼지만 학생 화면이 연결되어 있지 않아요', r.delivered ? 'ok' : 'warn');
      if (kind === 'hint') $('#hintText', d).value = '';
      loadCaptions();
    } catch (e) {
      toast(e.message, 'warn');
    }
  };
  $('#sendHint', d).onclick = () => {
    const t = $('#hintText', d).value.trim();
    if (!t) return toast('보낼 문장을 적어 주세요', 'warn');
    if (app.live.get(sid)?.phase && app.live.get(sid).phase !== 'intervention' && !confirm('지금은 도움 없이 하는 회차(기초선·유지 확인)예요. 그래도 도울까요?')) return;
    send('hint', t);
  };
  $('#sendBreak', d).onclick = () => send('break');
  $('#sendEasier', d).onclick = () => {
    const st = app.live.get(sid);
    if (st?.level && !confirm(`직원 말을 ${st.level}단계에서 ${st.level - 1}단계로 낮출까요?\n(더 천천히, 문장을 끝까지 말해요)`)) return;
    send('easier');
  };
  paintDrawerHead();
  loadCaptions();
  paintCards();
}

function paintDrawerHead() {
  const d = $('#drawer', root);
  if (!d || !selected) return;
  const s = studentById(selected);
  const st = app.live.get(selected);
  const stat = statusOf(st);
  $('#dHead', d).innerHTML = `<div class="dh-name"><span class="avatar">${s.avatar}</span>${esc(s.name)} <span class="status s-${stat.key}">${stat.icon} ${stat.text}</span>${s.demo ? DEMO : ''}</div>
    <div class="dh-sub">${st?.sceneId ? `${sceneName(st.sceneId)} · ${st.level || 2}단계 · ${st.finished ? '마침' : `${st.stepIndex + 1}/${st.stepCount} ${esc(st.stepName)}`}` : '연습 중인 장면이 없어요'}</div>
    ${stat.reasons.length ? `<div class="dh-reasons">⚠️ ${stat.reasons.map(esc).join(' · ')}</div>` : ''}`;
  // 지금 단계의 힌트를 바로 고를 수 있게
  const step = st?.sceneId && app.sceneById[st.sceneId]?.steps.find((x) => x.id === st.stepId);
  const chips = [];
  if (step?.hint1) chips.push(step.hint1);
  if (step?.hint2 && step.type === 'speak') chips.push(`따라 말해 볼까요? "${step.hint2.replace(/\.$/, '')}"`);
  chips.push('천천히 해도 괜찮아요. 잘하고 있어요.');
  const box = $('#hintChips', d);
  const key = chips.join('|');
  if (box && box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = chips.map((c) => `<button type="button" class="chip-btn">${esc(c)}</button>`).join('');
    box.querySelectorAll('.chip-btn').forEach((b) => (b.onclick = () => ($('#hintText', d).value = b.textContent)));
  }
}

const WHO = { student: '학생', npc: '직원', guide: '안내', teacher: '👩‍🏫 교사' };
async function loadCaptions() {
  const d = $('#drawer', root);
  if (!d || !selected) return;
  const st = app.live.get(selected);
  if (!st?.sessionId) {
    $('#captions', d).innerHTML = '<div class="muted">학생이 장면을 시작하면 여기에 대화가 글자로 나와요.</div>';
    $('#helpLog', d).innerHTML = '';
    return;
  }
  const s = await api.get(`/api/sessions/${st.sessionId}`).catch(() => null);
  if (!s || selected !== st.studentId) return;
  capSession = s;
  const box = $('#captions', d);
  const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  box.innerHTML = s.turns
    .filter((t) => t.kind !== 'task')
    .map((t) => {
      const kind = t.speaker === 'guide' && t.kind?.startsWith('hint') ? '촉진' : WHO[t.speaker] || t.speaker;
      const extra = t.analysis?.reask ? ' <span class="tag good">🙋 되묻기</span>' : t.analysis?.fit === '맞지 않음' ? ' <span class="tag">다시 시도</span>' : '';
      const time = new Date(t.at);
      return `<div class="cap cap-${t.speaker}"><span class="cap-who">${kind}</span><span class="cap-txt">${t.speaker === 'student' ? `“${esc(t.text)}”` : esc(t.text)}${extra}</span><span class="cap-time">${time.getHours()}:${String(time.getMinutes()).padStart(2, '0')}:${String(time.getSeconds()).padStart(2, '0')}</span></div>`;
    })
    .join('') || '<div class="muted">아직 대화가 없어요.</div>';
  if (nearBottom || box.dataset.sid !== s.id) box.scrollTop = box.scrollHeight;
  box.dataset.sid = s.id;
  const acts = s.teacherActions || [];
  $('#helpLog', d).innerHTML = acts.length
    ? `<div class="help-log"><b>이번 회차 교사 도움 ${acts.length}회</b>${acts.map((a) => `<div>· ${new Date(a.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} ${esc(a.label)}${a.text ? `: ${esc(a.text)}` : ''}</div>`).join('')}</div>`
    : '';
  void RESULT_BADGE;
}
