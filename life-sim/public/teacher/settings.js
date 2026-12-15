// 교사 화면: 학생 설정 탭 (연습 단계 · 감각)
// 여기서 바꾼 설정은 학생별로 저장되고, 학생이 다음에 장면을 시작할 때 적용돼요.
import { Ambience, SOUND_LEVEL_INFO } from '/student/ambience.js';
import { soundRecommendation, LEVEL_SHORT } from './sensory.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const get = (u) => fetch(u).then((r) => r.json());
const put = (u, body) => fetch(u, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());

const state = { student: null, sub: 'sensory', previewScene: 'store' };
const preview = new Ambience();
let previewTimer = null;
let scenes = [];

export async function loadSettings(sceneList) {
  scenes = sceneList;
  const students = await get('/api/students');
  state.student ??= students[0]?.id;
  const st = students.find((s) => s.id === state.student);
  const sessions = await get(`/api/sessions?studentId=${st.id}`);
  $('#sStudent').innerHTML = students
    .map((s) => `<button class="pill ${s.id === st.id ? 'on' : ''}" data-s="${s.id}">${s.avatar} ${esc(s.name)}${s.demo ? ' <small>예시</small>' : ''}</button>`)
    .join('');
  $('#sStudent').onclick = (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    state.student = b.dataset.s;
    loadSettings(scenes);
  };
  document.querySelectorAll('.subtab').forEach((b) => {
    b.classList.toggle('on', b.dataset.sub === state.sub);
    b.onclick = () => {
      state.sub = b.dataset.sub;
      loadSettings(scenes);
    };
  });
  const box = $('#settingsBody');
  if (state.sub === 'practice') renderPractice(box, st);
  else renderSensory(box, st, sessions);
}

const LEVELS = {
  1: ['1단계 · 천천히', '직원이 아주 천천히, 문장을 끝까지 말해요. 깜짝 상황 없음.'],
  2: ['2단계 · 또박또박', '직원이 천천히, 문장을 끝까지 말해요. 깜짝 상황 없음.'],
  3: ['3단계 · 실제처럼', '직원이 보통 빠르기로 짧게 줄여 말해요 ("봉투요?"). 깜짝 상황이 하나 나와요.'],
  4: ['4단계 · 바쁜 가게', '직원이 빠르고 아주 짧게 말해요. 깜짝 상황이 하나 나와요.'],
};

async function renderPractice(box, st) {
  const x = st.settings.practice;
  const evLists = await Promise.all(scenes.map((s) => get(`/api/scenes/${s.id}/events`).catch(() => [])));
  box.innerHTML = `
    <div class="grid2">
      <div class="panel form">
        <h3>🎯 연습 단계</h3>
        <div class="field"><label>직원 말투와 빠르기</label>${seg('level', [1, 2, 3, 4], x.level, ['1 천천히', '2 또박또박', '3 실제처럼', '4 바쁜 가게'])}</div>
        <p class="muted" id="levelDesc" style="margin:-4px 0 14px">${esc(LEVELS[x.level][1])}</p>
        <div class="field"><label>깜짝 상황 <span class="muted">(3~4단계에서 한 번에 하나, 무작위)</span></label>${seg('events', [true, false], x.events, ['나오게', '안 나오게'])}</div>
        <div class="tip-box">🙋 학생이 <b>"다시 말해 주세요"</b>, <b>"잘 모르겠어요"</b>라고 하면 직원이 친절하게 천천히 다시 말해요. 이건 스스로 도움을 구한 <b>좋은 행동</b>으로 기록돼요.</div>
        <div id="savedMsg" class="saved-msg"></div>
      </div>
      <div class="panel">
        <h3>⚡ 장면별 깜짝 상황</h3>
        <p class="muted" style="margin-top:0;font-size:14px">각 장면 설정 파일(public/scenes/*.json)의 events 목록이에요. 기록에는 "상황 → 바람직한 행동 ✓"처럼 남아요.</p>
        ${scenes
          .map((s, i) => `<div class="ev-scene"><b>${s.emoji} ${esc(s.name)}</b>${
            evLists[i].length
              ? `<ul>${evLists[i].map((e) => `<li><b>${esc(e.name)}</b> → ${esc(e.goodAction)}<br><span class="muted">"${esc(e.line)}"</span></li>`).join('')}</ul>`
              : '<div class="muted">아직 없어요</div>'
          }</div>`)
          .join('')}
      </div>
    </div>`;
  box.querySelectorAll('.form .seg').forEach((g) => {
    g.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const name = g.dataset.name;
      let v = b.dataset.v;
      if (v === 'true' || v === 'false') v = v === 'true';
      else v = Number(v);
      g.querySelectorAll('button').forEach((k) => k.classList.toggle('on', k === b));
      await put(`/api/students/${st.id}/settings`, { practice: { [name]: v } });
      if (name === 'level') $('#levelDesc').textContent = LEVELS[v][1];
      const m = $('#savedMsg');
      m.textContent = '✔ 저장했어요. 학생이 다음에 장면을 시작할 때 적용돼요.';
      clearTimeout(m._t);
      m._t = setTimeout(() => (m.textContent = ''), 2500);
    };
  });
}

function seg(name, options, value, labels = options) {
  return `<div class="seg" data-name="${name}">${options
    .map((o, i) => `<button class="${String(o) === String(value) ? 'on' : ''}" data-v="${o}">${labels[i]}</button>`)
    .join('')}</div>`;
}

function renderSensory(box, st, sessions) {
  const x = st.settings.sensory;
  const rec = soundRecommendation(st, sessions);
  const recHtml = rec
    ? `<div class="rec-card">
        <div class="rec-title">⬆️ 다음 소리 단계 추천: ${rec.from}단계 → <b>${rec.to}단계</b></div>
        <div class="rec-why">같은 소리 단계에서 2회 연속으로 혼자 80% 이상, 쉬기 없이 해냈어요.<br>${esc(rec.reason).replace(/\n/g, '<br>')}</div>
        ${rec.beyondGoal ? `<div class="rec-why">※ 목표 소리 단계(${x.goalSound}단계)보다 높아요.</div>` : ''}
        <div class="rec-actions"><button class="btn" id="recApply">적용하기</button><span class="muted">선생님이 누르기 전에는 바뀌지 않아요.</span></div>
      </div>`
    : `<div class="rec-card none">지금은 소리 단계 추천이 없어요. <span class="muted">(같은 소리 단계에서 최근 2회 연속 혼자 80% 이상 + 쉬기 없음일 때 추천해요)</span></div>`;

  box.innerHTML = `
    ${recHtml}
    <div class="grid2">
      <div class="panel form">
        <h3>🎧 소리</h3>
        <div class="field"><label>지금 연습하는 배경 소리 단계</label>${seg('soundLevel', [0, 1, 2, 3], x.soundLevel, ['0 없음', '1 조용함', '2 보통', '3 시끄러움'])}</div>
        <div class="field"><label>목표 소리 단계</label>${seg('goalSound', [0, 1, 2, 3], x.goalSound, ['0', '1', '2', '3'])}</div>
        <div class="field"><label>이어폰 음량 <span class="muted">(학생 화면에서 학생이 정해요)</span></label><div class="readonly">${Math.round(x.earVolume * 100)}%</div></div>
        <h3 style="margin-top:18px">🖥 화면</h3>
        <div class="field"><label>밝기</label>${seg('brightness', ['기본', '어둡게'], x.brightness)}</div>
        <div class="field"><label>움직임 줄이기 <span class="muted">(걸을 때 확대·흔들림 없이 바로 바뀌어요)</span></label>${seg('reduceMotion', [false, true], x.reduceMotion, ['끄기', '켜기'])}</div>
        <div class="field"><label>화면 단순하게 <span class="muted">(목표만 또렷하게, 나머지는 흐리게)</span></label>${seg('simplify', [false, true], x.simplify, ['끄기', '켜기'])}</div>
        <div class="field"><label>자막(글자) 크기</label>${seg('caption', ['보통', '크게', '아주 크게'], x.caption)}</div>
        <div id="savedMsg" class="saved-msg"></div>
      </div>
      <div class="panel">
        <h3>🔊 소리 단계 미리 듣기</h3>
        <p class="muted" style="margin-top:0;font-size:14px">모든 소리는 컴퓨터로 직접 만든 소리예요(녹음 아님). 직원이 말하는 동안 줄어드는 것도 들어 볼 수 있어요.</p>
        <div class="field"><label>장면</label><div class="seg" id="pvScene">${scenes
          .map((s) => `<button class="${s.id === state.previewScene ? 'on' : ''}" data-v="${s.id}">${s.emoji} ${esc(s.name)}</button>`)
          .join('')}</div></div>
        <div class="pv-list">${SOUND_LEVEL_INFO.map(
          (info, lv) => `<div class="pv-row"><button class="btn pv-btn" data-lv="${lv}">▶ ${lv}단계 미리 듣기</button><div><b>${info.name}</b><br><span class="muted">${info.desc}</span></div></div>`,
        ).join('')}</div>
        <div class="pv-ctl"><button class="btn secondary" id="pvDuck">🗣 직원이 말할 때 (줄이기)</button><button class="btn secondary" id="pvStop">■ 멈추기</button>
          <label class="pv-vol">음량 <input type="range" id="pvVol" min="0" max="100" value="70"></label></div>
        <div id="pvNow" class="pv-now"></div>
      </div>
    </div>`;

  // 설정 바꾸기 → 바로 저장
  box.querySelectorAll('.form .seg').forEach((g) => {
    g.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const name = g.dataset.name;
      let v = b.dataset.v;
      if (v === 'true' || v === 'false') v = v === 'true';
      else if (/^\d$/.test(v)) v = Number(v);
      g.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      await put(`/api/students/${st.id}/settings`, { sensory: { [name]: v } });
      const m = $('#savedMsg');
      m.textContent = '✔ 저장했어요. 학생이 다음에 장면을 시작할 때 적용돼요.';
      clearTimeout(m._t);
      m._t = setTimeout(() => (m.textContent = ''), 2500);
      if (name === 'soundLevel') loadSettings(scenes);
    };
  });
  $('#recApply')?.addEventListener('click', async () => {
    if (!confirm(`${st.name} 학생의 배경 소리를 ${rec.from}단계에서 ${rec.to}단계로 올릴까요?`)) return;
    await put(`/api/students/${st.id}/settings`, { sensory: { soundLevel: rec.to } });
    loadSettings(scenes);
  });

  // 미리 듣기
  $('#pvScene').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.previewScene = b.dataset.v;
    $('#pvScene').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    if (preview.running) play(preview.level);
  };
  const play = (lv) => {
    preview.setVolume(Number($('#pvVol').value) / 100);
    preview.start(state.previewScene, lv);
    const sc = scenes.find((s) => s.id === state.previewScene);
    $('#pvNow').textContent = lv === 0 ? '0단계는 배경 소리가 없어요. (조용해요)' : `▶ ${sc.emoji} ${sc.name} · ${LEVEL_SHORT[lv]} 듣는 중… (30초 뒤 자동으로 멈춰요)`;
    box.querySelectorAll('.pv-btn').forEach((b) => b.classList.toggle('playing', Number(b.dataset.lv) === lv));
    clearTimeout(previewTimer);
    previewTimer = setTimeout(stopPreview, 30000);
  };
  box.querySelectorAll('.pv-btn').forEach((b) => (b.onclick = () => play(Number(b.dataset.lv))));
  $('#pvStop').onclick = stopPreview;
  $('#pvVol').oninput = (e) => preview.setVolume(Number(e.target.value) / 100);
  $('#pvDuck').onclick = () => {
    if (!preview.running) return;
    preview.setDuck('npc', true);
    $('#pvNow').textContent = '🗣 직원이 말하는 동안처럼 배경 소리를 줄였어요 (3초)';
    setTimeout(() => preview.setDuck('npc', false), 3000);
  };
}

export function stopPreview() {
  clearTimeout(previewTimer);
  preview.stop();
  const n = document.querySelector('#pvNow');
  if (n) n.textContent = '';
  document.querySelectorAll('.pv-btn').forEach((b) => b.classList.remove('playing'));
}
window.__preview = preview; // 점검용
