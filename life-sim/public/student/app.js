// 학생 화면: 학생 고르기 → 장면 고르기 → 3D 장면 연습
import * as kit from './kit.js';
import { World } from './world.js';
import { PanoWorld } from './pano.js';
import { makePanoModule } from './pano-module.js';
import { Voice } from './voice.js';
import { Game } from './game.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

const api = {
  async get(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
};

const voice = new Voice();
let world = null; // 지금 보이는 세계 (3D 또는 360도 사진)
let world3d = null;
let panoWorld = null;
let panoIndex = null; // 장면 id → 360도 사진 설정 파일
let game = null;
let student = null;
let scenes = [];
let currentScene = null;
let textMode = params.has('type') || !voice.sttSupported;

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
}

// ── 1) 학생 고르기 ───────────────────────────────────
async function init() {
  const [students, sc] = await Promise.all([api.get('/api/students'), api.get('/api/scenes')]);
  scenes = sc;
  const list = $('#studentList');
  for (const s of students) {
    const b = document.createElement('button');
    b.className = 'pick-card';
    b.innerHTML = `<span class="avatar">${s.avatar}</span>${s.name}${s.demo ? '<small>시연용 예시</small>' : ''}`;
    b.onclick = () => pickStudent(s);
    list.append(b);
  }
  if (params.get('student')) {
    const s = students.find((x) => x.id === params.get('student'));
    if (s) pickStudent(s);
  }
}

function pickStudent(s) {
  student = s;
  $('#whoChip').textContent = `${s.avatar} ${s.name}`;
  $('#playWho').textContent = `${s.avatar} ${s.name}`;
  const list = $('#sceneList');
  list.innerHTML = '';
  for (const sc of scenes) {
    const b = document.createElement('button');
    b.className = 'pick-card';
    b.innerHTML = `<span class="avatar">${sc.emoji}</span>${sc.name}<small>${sc.steps.length}단계</small>`;
    b.onclick = () => openScene(sc);
    list.append(b);
  }
  show('scenes');
  api.post('/api/live', { studentId: s.id, online: true, sceneId: null, sceneName: '장면 고르는 중', stepName: '', finished: false }).catch(() => {});
  if (params.get('scene')) {
    const sc = scenes.find((x) => x.id === params.get('scene'));
    if (sc) openScene(sc);
  }
}
$('#backToPick').onclick = () => show('pick');

// ── 2) 장면 열기 ─────────────────────────────────────
async function openScene(sc) {
  currentScene = sc;
  show('play');
  ui.reset();
  // 360도 사진 설정이 있는 장면은 사진으로, 없으면 3D로 보여 줘요 (?mode=3d 로 3D 강제)
  panoIndex ??= await api.get('/scenes/index.json').catch(() => ({}));
  const panoFile = params.get('mode') === '3d' ? null : panoIndex[sc.id];
  let module;
  if (panoFile) {
    const cfg = await api.get(`/scenes/${panoFile}`);
    if (!panoWorld) panoWorld = new PanoWorld($('#pano'));
    world3d?.setActive(false);
    panoWorld.setActive(true);
    world = panoWorld;
    showCanvas('pano');
    const info = await world.load(cfg);
    module = makePanoModule(cfg);
    if (info.placeholders.length) ui.notice(`사진이 아직 없는 곳이 ${info.placeholders.length}곳 있어요. 자리 표시로 보여 줘요.`);
  } else {
    if (!world3d) world3d = new World($('#view'));
    panoWorld?.setActive(false);
    world3d.setActive(true);
    world = world3d;
    showCanvas('view');
    module = (await import(`./scenes/${sc.id}.js`)).default;
    world.load(module, kit);
  }
  $('#startEmoji').textContent = sc.emoji;
  $('#startTitle').textContent = `${sc.name} 연습`;
  $('#startOverlay').classList.remove('hidden');
  $('#doneOverlay').classList.add('hidden');
  ui.setTask({ task: `${sc.name}에 왔어요.` }, -1, sc.steps.length);

  $('#startBtn').onclick = async () => {
    $('#startOverlay').classList.add('hidden');
    // 소리 켜기 (브라우저는 버튼을 누른 뒤에만 소리를 낼 수 있어요)
    if (voice.ttsSupported) speechSynthesis.cancel();
    if (!textMode) {
      const ok = await voice.initMic();
      if (!ok) ui.notice('마이크를 쓸 수 없어요. 목소리 크기는 재지 않아요.');
      voice.resumeAudio();
    }
    const session = await api.post('/api/sessions', { studentId: student.id, sceneId: sc.id });
    game = new Game({ world, voice, ui, api, scene: sc, module, session, student, textMode });
    window.__game = game; // 점검용
    game.start();
  };
  if (params.has('autostart')) $('#startBtn').click();
}

function showCanvas(id) {
  $('#view').classList.toggle('hidden', id !== 'view');
  $('#pano').classList.toggle('hidden', id !== 'pano');
}

function leaveScene() {
  game?.quit();
  game = null;
  ui.reset();
  show('scenes');
}
$('#exitBtn').onclick = leaveScene;
$('#otherBtn').onclick = leaveScene;
$('#againBtn').onclick = () => {
  game?.quit();
  openScene(currentScene);
};
$('#replayBtn').onclick = () => game?.replay();
$('#turnLeft').onclick = () => world?.turn(Math.PI / 6);
$('#turnRight').onclick = () => world?.turn(-Math.PI / 6);
$('#micBtn').onclick = () => {
  voice.resumeAudio();
  // 듣는 중에 누르면 처음부터 다시 들어요
  if (ui.micState === 'listening' || ui.micState === 'hearing') voice.stopListening();
  if (ui.micState === 'typing') $('#typeInput').focus();
};
$('#typeToggle').onclick = () => {
  textMode = !textMode;
  $('#typeToggle').classList.toggle('on', textMode);
  if (game) {
    game.inputMode = textMode ? 'text' : 'voice';
    if (textMode) voice.stopListening();
    else ui.cancelTyped();
  }
};
$('#typeToggle').classList.toggle('on', textMode);

window.addEventListener('pagehide', () => {
  if (student) navigator.sendBeacon('/api/live', new Blob([JSON.stringify({ studentId: student.id, online: false })], { type: 'application/json' }));
});

// ── 화면 표시 담당 (Game이 불러요) ───────────────────
const ui = {
  micState: 'off',
  npcId: null,
  bubbleUntil: 0,

  reset() {
    this.hideHint();
    this.setAction(null);
    this.setMic('off');
    this.setInventory(null);
    this.setSubTask('');
    $('#npcBubble').classList.add('hidden');
    $('#meBubble').classList.add('hidden');
    this.cancelTyped();
  },

  setTask(step, i, n) {
    $('#taskText').textContent = step.task;
    $('#meBubble').classList.add('hidden');
    const dots = $('#dots');
    if (i <= 0) dots.innerHTML = Array.from({ length: n }, () => '<span></span>').join('');
    [...dots.children].forEach((d, k) => d.classList.toggle('now', k === i));
  },
  setSubTask(t) {
    $('#subTask').textContent = t || '';
  },
  stepDone(result, i) {
    const d = $('#dots').children[i];
    if (d) {
      d.classList.remove('now');
      d.classList.add('r-' + result);
    }
    const msg = { 혼자: ['⭐', '혼자 해냈어요!'], 힌트: ['👍', '힌트 듣고 해냈어요!'], 도움: ['🤝', '도움 받고 해냈어요!'] }[result];
    const pop = $('#starPop');
    pop.innerHTML = `<span class="big">${msg[0]}</span>${msg[1]}`;
    pop.classList.remove('hidden');
    pop.style.animation = 'none';
    void pop.offsetWidth;
    pop.style.animation = '';
    clearTimeout(this._popT);
    this._popT = setTimeout(() => pop.classList.add('hidden'), 1700);
    chime();
  },

  showHint(level, text, { follow } = {}) {
    const c = $('#hintCard');
    if (follow) $('#meBubble').classList.add('hidden');
    c.classList.remove('hidden');
    c.classList.toggle('follow', Boolean(follow));
    c.innerHTML = follow
      ? `<span class="lead">💬 따라 말해 보세요</span><span class="say">“${text}”</span>`
      : `<span class="lead">💡 ${level === 1 ? '힌트' : '도움'}</span>${text}`;
  },
  hideHint() {
    $('#hintCard').classList.add('hidden');
  },

  setAction(label, cb) {
    const b = $('#actionBtn');
    if (!label) {
      b.classList.add('hidden');
      b.onclick = null;
      return;
    }
    b.textContent = label;
    b.classList.remove('hidden');
    b.onclick = cb;
  },
  glowAction(on) {
    $('#actionBtn').classList.toggle('glow', on);
  },

  setMic(state) {
    this.micState = state;
    const b = $('#micBtn');
    b.dataset.state = state;
    const label = {
      off: '',
      wait: '👂 잘 들어요',
      npc: '👂 잘 들어요',
      listening: '🎤 말해 보세요',
      hearing: '🔴 듣고 있어요…',
      thinking: '💭 생각하는 중…',
      typing: '⌨️ 글자로 써요',
    }[state];
    $('#micLabel').textContent = label ?? '';
    b.querySelector('.ico').textContent = state === 'thinking' ? '💭' : state === 'typing' ? '⌨️' : '🎤';
    // 글자 입력 중에는 입력 칸을 계속 보여 줘요
    $('#typeBox').classList.toggle('hidden', !(state === 'typing' || (state === 'hearing' && this._typedCancel)));
    if (state === 'typing') setTimeout(() => $('#typeInput').focus(), 50);
    if (state === 'listening') $('#meBubble').classList.add('hidden');
  },

  interim(t) {
    if (!t) return;
    const m = $('#meBubble');
    m.textContent = t;
    m.classList.add('interim');
    m.classList.remove('hidden');
  },
  meSay(t) {
    const m = $('#meBubble');
    m.textContent = t;
    m.classList.remove('interim', 'hidden');
  },

  npcSay(npcId, name, text) {
    this.npcId = npcId;
    const b = $('#npcBubble');
    b.querySelector('.name').textContent = name;
    b.querySelector('.text').textContent = text;
    b.classList.remove('hidden');
    b.classList.add('speaking');
    this.bubbleUntil = performance.now() + 1e9;
    const check = setInterval(() => {
      if (!voice.speaking) {
        clearInterval(check);
        b.classList.remove('speaking');
        this.bubbleUntil = performance.now() + 7000;
      }
    }, 200);
  },
  guideSpeaking(on) {
    $('#replayBtn').classList.toggle('speaking', on);
  },
  notice(t) {
    const n = $('#notice');
    n.textContent = t;
    n.classList.remove('hidden');
    clearTimeout(this._noticeT);
    this._noticeT = setTimeout(() => n.classList.add('hidden'), 5000);
  },
  setInventory(t) {
    const el = $('#inventory');
    el.textContent = t ? `가방: ${t}` : '';
    el.classList.toggle('hidden', !t);
  },
  showDone(results) {
    $('#doneTitle').textContent = `${currentScene.name} 연습 끝!`;
    const label = { 혼자: '⭐ 혼자 했어요', 힌트: '👍 힌트 듣고 했어요', 도움: '🤝 도움 받고 했어요' };
    $('#doneList').innerHTML = results.map((r) => `<li><span>${r.name}</span><b>${label[r.result]}</b></li>`).join('');
    $('#doneOverlay').classList.remove('hidden');
    chime(true);
  },

  // 글자 입력 (음성 인식이 안 될 때 / 선생님 시연용)
  waitTyped(onFirstKey) {
    this.cancelTyped();
    return new Promise((resolve) => {
      const form = $('#typeBox');
      const input = $('#typeInput');
      input.value = '';
      let startAt = null;
      const onKey = () => {
        if (startAt == null) {
          startAt = performance.now();
          onFirstKey?.();
        }
      };
      const onSubmit = (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        cleanup();
        resolve({ text, confidence: null, speechStartAt: startAt ?? performance.now(), volumeDb: null });
      };
      const cleanup = () => {
        input.removeEventListener('input', onKey);
        form.removeEventListener('submit', onSubmit);
        this._typedCancel = null;
      };
      input.addEventListener('input', onKey);
      form.addEventListener('submit', onSubmit);
      this._typedCancel = () => {
        cleanup();
        resolve(null);
      };
    });
  },
  cancelTyped() {
    this._typedCancel?.();
  },
};

// 말풍선을 NPC 머리 위에 붙이기 + 목소리 크기 표시
function frame() {
  requestAnimationFrame(frame);
  if (!world || $('#play').classList.contains('hidden')) return;
  const b = $('#npcBubble');
  if (!b.classList.contains('hidden')) {
    if (performance.now() > ui.bubbleUntil) b.classList.add('hidden');
    else {
      const head = world.npcHeadPos(ui.npcId);
      const sp = head && world.screenPos(head);
      const tooHigh = sp && sp.y < 230;
      if (sp && sp.visible && !tooHigh) {
        b.classList.remove('docked');
        b.style.left = `${Math.max(140, Math.min(innerWidth - 140, sp.x))}px`;
        b.style.top = `${sp.y - 10}px`;
      } else b.classList.add('docked');
    }
  }
  const ring = $('#micBtn .ring');
  if (ui.micState === 'hearing' || ui.micState === 'listening') ring.style.transform = `scale(${0.9 + voice.level * 0.5})`;
}
requestAnimationFrame(frame);

// 단계 성공 소리 (짧은 '딩동')
let chimeCtx;
function chime(big) {
  try {
    chimeCtx ??= new AudioContext();
    const notes = big ? [523, 659, 784, 1047] : [659, 988];
    notes.forEach((f, i) => {
      const o = chimeCtx.createOscillator();
      const g = chimeCtx.createGain();
      o.frequency.value = f;
      o.type = 'sine';
      const t = chimeCtx.currentTime + i * 0.12;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(chimeCtx.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
  } catch {}
}

init();
