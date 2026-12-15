// 학생 페이지의 교수 방법 패널
// 촉진 방식 · 장면별 연습 단계(기초선 → 중재 → 유지 확인) · 현행 수준 초안 · 단계 그래프 · IEP 목표 만들기 · 실제 가게 기록(일반화)
import { $, $$, api, esc, toast, copyText, dateKo, dateShort, factLine, metrics, resultOf, badge, RESULTS, RESULT_INFO, PHASE_INFO, STRATEGY_NAMES, seg, segValue } from './common.js';
import { phaseChart } from './charts.js';
import { help } from './help.js';

let meta = null;
const view = { scene: null, genScene: null };

export async function teachingPanels(el, st, sessions) {
  meta ||= await api.get('/api/teaching/meta');
  const T = await api.get(`/api/students/${st.id}/teaching`);
  paint(el, st, sessions, T);
}

function paint(el, st, sessions, T) {
  const used = T.scenes.map((sc) => ({ sc, n: sessions.filter((s) => s.sceneId === sc.id && s.completed).length }));
  if (!view.scene || !T.scenes.some((x) => x.id === view.scene)) view.scene = (used.find((u) => u.sc.id === 'store' && u.n) || used.sort((a, b) => b.n - a.n)[0]).sc.id;
  view.genScene ||= view.scene;
  el.innerHTML = `${dueBanner(T)}
    ${promptingPanel(T.prompting)}
    ${phasePanel(T, sessions)}
    ${graphPanel(st, T, sessions)}
    <div class="grid2 align-start">${goalPanel(T)}${generalPanel(T, sessions)}</div>`;
  const redo = (t) => paint(el, st, sessions, t);
  bindDue(el, st, redo);
  bindPrompting(el, st, redo);
  bindPhase(el, st, T, redo);
  bindGraph(el, st, sessions, T);
  bindGoal(el, st, T, redo);
  bindGeneral(el, st, T, sessions, redo);
}

// ── 🔔 유지 확인 알림 ──
function dueBanner(T) {
  if (!T.maintenanceDue.length) return '';
  return T.maintenanceDue
    .map((d) => {
      const sc = T.scenes.find((x) => x.id === d.sceneId);
      return `<div class="alert-due" role="status"><div><b>🔔 유지 확인할 때가 됐어요</b> ${help('유지 확인')}<br><span>${sc.emoji} ${esc(sc.name)}: ${dateKo(d.achievedAt)}에 목표를 이뤘고 ${d.weeks}주가 지났어요. 도움 없이 한 번 해 보게 해 주세요.</span></div>
        <button class="btn small" data-due="${d.sceneId}">🔁 유지 확인 시작</button></div>`;
    })
    .join('');
}
function bindDue(el, st, redo) {
  $$('[data-due]', el).forEach((b) => {
    b.onclick = async () => {
      redo(await api.put(`/api/students/${st.id}/phase`, { sceneId: b.dataset.due, phase: 'maintenance' }));
      toast('🔁 다음 연습은 도움 없이 하는 유지 확인이에요.', 'ok');
    };
  });
}

// ── 🧭 촉진 방식 ──
const STRAT_DESC = {
  L2M: '기다려도 못 하면 💬 말 → 🖼 그림 → 👤 시범 순서로 한 칸씩 도와요.',
  M2L: '👤 시범부터 시작해요. 정한 횟수만큼 연속 성공하면 다음 회차에서 한 칸 줄여요 (시범 → 그림 → 말 → 독립).',
  TD: '처음엔 바로 정답을 알려 주고, 성공이 쌓이면 기다리는 시간을 늘려요.',
};
function promptingPanel(P) {
  return `<div class="panel"><div class="panel-head"><h2>🧭 촉진 방식 ${help('촉진')}</h2><span id="pmSaved" class="saved-msg"></span></div>
    <p class="muted small">이 학생에게 도움을 주는 방법이에요. 고르면 바로 저장되고, 다음 연습(중재 회차)부터 적용돼요. 기초선과 유지 확인 회차에서는 도움을 주지 않아요.</p>
    <div class="profile">
      <div class="field full"><label>방법</label>
        <div class="strat-row">${Object.entries(STRATEGY_NAMES)
          .map(([k, v]) => `<div class="strat ${P.strategy === k ? 'on' : ''}"><button type="button" class="strat-pick" data-strat="${k}" aria-pressed="${P.strategy === k}"><b>${v}</b><small>${STRAT_DESC[k]}</small></button>${help(v)}</div>`)
          .join('')}</div></div>
      <div class="field ${P.strategy === 'TD' ? 'dim' : ''}"><label for="pmWait">기다리는 시간 ${help('기다리는 시간')}</label><span class="num-in"><input type="number" id="pmWait" min="3" max="30" value="${P.waitSec}"> 초</span></div>
      <div class="field ${P.strategy !== 'TD' ? 'dim' : ''}"><label for="pmTd">시간 지연 순서 ${help('시간 지연')}</label><span class="num-in"><input type="text" id="pmTd" value="${P.tdDelays.join(', ')}" size="9" inputmode="numeric"> 초</span></div>
      <div class="field ${P.strategy === 'L2M' ? 'dim' : ''}"><label>촉진 줄이기 기준 ${help('촉진 줄이기 기준')}</label>${seg('criterion', [1, 2, 3, 4, 5], P.criterion, [1, 2, 3, 4, 5].map((v) => `${v}회 연속`))}</div>
      <div class="field"><label>기초선 회차 ${help('기초선')}</label>${seg('baselineCount', [2, 3, 4, 5], P.baselineCount, [2, 3, 4, 5].map((v) => `${v}회`))}</div>
      <div class="field"><label>유지 확인 시기 ${help('유지 확인')}</label>${seg('maintWeeks', [1, 2, 3, 4], P.maintWeeks, [1, 2, 3, 4].map((v) => `${v}주 뒤`))}</div>
    </div></div>`;
}
function bindPrompting(el, st, redo) {
  const save = async (patch) => {
    const t = await api.put(`/api/students/${st.id}/prompting`, patch);
    redo(t);
    const m = $('#pmSaved', el);
    m.textContent = '✔ 저장했어요';
    setTimeout(() => (m.textContent = ''), 2000);
  };
  $$('[data-strat]', el).forEach((b) => {
    b.onclick = () => save({ strategy: b.dataset.strat });
  });
  $('#pmWait', el).onchange = (e) => save({ waitSec: Number(e.target.value) });
  $('#pmTd', el).onchange = (e) => save({ tdDelays: e.target.value.split(/[ ,→]+/).filter(Boolean).map(Number) });
  $$('.panel .profile .seg', el).forEach((g) => {
    g.onclick = (e) => {
      const b = e.target.closest('button');
      if (b) save({ [g.dataset.name]: segValue(b) });
    };
  });
}

// ── 📍 장면별 연습 단계 + 현행 수준 초안 ──
function phasePanel(T, sessions) {
  const rows = T.scenes
    .map((sc) => {
      const mine = sessions.filter((s) => s.sceneId === sc.id && s.completed);
      const cnt = (p) => mine.filter((s) => s.phase === p).length;
      return `<tr><th>${sc.emoji} ${esc(sc.name)}</th>
        <td><span class="phase-badge ph-${sc.phase}">${PHASE_INFO[sc.phase].icon} ${PHASE_INFO[sc.phase].name}</span>${sc.since ? `<div class="muted small">${dateKo(sc.since)}부터</div>` : ''}</td>
        <td class="c small">기초선 ${cnt('baseline')} · 중재 ${cnt('intervention')} · 유지 ${cnt('maintenance')}</td>
        <td>${seg('ph-' + sc.id, Object.keys(PHASE_INFO), sc.phase, Object.values(PHASE_INFO).map((p) => `${p.icon} ${p.name}`))}</td></tr>`;
    })
    .join('');
  const drafts = T.scenes.filter((sc) => sc.presentLevel);
  return `<div class="panel"><div class="panel-head"><h2>📍 장면별 연습 단계</h2><span class="muted small">${help('기초선')} 기초선 → ${help('중재')} 중재 → ${help('유지 확인')} 유지 확인</span></div>
    <p class="muted small">처음 하는 장면은 기초선(도움 없이)부터 시작하고, 기초선을 정한 횟수만큼 하면 저절로 중재로 넘어가요. 선생님이 언제든 바꿀 수 있어요.</p>
    <table class="data-table phase-table"><thead><tr><th>장면</th><th>지금 단계</th><th class="c">한 회차</th><th>바꾸기</th></tr></thead><tbody>${rows}</tbody></table>
    <h3 class="mt">📝 현행 수준 초안 ${help('현행 수준')}</h3>
    ${drafts.length
      ? drafts.map((sc) => `<div class="draft"><div class="draft-h">${sc.emoji} ${esc(sc.name)} <button class="btn secondary small" data-copy="${sc.id}">📋 복사</button></div><p>${esc(sc.presentLevel)}</p></div>`).join('')
      : '<p class="muted">기초선 기록이 생기면 여기에 초안이 나와요.</p>'}</div>`;
}
function bindPhase(el, st, T, redo) {
  $$('.phase-table .seg', el).forEach((g) => {
    g.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const sceneId = g.dataset.name.slice(3);
      redo(await api.put(`/api/students/${st.id}/phase`, { sceneId, phase: b.dataset.v }));
      toast(`✔ ${PHASE_INFO[b.dataset.v].name} 단계로 바꿨어요. 다음 연습부터 적용돼요.`, 'ok');
    };
  });
  $$('[data-copy]', el).forEach((b) => (b.onclick = () => copyText(T.scenes.find((x) => x.id === b.dataset.copy).presentLevel)));
}

// ── 📈 단계 그래프 ──
function graphItems(T, sessions, sceneId) {
  const sc = T.scenes.find((x) => x.id === sceneId);
  const items = sessions
    .filter((s) => s.sceneId === sceneId && s.completed)
    .map((s) => {
      const m = metrics(s);
      const phase = s.phase || 'intervention';
      return { kind: 'session', phase, y: m.pct, at: s.startedAt, x: dateShort(s.startedAt), tip: `${PHASE_INFO[phase].icon} ${PHASE_INFO[phase].name}${s.strategy ? ` · ${STRATEGY_NAMES[s.strategy]}` : ''}\n독립 ${m.indep}/${m.total}단계 (${m.pct}%)\n${factLine(s)}` };
    });
  for (const g of T.general.filter((x) => x.sceneId === sceneId)) {
    const ids = sc.steps.map((x) => x.id).filter((id) => g.steps[id]);
    const ind = ids.filter((id) => g.steps[id] === '독립').length;
    const y = ids.length ? Math.round((ind / ids.length) * 100) : null;
    items.push({ kind: 'general', y, at: g.date + 'T23:59:00', x: dateShort(g.date + 'T12:00:00'), tip: `◆ 실제 가게 (일반화)${g.place ? ` · ${g.place}` : ''}\n${dateKo(g.date + 'T12:00:00')} 독립 ${ind}/${ids.length}단계 (${y}%)${g.memo ? `\n${g.memo}` : ''}` });
  }
  return items.sort((a, b) => a.at.localeCompare(b.at));
}
function graphPanel(st, T, sessions) {
  const goal = T.goals.find((g) => g.sceneId === view.scene);
  const target = goal ? { value: Math.round((goal.need / goal.total) * 100), label: `목표 기준 ${goal.need}/${goal.total}단계` } : null;
  const items = graphItems(T, sessions, view.scene);
  return `<div class="panel" id="phaseGraphPanel"><div class="panel-head"><h2>📈 단계 그래프 ${help('단계 그래프')}</h2>
      <label class="small">장면 <select id="pgScene">${T.scenes.map((sc) => `<option value="${sc.id}" ${sc.id === view.scene ? 'selected' : ''}>${sc.emoji} ${esc(sc.name)}</option>`).join('')}</select></label></div>
    <p class="muted small">세로는 그 회차에서 도움 없이(독립) 해낸 단계의 비율이에요. 점에 마우스를 올리면 그 회차의 사실 기록이 보여요.</p>
    ${phaseChart({ items, phaseNames: Object.fromEntries(Object.entries(PHASE_INFO).map(([k, v]) => [k, `${v.name}`])), target })}
    <details class="table-view"><summary>표로 보기</summary><table class="data-table small"><thead><tr><th>날짜</th><th>구간</th><th class="c">독립 비율</th></tr></thead><tbody>${items
      .map((it) => `<tr><td>${esc(it.x)}</td><td>${it.kind === 'general' ? '◆ 실제 가게' : PHASE_INFO[it.phase].name}</td><td class="c">${it.y ?? '—'}%</td></tr>`)
      .join('')}</tbody></table></details></div>`;
}
function bindGraph(el, st, sessions, T) {
  $('#pgScene', el).onchange = (e) => {
    view.scene = e.target.value;
    const tmp = document.createElement('div');
    tmp.innerHTML = graphPanel(st, T, sessions);
    $('#phaseGraphPanel', el).replaceWith(tmp.firstElementChild);
    bindGraph(el, st, sessions, T);
  };
}

// ── 🎯 IEP 목표 만들기 ──
const ALLOW = { 0: '촉진 없이 (독립만)', 1: '말 촉진까지 괜찮아요', 2: '그림 촉진까지 괜찮아요' };
const draft = { sceneId: null, allow: 0, need: null, times: 3 };
function sentenceOf(T, g) {
  const sc = T.scenes.find((x) => x.id === g.sceneId);
  const total = sc.steps.length;
  return `${sc.name} 가상 장면에서(조건), ${meta.goalCond[g.allow]}(조건) ${meta.goalAct[sc.id] || ''} ${total}단계 중 ${g.need}단계 이상을(기준) ${g.allow === 0 ? '독립적으로 ' : ''}수행한다(행동). ${g.times}회 연속 달성(기준).`.replace(/\s+/g, ' ');
}
function goalPanel(T) {
  draft.sceneId ||= view.scene;
  const sc = T.scenes.find((x) => x.id === draft.sceneId);
  draft.need = Math.min(sc.steps.length, draft.need || sc.steps.length - 1);
  const list = T.goals
    .map((g) => {
      const s = T.scenes.find((x) => x.id === g.sceneId);
      const marks = g.marks.slice(-10).map((m) => `<span class="mk ${m.met ? 'ok' : ''}" title="${dateKo(m.at)} ${m.ok}/${g.total}단계">${m.met ? '✓' : '·'}</span>`).join('');
      const state = g.achieved ? `<span class="goal-ok">✅ 달성 (${dateKo(g.achievedAt)})</span>` : `<span class="goal-run">진행 중 · 지금 ${g.run}회 연속, ${g.left}회 더</span>`;
      return `<div class="goal-card"><div class="goal-h">${s.emoji} ${esc(s.name)} ${state}<button class="btn-x" data-goal-del="${g.id}" aria-label="목표 지우기">✕</button></div>
        <p>${esc(g.sentence)}</p><div class="marks" aria-label="최근 회차 달성 여부">최근 회차 ${marks || '<span class="muted">기록 없음</span>'}</div></div>`;
    })
    .join('');
  return `<div class="panel" id="goalPanel"><h2>🎯 IEP 목표 만들기 ${help('IEP 목표')}</h2>
    <p class="muted small">조건 + 행동 + 기준을 고르면 문장이 만들어져요. 달성 여부는 연습 기록으로 자동 계산해요.</p>
    <div class="goal-form">
      <div class="field"><label>① 어디서 (조건)</label><select id="gScene">${T.scenes.map((x) => `<option value="${x.id}" ${x.id === draft.sceneId ? 'selected' : ''}>${x.emoji} ${esc(x.name)} 가상 장면</option>`).join('')}</select></div>
      <div class="field"><label>② 어떤 도움까지 (조건) ${help('촉진')}</label>${seg('gAllow', [0, 1, 2], draft.allow, Object.values(ALLOW))}</div>
      <div class="field"><label for="gNeed">③ 몇 단계 이상 (기준)</label><span class="num-in">${sc.steps.length}단계 중 <input type="number" id="gNeed" min="1" max="${sc.steps.length}" value="${draft.need}"> 단계 이상</span></div>
      <div class="field"><label>④ 몇 회 연속 (기준)</label>${seg('gTimes', [1, 2, 3, 4, 5], draft.times, [1, 2, 3, 4, 5].map((v) => `${v}회`))}</div>
      <div class="goal-preview" id="gPreview" aria-live="polite">${esc(sentenceOf(T, draft))}</div>
      <p class="muted small">괄호 속 (조건)·(행동)·(기준)은 구조를 보여 주는 표시예요. 저장할 때는 빠져요.</p>
      <label class="chk"><input type="checkbox" id="gMain" checked> 프로필의 'IEP 목표' 칸에도 넣기</label>
      <button class="btn" id="gAdd">＋ 목표 추가</button>
    </div>
    <h3 class="mt">정한 목표</h3>${list || '<p class="muted">아직 정한 목표가 없어요.</p>'}</div>`;
}
function bindGoal(el, st, T, redo) {
  const p = $('#goalPanel', el);
  const repaint = () => ($('#gPreview', p).textContent = sentenceOf(T, draft));
  $('#gScene', p).onchange = (e) => {
    draft.sceneId = e.target.value;
    draft.need = null;
    redo(T);
  };
  $$('.seg', p).forEach((g) => {
    g.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      draft[g.dataset.name === 'gAllow' ? 'allow' : 'times'] = segValue(b);
      g.querySelectorAll('button').forEach((k) => {
        k.classList.toggle('on', k === b);
        k.setAttribute('aria-pressed', k === b);
      });
      repaint();
    };
  });
  $('#gNeed', p).oninput = (e) => {
    draft.need = Math.max(1, Math.min(Number(e.target.max), Number(e.target.value) || 1));
    repaint();
  };
  $('#gAdd', p).onclick = async () => {
    redo(await api.post(`/api/students/${st.id}/goals`, { ...draft, main: $('#gMain', p).checked }));
    toast('🎯 목표를 추가했어요. 달성 여부는 기록으로 자동 계산해요.', 'ok');
  };
  $$('[data-goal-del]', p).forEach((b) => {
    b.onclick = async () => {
      if (!confirm('이 목표를 지울까요?')) return;
      redo(await api.del(`/api/students/${st.id}/goals/${b.dataset.goalDel}`));
    };
  });
}

// ── 🏬 실제 가게 기록 (일반화) ──
const genDraft = {};
function generalPanel(T, sessions) {
  const sc = T.scenes.find((x) => x.id === view.genScene);
  const virt = sessions.filter((s) => s.sceneId === sc.id && s.completed).slice(-3);
  const real = T.general.filter((g) => g.sceneId === sc.id).sort((a, b) => a.date.localeCompare(b.date));
  const head = `<tr><th>단계</th>${virt.map((s) => `<th class="c">가상<br><small>${dateShort(s.startedAt)} ${PHASE_INFO[s.phase || 'intervention'].name}</small></th>`).join('')}${real.map((g) => `<th class="c real">◆ 실제<br><small>${dateShort(g.date + 'T12:00:00')}${g.place ? ' ' + esc(g.place) : ''}</small> <button class="btn-x" data-gen-del="${g.id}" aria-label="실제 기록 지우기">✕</button></th>`).join('')}</tr>`;
  const body = sc.steps
    .map((step, i) => {
      const v = virt.map((s) => `<td class="c">${badge(resultOf(s.steps.find((k) => k.stepId === step.id))) || '<span class="muted">—</span>'}</td>`).join('');
      const r = real.map((g) => `<td class="c real">${g.steps[step.id] ? badge(g.steps[step.id]) : '<span class="muted">—</span>'}</td>`).join('');
      return `<tr><th>${i + 1}. ${esc(step.name)}</th>${v}${r}</tr>`;
    })
    .join('');
  const pick = (step) =>
    `<div class="gen-pick" data-step="${step.id}" role="group" aria-label="${esc(step.name)} 결과">${RESULTS.map((r) => `<button type="button" class="${genDraft[step.id] === r ? 'on' : ''}" data-r="${r}" aria-pressed="${genDraft[step.id] === r}" title="${r}">${RESULT_INFO[r].icon} ${RESULT_INFO[r].short}</button>`).join('')}</div>`;
  return `<div class="panel" id="genPanel"><div class="panel-head"><h2>🏬 실제 가게 기록 ${help('일반화')}</h2>
      <label class="small">장면 <select id="genScene">${T.scenes.map((x) => `<option value="${x.id}" ${x.id === sc.id ? 'selected' : ''}>${x.emoji} ${esc(x.name)}</option>`).join('')}</select></label></div>
    <p class="muted small">가상 장면 최근 3회와 실제 가게에서 본 결과를 나란히 비교해요.</p>
    <div class="table-scroll"><table class="data-table gen-compare"><thead>${head}</thead><tbody>${body}</tbody></table></div>
    <details class="gen-add" ${real.length ? '' : 'open'}><summary>＋ 실제 가게 결과 입력하기</summary>
      <div class="gen-form">
        <div class="row2"><label>날짜 <input type="date" id="genDate" value="${new Date().toISOString().slice(0, 10)}"></label><label>장소 <input type="text" id="genPlace" placeholder="예: 학교 앞 편의점" maxlength="40"></label></div>
        ${sc.steps.map((step, i) => `<div class="gen-row"><span>${i + 1}. ${esc(step.name)}</span>${pick(step)}</div>`).join('')}
        <label class="memo">메모 <input type="text" id="genMemo" maxlength="200" placeholder="사실만 짧게 (예: 계산대 앞에서 5초 기다린 뒤 말함)"></label>
        <button class="btn" id="genSave">💾 저장</button>
      </div></details></div>`;
}
function bindGeneral(el, st, T, sessions, redo) {
  const p = $('#genPanel', el);
  $('#genScene', p).onchange = (e) => {
    view.genScene = e.target.value;
    for (const k of Object.keys(genDraft)) delete genDraft[k];
    redo(T);
  };
  $$('.gen-pick', p).forEach((g) => {
    g.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      genDraft[g.dataset.step] = b.dataset.r;
      g.querySelectorAll('button').forEach((k) => {
        k.classList.toggle('on', k === b);
        k.setAttribute('aria-pressed', k === b);
      });
    };
  });
  $('#genSave', p).onclick = async () => {
    try {
      const t = await api.post(`/api/students/${st.id}/general`, { sceneId: view.genScene, date: $('#genDate', p).value, place: $('#genPlace', p).value, memo: $('#genMemo', p).value, steps: { ...genDraft } });
      for (const k of Object.keys(genDraft)) delete genDraft[k];
      redo(t);
      toast('🏬 실제 가게 기록을 저장했어요.', 'ok');
    } catch (err) {
      toast(err.message, 'err');
    }
  };
  $$('[data-gen-del]', p).forEach((b) => {
    b.onclick = async () => {
      if (!confirm('이 실제 가게 기록을 지울까요?')) return;
      redo(await api.del(`/api/students/${st.id}/general/${b.dataset.genDel}`));
    };
  });
}
