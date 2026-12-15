// 배경 소리 담당 (감각 설정)
// - 모든 소리는 Web Audio로 직접 만들어요. 녹음 파일을 쓰지 않아서 저작권 걱정이 없어요. (CREDITS.md)
// - 소리 단계 0~3: 0 조용함 / 1 냉장고 웅웅 + 가끔 계산대 삑 / 2 +잔잔한 가게 음악 + 문 차임 / 3 +사람 웅성거림·발소리 + 갑작스러운 소리
// - 소리마다 따로 음량이 있어요(layer gain). 직원이 말하거나 학생이 말할 때는 배경 소리를 자동으로 줄여요(ducking).
// - 장면마다 어울리는 소리가 달라요 (SCENE_SOUNDS).

const LEVEL_NAMES = ['소리 없음', '조용한 소리', '보통 소리', '시끄러운 소리'];
export const SOUND_LEVEL_INFO = [
  { name: '0단계 · 소리 없음', desc: '배경 소리가 없어요.' },
  { name: '1단계 · 조용함', desc: '냉장고 웅웅 소리, 가끔 계산대 삑 소리' },
  { name: '2단계 · 보통', desc: '1단계 + 잔잔한 가게 음악, 문 열릴 때 딩동' },
  { name: '3단계 · 시끄러움', desc: '2단계 + 사람들 웅성거림·발소리, 갑자기 물건 떨어지는 소리' },
];
export { LEVEL_NAMES };

// 장면별 소리 묶음: 단계 n은 1~n 단계의 소리를 모두 틀어요. [소리 이름, 음량]
const SCENE_SOUNDS = {
  store: {
    1: [['fridgeHum', 0.5], ['registerBeep', 0.35]],
    2: [['music', 0.32], ['doorChime', 0.4]],
    3: [['murmur', 0.5], ['footsteps', 0.45], ['drop', 0.55]],
  },
  burger: {
    1: [['fryerHum', 0.45], ['orderBeep', 0.3]],
    2: [['music', 0.36], ['doorChime', 0.35]],
    3: [['murmur', 0.6], ['footsteps', 0.4], ['trayDrop', 0.55]],
  },
  pharmacy: {
    1: [['acHum', 0.45], ['numberDing', 0.3]],
    2: [['music', 0.26], ['doorChime', 0.35]],
    3: [['murmur', 0.45], ['footsteps', 0.45], ['drop', 0.45]],
  },
  crosswalk: {
    1: [['traffic', 0.5], ['birds', 0.3]],
    2: [['carPass', 0.45], ['busBrake', 0.25]],
    3: [['murmur', 0.4], ['footsteps', 0.5], ['horn', 0.35]],
  },
};
SCENE_SOUNDS.default = SCENE_SOUNDS.store;

const DUCK_TO = 0.3; // 말할 때 배경 소리를 30%로 줄여요 (약 -10 dB)
const rand = (a, b) => a + Math.random() * (b - a);

export class Ambience {
  constructor() {
    this.level = 0;
    this.sceneId = 'store';
    this.volume = 0.7; // 이어폰 음량 (학생마다 저장)
    this.running = false;
    this.layers = [];
    this._duckReasons = new Set();
  }

  _ensure() {
    if (this.ctx) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx = ctx;
    this.master = ctx.createGain(); // 이어폰 음량
    this.master.gain.value = this.volume;
    this.duck = ctx.createGain(); // 말할 때 줄이기
    this.bus = ctx.createGain(); // 쉬기 때 끄기
    this.bus.gain.value = 1;
    this.meter = ctx.createAnalyser(); // 점검용 소리 크기 측정
    this.meter.fftSize = 2048;
    this.bus.connect(this.duck).connect(this.master);
    this.master.connect(ctx.destination);
    this.master.connect(this.meter);
    // 흰 소음 1개를 만들어 두고 여러 소리가 나눠 써요
    const len = ctx.sampleRate * 2;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    // 갈색 소음 (낮게 웅웅)
    const bb = ctx.createBuffer(1, len, ctx.sampleRate);
    const bd = bb.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      bd[i] = last * 0.8;
    }
    this.brownBuf = bb;
  }

  resume() {
    this._ensure();
    return this.ctx.resume?.();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
  }

  // 장면과 단계를 정하고 틀어요
  start(sceneId, level) {
    this._ensure();
    this.ctx.resume?.();
    this.sceneId = sceneId;
    this.stop();
    this.running = true;
    this.bus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.bus.gain.setValueAtTime(0, this.ctx.currentTime);
    this.bus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.4);
    this.setLevel(level);
  }

  setLevel(level) {
    this._ensure();
    this.level = Math.max(0, Math.min(3, level | 0));
    if (!this.running) return;
    const set = SCENE_SOUNDS[this.sceneId] || SCENE_SOUNDS.default;
    const want = [];
    for (let l = 1; l <= this.level; l++) want.push(...(set[l] || []));
    const wantNames = new Set(want.map((w) => w[0]));
    // 필요 없어진 소리는 천천히 끄고
    this.layers = this.layers.filter((L) => {
      if (wantNames.has(L.name)) return true;
      L.stop();
      return false;
    });
    // 새로 필요한 소리는 켜요
    for (const [name, vol] of want) {
      if (this.layers.find((L) => L.name === name)) continue;
      const make = GEN[name];
      if (!make) continue;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, this.ctx.currentTime);
      g.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.6);
      g.connect(this.bus);
      const inner = make(this, g);
      const L = {
        name,
        gain: g,
        stop: () => {
          const t = this.ctx.currentTime;
          g.gain.cancelScheduledValues(t);
          g.gain.setTargetAtTime(0, t, 0.25);
          inner.stop?.();
          setTimeout(() => g.disconnect(), 1500);
        },
      };
      this.layers.push(L);
    }
  }

  stop() {
    for (const L of this.layers) L.stop();
    this.layers = [];
    this.running = false;
  }

  // 쉬기: 모든 소리를 바로 멈춰요 → 다시 하기에서 같은 단계로 다시 켜요
  pause() {
    if (!this.ctx) return;
    this._paused = { level: this.level, running: this.running };
    // 바로 조용해지게 (서서히 줄이지 않아요)
    this.bus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.bus.gain.setValueAtTime(0, this.ctx.currentTime);
    this.stop();
  }
  unpause() {
    if (!this._paused) return;
    const p = this._paused;
    this._paused = null;
    if (p.running) this.start(this.sceneId, p.level);
  }

  // 말할 때 배경 소리 줄이기 (이유별로: 'npc', 'guide', 'student')
  setDuck(reason, on) {
    if (on) this._duckReasons.add(reason);
    else this._duckReasons.delete(reason);
    if (!this.ctx) return;
    const target = this._duckReasons.size ? DUCK_TO : 1;
    this.duck.gain.setTargetAtTime(target, this.ctx.currentTime, target < 1 ? 0.08 : 0.35);
  }
  get ducked() {
    return this._duckReasons.size > 0;
  }

  // 점검용: 지금 나가는 소리 크기 (dBFS)
  measureDb() {
    if (!this.meter) return -100;
    const buf = new Float32Array(this.meter.fftSize);
    this.meter.getFloatTimeDomainData(buf);
    let s = 0;
    for (const v of buf) s += v * v;
    const rms = Math.sqrt(s / buf.length);
    return rms > 0 ? 20 * Math.log10(rms) : -100;
  }

  // 시험 소리 (이어폰 확인용): 짧은 '딩동' + 잠깐 배경 소리
  // 목표 소리 (진동벨, 보행 신호음): 배경 소리 단계와 상관없이 들려요. 이어폰 음량만 따라요.
  oneShot(name) {
    this._ensure();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const ctx = this.ctx;
    const t0 = ctx.currentTime + 0.03;
    const out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(this.master);
    const tone = (f, a, b, type = 'sine', v = 0.3) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0, a);
      g.gain.linearRampToValueAtTime(v, a + 0.01);
      g.gain.setValueAtTime(v, b - 0.02);
      g.gain.linearRampToValueAtTime(0, b);
      o.connect(g).connect(out);
      o.start(a);
      o.stop(b + 0.05);
    };
    if (name === 'buzz') {
      // 드르르 (낮은 떨림) + 삐삐
      for (let k = 0; k < 3; k++) {
        const a = t0 + k * 0.5;
        const o = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        const g = ctx.createGain();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        o.type = 'square';
        o.frequency.value = 150;
        lfo.frequency.value = 28;
        lg.gain.value = 0.18;
        lfo.connect(lg).connect(g.gain);
        g.gain.value = 0.18;
        o.connect(lp).connect(g).connect(out);
        o.start(a);
        lfo.start(a);
        o.stop(a + 0.32);
        lfo.stop(a + 0.32);
        tone(1320, a + 0.02, a + 0.14, 'sine', 0.16);
        tone(1320, a + 0.18, a + 0.3, 'sine', 0.16);
      }
    } else if (name === 'walk') {
      // 보행 신호음: 짧은 '뚜-' 여러 번 (직접 만든 소리)
      for (let k = 0; k < 6; k++) tone(1100, t0 + k * 0.32, t0 + k * 0.32 + 0.12, 'triangle', 0.22);
    } else if (name === 'button') {
      tone(660, t0, t0 + 0.12, 'sine', 0.25);
      tone(990, t0 + 0.14, t0 + 0.3, 'sine', 0.25);
    }
  }

  testSound() {
    this._ensure();
    this.ctx.resume?.();
    bell(this, this.master, this.ctx.currentTime + 0.05, 0.5);
  }
}

// ── 소리 만들기 도구 ─────────────────────────────────
function noise(a, buf = a.noiseBuf) {
  const s = a.ctx.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.loopStart = Math.random();
  s.start(0, Math.random() * 1.5);
  return s;
}
function filt(ctx, type, freq, Q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = Q;
  return f;
}
// 정해진 간격으로 반복해서 소리를 내요 (가끔 나는 소리용)
function every(a, minS, maxS, fire, firstDelay) {
  let t;
  let alive = true;
  const loop = (delay) => {
    t = setTimeout(() => {
      if (!alive) return;
      fire(a.ctx.currentTime + 0.05);
      loop(rand(minS, maxS) * 1000);
    }, delay);
  };
  loop(firstDelay ?? rand(minS * 0.3, minS) * 1000);
  return () => {
    alive = false;
    clearTimeout(t);
  };
}
function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}
function tone(a, out, t, freq, dur, { type = 'sine', peak = 0.2, attack = 0.005 } = {}) {
  const o = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  env(g, t, peak, attack, dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + attack + dur + 0.05);
  return o;
}
function bell(a, out, t, peak = 0.3) {
  // 문 차임 '딩-동' (배음을 섞어 종소리처럼)
  for (const [f, dt] of [[659.3, 0], [523.3, 0.45]]) {
    for (const [mul, p] of [[1, 1], [2.76, 0.35], [5.4, 0.12]]) tone(a, out, t + dt, f * mul, 1.4 / mul, { peak: peak * p, attack: 0.004 });
  }
}
function burst(a, out, t, { freq = 1200, Q = 1, peak = 0.3, decay = 0.08, type = 'bandpass' } = {}) {
  const s = a.ctx.createBufferSource();
  s.buffer = a.noiseBuf;
  const f = filt(a.ctx, type, freq, Q);
  const g = a.ctx.createGain();
  env(g, t, peak, 0.003, decay);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 1.5);
  s.stop(t + decay + 0.1);
}

// ── 소리들 ───────────────────────────────────────────
const GEN = {
  // 냉장고 웅웅: 낮은 갈색 소음 + 50/100Hz 윙윙 (아주 천천히 흔들려요)
  fridgeHum(a, out) {
    const n = noise(a, a.brownBuf);
    const lp = filt(a.ctx, 'lowpass', 260);
    const ng = a.ctx.createGain();
    ng.gain.value = 0.5;
    n.connect(lp).connect(ng).connect(out);
    const oscs = [[100, 0.012], [50, 0.014], [200, 0.003]].map(([f, v]) => {
      const o = a.ctx.createOscillator();
      o.frequency.value = f;
      const g = a.ctx.createGain();
      g.gain.value = v;
      o.connect(g).connect(out);
      o.start();
      return o;
    });
    const lfo = a.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lg = a.ctx.createGain();
    lg.gain.value = 0.15;
    lfo.connect(lg).connect(ng.gain);
    lfo.start();
    return { stop: () => setTimeout(() => [n, lfo, ...oscs].forEach((x) => x.stop()), 1400) };
  },
  acHum(a, out) {
    // 에어컨 바람 소리: 부드러운 소음
    const n = noise(a, a.brownBuf);
    const lp = filt(a.ctx, 'lowpass', 600);
    const g = a.ctx.createGain();
    g.gain.value = 0.55;
    n.connect(lp).connect(g).connect(out);
    return { stop: () => setTimeout(() => n.stop(), 1400) };
  },
  fryerHum(a, out) {
    // 튀김기 지글지글: 높은 소리 쪽 소음이 출렁여요
    const n = noise(a);
    const bp = filt(a.ctx, 'bandpass', 3800, 0.6);
    const g = a.ctx.createGain();
    g.gain.value = 0.12;
    const lfo = a.ctx.createOscillator();
    lfo.frequency.value = 0.4;
    const lg = a.ctx.createGain();
    lg.gain.value = 0.05;
    lfo.connect(lg).connect(g.gain);
    lfo.start();
    n.connect(bp).connect(g).connect(out);
    const hum = GEN.acHum(a, out);
    return { stop: () => (hum.stop(), setTimeout(() => (n.stop(), lfo.stop()), 1400)) };
  },
  traffic(a, out) {
    // 멀리 차 지나가는 소리: 낮은 소음이 크게 출렁여요
    const n = noise(a, a.brownBuf);
    const lp = filt(a.ctx, 'lowpass', 420);
    const g = a.ctx.createGain();
    g.gain.value = 0.6;
    const lfo = a.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lg = a.ctx.createGain();
    lg.gain.value = 0.3;
    lfo.connect(lg).connect(g.gain);
    lfo.start();
    n.connect(lp).connect(g).connect(out);
    return { stop: () => setTimeout(() => (n.stop(), lfo.stop()), 1400) };
  },
  // 계산대 '삑' (바코드 읽는 소리) — 6~14초마다, 가끔 두 번
  registerBeep(a, out) {
    return { stop: every(a, 6, 14, (t) => {
      const k = Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < k; i++) tone(a, out, t + i * 0.45, 2350, 0.09, { type: 'square', peak: 0.22 });
    }) };
  },
  orderBeep(a, out) {
    return { stop: every(a, 8, 16, (t) => { for (let i = 0; i < 3; i++) tone(a, out, t + i * 0.22, 1760, 0.1, { type: 'square', peak: 0.18 }); }) };
  },
  numberDing(a, out) {
    return { stop: every(a, 14, 24, (t) => { tone(a, out, t, 880, 0.9, { peak: 0.15 }); tone(a, out, t + 0.35, 1318.5, 1.1, { peak: 0.12 }); }) };
  },
  birds(a, out) {
    return { stop: every(a, 3, 8, (t) => {
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const o = a.ctx.createOscillator();
        const g = a.ctx.createGain();
        const s = t + i * 0.13;
        o.frequency.setValueAtTime(rand(3200, 4200), s);
        o.frequency.exponentialRampToValueAtTime(rand(2200, 2800), s + 0.08);
        env(g, s, 0.2, 0.01, 0.08);
        o.connect(g).connect(out);
        o.start(s);
        o.stop(s + 0.12);
      }
    }) };
  },
  // 잔잔한 가게 음악: 직접 만든 4마디 반복 (C - Am - F - G), 부드러운 패드 + 오르골 같은 멜로디
  music(a, out) {
    const lp = filt(a.ctx, 'lowpass', 2200);
    lp.connect(out);
    const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
    const melody = [[659.3, 0], [587.3, 1], [523.3, 2], [587.3, 3], [523.3, 4], [440, 6], [523.3, 8], [440, 9], [392, 10], [440, 12], [493.9, 14]];
    const beat = 0.5; // 한 박 0.5초 (120 BPM 정도)
    const bar = beat * 4;
    let next = a.ctx.currentTime + 0.3;
    let n = 0;
    const timer = setInterval(() => {
      while (next < a.ctx.currentTime + 1.5) {
        const c = chords[n % 4];
        for (const f of c) tone(a, lp, next, f / 2, bar * 0.95, { type: 'triangle', peak: 0.1, attack: 0.3 });
        tone(a, lp, next, c[0] / 4, bar * 0.6, { type: 'sine', peak: 0.15, attack: 0.02 });
        const half = n % 2;
        for (const [f, b] of melody) {
          const bb = b - half * 8;
          if (bb < 0 || bb >= 8) continue;
          tone(a, lp, next + (bb * beat) / 2, f, 0.7, { type: 'sine', peak: 0.12, attack: 0.008 });
        }
        next += bar;
        n++;
      }
    }, 300);
    return { stop: () => clearInterval(timer) };
  },
  doorChime(a, out) {
    return { stop: every(a, 18, 35, (t) => bell(a, out, t, 0.18), rand(4, 9) * 1000) };
  },
  carPass(a, out) {
    return { stop: every(a, 6, 13, (t) => {
      const s = a.ctx.createBufferSource();
      s.buffer = a.brownBuf;
      const f = filt(a.ctx, 'lowpass', 300);
      const g = a.ctx.createGain();
      const d = rand(2.5, 4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1.8, t + d * 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      f.frequency.setValueAtTime(250, t);
      f.frequency.linearRampToValueAtTime(900, t + d * 0.5);
      f.frequency.linearRampToValueAtTime(220, t + d);
      s.connect(f).connect(g).connect(out);
      s.start(t, Math.random());
      s.stop(t + d + 0.1);
    }) };
  },
  busBrake(a, out) {
    return { stop: every(a, 25, 45, (t) => {
      burst(a, out, t, { freq: 2600, Q: 8, peak: 0.8, decay: 1.2 });
      burst(a, out, t + 1.1, { freq: 500, Q: 0.5, peak: 0.6, decay: 0.8, type: 'lowpass' });
    }) };
  },
  // 사람 웅성거림: 녹음 대신 목소리 비슷한 소리를 만들어요(말소리 내용은 없어요).
  // 낮은 음의 톱니파를 '아·에·오' 같은 울림(포먼트) 필터 2개에 통과시키고, 음절처럼 끊어 줘요.
  murmur(a, out) {
    const voices = [];
    const formants = [[730, 1090], [530, 1840], [570, 840], [300, 870], [400, 2000]];
    for (let v = 0; v < 4; v++) {
      const o = a.ctx.createOscillator();
      o.type = 'sawtooth';
      const base = v % 2 ? rand(190, 240) : rand(105, 140);
      o.frequency.value = base;
      const f1 = filt(a.ctx, 'bandpass', 600, 6);
      const f2 = filt(a.ctx, 'bandpass', 1400, 8);
      const g = a.ctx.createGain();
      g.gain.value = 0;
      const pan = a.ctx.createStereoPanner?.();
      const lp = filt(a.ctx, 'lowpass', 1800);
      o.connect(f1).connect(g);
      o.connect(f2).connect(g);
      g.connect(lp);
      if (pan) {
        pan.pan.value = rand(-0.8, 0.8);
        lp.connect(pan).connect(out);
      } else lp.connect(out);
      o.start();
      voices.push({ o, f1, f2, g, base });
    }
    let alive = true;
    const talk = (vx) => {
      if (!alive) return;
      const t = a.ctx.currentTime + 0.02;
      // 한 '문장' = 음절 3~9개, 그다음 잠깐 쉬어요
      const syl = 3 + Math.floor(Math.random() * 7);
      let s = t;
      for (let i = 0; i < syl; i++) {
        const d = rand(0.12, 0.24);
        const [a1, a2] = formants[Math.floor(Math.random() * formants.length)];
        vx.f1.frequency.setTargetAtTime(a1, s, 0.03);
        vx.f2.frequency.setTargetAtTime(a2, s, 0.03);
        vx.o.frequency.setTargetAtTime(vx.base * rand(0.9, 1.15), s, 0.05);
        vx.g.gain.setTargetAtTime(rand(0.25, 0.45), s, 0.02);
        vx.g.gain.setTargetAtTime(0.02, s + d * 0.75, 0.03);
        s += d;
      }
      vx.g.gain.setTargetAtTime(0, s, 0.05);
      setTimeout(() => talk(vx), (s - t + rand(0.4, 2.5)) * 1000);
    };
    voices.forEach((vx, i) => setTimeout(() => talk(vx), i * 700));
    return {
      stop: () => {
        alive = false;
        setTimeout(() => voices.forEach((vx) => vx.o.stop()), 1400);
      },
    };
  },
  // 발소리: 또각또각 (짧은 낮은 소음) 4~8걸음
  footsteps(a, out) {
    return { stop: every(a, 4, 10, (t) => {
      const n = 4 + Math.floor(Math.random() * 5);
      const gap = rand(0.42, 0.55);
      const vol = rand(1.2, 1.8);
      for (let i = 0; i < n; i++) {
        const k = 1 - Math.abs(i - n / 2) / n; // 다가왔다 멀어지게
        burst(a, out, t + i * gap, { freq: rand(700, 1000), Q: 1.2, peak: vol * k, decay: 0.06 });
        burst(a, out, t + i * gap + 0.01, { freq: 160, Q: 0.7, peak: vol * k * 0.6, decay: 0.05, type: 'lowpass' });
      }
    }) };
  },
  // 갑작스러운 소리: 물건(캔·상자)이 떨어지는 '쿵 탕 탕'
  drop(a, out) {
    return { stop: every(a, 22, 40, (t) => {
      const o = a.ctx.createOscillator();
      const g = a.ctx.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
      env(g, t, 0.5, 0.003, 0.3);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.4);
      for (const [dt, p] of [[0, 0.45], [0.28, 0.25], [0.46, 0.14], [0.58, 0.07]]) burst(a, out, t + dt, { freq: rand(2500, 4200), Q: 3, peak: p, decay: 0.12 });
    }, rand(9, 15) * 1000) };
  },
  trayDrop(a, out) {
    return { stop: every(a, 22, 40, (t) => {
      for (const [dt, p] of [[0, 0.5], [0.15, 0.3], [0.27, 0.18], [0.36, 0.1]]) {
        burst(a, out, t + dt, { freq: rand(1800, 3000), Q: 4, peak: p * 3, decay: 0.25 });
        tone(a, out, t + dt, rand(1200, 1700), 0.3, { type: 'triangle', peak: p * 0.4 });
      }
    }, rand(9, 15) * 1000) };
  },
  horn(a, out) {
    return { stop: every(a, 25, 45, (t) => {
      for (const f of [392, 494]) tone(a, out, t, f, 0.5, { type: 'sawtooth', peak: 0.2, attack: 0.02 });
    }, rand(10, 16) * 1000) };
  },
};
