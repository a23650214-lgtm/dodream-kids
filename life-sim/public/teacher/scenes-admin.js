// 🎬 장면 관리: 장면별 미션(단계) · 돌발 상황 · 직원 인물을 보고 켜고 끄기, 돌발 상황 직접 추가
import { $, $$, api, esc, toast } from './common.js';
import { rulesPanel } from './town-admin.js';

let root = null;
let data = [];
let cur = 'store';

export async function render(el) {
  root = el;
  data = await api.get('/api/scene-admin');
  if (!data.find((s) => s.id === cur)) cur = data[0]?.id;
  paint();
}

const sw = (on, attrs, lock = false) =>
  `<button type="button" class="switch ${on ? 'on' : ''} ${lock ? 'lock' : ''}" ${attrs} aria-pressed="${on}" ${lock ? 'disabled' : ''}><span class="knob">${lock ? '🔒' : on ? '✓' : '✕'}</span>${lock ? '꼭 필요' : on ? '켜짐' : '꺼짐'}</button>`;
const TYPE = { reach: '🚶 이동', tap: '👆 누르기', speak: '🗣 말하기', action: '💵 버튼', wait: '⏳ 기다리기' };

function paint() {
  const sc = data.find((s) => s.id === cur);
  root.innerHTML = `
    <header class="page-head"><div><h1>🎬 장면 관리</h1><div class="sub">바꾼 설정은 학생이 다음에 장면을 시작할 때부터 적용돼요.</div></div></header>
    <div id="rulesPanel" style="margin-bottom:18px"></div>
    <div class="scene-tabs" role="tablist">${data.map((s) => `<button role="tab" aria-selected="${s.id === cur}" class="${s.id === cur ? 'on' : ''}" data-sc="${s.id}">${s.emoji} ${esc(s.name)}</button>`).join('')}</div>
    <div class="grid2">
      <div class="panel"><h2>🎯 미션 (단계) <small class="muted">${sc.steps.filter((x) => x.on).length}/${sc.steps.length} 켜짐</small></h2>
        <p class="muted small">말하기 단계는 끌 수 있어요. 이동·누르기 단계와 첫 단계·마지막 인사는 장면 진행에 꼭 필요해서 🔒 잠겨 있어요.</p>
        ${sc.steps
          .map((st, i) => `<div class="toggle-row ${st.on ? '' : 'off'}"><div><div class="t-name">${i + 1}. ${esc(st.name)} <span class="muted small">${TYPE[st.type] || ''}</span></div><div class="t-sub">${esc(st.task)}${st.line ? `<br>직원: "${esc(st.line)}"` : ''}</div></div>${sw(st.on, `data-kind="step" data-id="${st.id}"`, !st.canToggle)}</div>`)
          .join('')}
      </div>
      <div class="panel"><h2>🧑‍💼 직원 인물</h2>
        <p class="muted small">끈 직원은 학생 화면에 나오지 않아요. 한 명 이상은 켜 두어야 해요. 직원 이미지는 Google Flow로 만든 가상 인물이에요. 실제 인물이 아니에요.</p>
        ${sc.people.length
          ? sc.people
              .map((p) => `<div class="toggle-row ${p.on ? '' : 'off'}"><div class="person">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : '<span style="font-size:40px">🧑‍💼</span>'}<div><div class="t-name">${esc(p.name)}</div><div class="t-sub">${p.when?.levels ? `연습 ${p.when.levels.join('·')}단계에서 가끔 나와요` : '기본 직원'}</div></div></div>${sw(p.on, `data-kind="person" data-id="${esc(p.key)}"`)}</div>`)
              .join('')
          : '<p class="muted">이 장면은 아직 사진 직원이 없어요 (3D 인물).</p>'}
      </div>
    </div>
    <div class="panel" style="margin-top:18px"><h2>⚡ 돌발 상황 <small class="muted">${sc.events.filter((x) => x.on).length}/${sc.events.length} 켜짐</small></h2>
      <p class="muted small">연습 3~4단계에서 켜진 것 중 하나가 무작위로 나와요. 기록에는 "상황 → 바람직한 행동 ✓"처럼 남아요.</p>
      ${sc.events.length
        ? sc.events
            .map((e) => `<div class="toggle-row ${e.on ? '' : 'off'}"><div><div class="t-name">${esc(e.name)} → ${esc(e.goodAction)} ${e.custom ? '<span class="tag good">✍️ 선생님이 추가</span>' : ''}</div><div class="t-sub">직원: "${esc(e.line)}" · 넣는 곳: ${esc(e.where)}${e.examples ? ` · 맞는 대답 낱말: ${esc(e.examples)}` : ''}</div></div>
              <div class="head-actions">${e.custom ? `<button class="btn secondary small" data-del="${e.id}">🗑 지우기</button>` : ''}${sw(e.on, `data-kind="event" data-id="${e.id}"`)}</div></div>`)
            .join('')
        : '<p class="muted">아직 돌발 상황이 없어요.</p>'}
    </div>
    <div class="panel"><h2>✍️ 돌발 상황 직접 추가</h2>
      <p class="muted small">직원이 할 말과 바람직한 행동을 적으면 새 돌발 상황이 돼요. AI가 있을 때는 '바람직한 행동'을 기준으로 판단하고, AI가 없을 때는 '맞는 대답 낱말'로 판단해요.</p>
      <form id="addEv" class="form-grid">
        <div class="field"><label for="evName">이름</label><input type="text" id="evName" maxlength="30" placeholder="예: 카드만 돼요" required></div>
        <div class="field"><label for="evAfter">넣을 곳 (이 말하기 단계 뒤)</label><select id="evAfter">${sc.speakSteps.map((s) => `<option value="${s.id}">${esc(s.name)} 뒤</option>`).join('')}</select></div>
        <div class="field full"><label for="evLine">직원 첫마디</label><input type="text" id="evLine" maxlength="120" placeholder="예: 죄송해요. 지금은 카드로만 계산할 수 있어요." required></div>
        <div class="field"><label for="evGood">바람직한 행동</label><input type="text" id="evGood" maxlength="60" placeholder="예: 다른 방법을 물어봄" required></div>
        <div class="field"><label for="evEx">맞는 대답 낱말 <span class="muted">(쉼표로, 첫 낱말은 따라 말하기 예시)</span></label><input type="text" id="evEx" maxlength="120" placeholder="예: 카드로 할게요, 카드, 다른, 어떻게"></div>
        <div class="field full"><button class="btn" type="submit">＋ 돌발 상황 추가</button></div>
      </form>
    </div>`;
  rulesPanel($('#rulesPanel', root));
  $$('[data-sc]', root).forEach((b) => (b.onclick = () => ((cur = b.dataset.sc), paint())));
  $$('.switch:not(.lock)', root).forEach((b) => {
    b.onclick = async () => {
      try {
        const fresh = await api.put(`/api/scene-admin/${cur}`, { kind: b.dataset.kind, id: b.dataset.id, on: b.getAttribute('aria-pressed') !== 'true' });
        data = data.map((s) => (s.id === cur ? fresh : s));
        paint();
        toast('✔ 저장했어요. 다음 연습부터 적용돼요.', 'ok');
      } catch (e) {
        toast(e.message, 'warn');
      }
    };
  });
  $$('[data-del]', root).forEach((b) => {
    b.onclick = async () => {
      if (!confirm('이 돌발 상황을 지울까요?')) return;
      const fresh = await api.del(`/api/scene-admin/${cur}/events/${b.dataset.del}`);
      data = data.map((s) => (s.id === cur ? fresh : s));
      paint();
    };
  });
  $('#addEv', root).onsubmit = async (e) => {
    e.preventDefault();
    try {
      const fresh = await api.post(`/api/scene-admin/${cur}/events`, { name: $('#evName', root).value, line: $('#evLine', root).value, goodAction: $('#evGood', root).value, after: $('#evAfter', root).value, examples: $('#evEx', root).value });
      data = data.map((s) => (s.id === cur ? fresh : s));
      paint();
      toast('✔ 돌발 상황을 추가했어요', 'ok');
    } catch (err) {
      toast(err.message, 'warn');
    }
  };
}
