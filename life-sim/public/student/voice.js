// 소리 담당
// - 말하기(음성 합성, ko-KR): 안내 목소리와 NPC 목소리를 다르게 읽어요.
// - 듣기(음성 인식, ko-KR): 학생 말을 글자로 바꿔요.
// - 목소리 크기(Web Audio): 마이크 소리 크기를 재요. 녹음은 하지 않고, 숫자만 계산해요.

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

// 목소리 크기 기준 (dBFS, 추정값)
export const VOLUME_QUIET = -42;
export const VOLUME_LOUD = -14;
export function volumeLabel(db) {
  if (db == null) return null;
  if (db < VOLUME_QUIET) return '너무 작음';
  if (db > VOLUME_LOUD) return '너무 큼';
  return '적당함';
}

export class Voice {
  constructor() {
    this.sttSupported = Boolean(SR);
    this.ttsSupported = 'speechSynthesis' in window;
    this.level = 0; // 0~1, 화면 막대용
    this.db = -100;
    this.speaking = false;
    this.volume = 1; // 이어폰 음량에 맞춰요 (감각 설정)
    this.onSpeakChange = null; // (who, 말하는 중?) → 배경 소리 줄이기에 써요
    this._queue = Promise.resolve();
    this._voices = { guide: null, npc: null };
    if (this.ttsSupported) {
      const pick = () => this._pickVoices();
      pick();
      speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }

  _pickVoices() {
    const ko = speechSynthesis.getVoices().filter((v) => /ko(-|_)?KR|Korean|한국/i.test(v.lang + ' ' + v.name));
    if (!ko.length) return;
    const pref = (names) => ko.find((v) => names.some((n) => v.name.includes(n)));
    this._voices.guide = pref(['SunHi', 'Yuna', 'Heami', 'Google']) || ko[0];
    this._voices.npc = ko.find((v) => v !== this._voices.guide && /InJoon|Hyunsu|Male|남/i.test(v.name)) || ko.find((v) => v !== this._voices.guide) || ko[0];
  }

  // ── 말하기 ────────────────────────────────────────
  say(text, who = 'guide') {
    const job = this._queue.then(() => this._sayNow(text, who));
    this._queue = job.catch(() => {});
    return job;
  }

  _sayNow(text, who) {
    return new Promise((resolve) => {
      const clean = String(text).replace(/["“”「」]/g, '');
      // 음성이 없거나 끝 신호가 안 와도 멈추지 않도록, 예상 시간으로 마무리해요
      const est = 1200 + clean.length * 210;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        this.speaking = false;
        clearTimeout(timer);
        this.onSpeakChange?.(who, false);
        resolve();
      };
      const timer = setTimeout(finish, this.ttsSupported ? est * 1.8 + 1500 : est);
      this._finishCur = finish;
      this.speaking = true;
      this.onSpeakChange?.(who, true);
      if (!this.ttsSupported) return;
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'ko-KR';
      // 직원 말 빠르기: 연습 단계에 따라 (npcRate), 다시 묻기에 대답할 때는 한 번만 더 천천히 (slowOnce)
      u.rate = who === 'npc' ? (this.slowOnce ? 0.75 : this.npcRate || 0.88) : 0.92;
      if (who === 'npc') this.slowOnce = false;
      u.pitch = who === 'npc' ? 0.95 : 1.12;
      u.volume = Math.max(0.3, this.volume);
      const v = this._voices[who];
      if (v) u.voice = v;
      u.onend = finish;
      u.onerror = finish;
      speechSynthesis.speak(u);
      // 음성이 하나도 없는 환경이면 예상 시간만큼 기다려요
      if (!speechSynthesis.getVoices().length) {
        clearTimeout(timer);
        setTimeout(finish, est);
      }
    });
  }

  stopSpeaking() {
    if (this.ttsSupported) speechSynthesis.cancel();
    this._finishCur?.();
    this._queue = Promise.resolve();
    this.speaking = false;
  }

  // ── 마이크와 목소리 크기 ────────────────────────────
  async initMic() {
    if (this.stream) return true;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      });
    } catch (err) {
      console.warn('마이크를 쓸 수 없어요:', err.message);
      return false;
    }
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.audioCtx = ctx;
    const src = ctx.createMediaStreamSource(this.stream);
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    const tick = () => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const db = rms > 0 ? 20 * Math.log10(rms) : -100;
      this.db = db;
      this.level = Math.max(0, Math.min(1, (db + 60) / 50));
      this._onFrame?.(db, performance.now());
    };
    this._meter = setInterval(tick, 50);
    return true;
  }

  resumeAudio() {
    this.audioCtx?.resume?.();
  }

  // ── 듣기 ──────────────────────────────────────────
  // 한 번 들어요. 말이 없으면 null.
  // 돌려주는 값: { text, confidence, speechStartAt, volumeDb }
  listen({ onInterim, onSpeechStart } = {}) {
    if (!this.sttSupported) return Promise.reject(Object.assign(new Error('unsupported'), { code: 'unsupported' }));
    this.stopListening();
    return new Promise((resolve, reject) => {
      const rec = new SR();
      rec.lang = 'ko-KR';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      this._rec = rec;

      let speechStartAt = null;
      let loudFrames = 0;
      let energy = 0;
      let frames = 0;
      let finalText = '';
      let confidence = null;
      let settled = false;

      const markStart = (t) => {
        if (speechStartAt == null) {
          speechStartAt = t;
          onSpeechStart?.(t);
        }
      };
      // 마이크 소리로 말 시작 시각과 크기를 재요
      this._onFrame = (db, t) => {
        if (db > -48) {
          loudFrames++;
          if (loudFrames >= 3) markStart(t - 100);
        } else loudFrames = 0;
        if (speechStartAt != null && db > -55) {
          energy += Math.pow(10, db / 10);
          frames++;
        }
      };
      const settle = (val, err) => {
        if (settled) return;
        settled = true;
        this._onFrame = null;
        this._rec = null;
        if (err) reject(err);
        else resolve(val);
      };
      rec.onspeechstart = () => markStart(performance.now());
      rec.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            finalText += r[0].transcript;
            confidence = r[0].confidence;
          } else interim += r[0].transcript;
        }
        if (speechStartAt == null && (interim || finalText)) markStart(performance.now() - 400);
        onInterim?.((finalText + interim).trim());
      };
      rec.onerror = (e) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return; // onend에서 정리
        settle(null, Object.assign(new Error(e.error), { code: e.error }));
      };
      rec.onend = () => {
        const text = finalText.trim();
        if (!text) return settle(null);
        const volumeDb = frames ? 10 * Math.log10(energy / frames) : null;
        settle({ text, confidence: typeof confidence === 'number' ? confidence : null, speechStartAt, volumeDb });
      };
      try {
        rec.start();
      } catch (err) {
        settle(null, Object.assign(err, { code: 'start-failed' }));
      }
    });
  }

  stopListening() {
    if (this._rec) {
      try {
        this._rec.abort();
      } catch {}
    }
  }
}
