// 교사 화면 녹화
// 1) teacher-live  : 오늘 수업 — 막힌 학생 카드가 맨 위로 → 카드 누르기 → 힌트 보내기 → 학생이 다시 말해요
// 2) teacher-student: 학생 화면 — 회차별 받은 도움 · 단계 그래프 · IEP 목표 만들기 · 실제 가게 기록 · 조건별 성취
// 3) teacher-report : 리포트 — 관찰 메모 복사 · A4 리포트
// 막힌 학생(박구름)은 보이지 않는 브라우저에서 진짜 학생 화면으로 연습해요.
// 다른 학생들의 '지금 상태'는 시연용 예시로 서버에 직접 보내요 (화면에 '시연용 예시 데이터'로 표시해요).
const { chromium } = require('playwright');
const { startRecording, sleep, game, api, resetDemo, BASE, LAUNCH } = require('./rec-lib.cjs');

const STORE_STEPS = ['편의점 들어가기', '우유 찾기', '"이거 주세요" 말하기', '돈 내기', '인사하기'];
function puppet(id, o) {
  return api('POST', '/api/live', {
    studentId: id,
    online: true,
    finished: false,
    onBreak: false,
    stepType: 'tap',
    stepStartedAt: Date.now(),
    waitingSince: null,
    hintLevel: 0,
    misses: 0,
    micState: 'off',
    ...o,
  });
}
const storeState = (i, extra = {}) => ({
  sceneId: 'store',
  sceneName: '편의점',
  stepIndex: i,
  stepCount: 5,
  stepNames: STORE_STEPS,
  stepName: STORE_STEPS[i],
  results: Array(i).fill('독립'),
  ...extra,
});

async function live() {
  await resetDemo();
  await api('PUT', '/api/students/s3/prompting', { strategy: 'L2M', waitSec: 5 });
  await api('PUT', '/api/students/s3/phase', { sceneId: 'store', phase: 'intervention' });
  await api('PUT', '/api/lesson/missions', {
    missions: { s1: { sceneId: 'store', level: 3 }, s2: { sceneId: 'store', level: 2 }, s3: { sceneId: 'store', level: 3 }, s4: { sceneId: 'burger', level: 1 }, s5: { sceneId: 'pharmacy', level: 2 } },
  });
  await api('POST', '/api/lesson/start');

  // 보이지 않는 학생 화면 (박구름): 계산대까지 간 다음 아무 말도 안 해요 → 촉진이 시범까지 올라가요
  const sb = await chromium.launch(LAUNCH);
  const sctx = await sb.newContext({ viewport: { width: 1280, height: 720 } });
  const sp = await sctx.newPage();
  await sp.goto(BASE + '/student/?demo=1&student=s3&scene=store&level=3&item=milk&clerk=kind&event=none');
  await sp.locator('#startBtn').waitFor({ state: 'visible', timeout: 40000 });
  await sp.click('#startBtn');
  await game.until(sp, (s) => s.step === 'enter');
  const tapLink = async (to) => {
    const q = await game.linkPos(sp, to);
    await sp.mouse.click(q.x, q.y);
  };
  await sleep(800);
  await tapLink('entrance');
  await game.until(sp, (s) => s.step === 'milk');
  await sleep(800);
  await tapLink('fridge');
  await game.until(sp, (s) => s.node === 'fridge' && !s.walking);
  await sp.evaluate(() => {
    const a = window.__game.world.area('milk').userData.area;
    window.__game.world.lookAtDeg(a.yaw, Math.max(-20, a.pitch));
  });
  await sleep(1200);
  const m = await game.areaPos(sp, 'milk');
  await sp.mouse.click(m.x, m.y);
  await game.until(sp, (s) => s.step === 'ask');
  await sleep(600);
  await tapLink('counter').catch(() => {});
  await game.until(sp, (s) => s.node === 'counter' && !s.walking, 30000);

  // 다른 학생들 (시연용 예시 상태)
  await puppet('s1', { ...storeState(1), phase: 'intervention', phaseName: '중재', strategy: 'L2M', strategyName: '최소-최대 촉진', level: 3, promptName: '독립' });
  await puppet('s2', { ...storeState(2, { stepType: 'speak', micState: 'listening' }), phase: 'intervention', phaseName: '중재', strategy: 'TD', strategyName: '시간 지연', level: 2, promptName: '독립' });
  await puppet('s4', { sceneId: 'burger', sceneName: '햄버거 가게', stepIndex: 1, stepCount: 6, stepName: '메뉴 고르기', results: ['독립'], onBreak: true, phase: 'intervention', phaseName: '중재', strategy: 'M2L', strategyName: '최대-최소 촉진', level: 1 });
  await puppet('s5', { sceneId: 'pharmacy', sceneName: '약국', stepIndex: 4, stepCount: 5, stepName: '인사하기', results: ['독립', '독립', '말 촉진', '독립', '독립'], finished: true, phase: 'maintenance', phaseName: '유지 확인', strategy: 'none', level: 2 });

  const r = await startRecording('teacher-live', '/teacher/#today');
  const p = r.page;
  await p.locator('#cards .scard').first().waitFor({ timeout: 20000 });
  r.mark('cards');
  await sleep(600);
  // 카드가 화면 위쪽에 오게 내려요 (위의 알림 · 점검표는 지나가요)
  await p.locator('#stuckBanner').evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(1500);
  await r.move(700, 420, 700);
  // 김하늘이 다음 단계로 (진행 중인 모습)
  await sleep(2000);
  await puppet('s1', { ...storeState(2, { stepType: 'speak', micState: 'hearing' }), phase: 'intervention', phaseName: '중재', strategy: 'L2M', strategyName: '최소-최대 촉진', level: 3, promptName: '독립' });
  // 박구름이 막힘이 될 때까지
  await p.locator('.scard.st-stuck').first().waitFor({ timeout: 60000 });
  r.mark('stuck');
  await sleep(2600);
  await r.clickSel('.scard.st-stuck', { ms: 700 });
  r.mark('open');
  await p.locator('#drawer #captions .cap').first().waitFor({ timeout: 10000 }).catch(() => {});
  await sleep(2200);
  await r.clickSel('#hintChips button', { ms: 600 });
  await sleep(900);
  r.mark('chip');
  await r.clickSel('#sendHint', { ms: 500 });
  r.mark('sent');
  await sleep(2500);
  // 힌트를 듣고 학생이 말해요
  await game.until(sp, (s) => s.mic === 'listening', 30000).catch(() => {});
  await sleep(600);
  await sp.evaluate(() => window.__demo.say('우유 주세요.'));
  await sleep(6000);
  r.mark('answered');
  await puppet('s2', { ...storeState(3), phase: 'intervention', phaseName: '중재', strategy: 'TD', strategyName: '시간 지연', level: 2, promptName: '독립' });
  await sleep(2500);
  r.mark('end');
  const meta = await r.finish();
  await sb.close();
  console.log('teacher-live', JSON.stringify({ marks: meta.marks, errors: meta.errors }));
}

async function scrollTo(r, sel, block = 'start', wait = 1300) {
  await r.page.locator(sel).first().evaluate((e, b) => e.scrollIntoView({ behavior: 'smooth', block: b }), block);
  await sleep(wait);
}

async function student() {
  await resetDemo();
  const r = await startRecording('teacher-student', '/teacher/#student/s1');
  const p = r.page;
  await p.locator('#phaseGraphPanel').waitFor({ timeout: 20000 });
  await sleep(1200);
  // 회차별 받은 도움 (촉진 수준)
  await scrollTo(r, 'h2:has-text("회차별 받은 도움")');
  r.mark('prompts');
  await r.move(760, 330, 900);
  await sleep(1200);
  await r.move(990, 300, 700);
  await sleep(1600);
  // 단계 그래프 (기초선-중재-유지)
  await scrollTo(r, '#phaseGraphPanel');
  r.mark('phase');
  await r.move(560, 300, 900);
  await sleep(1600);
  await r.move(1000, 280, 900);
  await sleep(2600);
  // 조건별 성취 (일반화 표)
  await scrollTo(r, 'h2:has-text("조건별 성취")');
  r.mark('gen');
  await r.move(620, 400, 800);
  await sleep(1200);
  await p.locator('#main').evaluate((m) => m.scrollBy({ top: 380, behavior: 'smooth' }));
  await sleep(2400);
  // IEP 목표 만들기
  await scrollTo(r, '#goalPanel');
  r.mark('goal');
  await sleep(600);
  await r.clickSel('#goalPanel button:has-text("말 촉진까지")', { ms: 700 }).catch(() => {});
  await sleep(1300);
  await r.clickSel('#goalPanel button:has-text("촉진 없이")', { ms: 600 }).catch(() => {});
  await sleep(900);
  await scrollTo(r, '#gPreview', 'center', 1200);
  await r.hover('#gPreview', 600).catch(() => {});
  await sleep(1500);
  // 실제 가게 기록 (가상 vs 실제)
  await scrollTo(r, '#genPanel');
  r.mark('real');
  await r.hover('#genPanel th:has-text("실제")', 800).catch(() => {});
  await sleep(2500);
  r.mark('end');
  const meta = await r.finish();
  console.log('teacher-student', JSON.stringify({ marks: meta.marks, errors: meta.errors }));
}

async function report() {
  await resetDemo();
  const r = await startRecording('teacher-report', '/teacher/#report');
  const p = r.page;
  await p.locator('#copyMemo').waitFor({ timeout: 20000 });
  await sleep(800);
  await scrollTo(r, 'h2:has-text("학생별 리포트")');
  r.mark('pick');
  await r.clickSel('#view-report button:has-text("김하늘")', { ms: 700 });
  await sleep(1200);
  await r.clickSel('#copyMemo', { ms: 600 });
  r.mark('copy');
  await sleep(2000);
  await scrollTo(r, '#a4, .a4', 'start', 1500);
  r.mark('a4');
  await p.locator('#main').evaluate((m) => m.scrollBy({ top: 420, behavior: 'smooth' }));
  await sleep(2200);
  await p.locator('#main').evaluate((m) => m.scrollBy({ top: 420, behavior: 'smooth' }));
  await sleep(2200);
  r.mark('end');
  const meta = await r.finish();
  console.log('teacher-report', JSON.stringify({ marks: meta.marks, errors: meta.errors }));
}

(async () => {
  const only = process.argv[2];
  if (!only || only === 'live') await live();
  if (!only || only === 'student') await student();
  if (!only || only === 'report') await report();
  await resetDemo();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
