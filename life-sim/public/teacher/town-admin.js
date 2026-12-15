// 학생 첫 화면 관리: 그림 비밀번호 켜기/끄기 · 학생별 비밀번호 · 동네 지도 여는 조건 · 장소 바로 열어 주기 · 도장
import { $, $$, api, esc, toast } from './common.js';

const sw = (on, attrs) =>
  `<button type="button" class="switch ${on ? 'on' : ''}" ${attrs} aria-pressed="${on}"><span class="knob">${on ? '✓' : '✕'}</span>${on ? '켜짐' : '꺼짐'}</button>`;

// ── 설정: 그림 비밀번호 켜기/끄기 ─────────────────────
export async function passwordSwitchPanel(host) {
  const t = await api.get('/api/town');
  host.innerHTML = `<div class="panel"><div class="panel-head"><h2>🔐 그림 비밀번호</h2>${sw(t.picturePassword, 'id="pwSwitch"')}</div>
    <p class="muted small">켜면 학생이 자기 이름 카드를 누른 뒤 동물 그림 3개를 순서대로 눌러야 들어가요. 틀려도 "다시 해 볼까요?"라고만 말하고, 몇 번 틀렸는지 세지 않아요.<br>
    학생마다 비밀번호는 <b>학생 → 학생 페이지</b>에서 정해요. 비밀번호를 정하지 않은 학생은 바로 들어가요.</p></div>`;
  $('#pwSwitch', host).onclick = async () => {
    const r = await api.put('/api/town', { picturePassword: !t.picturePassword });
    toast(r.picturePassword ? '✔ 그림 비밀번호를 켰어요' : '✔ 그림 비밀번호를 껐어요', 'ok');
    passwordSwitchPanel(host);
  };
}

// ── 장면 관리: 동네 지도 여는 조건 ────────────────────
export async function rulesPanel(host) {
  const t = await api.get('/api/town');
  const nameOf = (id) => t.places.find((p) => p.id === id)?.name || id;
  host.innerHTML = `<div class="panel"><h2>🗺 동네 지도: 장소가 열리는 조건</h2>
    <p class="muted small">학생 동네 지도에서 잠긴 장소는 🔒로 보이고, 누르면 열리는 조건을 소리로 읽어 줘요. 오늘 미션으로 정한 장소는 조건과 상관없이 열려요. 학생 한 명에게만 바로 열어 주려면 학생 페이지에서 해요.</p>
    ${t.places
      .map((p) => {
        const r = t.rules[p.id];
        return `<div class="toggle-row rule-row" data-place="${p.id}"><div class="t-name">${esc(p.name)}</div>
          <div class="rule-ctl">
            <select data-f="type" aria-label="${esc(p.name)} 여는 방법">
              <option value="open" ${r.type === 'open' ? 'selected' : ''}>처음부터 열림</option>
              <option value="after" ${r.type === 'after' ? 'selected' : ''}>다른 장소를 해내면 열림</option>
              <option value="teacher" ${r.type === 'teacher' ? 'selected' : ''}>선생님이 열어 줄 때</option>
            </select>
            <span class="after-ctl ${r.type === 'after' ? '' : 'hidden'}">
              <select data-f="scene" aria-label="먼저 해낼 장소">${t.places.filter((x) => x.id !== p.id).map((x) => `<option value="${x.id}" ${r.scene === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
              을(를) <input data-f="count" type="number" min="1" max="10" value="${r.count || 3}" aria-label="몇 번" style="width:70px"> 번
            </span>
            <span class="muted small rule-say">${esc(ruleSay(r, nameOf))}</span>
          </div></div>`;
      })
      .join('')}</div>`;
  $$('.rule-row', host).forEach((row) => {
    const save = async () => {
      const type = $('[data-f=type]', row).value;
      const rule = { type, scene: $('[data-f=scene]', row).value, count: Number($('[data-f=count]', row).value) };
      await api.put('/api/town', { rules: { [row.dataset.place]: rule } });
      toast('✔ 여는 조건을 저장했어요', 'ok');
      rulesPanel(host);
    };
    $$('select, input', row).forEach((x) => (x.onchange = save));
  });
}
function ruleSay(r, nameOf) {
  if (r.type === 'open') return '학생에게: 처음부터 갈 수 있어요';
  if (r.type === 'teacher') return '학생에게: "선생님이 열어 주면 갈 수 있어요."';
  return `학생에게: "${nameOf(r.scene)}을(를) ${r.count}번 해내면 열려요."`;
}

// ── 학생 페이지: 지도 · 비밀번호 · 도장 ────────────────
export async function studentTownPanel(host, st) {
  const [town, pw, login, stamps] = await Promise.all([
    api.get(`/api/students/${st.id}/town`),
    api.get(`/api/students/${st.id}/password`),
    api.get('/api/login-info'),
    api.get(`/api/students/${st.id}/stamps`),
  ]);
  const animal = (id) => login.animals.find((a) => a.id === id);
  const places = Object.values(town.places);
  const counts = places.map((p) => `${esc(p.name)} ${stamps.boards[p.id]?.length || 0}개`).join(' · ');
  host.innerHTML = `<div class="grid2">
    <div class="panel"><h2>🗺 동네 지도</h2>
      <p class="muted small">"바로 열어 주기"를 켜면 조건을 채우지 않아도 이 학생에게 그 장소가 열려요.</p>
      ${places
        .map(
          (p) => `<div class="toggle-row"><div><div class="t-name">${p.open ? '🔓' : '🔒'} ${esc(p.name)}</div>
            <div class="t-sub">${esc(p.open ? p.why : p.need)}${p.progress && !p.open ? ` (${p.progress.done}/${p.progress.need})` : ''}</div></div>
            <div class="unlock-ctl"><span class="muted small">바로 열어 주기</span>${sw(p.teacherOpen, `data-unlock="${p.id}"`)}</div></div>`,
        )
        .join('')}
    </div>
    <div class="panel"><h2>🔐 그림 비밀번호 ${login.picturePassword ? '' : '<small class="muted">(지금은 꺼져 있어요 · 설정에서 켜요)</small>'}</h2>
      <div class="pw-now">${pw.pics ? pw.pics.map((id, i) => `<span class="pw-chip"><b>${i + 1}</b>${animal(id)?.emoji || ''} ${esc(animal(id)?.name || id)}</span>`).join('') : '<span class="muted">정하지 않았어요 (바로 들어가요)</span>'}</div>
      <p class="muted small">새 비밀번호: 동물 3개를 순서대로 누르면 저장돼요.</p>
      <div class="pw-pick">${login.animals.map((a) => `<button type="button" class="pw-a" data-a="${a.id}">${a.emoji}<small>${esc(a.name)}</small></button>`).join('')}</div>
      <div class="copy-row"><span id="pwNew" class="pw-now"></span>${pw.pics ? '<button class="btn secondary small" id="pwDel">비밀번호 지우기</button>' : ''}</div>
      <h2 style="margin-top:16px">🏅 도장 <small class="muted">기록으로 계산</small></h2>
      <p class="small">${counts} · 노력 도장 ${stamps.effort.length}개</p>
      <p class="muted small">노력 도장: 다시 말해 달라고 했어요 · 쉬기를 스스로 눌렀어요 · 처음으로 혼자 해냈어요 · 소리를 스스로 줄였어요</p>
    </div></div>`;
  $$('[data-unlock]', host).forEach((b) => {
    b.onclick = async () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      await api.put(`/api/students/${st.id}/unlock`, { place: b.dataset.unlock, on });
      toast(on ? '✔ 바로 열어 줬어요. 학생 지도에 곧 보여요.' : '✔ 바로 열기를 껐어요', 'ok');
      studentTownPanel(host, st);
    };
  });
  let picks = [];
  $$('.pw-a', host).forEach((b) => {
    b.onclick = async () => {
      picks.push(b.dataset.a);
      $('#pwNew', host).innerHTML = picks.map((id, i) => `<span class="pw-chip"><b>${i + 1}</b>${animal(id).emoji}</span>`).join('');
      if (picks.length < 3) return;
      await api.put(`/api/students/${st.id}/password`, { pics: picks });
      toast('✔ 그림 비밀번호를 저장했어요', 'ok');
      studentTownPanel(host, st);
    };
  });
  const del = $('#pwDel', host);
  if (del)
    del.onclick = async () => {
      if (!confirm('그림 비밀번호를 지울까요? 지우면 이 학생은 바로 들어가요.')) return;
      await api.put(`/api/students/${st.id}/password`, { pics: null });
      studentTownPanel(host, st);
    };
}
