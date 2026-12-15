// 시연 모드 (?demo=1): 실제 마이크 없이, 정해 둔 학생 대답을 합성 음성으로 들려주고
// 화면에는 실제 음성 인식처럼 글자가 한 낱말씩 나타나요. 발표·영상 촬영용이에요.
// - 대답 넣기: 주소에 &say=이거 주세요|감사합니다  (차례대로 씀)
//              또는 개발자 도구에서 __demo.say('이거 주세요')
// - 녹음은 하지 않아요. 마이크도 켜지 않아요.
// 이 파일은 app.js보다 먼저 읽어야 해요 (음성 인식 기능을 바꿔 끼우기 때문).
(() => {
  const q = new URLSearchParams(location.search);
  if (!q.has('demo')) return;

  // ── 가짜 마이크: 학생이 말하는 동안만 소리 크기가 올라가요 (소리 크기 막대가 움직여요)
  let micGain = null;
  let ctx = null;
  const setMic = (v) => {
    if (micGain) micGain.gain.value = v;
  };
  const fakeStream = async () => {
    ctx = ctx || new AudioContext();
    await ctx.resume().catch(() => {});
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.07 * (0.6 + 0.4 * Math.sin(i / 2400));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    micGain = ctx.createGain();
    micGain.gain.value = 0;
    const dest = ctx.createMediaStreamDestination();
    src.connect(micGain).connect(dest);
    src.start();
    return dest.stream;
  };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = fakeStream;
  else Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: fakeStream } });

  // ── 학생 목소리: 촬영 도구가 있으면 그 합성 음성을, 없으면 브라우저 음성(높고 천천히)을 써요
  const speakStudent = (text) =>
    new Promise((resolve) => {
      if (window.__tts) return window.__tts(text, 'student').then(resolve, () => resolve(text.length * 0.18));
      const synth = window.speechSynthesis;
      if (!synth) return resolve(text.length * 0.18);
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.8;
      u.pitch = 1.4;
      const v = synth.getVoices().find((x) => x.lang?.startsWith('ko'));
      if (v) u.voice = v;
      synth.speak(u);
      resolve(Math.max(1, text.length * 0.2)); // 글자가 나타나는 속도 (대략)
    });

  const queue = (q.get('say') || '').split('|').map((s) => s.trim()).filter(Boolean);
  const waiters = [];
  window.__demo = {
    queue,
    say(text) {
      queue.push(String(text));
      waiters.splice(0).forEach((w) => w());
    },
  };
  const nextLine = (alive) =>
    new Promise((resolve) => {
      const check = () => {
        if (!alive()) return resolve(null);
        if (queue.length) return resolve(queue.shift());
        waiters.push(check);
        setTimeout(check, 200);
      };
      check();
    });

  // ── 가짜 음성 인식: 실제 Web Speech API와 같은 모양으로 결과를 보내요
  class DemoRecognition {
    start() {
      this._alive = true;
      (async () => {
        const text = await nextLine(() => this._alive);
        if (!text || !this._alive) return;
        this.onspeechstart?.();
        setMic(1);
        const dur = await speakStudent(text);
        const words = text.split(' ');
        const step = (dur * 1000) / words.length;
        for (let k = 1; k <= words.length; k++) {
          await new Promise((r) => setTimeout(r, step));
          if (!this._alive) return setMic(0);
          const isFinal = k === words.length;
          const r0 = { transcript: words.slice(0, k).join(' '), confidence: 0.92 };
          this.onresult?.({ resultIndex: 0, results: { 0: { 0: r0, length: 1, isFinal }, length: 1 } });
        }
        setMic(0);
        this._alive = false;
        setTimeout(() => this.onend?.(), 200);
      })();
    }
    abort() {
      if (!this._alive) return;
      this._alive = false;
      setMic(0);
      this.onerror?.({ error: 'aborted' });
      setTimeout(() => this.onend?.(), 20);
    }
    stop() {
      this.abort();
    }
  }
  window.SpeechRecognition = DemoRecognition;
  window.webkitSpeechRecognition = DemoRecognition;
})();
