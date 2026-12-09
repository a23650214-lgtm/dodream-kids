// usage: node render.js stills t1,t2,...   |  node render.js video out.mp4 [fps]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = __dirname;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  const ext = path.extname(p);
  res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' }[ext] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  const PAGE = process.env.PAGE || 'index.html', VW = +(process.env.VW || 1920), VHh = +(process.env.VH || 1080), T0 = +(process.env.T0 || 0), T1 = +(process.env.T1 || 86.424);
  const page = await browser.newPage({ viewport: { width: VW, height: VHh } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/${PAGE}`);
  if (process.env.T0) await page.evaluate(([a, b]) => window.setClip(a, b), [T0, T1]);
  await page.evaluate(() => window.ready);
  const grab = t => page.evaluate(async t => { await window.render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.93).split(',')[1]; }, t);

  const mode = process.argv[2];
  if (mode === 'stills') {
    const ts = process.argv[3].split(',').map(Number);
    for (const t of ts) fs.writeFileSync(path.join(ROOT, 'stills', `t${t.toFixed(2)}.jpg`), Buffer.from(await grab(t), 'base64'));
  } else {
    const out = process.argv[3], fps = Number(process.argv[4] || 30), total = T1 - T0;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-ss', String(T0), '-t', String(T1 - T0), '-i', path.join(ROOT, 'song.mp3'), '-af', `afade=t=in:d=0.2,afade=t=out:st=${(T1 - T0 - 0.8).toFixed(2)}:d=0.8`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(total * fps);
    for (let i = 0; i < n; i++) {
      const buf = Buffer.from(await grab(T0 + i / fps), 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 150 === 0) process.stderr.write(`frame ${i}/${n}\n`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  if (errs.length) console.error('PAGE ERRORS:\n' + errs.join('\n'));
  await browser.close(); server.close();
})();
