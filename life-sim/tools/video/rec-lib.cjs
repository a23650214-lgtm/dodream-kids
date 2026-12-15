// 화면 녹화 도우미 (Playwright)
// - 화면은 크롬 화면 전송(screencast) 사진을 시각과 함께 저장해요 → 편집 때 30fps로 맞춰요.
// - 앱의 말소리(안내·직원·학생)는 합성 음성 파일로 만들고, 몇 초에 나왔는지 기록해요 (편집 때 소리로 넣어요).
// - 큰 마우스 커서와 누를 때 동그란 표시를 화면에 그려요.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const WORK = path.join(DIR, 'work');
const CFG = JSON.parse(fs.readFileSync(path.join(DIR, 'config.json'), 'utf8'));
const BASE = process.env.APP_URL || 'http://localhost:3000';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dur(file) {
  return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
}
// 합성 음성 (같은 문장은 다시 만들지 않아요)
function tts(text, who) {
  const [voice, rate, pitch] = CFG.voices[who] || CFG.voices.guide;
  const key = crypto.createHash('md5').update([voice, rate, pitch, text].join('|')).digest('hex').slice(0, 16);
  const dir = path.join(WORK, 'tts');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, key + '.mp3');
  if (!fs.existsSync(file)) {
    for (let i = 0; i < 4; i++) {
      try {
        execFileSync('python3', [path.join(DIR, 'tts.py'), voice, text, file, rate, pitch], { stdio: 'pipe' });
        break;
      } catch (e) {
        if (i === 3) throw e;
      }
    }
  }
  return { file, dur: dur(file) };
}
// 직원 이름 → 목소리 (여성 / 남성)
const NPC_VOICE = { '다정한 직원': 'npcF', '가게 직원': 'npcF', 약사: 'npcF', '바쁜 직원': 'npcM', 경찰관: 'npcM', '모르는 사람': 'npcM', 직원: 'npcM' };

// 페이지에 심는 것: 음성 합성 가로채기 + 큰 커서 + 누름 표시
const INIT = `
(() => {
  class Utt { constructor(t) { this.text = t; this.rate = 1; this.pitch = 1; this.lang = 'ko-KR'; } }
  window.SpeechSynthesisUtterance = Utt;
  const synth = {
    speaking: false, pending: false, paused: false, _cur: null,
    getVoices: () => [{ name: 'Video Korean', lang: 'ko-KR', localService: true }],
    addEventListener() {}, removeEventListener() {}, pause() {}, resume() {},
    speak(u) {
      if (!u.text) { setTimeout(() => u.onend && u.onend(), 10); return; }
      let who = u.pitch < 1.05 ? 'npc' : 'guide';
      let name = '';
      if (who === 'npc') name = (document.querySelector('#npcBubble .nm') || {}).textContent || '';
      if (u.pitch >= 1.3) who = 'student';
      const id = Math.random();
      this._cur = id; this._u = u; this.speaking = true;
      u.onstart && u.onstart();
      window.__tts(u.text, who, name).then((d) => {
        setTimeout(() => { if (this._cur === id) { this._cur = null; this.speaking = false; u.onend && u.onend(); } }, d * 1000 + 120);
      });
    },
    cancel() {
      if (this._cur) { const u = this._u; this._cur = null; this.speaking = false; window.__ttsCancel(); setTimeout(() => u.onerror && u.onerror({ error: 'interrupted' }), 0); }
    },
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });

  const put = () => {
    if (document.getElementById('__cur') || !document.body) return;
    const st = document.createElement('style');
    st.textContent = '#__cur{position:fixed;left:0;top:0;width:44px;height:44px;z-index:2147483647;pointer-events:none;transform:translate(-200px,-200px);filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}' +
      '.__rp{position:fixed;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:6px solid #ffd166;z-index:2147483646;pointer-events:none;animation:__rp .65s ease-out forwards;box-shadow:0 0 0 3px rgba(0,0,0,.25)}' +
      '@keyframes __rp{from{transform:scale(.3);opacity:1}to{transform:scale(1.25);opacity:0}}';
    document.head.append(st);
    const c = document.createElement('div');
    c.id = '__cur';
    c.innerHTML = '<svg viewBox="0 0 24 24" width="44" height="44"><path d="M3 2 L3 20 L8 15.5 L11.5 22.5 L14.5 21 L11 14 L18 14 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.append(c);
  };
  addEventListener('DOMContentLoaded', put);
  addEventListener('mousemove', (e) => { put(); const c = document.getElementById('__cur'); if (c) c.style.transform = 'translate(' + (e.clientX - 6) + 'px,' + (e.clientY - 3) + 'px)'; }, true);
  addEventListener('mousedown', (e) => { const d = document.createElement('div'); d.className = '__rp'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.append(d); setTimeout(() => d.remove(), 800); }, true);
})();
`;

const LAUNCH = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] };

// name: 녹화 이름, url: 앱 주소(앞의 http://localhost:3000 빼고)
async function startRecording(name, url, { width = 1280, height = 720, scale = 1.5, voices = {} } = {}) {
  const voiceOf = { ...NPC_VOICE, ...voices };
  const out = path.join(WORK, 'rec', name);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(LAUNCH);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  const events = [];
  const marks = {};
  const frames = [];
  let t0 = Date.now();
  const now = () => Date.now() - t0;
  await context.exposeBinding('__tts', async (_s, text, who, npcName) => {
    const w = who === 'npc' ? voiceOf[npcName] || 'npcF' : who;
    const { file, dur: d } = tts(text, w);
    events.push({ t: now(), file, who: w, text, dur: d });
    return d;
  });
  await context.exposeBinding('__ttsCancel', async () => events.push({ t: now(), cancel: true }));
  await context.addInitScript(INIT);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/404|favicon/.test(m.text()) && errors.push(m.text()));
  const cdp = await context.newCDPSession(page);
  let n = 0;
  cdp.on('Page.screencastFrame', async (f) => {
    const file = `f${String(n++).padStart(6, '0')}.jpg`;
    fs.writeFileSync(path.join(out, file), Buffer.from(f.data, 'base64'));
    frames.push({ t: now(), file });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await page.goto(BASE + url);
  t0 = Date.now();
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: Math.round(width * scale), maxHeight: Math.round(height * scale), everyNthFrame: 1 });
  // 화면이 바뀌지 않아도 사진이 오도록 커서를 살짝 움직여 둬요
  let mx = width / 2;
  let my = height / 2;
  const rec = {
    page,
    events,
    marks,
    errors,
    now,
    name,
    mark(k) {
      marks[k] = now();
    },
    async move(x, y, ms = 450) {
      const steps = Math.max(8, Math.round(ms / 16));
      const sx = mx;
      const sy = my;
      for (let i = 1; i <= steps; i++) {
        const k = i / steps;
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        await page.mouse.move(sx + (x - sx) * e, sy + (y - sy) * e);
        await sleep(ms / steps);
      }
      mx = x;
      my = y;
    },
    async click(x, y, ms) {
      await this.move(x, y, ms);
      await sleep(120);
      await page.mouse.down();
      await sleep(90);
      await page.mouse.up();
    },
    async clickSel(sel, { ms, dx = 0, dy = 0, timeout = 30000 } = {}) {
      const loc = page.locator(sel).first();
      await loc.waitFor({ state: 'visible', timeout });
      await loc.scrollIntoViewIfNeeded().catch(() => {});
      const b = await loc.boundingBox();
      await this.click(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, ms);
    },
    async hover(sel, ms) {
      const b = await page.locator(sel).first().boundingBox();
      await this.move(b.x + b.width / 2, b.y + b.height / 2, ms);
    },
    async box(sel) {
      const b = await page.locator(sel).first().boundingBox();
      return b && { x: b.x / width, y: b.y / height, w: b.width / width, h: b.height / height };
    },
    async drag(x1, y1, x2, y2, ms = 900) {
      await this.move(x1, y1);
      await page.mouse.down();
      await this.move(x2, y2, ms);
      await page.mouse.up();
    },
    async finish(extra = {}) {
      await cdp.send('Page.stopScreencast').catch(() => {});
      await sleep(200);
      await context.close();
      await browser.close();
      const meta = { name, scale, width, height, frames, events, marks, errors, ...extra };
      fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 1));
      return meta;
    },
  };
  return rec;
}

// 게임 상태 읽기 · 기다리기
const game = {
  st: (page) =>
    page.evaluate(() => {
      const g = window.__game;
      return g ? { step: g.step?.id, type: g.step?.type, node: g.world?.nodeId, walking: g.world?.walking, mic: g.ui?.micState, finished: g.finished, level: g.st?.level } : {};
    }),
  async until(page, fn, ms = 60000) {
    const t = Date.now();
    while (Date.now() - t < ms) {
      const s = await this.st(page);
      if (fn(s)) return s;
      await sleep(120);
    }
    throw new Error('timeout ' + JSON.stringify(await this.st(page)));
  },
  // 학생이 말해요 (시연 모드): 듣는 중이 되면 잠깐 뒤에 말해요
  async say(page, text, delay = 900) {
    await this.until(page, (s) => s.mic === 'listening');
    await sleep(delay);
    await page.evaluate((t) => window.__demo.say(t), text);
    await this.until(page, (s) => s.mic !== 'listening' && s.mic !== 'hearing', 30000).catch(() => {});
  },
  // 사진 장면에서 링크·영역·직원의 화면 위치
  // 링크(이동 표시)가 화면 안에 있게 그쪽을 본 다음 위치를 알려 줘요
  async linkPos(page, to) {
    const turned = await page.evaluate((to) => {
      const w = window.__game.world;
      const n = w.nodes[w.nodeId];
      const l = n.links.find((m) => m.userData.link.to === to);
      if (!l) return null;
      const s = w.screenPos(l.getWorldPosition(l.position.clone()));
      const ok = s && s.x > innerWidth * 0.15 && s.x < innerWidth * 0.85 && s.y > innerHeight * 0.3 && s.y < innerHeight * 0.9;
      if (!ok) w.lookAtDeg(l.userData.link.yaw, -12);
      return !ok;
    }, to);
    if (turned) await sleep(1300);
    return page.evaluate((to) => {
      const w = window.__game.world;
      const l = w.nodes[w.nodeId].links.find((m) => m.userData.link.to === to);
      return l && w.screenPos(l.getWorldPosition(l.position.clone()));
    }, to);
  },
  areaPos: (page, id) =>
    page.evaluate((id) => {
      const w = window.__game.world;
      const a = w.area(id);
      const p = a.getWorldPosition(a.position.clone());
      return w.screenPos(p);
    }, id),
  npcPos: (page, id) =>
    page.evaluate((id) => {
      const w = window.__game.world;
      const o = w.npcs[id].obj;
      const p = o.getWorldPosition(o.position.clone());
      return w.screenPos(p);
    }, id),
};

// 서버 API (시연 데이터 준비)
async function api(method, url, body) {
  const r = await fetch(BASE + url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(method + ' ' + url + ' ' + r.status + ' ' + (await r.text()));
  return r.json().catch(() => ({}));
}
const resetDemo = () => api('POST', '/api/demo/reset');

module.exports = { api, resetDemo, startRecording, tts, dur, sleep, game, BASE, WORK, DIR, CFG, LAUNCH };
