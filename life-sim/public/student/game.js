// 장면 진행 담당
// - 단계마다 '할 일'을 보여 주고 읽어 줘요.
// - 말하기 단계: NPC가 말하고 → 학생이 말하면 → 서버(AI)가 대답과 분석을 돌려줘요.
// - 힌트: 8초 동안 말이 없으면 1단계 힌트, 그래도 어려우면 2단계(따라 말할 예시)
// - 단계 결과: 힌트 없이 = 혼자 / 1단계 힌트 = 힌트 / 2단계 힌트 = 도움
// - 잠깐 쉬기: 모든 소리와 힌트 시계를 멈추고, 다시 하기를 누르면 멈춘 곳부터 이어 가요.
//   쉬는 시간은 '말 시작까지 걸린 시간'에 넣지 않아요.
import { volumeLabel } from './voice.js';

const HINT_SPEAK_MS = 8000;
const HINT_MOVE_MS = 12000;
const RESULTS = ['혼자', '힌트', '도움'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Game {
  constructor({ world, voice, ui, api, scene, module, session, student, textMode, ambience }) {
    Object.assign(this, { world, voice, ui, api, scene, module, session, student, ambience });
    this.inputMode = textMode ? 'text' : 'voice';
    this.i = -1;
    this.token = 0;
    this.results = [];
    this.hintsTotal = 0;
    this.finished = false;
    this.activeNpc = null; // 장면이 바꿀 수 있어요 (예: 경찰관 / 가게 직원)
    this.pause = null;
    this.last = {};
    this.brk = null; // 쉬는 중이면 { t0, promise, resolve, ... }
    this.breakCount = 0;
    this.volumeDownCount = 0;
    this._hintArm = null; // 다시 하기 뒤에 힌트 시계를 다시 켜려고 기억해요
    this.reaskCount = 0; // 다시 묻기 ("다시 말해 주세요"): 좋은 행동
    // 연습 단계: 1~2 천천히 끝까지, 3~4 실제처럼 빠르고 짧게
    this.level = session.level || 2;
    this.voice.npcRate = { 1: 0.78, 2: 0.86, 3: 1.0, 4: 1.1 }[this.level] || 0.88;
    this.world.onTap = (hit) => this.onTap(hit);
    this.world.onFrame((dt) => this._tick(dt));
  }

  get step() {
    return this.scene.steps[this.i];
  }
  get behavior() {
    return this.module.steps?.[this.step?.id] || {};
  }

  start() {
    this.startStep(0);
  }

  // ── 단계 시작 ─────────────────────────────────────
  async startStep(i) {
    this.i = i;
    const token = ++this.token;
    const step = this.step;
    this.st = { startedAt: new Date().toISOString(), startedMs: Date.now(), hintLevel: 0, done: false, misses: 0 };
    this.waitingSince = null;
    this._hintArm = null;
    this.ui.setTask(step, i, this.scene.steps.length);
    this.ui.hideHint();
    this.ui.setAction(null);
    this.ui.setMic(step.type === 'speak' ? 'wait' : 'off');
    this.world.clearHighlight();
    // 계산대 단계(말하기·계산)가 아니면 대화 화면을 닫고 3D로 돌아가요
    if (step.type !== 'speak' && step.type !== 'action') this.ui.exitTalk?.();
    this.behavior.start?.(this);
    this.pushLive();

    await this.guide(step.task, 'task');
    if (token !== this.token) return;
    this.promptEndAt = performance.now();

    if (step.type === 'speak') this.runSpeak(token);
    else {
      if (step.type === 'action') this.ui.setAction(step.actionLabel, () => this.doAction());
      // 장면이 직접 힌트 시작 시점을 정할 수도 있어요 (예: 내 번호를 부른 뒤부터)
      if (step.type !== 'wait' && !this.behavior.manualHints) this.armMoveHint(token);
    }
  }

  // ── 말하기 단계 ───────────────────────────────────
  npcIdFor(step = this.step) {
    return this.activeNpc && this.scene.npcs[this.activeNpc] && step.npc && !this.module.fixedNpc ? this.activeNpc : step.npc;
  }
  nearNpc(id) {
    const n = this.world.npcs[id];
    if (!n) return true;
    return this.world.distTo(n.stand.x, n.stand.z) < 1.2;
  }

  async runSpeak(token) {
    const step = this.step;
    const npcId = this.npcIdFor(step);
    if (!this.nearNpc(npcId)) {
      if (step.approach) this.ui.setSubTask(step.approach);
      this.armMoveHint(token, { approachNpc: npcId });
      const ok = await this.waitUntil(() => this.nearNpc(npcId) && !this.world.walking, token);
      if (!ok) return;
      this.clearHintTimer();
      this.ui.setSubTask('');
      this.world.clearHighlight();
    }
    const n = this.world.npcs[npcId];
    if (n && this.world.faceNpc) this.world.faceNpc(npcId);
    else if (n) this.world.faceTo(n.obj.position.x, n.obj.position.z);
    // 직원 앞에 도착 → 사진 대화 화면으로 (사진이 있는 장면만)
    if (this.ui.hasTalk?.(npcId)) {
      const r = await this.ui.enterTalk(npcId);
      if (r === true) await sleep(this.world.reduceMotion ? 0 : 650);
      if (token !== this.token) return;
    }
    if (step.npcOpening) {
      await this.npcSay(npcId, step.npcOpening);
      if (token !== this.token) return;
    }
    this.promptEndAt = performance.now();
    this.waitingSince = Date.now();
    this.pushLive();
    this.listenLoop(token);
  }

  async listenLoop(token) {
    this.armSpeakHint(token);
    while (token === this.token) {
      if (this.brk) {
        this.ui.setMic('wait');
        await this.brk.promise;
        continue;
      }
      if (this.pause) {
        this.ui.setMic('wait');
        await this.pause;
        continue;
      }
      let r = null;
      if (this.inputMode === 'text') {
        this.ui.setMic('typing');
        r = await this.ui.waitTyped(() => this.onSpeechStart(token));
      } else {
        this.ui.setMic('listening');
        const began = performance.now();
        try {
          r = await this.voice.listen({
            onInterim: (t) => this.ui.interim(t),
            onSpeechStart: () => this.onSpeechStart(token),
          });
        } catch (err) {
          console.warn('음성 인식 오류:', err.code || err.message);
          this.inputMode = 'text';
          this.ui.notice('음성 인식을 쓸 수 없어서 글자로 입력해요. (크롬 브라우저를 권해요)');
          continue;
        }
        if (!r && performance.now() - began < 400) await sleep(400); // 너무 빨리 다시 켜지지 않게
      }
      if (token !== this.token) return;
      if (!r || !r.text) continue;
      const done = await this.handleUtterance(r, token);
      if (done || token !== this.token) return;
      this.armSpeakHint(token);
    }
  }

  onSpeechStart(token) {
    if (token !== this.token) return;
    this.waitingSince = null;
    this.clearHintTimer();
    this.ui.setMic('hearing');
  }

  async handleUtterance(r, token) {
    const step = this.step;
    const npcId = this.npcIdFor(step);
    const latencySec =
      r.speechStartAt && this.promptEndAt ? Math.max(0, (r.speechStartAt - this.promptEndAt) / 1000) : null;
    const vLabel = volumeLabel(r.volumeDb);
    this.ui.meSay(r.text);
    this.ui.setMic('thinking');
    this.last = { utterance: r.text };
    this.pushLive({ micState: 'thinking' });

    let resp;
    try {
      resp = await this.api.post(`/api/sessions/${this.session.id}/turn`, {
        stepId: step.id,
        npcId,
        text: r.text,
        confidence: r.confidence,
        latencySec,
        volumeDb: r.volumeDb,
        volumeLabel: vLabel,
        hintLevel: this.st.hintLevel,
      });
    } catch (err) {
      console.warn(err);
      await this.npcSay(npcId, '미안해요. 잘 못 들었어요. 다시 말해 줄래요?', { log: false });
      this.promptEndAt = performance.now();
      return false;
    }
    if (token !== this.token) return true;
    const a = resp.analysis;
    this.last = { utterance: r.text, fit: a.fit, latency: a.latencySec, volume: a.volumeLabel, clarity: a.clarityLabel };
    this.pushLive();
    if (resp.reask) {
      this.reaskCount++;
      this.voice.slowOnce = true;
      this.ui.praise?.('👍 다시 물어본 것, 아주 잘했어요!');
      this.pushLive();
    }
    await this.npcSay(npcId, resp.npcSay, { log: false });
    if (token !== this.token) return true;
    this.promptEndAt = performance.now();
    this.waitingSince = resp.stepDone ? null : Date.now();
    if (resp.stepDone) {
      this.completeStep({ npcSpoke: true });
      return true;
    }
    if (a.fit === '맞지 않음') {
      this.st.misses++;
      this.pushLive();
      await this.giveHint(token);
    }
    return false;
  }

  // ── 힌트 ──────────────────────────────────────────
  clearHintTimer() {
    clearTimeout(this.hintTimer);
    this.hintTimer = null;
  }
  armSpeakHint(token) {
    this.clearHintTimer();
    if (this.brk) return;
    this._hintArm = { kind: 'speak', token };
    // 2단계 힌트 뒤에는 조금 더 기다렸다가 예시를 다시 읽어 줘요
    const ms = this.st.hintLevel === 2 ? HINT_SPEAK_MS * 2 : HINT_SPEAK_MS;
    this.hintTimer = setTimeout(() => this.giveHint(token, { interrupt: true }), ms);
  }
  armMoveHint(token, opts = {}) {
    this.clearHintTimer();
    if (this.brk) return;
    this._hintArm = { kind: 'move', token, opts };
    this.hintTimer = setTimeout(async () => {
      if (token !== this.token) return;
      await this.giveHint(token, opts);
      if (token === this.token && this.st.hintLevel < 2) this.armMoveHint(token, opts);
    }, HINT_MOVE_MS);
  }

  // 잘못된 행동(예: 우유 대신 주스, 빨간불에 건너기) → 부드럽게 안내 + 힌트 단계 올리기
  async wrongAction(message, { level } = {}) {
    const token = this.token;
    this.ui.showHint(1, message);
    await this.guide(message, 'hint1');
    if (token !== this.token) return;
    this.st.hintLevel = Math.max(this.st.hintLevel, level ?? 1);
    this.hintsTotal++;
    this.pushLive();
  }

  async giveHint(token, { interrupt, approachNpc } = {}) {
    if (token !== this.token || this.st.done) return;
    const step = this.step;
    const level = Math.min(2, this.st.hintLevel + 1);
    const repeat = this.st.hintLevel === 2;
    this.st.hintLevel = level;
    if (!repeat) this.hintsTotal++;
    this.pushLive();

    let resolvePause;
    if (interrupt || step.type === 'speak') {
      this.pause = new Promise((r) => (resolvePause = r));
      this.voice.stopListening();
    }
    try {
      if (level === 1) {
        const text = approachNpc && step.approach ? step.approach : step.hint1;
        this.ui.showHint(1, text);
        await this.guide(text, 'hint1');
      } else if (step.type === 'speak' && !approachNpc) {
        this.ui.showHint(2, step.hint2, { follow: true });
        await this.guide(`따라 말해 보세요. ${step.hint2}`, 'hint2');
      } else {
        this.ui.showHint(2, step.hint2);
        const target = approachNpc ? this.world.npcs[approachNpc]?.obj : this.behavior.hintTarget?.(this);
        if (step.type === 'action') this.ui.glowAction(true);
        // 360도 사진 화면은 highlight 안에서 돌아보기까지 해요 (true를 돌려줘요)
        if (target && !this.world.highlight(target)) {
          // 목표 쪽으로 천천히 고개를 돌려 줘요
          const tp = target.isObject3D ? target.getWorldPosition(target.position.clone()) : target;
          if (target.isObject3D && target.children.length) {
            const c = new (target.position.constructor)();
            let k = 0;
            target.traverse((o) => { if (o.isMesh) { const w = o.getWorldPosition(o.position.clone()); c.add(w); k++; } });
            if (k) c.divideScalar(k);
            this.world.faceTo(c.x, c.z);
          } else this.world.faceTo(tp.x, tp.z);
        }
        await this.guide(step.hint2, 'hint2');
      }
    } finally {
      this.pause = null;
      resolvePause?.();
    }
    // 2단계 뒤에도 말이 없으면 예시를 한 번 더 읽어 줘요 (단계는 그대로)
    if (token === this.token && step.type === 'speak' && interrupt) this.armSpeakHint(token);
  }

  // ── 교사가 바로 돕기 (교사 화면에서 보낸 것) ──────────────
  // 힌트: 교사가 쓴 문장을 직원이 말해 줘요. 이 단계는 '힌트' 결과로 기록돼요.
  async teacherHint(text) {
    if (this.finished || !this.step || this.st?.done) return;
    if (this.brk) this.endBreak();
    const token = this.token;
    this.clearHintTimer();
    this.st.hintLevel = Math.max(1, this.st.hintLevel);
    this.teacherHelps = (this.teacherHelps || 0) + 1;
    let resolvePause;
    this.pause = new Promise((r) => (resolvePause = r));
    this.voice.stopListening();
    this.ui.cancelTyped?.();
    try {
      const npcId = this.npcIdFor();
      if (this.step.type === 'speak' && npcId && this.nearNpc(npcId)) await this.npcSay(npcId, text, { log: false });
      else {
        this.ui.showHint(1, text);
        await this.guide(text, 'teacher', { log: false });
      }
    } finally {
      this.pause = null;
      resolvePause();
    }
    if (token !== this.token) return;
    this.promptEndAt = performance.now();
    if (this.step.type === 'speak') {
      this.waitingSince = Date.now();
      this.armSpeakHint(token);
    }
    this.pushLive();
  }
  // 난이도 한 단계 낮추기: 직원이 더 천천히, 끝까지 말해요 (남은 단계의 말도 바꿔요)
  teacherEasier(to, stepDefs) {
    this.level = to;
    this.voice.npcRate = { 1: 0.78, 2: 0.86, 3: 1.0, 4: 1.1 }[to] || 0.88;
    this.teacherHelps = (this.teacherHelps || 0) + 1;
    if (Array.isArray(stepDefs)) {
      const byId = Object.fromEntries(stepDefs.map((d) => [d.id, d]));
      this.scene.steps = this.scene.steps.map((st, k) => (k > this.i && byId[st.id] ? byId[st.id] : k === this.i && byId[st.id] ? { ...st, npcSimple: byId[st.id].npcSimple, npcRedirect: byId[st.id].npcRedirect } : st));
    }
    this.pushLive();
  }

  // ── 다시 듣기 ──────────────────────────────────────
  async replay() {
    if (this.finished || !this.step) return;
    this.clearHintTimer();
    let resolvePause;
    this.pause = new Promise((r) => (resolvePause = r));
    this.voice.stopListening();
    this.voice.stopSpeaking();
    try {
      await this.guide(this.step.task, 'task', { log: false });
      if (this.st.hintLevel === 2 && this.step.type === 'speak') await this.guide(`따라 말해 보세요. ${this.step.hint2}`, 'hint2', { log: false });
      if (this.step.type === 'speak' && this.lastNpcLine && this.nearNpc(this.npcIdFor())) {
        await this.npcSay(this.npcIdFor(), this.lastNpcLine, { log: false });
      }
    } finally {
      this.pause = null;
      resolvePause();
    }
    if (this.step.type === 'speak') this.armSpeakHint(this.token);
  }

  // ── 누르기와 걷기 ──────────────────────────────────
  onTap(hit) {
    if (this.finished) return;
    if (hit.kind === 'floor') {
      if (this.behavior.floorTap?.(this, hit.point) === true) return;
      this.world.walkTo(hit.point.x, hit.point.z);
      return;
    }
    const id = hit.id;
    const obj = hit.object;
    // 걸어가지 않고 바로 반응해야 하는 물건 (예: 모르는 사람의 차)
    if (this.behavior.instantTap?.(this, id) === true) return;
    const opts = obj.userData.tapOpts || {};
    const pos = obj.getWorldPosition ? obj.position : hit.point;
    if (id.startsWith('npc:')) {
      const npcId = id.slice(4);
      const n = this.world.npcs[npcId];
      if (this.behavior.npcTap?.(this, npcId) === true) return;
      this.world.walkTo(n.stand.x, n.stand.z, () => this.world.faceTo(n.obj.position.x, n.obj.position.z));
      return;
    }
    const act = () => {
      this.world.faceTo(hit.point.x, hit.point.z);
      this.behavior.tap?.(this, id, hit);
    };
    if (opts.stand) {
      if (this.world.distTo(opts.stand.x, opts.stand.z) > 0.5) this.world.walkTo(opts.stand.x, opts.stand.z, act);
      else act();
    } else if (this.world.distTo(hit.point.x, hit.point.z) > 2.2) {
      const p = this.world.player.pos;
      const dx = p.x - hit.point.x;
      const dz = p.z - hit.point.z;
      const d = Math.hypot(dx, dz);
      this.world.walkTo(hit.point.x + (dx / d) * 1.2, hit.point.z + (dz / d) * 1.2, act);
    } else act();
    void pos;
  }

  async doAction() {
    const npcId = this.npcIdFor();
    const n = this.world.npcs[npcId];
    if (n && !this.nearNpc(npcId)) {
      this.world.walkTo(n.stand.x, n.stand.z, () => {
        this.world.faceTo(n.obj.position.x, n.obj.position.z);
        this.doAction();
      });
      return;
    }
    if (this.ui.hasTalk?.(npcId)) await this.ui.enterTalk(npcId);
    this.ui.setAction(null);
    this.completeStep();
  }

  setInventory(text) {
    this.ui.setInventory(text);
  }

  // ── 단계 끝 ───────────────────────────────────────
  async completeStep({ npcSpoke = false } = {}) {
    if (this.st.done) return;
    this.st.done = true;
    const token = ++this.token;
    this.clearHintTimer();
    this._hintArm = null;
    this.voice.stopListening();
    this.world.clearHighlight();
    this.ui.hideHint();
    this.ui.glowAction(false);
    this.ui.setSubTask('');
    const step = this.step;
    const result = RESULTS[this.st.hintLevel];
    this.results.push({ stepId: step.id, name: step.name, result });
    this.ui.stepDone(result, this.i);
    this.api
      .post(`/api/sessions/${this.session.id}/step`, {
        stepId: step.id,
        result,
        hintMax: this.st.hintLevel,
        startedAt: this.st.startedAt,
        endedAt: new Date().toISOString(),
      })
      .catch(console.warn);
    this.pushLive();
    this.behavior.done?.(this);
    if (!npcSpoke && step.npcOnDone) await this.npcSay(this.npcIdFor(step), step.npcOnDone);
    await sleep(500);
    if (token !== this.token) return;
    if (this.i + 1 < this.scene.steps.length) this.startStep(this.i + 1);
    else this.finish();
  }

  async finish() {
    this.finished = true;
    this.ambience?.stop();
    this.ui.exitTalk?.();
    this.ui.setMic('off');
    this.ui.setAction(null);
    const end = await this.api.post(`/api/sessions/${this.session.id}/end`, { completed: true }).catch(() => null);
    this.pushLive({ finished: true });
    this.ui.showDone(this.results, this.scene.safety, end?.earned);
    await this.guide('잘했어요! 장면을 끝까지 해냈어요.', 'done', { log: false });
    // 안전 문구 (예: 약국 - 약은 보호자나 선생님과 함께 먹어요)
    if (this.scene.safety && !this.brk) this.guide(this.scene.safety, 'safety', { log: false });
  }

  quit() {
    this.token++;
    this.finished = true;
    if (this.brk) this.endBreak();
    this.ambience?.stop();
    this.clearHintTimer();
    this.voice.stopListening();
    this.voice.stopSpeaking();
    this.ui.cancelTyped?.();
    if (!this.results.length || this.results.length < this.scene.steps.length) {
      this.api.post(`/api/sessions/${this.session.id}/end`, { completed: false }).catch(() => {});
    }
    this.pushLive({ online: true, finished: false, sceneId: null, sceneName: '동네 지도', stepName: '' });
  }

  // ── 말하기 도우미 ──────────────────────────────────
  async npcSay(npcId, text, { log = true } = {}) {
    this.lastNpcLine = text;
    this.world.setSpeaking(npcId, true);
    this.ui.talkSpeaking?.(true);
    this.ui.npcSay(npcId, this.scene.npcs[npcId]?.name || this.module.npcNames?.[npcId] || '직원', text);
    if (log) this.api.post(`/api/sessions/${this.session.id}/log`, { speaker: 'npc', text, stepId: this.step?.id, kind: 'npc' }).catch(() => {});
    this.pushLive({ micState: 'npc' });
    await this.say(text, 'npc');
    this.world.setSpeaking(npcId, false);
    this.ui.talkSpeaking?.(false);
  }

  async guide(text, kind, { log = true } = {}) {
    if (log) this.api.post(`/api/sessions/${this.session.id}/log`, { speaker: 'guide', text, stepId: this.step?.id, kind }).catch(() => {});
    this.ui.guideSpeaking(true);
    await this.say(text, 'guide');
    this.ui.guideSpeaking(false);
  }

  // 말하는 중에 쉬기를 누르면, 다시 하기 뒤에 그 말을 처음부터 다시 해요
  async say(text, who) {
    for (let tries = 0; tries < 3; tries++) {
      if (this.brk) await this.brk.promise;
      if (this.finished && who === 'npc') return;
      const n = this.breakCount;
      await this.voice.say(text, who);
      if (n === this.breakCount && !this.brk) return;
    }
  }

  // ── 잠깐 쉬기 ───────────────────────────────────────
  startBreak() {
    if (this.brk || this.finished) return false;
    let resolve;
    const promise = new Promise((r) => (resolve = r));
    this.brk = { t0: performance.now(), promise, resolve, wasArmed: this.hintTimer != null, stepId: this.step?.id };
    this.breakCount++;
    this.clearHintTimer();
    this.voice.stopListening();
    this.voice.stopSpeaking();
    this.ui.cancelTyped?.();
    this.ambience?.pause();
    this.pushLive({ onBreak: true });
    return true;
  }
  endBreak() {
    const b = this.brk;
    if (!b) return 0;
    const ms = performance.now() - b.t0;
    this.brk = null;
    // 쉬는 시간은 말 시작까지 걸린 시간 · 같은 단계에 머문 시간에서 빼요
    if (this.promptEndAt) this.promptEndAt += ms;
    if (this.st) this.st.startedMs += ms;
    this.ambience?.unpause();
    this.api.post(`/api/sessions/${this.session.id}/sensory`, { kind: 'break', sec: Math.round(ms / 1000), stepId: b.stepId }).catch(() => {});
    const arm = this._hintArm;
    const canArm = arm && arm.token === this.token && !this.st?.done && !this.hintTimer;
    if (canArm && (b.wasArmed || arm.kind === 'move')) {
      if (arm.kind === 'speak') this.armSpeakHint(arm.token);
      else this.armMoveHint(arm.token, arm.opts);
    }
    b.resolve();
    this.pushLive({ onBreak: false });
    return ms;
  }

  // ── 스스로 소리 줄이기 (좋은 행동으로 기록해요) ──────────
  volumeDown() {
    const from = this.ambience?.level ?? 0;
    if (from <= 0) return false;
    const to = from - 1;
    this.ambience.setLevel(to);
    this.volumeDownCount++;
    this.api.post(`/api/sessions/${this.session.id}/sensory`, { kind: 'volumeDown', from, to, stepId: this.step?.id }).catch(() => {});
    this.pushLive();
    return to;
  }

  // 화면 단순하게: 지금 해야 할 목표 (누를 곳 · 갈 곳 · 말할 사람)
  goalTarget() {
    if (this.finished || !this.step || this.st?.done) return null;
    const step = this.step;
    if (step.type === 'speak' || step.type === 'action') {
      const n = this.world.npcs[this.npcIdFor(step)];
      if (n) return n.obj;
    }
    return this.behavior.hintTarget?.(this) || null;
  }

  waitUntil(cond, token) {
    return new Promise((resolve) => {
      const off = this.world.onFrame(() => {
        if (token !== this.token) {
          off();
          resolve(false);
        } else if (cond()) {
          off();
          resolve(true);
        }
      });
    });
  }

  _tick(dt) {
    if (this.finished || !this.step || this.st?.done) return;
    this.behavior.tick?.(this, dt);
  }

  // ── 교사 화면으로 실시간 전달 ───────────────────────
  pushLive(extra = {}) {
    const step = this.step;
    this.api
      .post('/api/live', {
        studentId: this.student.id,
        sessionId: this.session.id,
        sceneId: this.scene.id,
        sceneName: this.scene.name,
        stepIndex: this.i,
        stepCount: this.scene.steps.length,
        stepNames: this.scene.steps.map((x) => x.name),
        stepName: step?.name || '',
        stepId: step?.id || null,
        misses: this.st?.misses || 0,
        waitingSince: this.waitingSince || null,
        teacherHelps: this.teacherHelps || 0,
        stepType: step?.type,
        stepStartedAt: this.st?.startedMs,
        hintLevel: this.st?.hintLevel || 0,
        hintsTotal: this.hintsTotal,
        results: this.results.map((r) => r.result),
        lastUtterance: this.last.utterance || null,
        lastFit: this.last.fit || null,
        lastLatency: this.last.latency ?? null,
        lastVolume: this.last.volume || null,
        lastClarity: this.last.clarity || null,
        micState: this.ui.micState,
        soundLevel: this.ambience?.level ?? null,
        onBreak: Boolean(this.brk),
        breaks: this.breakCount,
        volumeDowns: this.volumeDownCount,
        reasks: this.reaskCount,
        level: this.level,
        eventName: this.session.event?.name || null,
        online: true,
        finished: this.finished,
        ...extra,
      })
      .catch(() => {});
  }
}
