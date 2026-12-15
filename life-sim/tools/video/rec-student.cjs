// 학생 화면 녹화: 로그인 → 동네 지도 → 편의점 → 우유 → 계산대 대화 → 돌발(품절) → 다시 묻기 → 소리 줄이기·쉬기 → 도장
// node rec-student.cjs
const { startRecording, sleep, game, api, resetDemo } = require('./rec-lib.cjs');

const ANIMAL = { bear: '곰', rabbit: '토끼', whale: '고래' };

(async () => {
  // 촬영용 준비: 김하늘의 편의점을 '중재' 단계로, 기다리는 시간은 넉넉하게 (끝나면 시연 데이터로 되돌려요)
  await resetDemo();
  await api('PUT', '/api/students/s1/phase', { sceneId: 'store', phase: 'intervention' });
  await api('PUT', '/api/students/s1/prompting', { strategy: 'L2M', waitSec: 15 });
  // 오늘의 미션도 편의점으로
  await api('PUT', '/api/lesson/missions', { missions: { s1: { sceneId: 'store', level: 3 } } });
  const r = await startRecording('student', '/student/?demo=1&item=milk&event=soldout&level=3&clerk=kind', { voices: { 직원: 'npcF' } });
  const p = r.page;
  await sleep(1800);
  r.mark('login');
  await r.clickSel('.login-card:has-text("김하늘")', { ms: 700 });
  await sleep(900);
  for (const a of ['bear', 'rabbit', 'whale']) {
    await r.clickSel(`.pw-tile:has-text("${ANIMAL[a]}")`, { ms: 500 });
    await sleep(450);
  }
  await p.locator('#homeMap').waitFor({ state: 'visible' });
  r.mark('home');
  await sleep(1600);
  await r.clickSel('#homeMap', { ms: 600 });
  r.mark('map');
  await sleep(1500);
  await r.clickSel('.spot.open:has-text("편의점")', { ms: 800 });
  await sleep(1500);
  await r.clickSel('#mapAskYes', { ms: 500 });
  // 캐릭터가 길을 걸어가서 장면이 열려요
  await p.locator('#startBtn').waitFor({ state: 'visible', timeout: 40000 });
  r.mark('sceneReady');
  await sleep(1400);
  await r.clickSel('#startBtn', { ms: 600 });
  await game.until(p, (s) => s.step === 'enter');
  r.mark('enter');
  await sleep(2600);
  let q = await game.linkPos(p, 'entrance');
  await r.click(q.x, q.y, 700);
  await game.until(p, (s) => s.step === 'milk');
  r.mark('milk');
  await sleep(2400);
  q = await game.linkPos(p, 'fridge');
  await r.click(q.x, q.y, 700);
  await game.until(p, (s) => s.node === 'fridge' && !s.walking);
  r.mark('fridge');
  await sleep(1200);
  q = await game.areaPos(p, 'milk');
  await r.click(q.x, q.y, 700);
  await game.until(p, (s) => s.step === 'ask');
  r.mark('gotMilk');
  await sleep(1500);
  // 소리 줄이기
  r.mark('quieter');
  await r.clickSel('#quieterBtn', { ms: 700 });
  await sleep(2200);
  // 잠깐 쉬기 → 다시 하기
  r.mark('break');
  await r.clickSel('#breakBtn', { ms: 600 });
  await sleep(3200);
  await r.clickSel('#resumeBtn', { ms: 600 });
  r.mark('resume');
  await sleep(1500);
  // 계산대로
  q = await game.linkPos(p, 'counter');
  if (q) await r.click(q.x, q.y, 700);
  await game.until(p, (s) => s.node === 'counter' && !s.walking, 30000);
  await sleep(600);
  const st = await game.st(p);
  if (st.mic !== 'listening') {
    const n = await game.npcPos(p, 'clerk').catch(() => null);
    if (n) await r.click(n.x, n.y - 60, 600);
  }
  await game.until(p, (s) => s.mic === 'listening', 40000);
  r.mark('talk');
  await game.say(p, '우유 주세요.');
  await game.until(p, (s) => s.step && s.step.startsWith('ev_'), 30000);
  r.mark('soldout');
  await game.say(p, '다시 말해 주세요.', 1300);
  r.mark('reask');
  await game.say(p, '네, 작은 우유 주세요.', 900);
  await game.until(p, (s) => s.step === 'pay', 30000);
  r.mark('pay');
  await game.until(p, (s) => s.mic === 'off', 20000).catch(() => {});
  await sleep(1200);
  await r.clickSel('#actionBtn', { ms: 600 });
  await game.until(p, (s) => s.step === 'bye', 30000);
  r.mark('bye');
  await game.say(p, '감사합니다. 안녕히 계세요.');
  await p.locator('#doneOverlay').waitFor({ state: 'visible', timeout: 40000 });
  r.mark('done');
  await sleep(3000);
  await r.clickSel('#otherBtn', { ms: 600 });
  r.mark('stamp');
  await sleep(5000);
  r.mark('end');
  const m = await r.finish();
  await resetDemo();
  console.log(JSON.stringify({ marks: m.marks, frames: m.frames.length, events: m.events.length, errors: m.errors }));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
