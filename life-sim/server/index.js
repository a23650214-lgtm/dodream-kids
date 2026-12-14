// 생활 장면 말하기 연습 — 작은 서버
// - 학생 화면, 교사 화면 페이지를 보내 줘요.
// - Claude API는 여기(서버)에서만 불러요. API 키는 브라우저로 가지 않아요.
// - 학생 화면의 진행 상황을 교사 화면으로 실시간(SSE) 전달해요.
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { store } from './store.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 3000;
const AI_ON = Boolean(process.env.ANTHROPIC_API_KEY);

const app = express();
app.use(express.json({ limit: '200kb' }));

// 페이지와 three.js 파일
app.use(express.static(path.join(ROOT, 'public')));
app.use('/vendor/three', express.static(path.join(ROOT, 'node_modules', 'three')));

// ── 실시간 전달 (SSE) ────────────────────────────────
const listeners = new Set();
// 학생별 '지금 상태' (교사 화면 카드용, 메모리에만 둬요)
const live = new Map();

function broadcast(type, data) {
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of listeners) res.write(msg);
}

app.get('/api/events', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.flushHeaders();
  res.write(`event: snapshot\ndata: ${JSON.stringify([...live.values()])}\n\n`);
  listeners.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 20000);
  req.on('close', () => {
    clearInterval(ping);
    listeners.delete(res);
  });
});

// 학생 화면이 보내는 '지금 상태'
app.post('/api/live', (req, res) => {
  const { studentId } = req.body || {};
  if (!store.getStudent(studentId)) return res.status(400).json({ error: '학생을 찾을 수 없어요' });
  const state = { ...live.get(studentId), ...req.body, updatedAt: Date.now() };
  live.set(studentId, state);
  broadcast('live', state);
  res.json({ ok: true });
});

// ── 기본 정보 ───────────────────────────────────────
app.get('/api/status', (req, res) => {
  res.json({ aiMode: AI_ON ? 'claude' : 'offline' });
});

app.get('/api/students', (req, res) => {
  res.json(store.listStudents());
});

app.listen(PORT, () => {
  console.log('');
  console.log('  ✅ 서버가 켜졌어요!');
  console.log(`  🧒 학생 화면:  http://localhost:${PORT}/student/`);
  console.log(`  🧑‍🏫 교사 화면:  http://localhost:${PORT}/teacher/`);
  console.log(
    AI_ON
      ? '  🤖 AI 모드: Claude 사용'
      : '  📴 AI 모드: AI 없이 연습 모드 (.env에 ANTHROPIC_API_KEY를 넣으면 Claude를 써요)',
  );
  console.log('');
});
