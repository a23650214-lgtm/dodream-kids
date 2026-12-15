// 첫 장면용: 편의점 입구 360도 사진을 글자·버튼 없이 천천히 돌아보는 화면
const { startRecording, sleep } = require('./rec-lib.cjs');

(async () => {
  const r = await startRecording('intro', '/student/?demo=1&student=s5&scene=store&level=1&item=milk&event=none');
  const p = r.page;
  await p.locator('#startBtn').waitFor({ state: 'visible', timeout: 40000 });
  await p.click('#startBtn');
  await p.waitForFunction(() => window.__game?.world?.nodeId, null, { timeout: 30000 });
  await p.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important} #__cur{display:none!important}' });
  const yaw = await p.evaluate(() => {
    const w = window.__game.world;
    for (const l of w.nodes[w.nodeId].links) l.visible = false;
    return w.nodes[w.nodeId].cfg.startYaw ?? 0;
  });
  r.mark('start');
  const T = 10000;
  const t0 = Date.now();
  while (Date.now() - t0 < T) {
    const k = (Date.now() - t0) / T;
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    await p.evaluate(([y, pt]) => window.__game.world._lookDeg(y, pt, true), [yaw - 14 + 18 * e, -4 - 3 * e]);
    await sleep(30);
  }
  r.mark('end');
  const m = await r.finish();
  console.log('intro', JSON.stringify({ marks: m.marks, errors: m.errors, frames: m.frames.length }));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
