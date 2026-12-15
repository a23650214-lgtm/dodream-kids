// 생활 장면 말하기 연습 — 작은 서버
// - 학생 화면, 교사 화면 페이지를 보내 줘요.
// - Claude API는 여기(서버)에서만 불러요. API 키는 브라우저로 가지 않아요.
// - 학생 화면의 진행 상황을 교사 화면으로 실시간(SSE) 전달해요.
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { store } from './store.js';
import { getScene, publicScenes } from './scenes.js';
import { judgeTurn, estimateClarity, aiEnabled } from './ai.js';
import { withDefaults, cleanSensory, cleanPractice } from './settings.js';
import { pickEvent, stepsFor, publicSteps, sceneEvents, eventStepId } from './events.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 3000;
const AI_ON = aiEnabled();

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
  res.json(store.listStudents().map(withDefaults));
});

// 학생 설정 저장: { sensory: {...} } — 보낸 항목만 바꿔요
app.put('/api/students/:id/settings', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  const body = req.body || {};
  store.updateStudent(st.id, (x) => {
    x.settings ||= {};
    if (body.sensory) x.settings.sensory = cleanSensory(body.sensory, x.settings.sensory);
    if (body.practice) x.settings.practice = cleanPractice(body.practice, x.settings.practice);
  });
  broadcast('record', { studentId: st.id, settings: true });
  res.json(withDefaults(store.getStudent(st.id)));
});


app.get('/api/scenes', (req, res) => {
  res.json(publicScenes());
});

// 장면별 깜짝 상황 목록 (교사 화면 안내용)
app.get('/api/scenes/:id/events', (req, res) => {
  res.json(sceneEvents(req.params.id).map((e) => ({ id: e.id, name: e.name, goodAction: e.goodAction || '', line: e.step?.npcOpening || e.step?.task || '' })));
});

// ── 연습 기록 (회차) ─────────────────────────────────
// 음성은 받지도 저장하지도 않아요. 글자와 숫자로 된 분석 결과만 저장해요.
const now = () => new Date().toISOString();
const cleanText = (t) => String(t ?? '').slice(0, 300);

function sessionOr404(req, res) {
  const s = store.getSession(req.params.id);
  if (!s) res.status(404).json({ error: '기록을 찾을 수 없어요' });
  return s;
}

app.get('/api/sessions', (req, res) => {
  res.json(store.listSessions({ studentId: req.query.studentId, sceneId: req.query.sceneId }));
});

app.post('/api/sessions', (req, res) => {
  const { studentId, sceneId } = req.body || {};
  const student = store.getStudent(studentId);
  const scene = getScene(sceneId);
  if (!student || !scene) return res.status(400).json({ error: '학생이나 장면을 찾을 수 없어요' });
  const round = store.listSessions({ studentId, sceneId }).length + 1;
  // 연습 단계: 교사가 정한 값 (시연할 때는 학생 화면 주소의 ?level= 로 바꿀 수 있어요)
  const practice = withDefaults(student).settings.practice;
  const level = cleanPractice({ level: Number(req.body?.level) || undefined }, practice).level;
  const ev = pickEvent(sceneId, { level, enabled: practice.events, force: req.body?.event });
  const steps = stepsFor(scene, { level, eventId: ev?.id });
  const session = store.addSession({
    id: randomUUID(),
    studentId,
    sceneId,
    round,
    startedAt: now(),
    endedAt: null,
    completed: false,
    aiMode: AI_ON ? 'claude' : 'offline',
    // 이번 회차의 감각 설정 (시작할 때 값) + 쉬기 · 스스로 소리 줄이기 기록
    sensory: { ...cleanSensory(req.body?.sensory || {}, withDefaults(student).settings.sensory), soundLevelEnd: null },
    breaks: [],
    volumeDowns: [],
    level,
    // 깜짝 상황 (3~4단계): 무엇이 나왔고, 바람직한 행동을 했는지는 그 단계 결과로 봐요
    event: ev ? { id: ev.id, name: ev.name, goodAction: ev.goodAction || '', stepId: eventStepId(ev) } : null,
    steps: steps.map((st) => ({ stepId: st.id, name: st.name, result: null, hintMax: 0, startedAt: null, endedAt: null })),
    turns: [],
  });
  broadcast('record', { sessionId: session.id, studentId, sceneId });
  res.json({ ...session, stepDefs: publicSteps(steps) });
});

// NPC 첫마디, 안내 음성, 힌트 같은 '말'을 기록해요.
app.post('/api/sessions/:id/log', (req, res) => {
  const s = sessionOr404(req, res);
  if (!s) return;
  const { speaker, text, stepId, kind } = req.body || {};
  if (!['npc', 'guide'].includes(speaker)) return res.status(400).json({ error: 'speaker가 올바르지 않아요' });
  store.updateSession(s.id, (x) => x.turns.push({ at: now(), stepId, speaker, kind, text: cleanText(text) }));
  res.json({ ok: true });
});

// 학생이 한 번 말했어요 → AI가 NPC 대답과 분석을 만들어요.
app.post('/api/sessions/:id/turn', async (req, res) => {
  const s = sessionOr404(req, res);
  if (!s) return;
  const scene = getScene(s.sceneId);
  const b = req.body || {};
  const steps = stepsFor(scene, { level: s.level ?? 2, eventId: s.event?.id });
  const idx = steps.findIndex((st) => st.id === b.stepId);
  if (idx < 0) return res.status(400).json({ error: '단계를 찾을 수 없어요' });
  const step = steps[idx];
  const text = cleanText(b.text).trim();
  const confidence = typeof b.confidence === 'number' ? Math.max(0, Math.min(1, b.confidence)) : null;

  const judged = await judgeTurn({
    scene,
    step,
    nextStep: steps[idx + 1],
    level: s.level ?? 2,
    npcId: b.npcId || step.npc,
    history: s.turns,
    text,
    confidence,
  });
  const clarity = estimateClarity(confidence, judged.intelligibility);
  const analysis = {
    fit: judged.fit,
    fitReason: judged.fit_reason,
    stepDone: judged.step_done,
    // 다시 묻기 ("다시 말해 주세요", "잘 모르겠어요"): 스스로 도움을 구한 좋은 행동으로 기록해요
    reask: Boolean(judged.asked_again),
    latencySec: typeof b.latencySec === 'number' ? Math.round(b.latencySec * 10) / 10 : null,
    hintLevel: Number(b.hintLevel) || 0,
    volumeDb: typeof b.volumeDb === 'number' ? Math.round(b.volumeDb) : null,
    volumeLabel: b.volumeLabel || null,
    confidence,
    intelligibility: judged.intelligibility,
    clarity: clarity.score,
    clarityLabel: clarity.label,
    source: judged.source,
  };
  store.updateSession(s.id, (x) => {
    x.turns.push({ at: now(), stepId: step.id, speaker: 'student', text, analysis });
    x.turns.push({ at: now(), stepId: step.id, speaker: 'npc', text: judged.npc_say });
  });
  broadcast('record', { sessionId: s.id, studentId: s.studentId, sceneId: s.sceneId });
  res.json({ npcSay: judged.npc_say, stepDone: judged.step_done, reask: Boolean(judged.asked_again), analysis });
});

// 한 단계가 끝났어요: 혼자 / 힌트 / 도움
app.post('/api/sessions/:id/step', (req, res) => {
  const s = sessionOr404(req, res);
  if (!s) return;
  const { stepId, result, hintMax, startedAt, endedAt } = req.body || {};
  if (!['혼자', '힌트', '도움'].includes(result)) return res.status(400).json({ error: 'result가 올바르지 않아요' });
  store.updateSession(s.id, (x) => {
    const st = x.steps.find((k) => k.stepId === stepId);
    if (st) Object.assign(st, { result, hintMax: Number(hintMax) || 0, startedAt, endedAt });
  });
  broadcast('record', { sessionId: s.id, studentId: s.studentId, sceneId: s.sceneId });
  res.json({ ok: true });
});

// 감각 기록: 쉬기 { kind:'break', sec, stepId } / 스스로 소리 줄이기 { kind:'volumeDown', from, to, stepId }
app.post('/api/sessions/:id/sensory', (req, res) => {
  const s = sessionOr404(req, res);
  if (!s) return;
  const b = req.body || {};
  const stepId = typeof b.stepId === 'string' ? b.stepId.slice(0, 40) : null;
  if (b.kind === 'break') {
    const sec = Math.max(0, Math.min(3600, Math.round(Number(b.sec) || 0)));
    store.updateSession(s.id, (x) => (x.breaks ||= []).push({ at: now(), sec, stepId }));
  } else if (b.kind === 'volumeDown') {
    const from = Number(b.from), to = Number(b.to);
    if (!(from >= 0 && from <= 3 && to >= 0 && to <= 3)) return res.status(400).json({ error: '단계 값이 이상해요' });
    store.updateSession(s.id, (x) => {
      (x.volumeDowns ||= []).push({ at: now(), from, to, stepId });
      if (x.sensory) x.sensory.soundLevelEnd = to;
    });
  } else return res.status(400).json({ error: '알 수 없는 기록이에요' });
  broadcast('record', { sessionId: s.id, studentId: s.studentId, sceneId: s.sceneId });
  res.json({ ok: true });
});

app.post('/api/sessions/:id/end', (req, res) => {
  const s = sessionOr404(req, res);
  if (!s) return;
  store.updateSession(s.id, (x) => {
    x.endedAt = now();
    x.completed = Boolean(req.body?.completed);
  });
  broadcast('record', { sessionId: s.id, studentId: s.studentId, sceneId: s.sceneId });
  res.json({ ok: true });
});

// 시연용 예시 기록으로 되돌리기
app.post('/api/demo/reset', (req, res) => {
  store.resetToDemo();
  live.clear();
  broadcast('snapshot', []);
  broadcast('record', {});
  res.json({ ok: true });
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
