// 학생 첫 화면들: 로그인(그림 비밀번호) → 첫 화면(오늘의 미션) → 동네 지도 → 장면 → 도장 → 지도
// 모든 글자는 누르면 소리로 읽어 줘요 (.tts 또는 data-say).
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// 받침이 있으면 a, 없으면 b
const hasBatchim = (w) => {
  const c = String(w).charCodeAt(String(w).length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
};
// 김하늘 → 하늘아 / 이바다 → 바다야 / 최별 → 별아
export function callName(name) {
  const n = String(name || '').trim();
  const given = n.length >= 3 ? n.slice(1) : n.length === 2 ? n.slice(1) : n;
  return given + (hasBatchim(given) ? '아' : '야');
}

const MISSION_TITLE = {
  store: '편의점에서 우유 사기',
  burger: '햄버거 세트 주문하기',
  pharmacy: '약국에서 약 사기',
  crosswalk: '횡단보도 안전하게 건너기',
};
const LEVEL_NAME = { 1: '1단계 · 천천히', 2: '2단계 · 또박또박', 3: '3단계 · 실제처럼', 4: '4단계 · 바쁜 가게' };

export class Town {
  constructor({ api, voice, getSensory, onEnterScene, onLogin, onLogout, pushLive }) {
    Object.assign(this, { api, voice, getSensory, onEnterScene, onLogin, onLogout, pushLive });
    this.student = null;
    this.students = [];
    this.scenes = [];
    this.cfg = null; // town.json
    this.town = null; // 학생의 지도 (열림/잠김)
    this.lesson = { active: false, mission: null };
    this.login = { picturePassword: false, animals: [] };
    this.pin = null; // 지도 위 내 캐릭터 위치 [x%, y%]
    this.lastPlace = null;
    this.picks = [];
    this._bind();
  }

  // ── 소리로 읽기 ──────────────────────────────────
  say(text) {
    if (!text) return;
    this.voice.stopSpeaking();
    return this.voice.say(text, 'guide');
  }
  _bind() {
    // 글자를 누르면 읽어 줘요 (버튼은 자기 일을 하면서 data-say를 읽어요)
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-say], .tts');
      if (!el || el.closest('#play')) return;
      if (el.matches('button') && !el.dataset.say) return;
      this.say(el.dataset.say || el.innerText.replace(/🔊/g, '').trim());
    });
    $('#pwBack').onclick = () => this.showLogin();
    $('#pwClear').onclick = () => this._setPicks([]);
    $('#homeMap').onclick = () => this.showMap();
    $('#homeStamps').onclick = () => this.showStamps();
    $('#homeLogout').onclick = () => {
      this.onLogout?.();
      this.showLogin();
    };
    $('#stampsBack').onclick = () => this.showHome();
    $('#mapAskNo').onclick = () => this._closeAsk();
    $('#ceremonyGo').onclick = () => this._afterCeremony();
    $('#celebrateGo').onclick = () => {
      $('#celebrate').classList.add('hidden');
      this.showMap({ from: this.lastPlace });
    };
    addEventListener('resize', () => this._layoutMap());
  }

  async load() {
    const [students, scenes, cfg, login] = await Promise.all([
      this.api.get('/api/students'),
      this.api.get('/api/scenes'),
      this.api.get('/map/town.json'),
      this.api.get('/api/login-info').catch(() => ({ picturePassword: false, animals: [] })),
    ]);
    Object.assign(this, { students, scenes, cfg, login });
    $('#mapImg').src = cfg.image;
  }

  show(id) {
    for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id);
  }

  // ── 1) 로그인 ────────────────────────────────────
  showLogin() {
    this.student = null;
    this.show('login');
    const list = $('#loginCards');
    list.innerHTML = '';
    for (const s of this.students) {
      const b = document.createElement('button');
      b.className = 'login-card';
      b.dataset.say = s.name;
      b.innerHTML = `<span class="login-ava">${esc(s.avatar)}</span><span class="login-name">${esc(s.name)}</span>${s.demo ? '<small>시연용 예시</small>' : ''}`;
      b.onclick = () => this.choose(s);
      list.append(b);
    }
  }

  async choose(s) {
    this.student = s;
    this.login = await this.api.get('/api/login-info').catch(() => this.login);
    if (this.login.picturePassword && s.hasPassword) return this.showPassword();
    this._loggedIn();
  }

  // 그림 비밀번호: 동물 3개를 순서대로 눌러요
  showPassword() {
    const s = this.student;
    this.show('pwScreen');
    $('#pwWho').innerHTML = `<span class="ava">${esc(s.avatar)}</span>${esc(s.name)}`;
    $('#pwWho').dataset.say = s.name;
    $('#pwMsg').textContent = '';
    const grid = $('#pwGrid');
    grid.innerHTML = '';
    for (const a of this.login.animals) {
      const b = document.createElement('button');
      b.className = 'pw-tile';
      b.dataset.say = a.name;
      b.innerHTML = `<span class="pw-emoji">${a.emoji}</span><span class="pw-name">${esc(a.name)}</span>`;
      b.onclick = () => this._pick(a);
      grid.append(b);
    }
    this._setPicks([]);
    setTimeout(() => this.say('그림 비밀번호를 순서대로 눌러요.'), 400);
  }
  _setPicks(p) {
    this.picks = p;
    const slots = $('#pwSlots');
    slots.innerHTML = [0, 1, 2]
      .map((i) => {
        const a = this.login.animals.find((x) => x.id === p[i]);
        return `<span class="pw-slot${a ? ' on' : ''}">${a ? a.emoji : i + 1}</span>`;
      })
      .join('');
    $('#pwClear').disabled = !p.length;
  }
  async _pick(a) {
    if (this.picks.length >= 3 || this._checking) return;
    this._setPicks([...this.picks, a.id]);
    if (this.picks.length < 3) return;
    this._checking = true;
    const r = await this.api.post('/api/login', { studentId: this.student.id, pics: this.picks }).catch(() => ({ ok: false }));
    this._checking = false;
    if (r.ok) return this._loggedIn();
    // 틀렸을 때: 부드럽게 다시 해 보자고만 말해요
    $('#pwMsg').textContent = '다시 해 볼까요?';
    $('#pwSlots').classList.remove('nudge');
    void $('#pwSlots').offsetWidth;
    $('#pwSlots').classList.add('nudge');
    // 고른 그림을 잠깐 보여 준 다음 비워요
    await Promise.all([this.say('다시 해 볼까요?'), wait(1800)]);
    this._setPicks([]);
  }

  async _loggedIn() {
    // 최신 설정 다시 받기
    const fresh = (await this.api.get('/api/students').catch(() => this.students)).find((x) => x.id === this.student.id);
    if (fresh) this.student = fresh;
    this.onLogin?.(this.student);
    await this.refreshTown();
    this.showHome({ greet: true });
  }

  async refreshTown() {
    if (!this.student) return;
    this.town = await this.api.get(`/api/students/${this.student.id}/town`).catch(() => this.town);
  }
  setLesson(l) {
    this.lesson = l;
    if (!this.student) return;
    this.refreshTown().then(() => {
      if (!$('#home').classList.contains('hidden')) this.renderMission();
      if (!$('#map').classList.contains('hidden')) this.renderMap();
    });
  }
  setTown(t) {
    this.town = t;
    if (!$('#map').classList.contains('hidden')) this.renderMap();
  }

  // ── 2) 첫 화면 ───────────────────────────────────
  showHome({ greet = false } = {}) {
    const s = this.student;
    this.show('home');
    $('#homeWho').innerHTML = `<span class="ava">${esc(s.avatar)}</span>${esc(s.name)}`;
    $('#homeWho').dataset.say = s.name;
    const hello = `${callName(s.name)}, 안녕! 오늘도 같이 연습해 볼까?`;
    $('#homeHello').textContent = hello;
    this.renderMission();
    this.pushLive?.({ sceneId: null, sceneName: '첫 화면', stepName: '', finished: false });
    if (greet) setTimeout(() => this.say(hello), 300);
  }

  // 오늘의 미션: 교사가 정한 장면 (없으면 아직 해 보지 않은 열린 장소)
  missionPlace() {
    const m = this.lesson?.mission || this.town?.mission;
    if (m && this.sceneById(m.sceneId)) return { sceneId: m.sceneId, level: m.level, fromTeacher: true };
    const open = Object.values(this.town?.places || {}).filter((p) => p.open);
    return open.length ? { sceneId: open[0].id, level: this.student.settings.practice?.level, fromTeacher: false } : null;
  }
  sceneById(id) {
    return this.scenes.find((x) => x.id === id);
  }
  renderMission() {
    const m = this.missionPlace();
    const card = $('#missionCard');
    if (!m) {
      card.innerHTML = '<p class="tts">오늘은 지도를 보고 가고 싶은 곳을 골라요.</p>';
      return;
    }
    const sc = this.sceneById(m.sceneId);
    const title = MISSION_TITLE[sc.id] || sc.name;
    const cuts = this.cfg.cuts?.[sc.id] || [];
    card.innerHTML = `
      <div class="mission-head">
        <span class="mission-label tts">${m.fromTeacher ? '오늘의 미션' : '오늘의 연습'}</span>
        <span class="mission-level tts">${esc(LEVEL_NAME[m.level] || '')}</span>
      </div>
      <h2 class="mission-title tts">${esc(title)}</h2>
      <ol class="cuts">${cuts
        .map(
          (c, i) => `<li class="cut" data-say="${i + 1}번. ${esc(c.label)}">
            <div class="cut-img" style="${cutStyle(c)}"></div>
            <div class="cut-label"><b>${i + 1}</b>${esc(c.label)}</div>
          </li>`,
        )
        .join('<li class="cut-arrow" aria-hidden="true">→</li>')}</ol>
      <button id="missionGo" class="go-btn" data-say="시작">▶ 시작</button>`;
    $('#missionGo').onclick = () => this.goPlace(sc.id);
  }

  // ── 3) 동네 지도 ─────────────────────────────────
  showMap({ from } = {}) {
    this.show('map');
    $('#mapAsk').classList.add('hidden');
    const door = from && this.cfg.places.find((p) => p.id === from)?.door;
    this.pin = door || this.cfg.start;
    this.renderMap();
    this.pushLive?.({ sceneId: null, sceneName: '동네 지도', stepName: '', finished: false });
  }
  renderMap() {
    const layer = $('#mapSpots');
    layer.innerHTML = '';
    for (const p of this.cfg.places) {
      const st = p.home ? { open: true } : this.town?.places?.[p.scene] || { open: false, need: '' };
      const b = document.createElement('button');
      const mission = !p.home && this.missionPlace()?.sceneId === p.scene;
      b.className = `spot ${p.home ? 'home' : st.open ? 'open' : 'locked'}${mission ? ' mission' : ''}`;
      const [x, y, w, h] = p.rect;
      Object.assign(b.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
      b.setAttribute('aria-label', p.name + (st.open ? '' : ' (잠김)'));
      b.innerHTML = `<span class="spot-tag">${p.home ? '🏫 ' : st.open ? '' : '🔒 '}${esc(p.name)}${mission ? ' <em>미션</em>' : ''}</span>`;
      b.onclick = () => this._tapPlace(p, st);
      layer.append(b);
    }
    this._placePin();
    this._layoutMap();
  }
  _layoutMap() {
    const stage = $('#mapStage');
    if (!stage || !this.cfg) return;
    const [iw, ih] = this.cfg.size;
    const top = $('#mapBar').getBoundingClientRect().bottom + 8;
    const availW = innerWidth - 16;
    const availH = innerHeight - top - 8;
    const k = Math.min(availW / iw, availH / ih);
    stage.style.width = `${Math.round(iw * k)}px`;
    stage.style.height = `${Math.round(ih * k)}px`;
    stage.style.top = `${Math.round(top + (availH - ih * k) / 2)}px`;
  }
  _placePin() {
    const pin = $('#mapPin');
    pin.innerHTML = `<span class="pin-ava">${esc(this.student?.avatar || '🙂')}</span><span class="pin-name">${esc(this.student?.name || '')}</span>`;
    pin.style.left = `${this.pin[0]}%`;
    pin.style.top = `${this.pin[1]}%`;
  }
  _tapPlace(p, st) {
    if (this._walking) return;
    if (p.home) {
      this.say('학교. 처음 화면으로 가요.');
      return this.showHome();
    }
    if (!st.open) {
      // 잠긴 곳: 여는 조건을 읽어 줘요
      const msg = `${p.name}. ${st.need || '아직 잠겨 있어요.'}`;
      this._toast(`🔒 ${msg}`);
      return this.say(msg);
    }
    this._ask(p);
  }
  _ask(p) {
    const box = $('#mapAsk');
    const cut = this.cfg.cuts?.[p.scene]?.[0];
    $('#mapAskImg').style.cssText = cut ? cutStyle(cut) : '';
    $('#mapAskName').textContent = p.name;
    $('#mapAskQ').textContent = '들어갈까요?';
    box.classList.remove('hidden');
    $('#mapAskYes').onclick = () => {
      this._closeAsk();
      this.goPlace(p.scene);
    };
    this.say(`${p.name}. 들어갈까요?`);
  }
  _closeAsk() {
    $('#mapAsk').classList.add('hidden');
  }
  _toast(t) {
    const n = $('#mapToast');
    n.textContent = t;
    n.classList.remove('hidden');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => n.classList.add('hidden'), 4500);
  }

  // 내 캐릭터가 길을 따라 걸어가고, 도착하면 장면으로 넘어가요
  async goPlace(sceneId) {
    const p = this.cfg.places.find((x) => x.scene === sceneId);
    const sc = this.sceneById(sceneId);
    if (!p || !sc) return;
    if ($('#map').classList.contains('hidden')) this.showMap();
    this.lastPlace = p.id;
    this._walking = true;
    const calm = this.getSensory()?.reduceMotion;
    const path = p.path.length ? p.path : [this.pin, p.door];
    if (calm) {
      this.pin = p.door;
      this._placePin();
      await wait(500);
    } else {
      await this._walk(path);
    }
    this._walking = false;
    $('#mapPin').classList.add('arrived');
    await wait(calm ? 200 : 600);
    $('#mapPin').classList.remove('arrived');
    this.onEnterScene(sc);
  }
  _walk(path) {
    const seg = [];
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      const d = Math.hypot(path[i][0] - path[i - 1][0], (path[i][1] - path[i - 1][1]) * 0.5625);
      seg.push(d);
      total += d;
    }
    const ms = Math.max(1200, Math.min(3600, total * 55));
    const pin = $('#mapPin');
    pin.classList.add('walking');
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / ms);
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // 부드럽게 출발 · 멈춤
        let d = e * total;
        let i = 0;
        while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
        const a = path[i], b = path[i + 1];
        const k = seg[i] ? Math.min(1, d / seg[i]) : 1;
        this.pin = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
        this._placePin();
        if (t < 1) requestAnimationFrame(tick);
        else {
          pin.classList.remove('walking');
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });
  }

  // ── 4) 내 도장 ───────────────────────────────────
  async showStamps() {
    this.show('stamps');
    this.pushLive?.({ sceneId: null, sceneName: '내 도장', stepName: '', finished: false });
    const data = await this.api.get(`/api/students/${this.student.id}/stamps`);
    const size = data.boardSize;
    const boards = this.cfg.places
      .filter((p) => !p.home)
      .map((p) => {
        const sc = this.sceneById(p.scene);
        const n = data.boards[p.scene]?.length || 0;
        return boardHtml({ title: p.name, icon: sc?.emoji || '', n, size, say: `${p.name} 도장 ${n}개` });
      });
    const ef = data.effort;
    const effort = boardHtml({ title: '노력 도장', icon: '💪', n: ef.length, size, effort: true, say: `노력 도장 ${ef.length}개` });
    const recent = ef
      .slice(-4)
      .reverse()
      .map((e) => `<li class="tts">${e.icon} ${esc(e.label)}</li>`)
      .join('');
    $('#stampBoards').innerHTML = `${boards.join('')}${effort}`;
    $('#effortRecent').innerHTML = recent ? `<h3 class="tts">최근 노력 도장</h3><ul>${recent}</ul>` : '<p class="tts">다시 말해 달라고 하거나, 스스로 쉬기를 누르면 노력 도장을 받아요.</p>';
  }

  // ── 5) 연습이 끝나면: 도장 찍기 → 지도 ──────────────
  async ceremony(earned) {
    if (!earned) return this.showMap({ from: this.lastPlace });
    this._earned = earned;
    const calm = this.getSensory()?.reduceMotion;
    const p = this.cfg.places.find((x) => x.scene === earned.sceneId);
    const sc = this.sceneById(earned.sceneId);
    const size = 10;
    const n = earned.sceneTotal;
    const box = $('#ceremony');
    box.classList.toggle('calm', Boolean(calm));
    box.classList.remove('hidden');
    $('#ceremonyBoard').innerHTML = boardHtml({ title: p?.name || sc?.name, icon: sc?.emoji, n: n - 1, size, newAt: n, say: `${p?.name} 도장 ${n}개` });
    $('#ceremonyEffort').innerHTML = '';
    $('#ceremonyGo').classList.add('hidden');
    $('#ceremonyTitle').textContent = '도장을 받았어요!';
    await wait(calm ? 200 : 500);
    // 새 도장 찍기
    const slot = $('#ceremonyBoard .slot.new');
    slot?.classList.add('stamped');
    thump(this.getSensory());
    const cnt = n % size === 0 ? size : n % size;
    await this.say(`도장을 받았어요! ${p?.name} 도장이 ${cnt}개예요.`);
    // 노력 도장
    for (const e of earned.effort) {
      const li = document.createElement('li');
      li.className = 'effort-pop tts';
      li.innerHTML = `<span class="mini-stamp">${e.icon}</span>${esc(e.label)}`;
      $('#ceremonyEffort').append(li);
      thump(this.getSensory(), true);
      await this.say(`노력 도장! ${e.label}`);
    }
    $('#ceremonyGo').classList.remove('hidden');
    if (earned.sceneFull || earned.effortFull) {
      $('#ceremonyGo').textContent = '다음 ▶';
      $('#ceremonyGo').dataset.say = '다음';
    } else {
      $('#ceremonyGo').textContent = '🗺 지도로';
      $('#ceremonyGo').dataset.say = '지도로';
      clearTimeout(this._cerT);
      this._cerT = setTimeout(() => !box.classList.contains('hidden') && this._afterCeremony(), 9000);
    }
  }
  _afterCeremony() {
    clearTimeout(this._cerT);
    $('#ceremony').classList.add('hidden');
    const e = this._earned;
    if (e && (e.sceneFull || e.effortFull)) return this.celebrate(e);
    this.showMap({ from: this.lastPlace });
  }
  // 10개를 모았어요: 축하 화면 (움직임 줄이기면 움직이지 않아요, 소리는 이어폰 음량·소리 단계에 맞춰요)
  celebrate(e) {
    const sens = this.getSensory() || {};
    const box = $('#celebrate');
    box.classList.toggle('calm', Boolean(sens.reduceMotion));
    const p = this.cfg.places.find((x) => x.scene === e.sceneId);
    const what = e.sceneFull ? `${p?.name} 도장판` : '노력 도장판';
    $('#celebrateTitle').textContent = `${what}을 다 채웠어요!`;
    $('#celebrateSub').textContent = '도장 10개를 모았어요. 정말 꾸준히 연습했어요.';
    $('#confetti').innerHTML = sens.reduceMotion ? '' : Array.from({ length: 28 }, (_, i) => `<i style="--i:${i};--x:${(i * 37) % 100};--d:${(i % 5) * 0.25}s"></i>`).join('');
    box.classList.remove('hidden');
    this.pushLive?.({ sceneName: '도장판 완성 🎉' });
    fanfare(sens);
    this.say(`축하해요! ${what}을 다 채웠어요. 도장 10개를 모았어요.`);
  }
}

// 360도 사진의 한 부분을 잘라 보여 주기 (CSS 배경)
export function cutStyle(c) {
  const isPano = !c.img.includes('/map/');
  const ar = isPano ? 2 : 1344 / 756; // 그림 가로:세로
  const boxAr = 4 / 3;
  const w = c.w;
  const h = Math.min(0.95, (w * ar) / boxAr);
  const px = w >= 1 ? 50 : ((c.x / 100 - w / 2) / (1 - w)) * 100;
  const py = h >= 1 ? 50 : ((c.y / 100 - h / 2) / (1 - h)) * 100;
  return `background-image:url('${c.img}');background-size:${(100 / w).toFixed(1)}% auto;background-position:${clamp(px)}% ${clamp(py)}%`;
}
const clamp = (v) => Math.max(0, Math.min(100, v)).toFixed(1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function boardHtml({ title, icon, n, size, newAt = null, effort = false, say }) {
  // 지금 채우는 판 (10개를 넘으면 다음 판)
  const full = Math.floor(Math.max(0, (newAt ?? n) - 1) / size);
  const filled = newAt ? n - full * size : n === 0 ? 0 : n % size === 0 ? size : n % size;
  const slots = Array.from({ length: size }, (_, i) => {
    const isNew = newAt && i === newAt - 1 - full * size;
    const on = i < filled;
    return `<span class="slot${on ? ' on' : ''}${isNew ? ' new' : ''}${effort ? ' effort' : ''}"><span class="ink">${on || isNew ? icon : ''}</span></span>`;
  }).join('');
  const total = newAt ?? n;
  const done = Math.floor(total / size);
  return `<div class="board" data-say="${esc(say || title)}">
    <div class="board-head"><span class="board-icon">${icon}</span><b>${esc(title)}</b><span class="board-count">${total}개${done ? ` · 완성 ${done}판` : ''}</span></div>
    <div class="slots">${slots}</div>
  </div>`;
}

// 도장 '쿵' 소리 (합성음, 짧고 낮게). 소리 단계 0이면 아주 작게.
let actx;
function thump(sens = {}, soft = false) {
  try {
    actx ??= new AudioContext();
    const vol = Math.max(0.05, (sens.earVolume ?? 0.7) * (sens.soundLevel === 0 ? 0.35 : 1)) * (soft ? 0.5 : 1);
    const t = actx.currentTime;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(soft ? 520 : 180, t);
    o.frequency.exponentialRampToValueAtTime(soft ? 760 : 90, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35 * vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + 0.25);
  } catch {}
}
function fanfare(sens = {}) {
  try {
    actx ??= new AudioContext();
    const quiet = sens.soundLevel === 0 || sens.reduceMotion;
    const vol = Math.max(0.05, sens.earVolume ?? 0.7) * (quiet ? 0.4 : 1);
    const notes = quiet ? [523, 784] : [523, 659, 784, 1047, 784, 1047];
    notes.forEach((f, i) => {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      const t = actx.currentTime + i * 0.14;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16 * vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g).connect(actx.destination);
      o.start(t);
      o.stop(t + 0.45);
    });
  } catch {}
}

// ?mapEdit : 지도를 누르면 그 자리의 % 좌표를 보여 줘요 (town.json 고칠 때)
export function enableMapEdit() {
  $('#mapStage').addEventListener('click', (e) => {
    const r = $('#mapStage').getBoundingClientRect();
    const x = (((e.clientX - r.left) / r.width) * 100).toFixed(1);
    const y = (((e.clientY - r.top) / r.height) * 100).toFixed(1);
    console.log(`[${x}, ${y}]`);
    const n = $('#mapToast');
    n.textContent = `좌표: [${x}, ${y}]`;
    n.classList.remove('hidden');
  }, true);
}
