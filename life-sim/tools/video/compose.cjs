// 시연 영상 만들기: 녹화 화면 + 직접 그린 화면 + 내레이션 + 자막 + 배경음악 → MP4 · SRT
// 사용: node compose.cjs            → 최종본 (1920×1080, 30fps)
//       node compose.cjs --preview  → 저화질 미리보기 (960×540)
// 배경음악: life-sim/assets/video/bgm.mp3 가 있으면 그걸 쓰고, 없으면 임시 음악을 합성해요.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { tts, DIR, WORK, CFG } = require('./rec-lib.cjs');
const timeline = require('./timeline.cjs');

const PREVIEW = process.argv.includes('--preview');
const FPS = 30;
const BPM = 96;
const BEAT = 60 / BPM;
const OUT = path.join(DIR, 'out');
fs.mkdirSync(OUT, { recursive: true });
const ROOT = path.resolve(DIR, '../..');
const log = (...a) => console.log('▶', ...a);

// ── 녹화 정보 읽기 ──
const REC_NAMES = ['intro', 'student', 'level1', 'level2', 'level3', 'level4', 'teacher-live', 'teacher-student', 'teacher-report'];
const metas = {};
for (const n of REC_NAMES) {
  const f = path.join(WORK, 'rec', n, 'meta.json');
  if (!fs.existsSync(f)) throw new Error(`녹화가 없어요: ${n} — 먼저 녹화 스크립트를 실행해 주세요 (README 참고)`);
  metas[n] = JSON.parse(fs.readFileSync(f, 'utf8'));
}
const sec = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / 1000]));
const marks = {
  student: sec(metas.student.marks),
  live: sec(metas['teacher-live'].marks),
  tstudent: sec(metas['teacher-student'].marks),
  treport: sec(metas['teacher-report'].marks),
};
for (let i = 1; i <= 4; i++) marks[`level${i}`] = sec(metas[`level${i}`].marks);

// ── 소리 파일의 실제 말소리 구간 (앞뒤 조용한 부분 빼기) ──
function speechBounds(file) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1 << 28 });
  const a = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const win = 160;
  let first = -1;
  let last = -1;
  for (let i = 0; i + win <= a.length; i += win) {
    let s = 0;
    for (let j = i; j < i + win; j++) s += a[j] * a[j];
    if (Math.sqrt(s / win) > 0.012) {
      if (first < 0) first = i;
      last = i + win;
    }
  }
  return { lead: Math.max(0, first / 16000), speech: Math.max(0.1, (last - first) / 16000), total: a.length / 16000 };
}

// ── 장면표 → 시간 계산 ──
const scenes = timeline({ CFG, marks });
const spoken = (s) => s.replace(/[[\]]/g, '');
let t = 0;
const plan = { scenes: [], labels: [], subs: [], notes: [] };
const audio = { narr: [], voices: [], sfx: [] };
const TR_DUR = { whip: 0.42, slide: 0.5, fade: 0.9, flash: 0.5, cut: 0 };

for (const [si, sc] of scenes.entries()) {
  // 조각 길이 (영상 시간)
  const parts = sc.parts.map((p) => ({ ...p, vdur: p.type === 'clip' ? (p.to - p.from) / p.speed : p.dur }));
  const nominal = parts.reduce((a, p) => a + p.vdur, 0);
  // 장면 끝을 배경음악 박자에 맞춰요
  const start = t;
  const end = Math.max(start + sc.dur - BEAT / 2, Math.round((start + sc.dur) / BEAT) * BEAT);
  const D = end - start;
  const k = D / nominal;
  let v = 0;
  for (const p of parts) {
    p.v0 = v;
    p.vdur *= k;
    if (p.type === 'clip') p.speed = (p.to - p.from) / p.vdur;
    if (p.zoom) p.zoom = p.zoom.map(([zt, x, y, w]) => [zt * k, x, y, w]);
    v += p.vdur;
  }
  const trType = sc.in || 'cut';
  const S = { id: sc.id, start, end, parts, trIn: si && TR_DUR[trType] ? { type: trType, d: TR_DUR[trType] } : null, trOut: null };
  if (si && S.trIn) plan.scenes[si - 1].trOut = S.trIn;
  plan.scenes.push(S);
  if (si && trType !== 'cut' && trType !== 'fade') audio.sfx.push({ type: trType === 'flash' ? 'hit' : 'whoosh', t: start });

  // 내레이션 + 자막
  for (const [text, at] of sc.narr || []) {
    const f = tts(spoken(text), 'narrator');
    const b = speechBounds(f.file);
    const t0 = start + at;
    audio.narr.push({ file: f.file, t: t0 - b.lead, speechStart: t0, speechEnd: t0 + b.speech });
    if (t0 + b.speech > end + 0.35) console.warn(`  ⚠️ '${sc.id}' 장면 내레이션이 장면보다 길어요 (${(t0 + b.speech - end).toFixed(2)}초)`);
    if (!sc.noSub) for (const s of splitSub(text, t0, b.speech)) plan.subs.push(s);
    plan.srt = plan.srt || [];
    plan.srt.push(...splitSub(text, t0, b.speech));
  }
  for (const [text, a, d] of sc.labels || []) plan.labels.push({ text, t0: start + a * k, t1: start + (a + d) * k });
  if (sc.note === 'data') plan.notes.push({ text: '시연용 예시 데이터', t0: start, t1: end });
  if (sc.note === 'voice') plan.notes.push({ text: '학생 목소리: 시연용 합성 음성', t0: start, t1: end });

  // 앱 소리 (직원 · 학생 목소리): 1배속 조각에서만
  if (sc.voices) {
    for (const p of parts) {
      if (p.type !== 'clip' || Math.abs(p.speed - 1) > 0.08) continue;
      for (const e of metas[p.rec].events) {
        if (!e.file || e.who === 'guide') continue;
        const es = e.t / 1000;
        if (es < p.from - 0.05 || es >= p.from + p.vdur * p.speed - 0.3) continue;
        const vt = start + p.v0 + (es - p.from) / p.speed;
        audio.voices.push({ file: e.file, t: vt, until: start + p.v0 + p.vdur, who: e.who });
      }
    }
  }
  t = end;
}
const TOTAL = t;
plan.scenes[plan.scenes.length - 1].trOut = null;
log(`장면 ${plan.scenes.length}개 · 전체 ${TOTAL.toFixed(2)}초`);
if (TOTAL >= 180) throw new Error('3분을 넘어요! timeline.cjs의 장면 길이를 줄여 주세요.');

// 자막 나누기: 쉼표·마침표 기준, 한 줄 24자 안쪽, 글자 수에 비례해 시간 배분
function splitSub(text, t0, dur) {
  const MAX = 24;
  const pieces = [];
  const byWords = (chunk) => {
    const out = [];
    let cur = '';
    for (const w of chunk.split(' ')) {
      if ((cur + ' ' + w).trim().length > MAX - 2 && cur) {
        out.push(cur);
        cur = w;
      } else cur = (cur + ' ' + w).trim();
    }
    if (cur) out.push(cur);
    return out;
  };
  for (const sentence of text.split(/(?<=[.?!])\s+/)) {
    if (sentence.length <= MAX) {
      pieces.push(sentence);
      continue;
    }
    for (const chunk of sentence.split(/(?<=,)\s+/)) pieces.push(...(chunk.length <= MAX ? [chunk] : byWords(chunk)));
  }
  // 너무 짧은 조각은 앞 조각에 붙여요
  const merged = [];
  for (const p of pieces) {
    const last = merged[merged.length - 1];
    if (last && (p.length < 7 || last.length < 7) && (last + ' ' + p).length <= MAX + 2) merged[merged.length - 1] += ' ' + p;
    else merged.push(p);
  }
  const total = merged.reduce((a, p) => a + p.replace(/\s/g, '').length, 0);
  let cur = t0;
  return merged.map((p, i) => {
    const d = (dur * p.replace(/\s/g, '').length) / total;
    const s = { text: p.replace(/[,.]$/, ''), t0: cur, t1: i === merged.length - 1 ? cur + d + 0.25 : cur + d };
    cur += d;
    return s;
  });
}

// ── 성장 그래프 자료 (시연용 예시 데이터에서 계산) ──
{
  const seed = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'demo-seed.json'), 'utf8'));
  const sid = 's1';
  const st = seed.students.find((s) => s.id === sid);
  const ss = seed.sessions.filter((s) => s.studentId === sid && s.sceneId === 'store').sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
  const count = (results) => results.reduce((o, r) => ((o[r] = (o[r] || 0) + 1), o), {});
  const sessions = ss.map((s) => ({ label: md(s.startedAt.slice(0, 10)), phase: s.phase, counts: count(s.steps.map((x) => x.result)) }));
  const PH = { baseline: '기초선', intervention: '중재', maintenance: '유지 확인' };
  const phases = [];
  sessions.forEach((s, i) => {
    const last = phases[phases.length - 1];
    if (last && last.key === s.phase) last.to = i;
    else phases.push({ key: s.phase, name: PH[s.phase] || s.phase, from: i, to: i });
  });
  const g = (st.general || []).find((x) => x.sceneId === 'store');
  const realAt = g ? ss.findIndex((s) => s.startedAt.slice(0, 10) > g.date) : -1;
  // 실제 기록 칸이 들어간 만큼 뒤 구간을 한 칸 밀어요
  for (const p of phases) {
    if (p.from >= realAt) p.from += 1;
    if (p.to >= realAt) p.to += 1;
  }
  const firstPrompted = sessions.findIndex((s) => s.counts['시범 촉진']);
  plan.growth = {
    who: `${st.name} (가명)`,
    sessions,
    phases,
    realAt: realAt < 0 ? sessions.length : realAt,
    real: g ? { label: md(g.date), counts: count(Object.values(g.steps)) } : { label: '', counts: {} },
    realT: 8.6,
    callouts: { first: Math.max(0, firstPrompted), last: sessions.length - 1 - [...sessions].reverse().findIndex((s) => (s.counts['독립'] || 0) === 5) },
  };
}

// ── 그 밖의 계획 ──
const introMeta = metas.intro;
plan.introStart = introMeta.marks.start / 1000 + 0.2;
plan.name = CFG.serviceName;
plan.tagline = CFG.serviceTagline;
plan.contest = CFG.contest;
plan.track = CFG.track;
plan.credits = [
  '직원 이미지는 AI로 만든 가상 인물입니다 · 실제 상호·로고 없음',
  '학생·직원 목소리와 내레이션은 합성 음성 · 화면의 기록은 시연용 예시 데이터',
  fs.existsSync(path.resolve(DIR, CFG.bgm)) ? '배경음악: 제작자 제공 음원' : '배경음악: 직접 합성한 임시 음악',
];
plan.recs = {};
for (const n of REC_NAMES) {
  const m = metas[n];
  plan.recs[n] = { dir: 'file://' + path.join(WORK, 'rec', n) + '/', t: m.frames.map((f) => f.t), f: m.frames.map((f) => f.file) };
}

// ── 자막 파일 (SRT) ──
const srtTime = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const srt = plan.srt.map((s, i) => `${i + 1}\n${srtTime(s.t0)} --> ${srtTime(s.t1)}\n${s.text}\n`).join('\n');
const base = PREVIEW ? 'demo-preview' : 'demo';
fs.writeFileSync(path.join(OUT, `${base}.srt`), srt);

// ── 소리 만들기 ──
const bgmUser = path.resolve(DIR, CFG.bgm);
let bgm = path.join(WORK, 'bgm.wav');
const startOf = (id) => plan.scenes.find((s) => s.id === id).start;
if (fs.existsSync(bgmUser)) {
  log('배경음악: ' + bgmUser);
  bgm = bgmUser;
} else {
  log('배경음악 합성 중…');
  execFileSync('python3', [path.join(DIR, 'bgm.py'), bgm, String(TOTAL + 0.5), String(BPM), String(startOf('login')), String(startOf('live')), String(startOf('outro'))], { stdio: 'inherit' });
}
const mixPlan = path.join(WORK, 'mix.json');
fs.writeFileSync(mixPlan, JSON.stringify({ total: TOTAL, bgm, bgmUser: bgm === bgmUser, ...audio }, null, 1));
const wav = path.join(WORK, 'mix.wav');
log('소리 섞는 중…');
execFileSync('python3', [path.join(DIR, 'mix.py'), mixPlan, wav], { stdio: 'inherit' });

// ── 화면 만들기 ──
(async () => {
  const scale = PREVIEW ? 0.5 : 1;
  const W = 1920 * scale;
  const H = 1080 * scale;
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
  page.on('pageerror', (e) => console.error('page error', e.message));
  await page.goto('file://' + path.join(DIR, 'compose.html'));
  await page.evaluate((p) => window.buildPlan(p), plan);
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  const mp4 = path.join(OUT, `${base}.mp4`);
  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
    '-i', wav,
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', PREVIEW ? 'veryfast' : 'slow', '-crf', PREVIEW ? '27' : '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-vf', `scale=${W}:${H}`,
    '-c:a', 'aac', '-b:a', PREVIEW ? '128k' : '192k',
    '-movflags', '+faststart', '-shortest', mp4,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.round(TOTAL * FPS);
  const shots = PREVIEW ? [] : [6, 30, 55, 88, 104, 160].map((s) => Math.round(s * FPS));
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await page.evaluate((tt) => window.renderAt(tt), i / FPS);
    const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: PREVIEW ? 85 : 95 });
    const buf = Buffer.from(r.data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    if (shots.includes(i)) fs.writeFileSync(path.join(OUT, `shot_${String(Math.round(i / FPS)).padStart(3, '0')}s.jpg`), buf);
    if (i % 300 === 0) log(`화면 ${i}/${N} (${((Date.now() - t0) / 1000).toFixed(0)}초 지남)`);
  }
  ff.stdin.end();
  await new Promise((res) => ff.on('close', res));
  await browser.close();
  const size = fs.statSync(mp4).size;
  log(`완성: ${mp4} · ${TOTAL.toFixed(2)}초 · ${(size / 1048576).toFixed(1)}MB`);
  log(`자막: ${path.join(OUT, base + '.srt')}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
