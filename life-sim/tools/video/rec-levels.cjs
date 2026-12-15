// 맞춤형 난이도: 연습 1~4단계를 따로 녹화해서 편집 때 4칸 화면으로 나란히 보여 줘요.
// 단계마다 미션 물건도 달라요 (우유 · 라면 · 물 · 우유+바쁜 직원)
const { startRecording, sleep, game, api, resetDemo } = require('./rec-lib.cjs');

const RUNS = [
  { level: 1, item: 'milk', clerk: 'kind', say: '우유 주세요.' },
  { level: 2, item: 'ramen', clerk: 'kind', say: '라면 주세요.' },
  { level: 3, item: 'water', clerk: 'kind', say: '이거 주세요.' },
  { level: 4, item: 'milk', clerk: 'busy', say: '이거 계산해 주세요.' },
];

async function run({ level, item, clerk, say }) {
  const r = await startRecording(`level${level}`, `/student/?demo=1&student=s5&scene=store&level=${level}&item=${item}&clerk=${clerk}&event=none`, { voices: { 직원: clerk === 'busy' ? 'npcM' : 'npcF' } });
  const p = r.page;
  await p.locator('#startBtn').waitFor({ state: 'visible', timeout: 40000 });
  await sleep(800);
  await r.clickSel('#startBtn', { ms: 400 });
  await game.until(p, (s) => s.step === 'enter');
  await sleep(1500);
  let q = await game.linkPos(p, 'entrance');
  await r.click(q.x, q.y, 500);
  await game.until(p, (s) => s.step === 'milk');
  r.mark('find');
  await sleep(1800);
  q = await game.linkPos(p, 'fridge');
  await r.click(q.x, q.y, 500);
  await game.until(p, (s) => s.node === 'fridge' && !s.walking);
  await p.evaluate((id) => {
    const a = window.__game.world.area(id).userData.area;
    window.__game.world.lookAtDeg(a.yaw, Math.max(-20, a.pitch));
  }, item);
  await sleep(1400);
  q = await game.areaPos(p, item);
  await r.click(q.x, q.y, 600);
  await game.until(p, (s) => s.step === 'ask');
  r.mark('got');
  await sleep(1200);
  q = await game.linkPos(p, 'counter');
  if (q) await r.click(q.x, q.y, 500);
  await game.until(p, (s) => s.node === 'counter' && !s.walking, 30000);
  r.mark('counter');
  await game.until(p, (s) => s.mic === 'listening', 40000);
  r.mark('talk');
  await game.say(p, say, 700);
  await sleep(4500);
  r.mark('end');
  const m = await r.finish();
  console.log(`level${level}`, JSON.stringify({ marks: m.marks, events: m.events.map((e) => e.who + ':' + (e.text || '').slice(0, 20)), errors: m.errors }));
}

(async () => {
  await resetDemo();
  await api('PUT', '/api/students/s5/prompting', { strategy: 'L2M', waitSec: 15 });
  const only = process.argv[2] && Number(process.argv[2]);
  for (const x of RUNS) if (!only || x.level === only) await run(x);
  await resetDemo();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
