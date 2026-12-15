// 학생 화면: 로그인 → 첫 화면(오늘의 미션) → 동네 지도 → 장면 연습 → 도장 → 지도
import * as THREE from 'three';
import * as kit from './kit.js';
import { World } from './world.js';
import { PanoWorld } from './pano.js';
import { makePanoModule } from './pano-module.js';
import { Voice } from './voice.js';
import { Game } from './game.js';
import { Ambience, SOUND_LEVEL_INFO } from './ambience.js';
import { TalkView, pickPerson } from './talk-view.js';
import { Town, enableMapEdit } from './town.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

const api = {
  async get(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },
  async put(url, body) {
    const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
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
// 배경 소리 (감각 설정). 직원·안내 목소리가 나오는 동안에는 배경 소리를 줄여요.
const ambience = new Ambience();
window.__ambience = ambience; // 점검용
voice.onSpeakChange = (who, on) => ambience.setDuck(who === 'npc' ? 'npc' : 'guide', on);
let sensory = null; // 지금 학생의 감각 설정
const talkView = new TalkView($('#play')); // 계산대에 가면 나오는 직원 사진 대화 화면
window.__talk = talkView; // 점검용
let world = null; // 지금 보이는 세계 (3D 또는 360도 사진)
let world3d = null;
let panoWorld = null;
let panoIndex = null; // 장면 id → 360도 사진 설정 파일
let game = null;
let student = null;
let scenes = [];
let currentScene = null;
let textMode = params.has('type') || !voice.sttSupported;
let lesson = { active: false, mission: null }; // 오늘 수업 미션 (교사가 정해요)
let teacherES = null; // 교사 화면이 보내는 것 (힌트 · 쉬기 권하기 · 난이도 낮추기)

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
}

// ── 1) 로그인 · 첫 화면 · 동네 지도 · 도장 (town.js) ──
const town = new Town({
  api,
  voice,
  getSensory: () => sensory,
  onLogin: (s) => pickStudent(s),
  onLogout: () => {
    teacherES?.close();
    if (student) api.post('/api/live', { studentId: student.id, online: false }).catch(() => {});
    student = null;
  },
  onEnterScene: (sc) => openScene(sc),
  pushLive: (x) => student && api.post('/api/live', { studentId: student.id, online: true, ...x }).catch(() => {}),
});
window.__town = town; // 점검용
let lastEarned = null; // 방금 받은 도장

async function init() {
  await town.load();
  scenes = town.scenes;
  if (params.has('mapEdit')) enableMapEdit();
  // 시연용: ?student=s1 이면 로그인 없이 바로 들어가요
  const s = params.get('student') && town.students.find((x) => x.id === params.get('student'));
  if (s) {
    town.student = s;
    await town._loggedIn();
    if (params.get('scene')) {
      const sc = scenes.find((x) => x.id === params.get('scene'));
      if (sc) openScene(sc);
    } else if (params.has('map')) town.showMap();
  } else town.showLogin();
}

// 감각 설정을 화면에 적용해요 (밝기, 움직임 줄이기, 화면 단순하게, 자막 크기, 음량)
function applySensory(x) {
  sensory = x;
  // 장면 화면(#play)과 첫 화면 · 지도 · 도장 화면(body) 모두에 똑같이 적용해요
  for (const el of [$('#play'), document.body]) {
    el.classList.toggle('dim', x.brightness === '어둡게');
    el.classList.toggle('calm', x.reduceMotion);
    el.classList.toggle('cap-big', x.caption === '크게');
    el.classList.toggle('cap-huge', x.caption === '아주 크게');
  }
  if (world3d) world3d.reduceMotion = x.reduceMotion;
  if (panoWorld) panoWorld.reduceMotion = x.reduceMotion;
  ambience.setVolume(x.earVolume);
  voice.volume = x.earVolume;
}

function pickStudent(s) {
  student = s;
  applySensory(s.settings.sensory);
  $('#playWho').textContent = `${s.avatar} ${s.name}`;
  connectTeacher(s.id);
}

// 교사 화면과 연결: 수업 시작/끝, 교사가 보낸 도움
function connectTeacher(studentId) {
  teacherES?.close();
  teacherES = new EventSource(`/api/student-events?studentId=${encodeURIComponent(studentId)}`);
  teacherES.addEventListener('lesson', (e) => {
    lesson = JSON.parse(e.data);
    town.setLesson(lesson);
  });
  // 지도가 바뀌었어요 (교사가 장소를 열어 줌 / 조건을 바꿈)
  teacherES.addEventListener('town', (e) => town.setTown(JSON.parse(e.data)));
  teacherES.addEventListener('command', (e) => {
    const c = JSON.parse(e.data);
    if (!game || game.finished) return;
    if (c.kind === 'hint') game.teacherHint(c.text);
    else if (c.kind === 'easier') {
      game.teacherEasier(c.to, c.stepDefs);
      ui.praise?.('🐢 직원이 더 천천히 말해 줄 거예요.');
    } else if (c.kind === 'break') $('#breakAsk').classList.remove('hidden');
  });
}
// 선생님이 쉬기를 권했어요: 학생이 고를 수 있게 (억지로 멈추지 않아요)
$('#breakAskYes').onclick = () => {
  $('#breakAsk').classList.add('hidden');
  $('#breakBtn').click();
};
$('#breakAskNo').onclick = () => $('#breakAsk').classList.add('hidden');

// ── 2) 장면 열기 ─────────────────────────────────────
// 교사가 장면 관리에서 끈 직원은 빼요 (모두 꺼져 있으면 원래대로)
function onlyOn(role, roleId, off) {
  if (!role?.variants) return role;
  const v = Object.fromEntries(Object.entries(role.variants).filter(([id]) => !off.includes(`${roleId}/${id}`)));
  if (!Object.keys(v).length) return role;
  return { ...role, variants: v, default: v[role.default] ? role.default : Object.keys(v)[0] };
}
let conditions = {};

async function openScene(sc, { afterPreview = false } = {}) {
  currentScene = sc;
  conditions = {};
  show('play');
  ui.reset();
  ambience.stop();
  $('#breakOverlay').classList.add('hidden');
  // 선생님이 방금 바꾼 설정도 반영되게 다시 불러와요
  try {
    const fresh = (await api.get('/api/students')).find((x) => x.id === student.id);
    if (fresh) {
      student = fresh;
      applySensory(fresh.settings.sensory);
    }
  } catch {}
  // 360도 사진 설정이 있는 장면은 사진으로, 없으면 3D로 보여 줘요 (?mode=3d 로 3D 강제)
  panoIndex ??= await api.get('/scenes/index.json').catch(() => ({}));
  const panoFile = params.get('mode') === '3d' ? null : panoIndex[sc.id];
  let module;
  if (panoFile) {
    const cfg = await api.get(`/scenes/${panoFile}`);
    // 직원 사진 정하기 (장면 설정의 people) → 3D 계산대의 사람 그림 + 대화 화면
    const chosen = {};
    const offPeople = await api.get(`/api/scenes/${sc.id}/off-people`).catch(() => []);
    for (const n of Object.values(cfg.nodes)) {
      const npc = n.npc;
      const role = npc?.person && onlyOn(cfg.people?.[npc.person], npc.person, offPeople);
      if (!role) continue;
      const lv = (lesson.active && lesson.mission?.sceneId === sc.id ? lesson.mission.level : null) ?? student.settings.practice?.level;
      const person = pickPerson(role, {
        level: Number(params.get('level')) || lv,
        // 3~4단계에서는 가끔 바쁜 직원이 나와요 (교사가 장면 관리에서 끌 수 있어요)
        personality: Math.random() < 0.5 ? '바쁨' : null,
        override: params.get(npc.person),
      });
      if (!person) continue;
      npc.cutoutSrc = person.cutout;
      chosen[npc.id] = person;
    }
    // 대화 화면은 사진이 있는 사람만 (거리 장면처럼 사람 그림만 있으면 사진 장면 안에서 대화해요)
    talkView.setPeople(Object.fromEntries(Object.entries(chosen).filter(([, p]) => p.photo)));
    conditions = {
      staff: Object.values(chosen)[0]?.name || null,
      item: Object.values(cfg.steps || {}).find((x) => x.inventory)?.inventory.replace(/^\S+\s/, '') || null,
    };
    if (!panoWorld) panoWorld = new PanoWorld($('#pano'));
    world3d?.setActive(false);
    panoWorld.setActive(true);
    world = panoWorld;
    world.reduceMotion = sensory.reduceMotion;
    showCanvas('pano');
    const info = await world.load(cfg);
    module = makePanoModule(cfg);
    if (info.placeholders.length) ui.notice(`사진이 아직 없는 곳이 ${info.placeholders.length}곳 있어요. 자리 표시로 보여 줘요.`);
  } else {
    if (!world3d) world3d = new World($('#view'));
    panoWorld?.setActive(false);
    world3d.setActive(true);
    world = world3d;
    world.reduceMotion = sensory.reduceMotion;
    showCanvas('view');
    module = (await import(`./scenes/${sc.id}.js`)).default;
    world.load(module, kit);
    // 직원 사진 (index.json의 _사람) → 계산대에 사진 세우기 + 대화 화면
    const peopleFile = panoIndex._사람?.[sc.id];
    const pcfg = peopleFile && (await api.get(`/scenes/${peopleFile}`).catch(() => null));
    const chosen = {};
    for (const [npcId, nc] of Object.entries(pcfg?.npcs || {})) {
      const role = pcfg.people?.[nc.person];
      if (!role || !world.npcs[npcId]) continue;
      const person = pickPerson(role, { level: student.settings.practice?.level, personality: null, override: params.get(nc.person) });
      if (!person) continue;
      chosen[npcId] = person;
      if (person.cutout) world.useCutout(npcId, person.cutout, nc.stand);
    }
    talkView.setPeople(chosen);
  }
  $('#startEmoji').textContent = sc.emoji;
  $('#startTitle').textContent = afterPreview ? '이제 직접 해 볼까요?' : `${sc.name} 연습`;
  $('#previewBtn').textContent = afterPreview ? '👀 한 번 더 볼래요' : '👀 먼저 볼래요';
  $('#startOverlay').classList.remove('hidden');
  $('#doneOverlay').classList.add('hidden');
  ui.setTask({ task: `${sc.name}에 왔어요.` }, -1, sc.steps.length);
  // 이어폰 확인: 소리 들어 보기 + 음량 조절 (학생마다 저장)
  const lv = sensory.soundLevel;
  $('#soundInfo').textContent = `배경 소리: ${SOUND_LEVEL_INFO[lv].name}`;
  $('#volSlider').value = Math.round(sensory.earVolume * 100);
  $('#quieterBtn').disabled = lv === 0;

  $('#startBtn').onclick = async () => {
    $('#startOverlay').classList.add('hidden');
    // 소리 켜기 (브라우저는 버튼을 누른 뒤에만 소리를 낼 수 있어요)
    if (voice.ttsSupported) speechSynthesis.cancel();
    if (!textMode) {
      const ok = await voice.initMic();
      if (!ok) ui.notice('마이크를 쓸 수 없어요. 목소리 크기는 재지 않아요.');
      voice.resumeAudio();
    }
    saveEarVolume();
    const session = await api.post('/api/sessions', {
      studentId: student.id,
      sceneId: sc.id,
      sensory,
      level: Number(params.get('level')) || undefined, // 시연용: ?level=4
      event: params.get('event') || undefined, // 시연용: ?event=품절 id
      staff: conditions.staff,
      item: conditions.item,
      itemId: params.get('item') || undefined, // 시연용: ?item=ramen
    });
    ambience.start(sc.id, session.sensory?.soundLevel ?? sensory.soundLevel);
    $('#quieterBtn').disabled = ambience.level === 0;
    // 이번 회차의 단계 (연습 단계에 맞는 말 + 깜짝 상황이 들어간 목록)
    const scene = session.stepDefs ? { ...sc, steps: session.stepDefs } : sc;
    game = new Game({ world, voice, ui, api, scene, module, session, student, textMode, ambience });
    window.__game = game; // 점검용
    game.start();
  };
  // 👀 먼저 볼래요: 같은 장면을 자동으로 보여 주는 짧은 시연 (기록에 남지 않는 연습, 본 것만 기록)
  $('#previewBtn').onclick = async () => {
    $('#startOverlay').classList.add('hidden');
    if (voice.ttsSupported) speechSynthesis.cancel();
    voice.resumeAudio?.();
    saveEarVolume();
    ambience.start(sc.id, sensory.soundLevel);
    $('#previewBar').classList.remove('hidden');
    api.post('/api/live', { studentId: student.id, online: true, sceneId: sc.id, sceneName: `${sc.name} 미리 보기`, stepName: '', preview: true, finished: false }).catch(() => {});
    const quiet = { post: async () => ({}), get: api.get };
    const endPreview = async (completed) => {
      $('#previewBar').classList.add('hidden');
      ui.previewCard(null);
      api.post('/api/previews', { studentId: student.id, sceneId: sc.id, completed }).catch(() => {});
      talkView.exit({ instant: true });
      game?.quit();
      game = null;
      openScene(sc, { afterPreview: true });
    };
    $('#previewStop').onclick = () => endPreview(false);
    game = new Game({ world, voice, ui, api: quiet, scene: { ...sc }, module, session: { id: 'preview', plan: { mode: 'L2M', steps: {} } }, student, textMode, ambience, preview: true, onPreviewEnd: endPreview });
    window.__game = game;
    game.start();
  };
  if (params.has('autostart')) $('#startBtn').click();
  if (params.has('autopreview') && !afterPreview) $('#previewBtn').click();
}

function showCanvas(id) {
  $('#view').classList.toggle('hidden', id !== 'view');
  $('#pano').classList.toggle('hidden', id !== 'pano');
}

// ── 이어폰 확인 ─────────────────────────────────────
$('#testSoundBtn').onclick = async () => {
  await ambience.resume();
  ambience.testSound();
  // 지금 단계의 배경 소리를 3초 들려줘요
  if (sensory.soundLevel > 0) {
    ambience.start(currentScene.id, sensory.soundLevel);
    clearTimeout(window.__testT);
    window.__testT = setTimeout(() => !game && ambience.stop(), 3500);
  }
  voice.say('소리가 잘 들려요? 너무 크면 막대를 왼쪽으로 옮겨요.', 'guide');
};
$('#volSlider').oninput = (e) => {
  const v = Number(e.target.value) / 100;
  sensory.earVolume = v;
  ambience.setVolume(v);
  voice.volume = v;
};
let savedVol = null;
function saveEarVolume() {
  if (savedVol === sensory.earVolume && student.settings.sensory.earVolume === savedVol) return;
  savedVol = sensory.earVolume;
  api.put(`/api/students/${student.id}/settings`, { sensory: { earVolume: sensory.earVolume } }).catch(() => {});
}

// ── 잠깐 쉬기 ──────────────────────────────────────
let breathT = null;
$('#breakBtn').onclick = () => {
  if (!game || game.finished) return;
  if (!game.startBreak()) return;
  $('#breakOverlay').classList.remove('hidden');
  const txt = $('#breathText');
  let inhale = true;
  txt.textContent = '숨을 들이쉬어요';
  clearInterval(breathT);
  breathT = setInterval(() => {
    inhale = !inhale;
    txt.textContent = inhale ? '숨을 들이쉬어요' : '숨을 내쉬어요';
  }, 4000);
};
$('#resumeBtn').onclick = () => {
  clearInterval(breathT);
  $('#breakOverlay').classList.add('hidden');
  game?.endBreak();
};

// ── 스스로 소리 줄이기 ───────────────────────────────
$('#quieterBtn').onclick = () => {
  if (!game || game.finished) return;
  const to = game.volumeDown();
  if (to === false) return;
  $('#quieterBtn').disabled = to === 0;
  ui.praise(to === 0 ? '배경 소리를 껐어요. 스스로 말해 줘서 고마워요! 👍' : '소리를 줄였어요. 스스로 해냈어요! 👍');
};

function leaveScene({ stamp = false } = {}) {
  $('#breakAsk').classList.add('hidden');
  $('#doneOverlay').classList.add('hidden');
  talkView.exit({ instant: true });
  clearInterval(breathT);
  $('#breakOverlay').classList.add('hidden');
  game?.quit();
  game = null;
  ui.reset();
  // 끝까지 했으면 도장 찍기 → 지도, 중간에 나가면 바로 지도
  town.showMap({ from: town.lastPlace });
  if (stamp) town.ceremony(lastEarned);
  lastEarned = null;
}
$('#exitBtn').onclick = () => leaveScene();
$('#otherBtn').onclick = () => leaveScene({ stamp: true });
$('#againBtn').onclick = () => {
  talkView.exit({ instant: true });
  game?.quit();
  game = null;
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
    this.previewCard(null);
    $('#previewBar').classList.add('hidden');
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
    // 깜짝 상황 단계는 작은 표시를 붙여요 (놀라지 않게, 부드러운 색)
    $('#taskText').dataset.event = step.event ? '⚡ 깜짝 상황' : '';
    $('#meBubble').classList.add('hidden');
    const dots = $('#dots');
    if (i <= 0) dots.innerHTML = Array.from({ length: n }, () => '<span></span>').join('');
    [...dots.children].forEach((d, k) => d.classList.toggle('now', k === i));
  },
  setSubTask(t) {
    $('#subTask').textContent = t || '';
  },
  stepDone(result, i, { neutral = false } = {}) {
    const d = $('#dots').children[i];
    if (d) {
      d.classList.remove('now');
      d.classList.add('r-' + result.replace(' ', ''));
    }
    // 기초선 · 유지 확인은 도움 없이 해 보는 회차라 결과를 말하지 않고 다음으로 가요
    const msg = neutral
      ? ['✔', '다음으로 가요']
      : { 독립: ['⭐', '혼자 해냈어요!'], '말 촉진': ['👍', '말 도움 듣고 해냈어요!'], '그림 촉진': ['👍', '그림 보고 해냈어요!'], '시범 촉진': ['🤝', '따라 해서 해냈어요!'], 미수행: ['✔', '다음으로 가요'] }[result];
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

  // 촉진: 1 말(힌트 글자) / 2 그림 카드 / 3 시범(따라 말하기)
  showHint(level, text, { follow, card } = {}) {
    const c = $('#hintCard');
    if (follow || card) $('#meBubble').classList.add('hidden');
    c.classList.remove('hidden');
    c.classList.toggle('follow', Boolean(follow));
    c.classList.toggle('pic', Boolean(card) && !follow);
    const sym = card ? `<span class="sym">${card.symbols.map((x) => `<i>${x}</i>`).join('')}</span>` : '';
    c.innerHTML = follow
      ? `<span class="lead">👤 따라 말해 보세요</span>${sym}<span class="say">“${text}”</span>`
      : card
        ? `<span class="lead">🖼 그림 카드</span>${sym}<span class="say">${text}</span>`
        : `<span class="lead">💬 이렇게 해 봐요</span>${text}`;
  },
  // 미리 보기: 화면 아래에 할 말 · 할 일을 그림 카드와 글자로
  previewCard(x) {
    const el = $('#previewCard');
    if (!x) return el.classList.add('hidden');
    el.innerHTML = `<span class="pv-who">${x.who === '학생' ? '🙋 내가 할 말' : '👣 할 일'}</span><span class="sym">${x.card.symbols.map((k) => `<i>${k}</i>`).join('')}</span><span class="pv-text">${x.who === '학생' ? `“${x.text}”` : x.text}</span>`;
    el.classList.remove('hidden');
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
    ambience.setDuck('student', state === 'hearing'); // 학생이 말하는 동안 배경 소리 줄이기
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
    b.querySelector('.name .nm').textContent = name;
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
  // 대화 화면 (Game이 불러요)
  enterTalk(npcId) {
    return talkView.enter(npcId);
  },
  exitTalk() {
    talkView.exit();
  },
  hasTalk(npcId) {
    return talkView.has(npcId);
  },
  talkSpeaking(on) {
    talkView.setSpeaking(on);
  },
  praise(t) {
    const n = $('#praise') || Object.assign(document.createElement('div'), { id: 'praise', className: 'praise hidden' });
    if (!n.isConnected) $('#play').append(n);
    n.textContent = t;
    n.classList.remove('hidden');
    clearTimeout(this._praiseT);
    this._praiseT = setTimeout(() => n.classList.add('hidden'), 3500);
  },
  setInventory(t) {
    const el = $('#inventory');
    el.textContent = t ? `가방: ${t}` : '';
    el.classList.toggle('hidden', !t);
  },
  showDone(results, safety, earned) {
    lastEarned = earned || null;
    $('#doneTitle').textContent = `${currentScene.name} 연습 끝!`;
    const label = { 독립: '⭐ 혼자 했어요', '말 촉진': '👍 말 도움 듣고 했어요', '그림 촉진': '👍 그림 보고 했어요', '시범 촉진': '🤝 따라 해서 했어요', 미수행: '➡️ 다음에 해 봐요' };
    $('#doneList').innerHTML = results.map((r) => `<li><span>${r.name}</span><b>${label[r.result]}</b></li>`).join('');
    const sf = $('#doneSafety');
    sf.textContent = safety ? `⚠️ ${safety}` : '';
    sf.classList.toggle('hidden', !safety);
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
  // 할 일 칸 아래 위치 (휴대폰에서 버튼 줄이 그 아래에 붙어요)
  const barB = Math.round($('#taskBar').getBoundingClientRect().bottom);
  if (barB !== frame._barB) {
    frame._barB = barB;
    $('#play').style.setProperty('--bar-b', `${barB}px`);
    if (talkView.active) talkView.layout();
  }
  // 위쪽에 버튼이 차지한 아래 끝 (휴대폰은 버튼 줄까지)
  const topB = innerWidth <= 520 ? Math.max(barB, $('.corner').getBoundingClientRect().bottom) : barB;
  const b = $('#npcBubble');
  if (!b.classList.contains('hidden')) {
    if (performance.now() > ui.bubbleUntil) b.classList.add('hidden');
    else {
      const spot = talkView.active && talkView.npcId === ui.npcId && talkView.bubbleSpot(b.offsetWidth, b.offsetHeight);
      if (spot) {
        b.classList.remove('docked', 'side-left', 'side-right', 'side-below');
        b.classList.add('talk-spot', 'side-' + spot.side);
        b.style.maxWidth = spot.maxW ? `${spot.maxW}px` : '';
        b.style.left = `${spot.x}px`;
        b.style.setProperty('top', `${spot.y}px`, 'important');
      } else {
      b.classList.remove('talk-spot', 'side-left', 'side-right', 'side-below');
      b.style.maxWidth = '';
      const head = world.npcHeadPos(ui.npcId);
      const sp = head && world.screenPos(head);
      const tooHigh = sp && sp.y < topB + b.offsetHeight + 10;
      if (sp && sp.visible && !tooHigh) {
        b.classList.remove('docked');
        b.style.removeProperty('top');
        b.style.left = `${Math.max(140, Math.min(innerWidth - 140, sp.x))}px`;
        b.style.top = `${sp.y - 10}px`;
      } else {
        b.classList.add('docked');
        // 자막이 크면 할 일 칸이 높아져요 → 그 아래에 붙여요
        b.style.setProperty('top', `${topB + 10}px`, 'important');
      }
      }
    }
  }
  updateSimplify();
  const ring = $('#micBtn .ring');
  if (ui.micState === 'hearing' || ui.micState === 'listening') ring.style.transform = `scale(${0.9 + voice.level * 0.5})`;
}
requestAnimationFrame(frame);

// 화면 단순하게: 목표 둘레만 또렷하게, 나머지는 흐리고 어둡게
const _right = new THREE.Vector3();
function updateSimplify() {
  const m = $('#simplifyMask');
  const on = sensory?.simplify && game && !game.finished && !game.brk;
  m.classList.toggle('hidden', !on);
  if (!on) return;
  const g = world.goalPoint?.(game.goalTarget());
  if (!g) {
    m.classList.add('soft');
    m.style.setProperty('--gx', '-999px');
    return;
  }
  const sp = world.screenPos(g.point);
  _right.setFromMatrixColumn(world.camera.matrixWorld, 0).multiplyScalar(g.radius).add(g.point);
  const sp2 = world.screenPos(_right);
  const r = Math.max(90, Math.min(innerWidth * 0.3, Math.hypot(sp2.x - sp.x, sp2.y - sp.y)));
  m.classList.toggle('soft', !sp.visible);
  m.style.setProperty('--gx', `${sp.x}px`);
  m.style.setProperty('--gy', `${sp.y}px`);
  m.style.setProperty('--gr', `${r}px`);
}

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
