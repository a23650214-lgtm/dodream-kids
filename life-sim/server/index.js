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
import { pickEvent, stepsFor, publicSteps, sceneEvents, eventStepId, allSceneEvents, adminOf, canToggleStep, sceneConfig } from './events.js';
import { cleanProfile, newStudentId } from './settings.js';
import { RESULTS, PROMPTS, levelOf, STRATEGIES, PHASES, cleanPrompting, promptingOf, phaseOf, setPhase, autoAdvance, planFor, presentLevel, cleanGoal, evalGoal, maintenanceDue, cleanGeneral, CHECKLIST, CHECK_ANSWERS, cleanChecklist, GOAL_COND, GOAL_ACT } from './prompting.js';
import { ANIMALS, PLACES, townSettings, townFor, cleanRule, cleanPassword, stampsOf, earnedBy, placeName } from './town.js';
import { ITEMS, pickItem } from './items.js';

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

// 학생 화면이 받는 길: 교사가 보낸 힌트 · 쉬기 권하기 · 난이도 낮추기, 수업 시작/끝
const studentListeners = new Map(); // studentId → Set(res)
function sendToStudent(studentId, type, data) {
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of studentListeners.get(studentId) || []) res.write(msg);
  return (studentListeners.get(studentId)?.size || 0) > 0;
}
app.get('/api/student-events', (req, res) => {
  const id = String(req.query.studentId || '');
  if (!store.getStudent(id)) return res.status(404).end();
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write(`event: lesson\ndata: ${JSON.stringify(lessonFor(id))}\n\n`);
  if (!studentListeners.has(id)) studentListeners.set(id, new Set());
  studentListeners.get(id).add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 20000);
  req.on('close', () => {
    clearInterval(ping);
    studentListeners.get(id)?.delete(res);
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

// 학생 추가 · 프로필 고치기 · 삭제
app.post('/api/students', (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 20);
  if (!name) return res.status(400).json({ error: '이름을 적어 주세요' });
  const st = store.addStudent({ id: newStudentId(store.listStudents()), name, avatar: String(req.body?.avatar || '🙂').slice(0, 4), ...cleanProfile(req.body || {}), settings: {} });
  broadcast('record', { studentId: st.id, students: true });
  res.json(withDefaults(st));
});
app.put('/api/students/:id/profile', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  store.updateStudent(st.id, (x) => Object.assign(x, cleanProfile(req.body || {}, x)));
  broadcast('record', { studentId: st.id, students: true });
  res.json(withDefaults(store.getStudent(st.id)));
});
app.delete('/api/students/:id', (req, res) => {
  if (!store.getStudent(req.params.id)) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  store.removeStudent(req.params.id);
  live.delete(req.params.id);
  broadcast('record', { students: true });
  res.json({ ok: true });
});
// 추천 알림 승인 / 넘기기 기록 (추천 자체는 교사 화면이 기록으로 계산해요)
app.post('/api/students/:id/recs', (req, res) => {
  const st = store.getStudent(req.params.id);
  const key = String(req.body?.key || '').slice(0, 80);
  const decision = ['승인', '넘김'].includes(req.body?.decision) ? req.body.decision : null;
  if (!st || !key || !decision) return res.status(400).json({ error: '값이 올바르지 않아요' });
  store.updateStudent(st.id, (x) => (x.recs ||= []).push({ key, decision, at: now(), text: String(req.body?.text || '').slice(0, 200) }));
  res.json(withDefaults(store.getStudent(st.id)));
});

// ── 반 · 오늘 수업 ──────────────────────────────────
app.get('/api/class', (req, res) => res.json({ ...store.classInfo, lesson: store.lesson }));
app.put('/api/class', (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 30);
  if (name) store.update((d) => (d.classInfo.name = name));
  res.json(store.classInfo);
});
function lessonFor(studentId) {
  const L = store.lesson;
  return { active: Boolean(L?.active), mission: L?.missions?.[studentId] || null };
}
function cleanMissions(m = {}) {
  const out = {};
  for (const [sid, v] of Object.entries(m)) {
    if (!store.getStudent(sid) || !v || !getScene(v.sceneId)) continue;
    out[sid] = { sceneId: v.sceneId, level: cleanPractice({ level: Number(v.level) }, { level: 2 }).level };
  }
  return out;
}
app.put('/api/lesson/missions', (req, res) => {
  store.update((d) => {
    d.lesson ||= { active: false, startedAt: null, endedAt: null, missions: {} };
    d.lesson.missions = cleanMissions(req.body?.missions);
  });
  for (const st of store.listStudents()) sendToStudent(st.id, 'lesson', lessonFor(st.id));
  broadcast('lesson', store.lesson);
  res.json(store.lesson);
});
app.post('/api/lesson/:action', (req, res) => {
  const act = req.params.action;
  if (!['start', 'end'].includes(act)) return res.status(404).end();
  store.update((d) => {
    d.lesson ||= { missions: {} };
    if (act === 'start') Object.assign(d.lesson, { active: true, startedAt: now(), endedAt: null });
    else {
      Object.assign(d.lesson, { active: false, endedAt: now() });
      // 수업 기록 (점검표는 수업 끝에 체크해요)
      d.lessonLog.push({ id: d.lesson.startedAt || now(), date: (d.lesson.startedAt || now()).slice(0, 10), startedAt: d.lesson.startedAt, endedAt: d.lesson.endedAt, checklist: d.lesson.checklist || {} });
      d.lesson.checklist = {};
    }
  });
  for (const st of store.listStudents()) sendToStudent(st.id, 'lesson', lessonFor(st.id));
  broadcast('lesson', store.lesson);
  res.json(store.lesson);
});

// ── 교사가 바로 돕기: 힌트 보내기 · 쉬기 권하기 · 난이도 한 단계 낮추기 ──
// 도운 것은 그 회차 기록(teacherActions)과 대화 기록에 남겨요.
app.post('/api/teacher/command', (req, res) => {
  const { studentId, kind } = req.body || {};
  const text = cleanText(req.body?.text).trim();
  if (!store.getStudent(studentId) || !['hint', 'break', 'easier'].includes(kind)) return res.status(400).json({ error: '값이 올바르지 않아요' });
  if (kind === 'hint' && !text) return res.status(400).json({ error: '힌트 문장을 적어 주세요' });
  const st = live.get(studentId);
  const s = st?.sessionId && store.getSession(st.sessionId);
  if (!s || s.endedAt) return res.status(409).json({ error: '지금 연습 중인 장면이 없어요' });
  const payload = { kind, text };
  const LABEL = { hint: '교사 힌트', break: '쉬기 권하기', easier: '난이도 낮추기' };
  if (kind === 'easier') {
    const from = s.level ?? 2;
    const to = Math.max(1, from - 1);
    if (to === from) return res.status(409).json({ error: '이미 가장 쉬운 1단계예요' });
    const steps = stepsFor(getScene(s.sceneId), { level: to, eventId: s.event?.id, keepAll: true, item: s.item }).filter((x) => s.steps.some((k) => k.stepId === x.id));
    store.updateSession(s.id, (x) => (x.level = to));
    Object.assign(payload, { from, to, stepDefs: publicSteps(steps) });
  }
  const action = { at: now(), kind, label: LABEL[kind], text: kind === 'easier' ? `연습 ${payload.from}단계 → ${payload.to}단계` : text, stepId: st.stepId || null };
  store.updateSession(s.id, (x) => {
    (x.teacherActions ||= []).push(action);
    x.turns.push({ at: action.at, stepId: action.stepId, speaker: 'teacher', kind, text: kind === 'hint' ? text : action.text });
  });
  const delivered = sendToStudent(studentId, 'command', payload);
  broadcast('record', { sessionId: s.id, studentId, sceneId: s.sceneId });
  res.json({ ok: true, delivered, action });
});

// ── 학생 첫 화면: 그림 비밀번호 · 동네 지도 · 도장 ──
app.get('/api/login-info', (req, res) => {
  res.json({ picturePassword: townSettings().picturePassword, animals: ANIMALS });
});
// 그림 비밀번호 확인. 틀려도 몇 번 틀렸는지 세지 않아요 (학생이 부담 없이 다시 해요)
app.post('/api/login', (req, res) => {
  const st = store.getStudent(req.body?.studentId);
  if (!st) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  const need = townSettings().picturePassword && Array.isArray(st.password);
  const pics = Array.isArray(req.body?.pics) ? req.body.pics : [];
  const ok = !need || (pics.length === 3 && pics.every((p, i) => p === st.password[i]));
  res.json({ ok });
});
// 교사: 비밀번호 보기 · 정하기 (pics: 동물 id 3개, null이면 지우기)
app.get('/api/students/:id/password', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  res.json({ pics: st.password || null });
});
app.put('/api/students/:id/password', (req, res) => {
  const st = store.getStudent(req.params.id);
  const pics = cleanPassword(req.body?.pics);
  if (!st || pics === undefined) return res.status(400).json({ error: '동물 3개를 골라 주세요' });
  store.updateStudent(st.id, (x) => {
    if (pics) x.password = pics;
    else delete x.password;
  });
  res.json({ pics });
});
// 교사: 그림 비밀번호 켜기/끄기, 장소 여는 조건
app.get('/api/town', (req, res) => res.json({ ...townSettings(), places: PLACES.map((id) => ({ id, name: placeName(id) })) }));
app.put('/api/town', (req, res) => {
  const b = req.body || {};
  store.update((d) => {
    if (typeof b.picturePassword === 'boolean') d.town.picturePassword = b.picturePassword;
    for (const [id, r] of Object.entries(b.rules || {})) {
      const c = PLACES.includes(id) && cleanRule(r, id);
      if (c) (d.town.rules ||= {})[id] = c;
    }
  });
  for (const st of store.listStudents()) sendToStudent(st.id, 'town', townFor(st.id));
  res.json(townSettings());
});
// 학생의 지도 (열린 곳 · 잠긴 곳과 그 조건)
app.get('/api/students/:id/town', (req, res) => {
  const t = townFor(req.params.id);
  if (!t) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  res.json(t);
});
// 교사: 학생에게 장소를 바로 열어 주기 / 다시 잠그기
app.put('/api/students/:id/unlock', (req, res) => {
  const st = store.getStudent(req.params.id);
  const place = req.body?.place;
  if (!st || !PLACES.includes(place)) return res.status(400).json({ error: '값이 올바르지 않아요' });
  store.updateStudent(st.id, (x) => {
    const set = new Set(x.unlocked || []);
    if (req.body?.on) set.add(place);
    else set.delete(place);
    x.unlocked = [...set];
  });
  sendToStudent(st.id, 'town', townFor(st.id));
  broadcast('record', { studentId: st.id, students: true });
  res.json(townFor(st.id));
});
app.get('/api/students/:id/stamps', (req, res) => {
  if (!store.getStudent(req.params.id)) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  res.json(stampsOf(req.params.id));
});

// ── 교수 방법: 촉진 방식 · 연습 단계 · IEP 목표 · 일반화 · 미리 보기 · 점검표 ──
app.get('/api/teaching/meta', (req, res) => res.json({ prompts: PROMPTS, results: RESULTS, strategies: STRATEGIES, phases: PHASES, checklist: CHECKLIST, answers: CHECK_ANSWERS, goalCond: GOAL_COND, goalAct: GOAL_ACT }));
function teachingOf(st) {
  const scenes = publicScenes().map((sc) => ({
    id: sc.id, name: sc.name, emoji: sc.emoji, steps: sc.steps.map((x) => ({ id: x.id, name: x.name })),
    phase: phaseOf(st, sc.id), phaseName: PHASES[phaseOf(st, sc.id)], since: st.phases?.[sc.id]?.since || null,
    presentLevel: presentLevel(st, sc.id),
  }));
  return {
    prompting: promptingOf(st),
    scenes,
    phaseLog: st.phaseLog || [],
    goals: (st.goals || []).map((g) => ({ ...g, ...evalGoal(st, g) })),
    maintenanceDue: maintenanceDue(st),
    general: st.general || [],
    previews: store.previews.filter((p) => p.studentId === st.id),
  };
}
app.get('/api/students/:id/teaching', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  res.json(teachingOf(st));
});
app.put('/api/students/:id/prompting', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st) return res.status(404).json({ error: '학생을 찾을 수 없어요' });
  store.updateStudent(st.id, (x) => ((x.settings ||= {}).prompting = cleanPrompting(req.body || {}, promptingOf(x))));
  broadcast('record', { studentId: st.id, students: true });
  res.json(teachingOf(store.getStudent(st.id)));
});
app.put('/api/students/:id/phase', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st || !setPhase(st.id, req.body?.sceneId, req.body?.phase)) return res.status(400).json({ error: '값이 올바르지 않아요' });
  broadcast('record', { studentId: st.id, students: true });
  res.json(teachingOf(store.getStudent(st.id)));
});
app.post('/api/students/:id/goals', (req, res) => {
  const st = store.getStudent(req.params.id);
  const g = st && cleanGoal(req.body || {});
  if (!g) return res.status(400).json({ error: '값이 올바르지 않아요' });
  store.updateStudent(st.id, (x) => {
    x.goals = (x.goals || []).filter((k) => k.id !== g.id);
    x.goals.push(g);
    // 첫 목표 문장은 학생 프로필의 IEP 목표로도 써요
    if (req.body?.main) x.iepGoal = evalGoal(x, g).sentence;
  });
  broadcast('record', { studentId: st.id, students: true });
  res.json(teachingOf(store.getStudent(st.id)));
});
app.delete('/api/students/:id/goals/:gid', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st) return res.status(404).end();
  store.updateStudent(st.id, (x) => (x.goals = (x.goals || []).filter((k) => k.id !== req.params.gid)));
  res.json(teachingOf(store.getStudent(st.id)));
});
app.post('/api/students/:id/general', (req, res) => {
  const st = store.getStudent(req.params.id);
  const g = st && cleanGeneral(req.body || {});
  if (!g) return res.status(400).json({ error: '단계 결과를 하나 이상 골라 주세요' });
  store.updateStudent(st.id, (x) => (x.general ||= []).push(g));
  broadcast('record', { studentId: st.id, students: true });
  res.json(teachingOf(store.getStudent(st.id)));
});
app.delete('/api/students/:id/general/:gid', (req, res) => {
  const st = store.getStudent(req.params.id);
  if (!st) return res.status(404).end();
  store.updateStudent(st.id, (x) => (x.general = (x.general || []).filter((k) => k.id !== req.params.gid)));
  res.json(teachingOf(store.getStudent(st.id)));
});
// 교사 화면 알림: 유지 확인할 때가 된 학생 · 장면
app.get('/api/teaching/alerts', (req, res) => {
  const out = [];
  for (const st of store.listStudents()) for (const d of maintenanceDue(st)) out.push({ studentId: st.id, ...d });
  res.json(out);
});
// 학생이 "먼저 볼래요"로 미리 보기를 봤어요
app.post('/api/previews', (req, res) => {
  const { studentId, sceneId } = req.body || {};
  if (!store.getStudent(studentId) || !getScene(sceneId)) return res.status(400).json({ error: '값이 올바르지 않아요' });
  const p = { studentId, sceneId, at: now(), completed: req.body?.completed !== false };
  store.update((d) => d.previews.push(p));
  broadcast('live', { ...live.get(studentId), studentId, preview: true, updatedAt: Date.now() });
  res.json(p);
});
// 수업 진행 점검표: 지금 수업(또는 방금 끝난 수업)에 체크해요
app.get('/api/lesson/log', (req, res) => res.json({ checklist: CHECKLIST, current: store.lesson?.checklist || {}, log: store.lessonLog }));
app.put('/api/lesson/checklist', (req, res) => {
  const c = cleanChecklist(req.body?.checklist || {});
  store.update((d) => {
    const last = d.lessonLog[d.lessonLog.length - 1];
    // 수업이 끝났으면 방금 끝난 수업 기록에, 아니면 지금 수업에 저장해요
    if (!d.lesson?.active && last) last.checklist = { ...last.checklist, ...c };
    else {
      d.lesson ||= { active: false, missions: {} };
      d.lesson.checklist = { ...(d.lesson.checklist || {}), ...c };
    }
  });
  res.json({ ok: true, current: store.lesson?.checklist || {}, log: store.lessonLog });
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

// ── 장면 관리: 미션(단계) · 깜짝 상황 · 직원 인물 켜고 끄기, 깜짝 상황 추가 ──
function sceneAdminView(sc) {
  const a = adminOf(sc.id);
  const cfg = sceneConfig(sc.id);
  const people = [];
  for (const [role, r] of Object.entries(cfg?.people || {})) {
    if (role.startsWith('_') || !r?.variants) continue;
    for (const [vid, v] of Object.entries(r.variants)) {
      people.push({ key: `${role}/${vid}`, name: v.name, photo: v.photo || v.cutout, on: !a.offPeople.includes(`${role}/${vid}`), when: v.when || null });
    }
  }
  return {
    id: sc.id, name: sc.name, emoji: sc.emoji,
    steps: sc.steps.map((st) => ({ id: st.id, name: st.name, type: st.type, task: st.task, line: st.npcOpening || '', canToggle: canToggleStep(sc, st), on: !a.offSteps.includes(st.id) })),
    events: allSceneEvents(sc.id).map((e) => ({ id: e.id, name: e.name, goodAction: e.goodAction || '', line: e.custom ? e.line : e.step?.npcOpening || e.override?.[e.mark]?.npcOpening || e.step?.task || '', where: e.before ? `${sc.steps.find((x) => x.id === e.before)?.name || e.before} 앞` : e.after ? `${sc.steps.find((x) => x.id === e.after)?.name || e.after} 뒤` : `${sc.steps.find((x) => x.id === e.mark)?.name || ''} 말 바꾸기`, custom: Boolean(e.custom), examples: e.examples || '', on: !a.offEvents.includes(e.id) })),
    people,
    speakSteps: sc.steps.filter((st) => st.type === 'speak').map((st) => ({ id: st.id, name: st.name })),
  };
}
app.get('/api/scene-admin', (req, res) => res.json(publicScenes().map((p) => sceneAdminView(getScene(p.id)))));
app.put('/api/scene-admin/:sceneId', (req, res) => {
  const sc = getScene(req.params.sceneId);
  if (!sc) return res.status(404).json({ error: '장면을 찾을 수 없어요' });
  const { kind, id, on } = req.body || {};
  const field = { step: 'offSteps', event: 'offEvents', person: 'offPeople' }[kind];
  if (!field || typeof id !== 'string') return res.status(400).json({ error: '값이 올바르지 않아요' });
  if (kind === 'step' && !canToggleStep(sc, sc.steps.find((x) => x.id === id) || {})) return res.status(400).json({ error: '이 단계는 끌 수 없어요' });
  if (kind === 'person' && on === false) {
    const role = id.split('/')[0];
    const all = sceneAdminView(sc).people.filter((p) => p.key.startsWith(role + '/'));
    if (all.filter((p) => p.on && p.key !== id).length === 0) return res.status(400).json({ error: '직원은 한 명 이상 켜 두어야 해요' });
  }
  store.update((d) => {
    const a = (d.sceneAdmin[sc.id] ||= {});
    const list = new Set(a[field] || []);
    if (on) list.delete(id);
    else list.add(id);
    a[field] = [...list];
  });
  res.json(sceneAdminView(sc));
});
app.post('/api/scene-admin/:sceneId/events', (req, res) => {
  const sc = getScene(req.params.sceneId);
  if (!sc) return res.status(404).json({ error: '장면을 찾을 수 없어요' });
  const b = req.body || {};
  const clip = (v, n) => String(v || '').trim().slice(0, n);
  const ev = { id: 'my' + Date.now().toString(36), name: clip(b.name, 30), line: clip(b.line, 120), goodAction: clip(b.goodAction, 60), after: sc.steps.find((x) => x.id === b.after && x.type === 'speak')?.id, examples: clip(b.examples, 120) };
  if (!ev.name || !ev.line || !ev.goodAction || !ev.after) return res.status(400).json({ error: '이름, 직원 첫마디, 바람직한 행동, 넣을 곳을 모두 적어 주세요' });
  store.update((d) => ((d.sceneAdmin[sc.id] ||= {}).custom ||= []).push(ev));
  res.json(sceneAdminView(sc));
});
app.delete('/api/scene-admin/:sceneId/events/:id', (req, res) => {
  const sc = getScene(req.params.sceneId);
  if (!sc) return res.status(404).json({ error: '장면을 찾을 수 없어요' });
  store.update((d) => {
    const a = d.sceneAdmin[sc.id];
    if (a?.custom) a.custom = a.custom.filter((e) => e.id !== req.params.id);
  });
  res.json(sceneAdminView(sc));
});
// 학생 화면: 이 장면에서 끈 직원 (그 직원은 나오지 않아요)
app.get('/api/scenes/:id/off-people', (req, res) => res.json(adminOf(req.params.id).offPeople));

// ── 데이터 내보내기 · 지우기 (이 컴퓨터의 파일) ─────────
app.get('/api/export', (req, res) => {
  const data = store.exportAll();
  const day = new Date().toISOString().slice(0, 10);
  if (req.query.format === 'csv') {
    const names = Object.fromEntries(data.students.map((s) => [s.id, s.name]));
    const rows = [['날짜', '학생', '장면', '회차', '연습 단계', '소리 단계', '단계 수', '연습 단계 구분', '촉진 방식', '독립', '말 촉진', '그림 촉진', '시범 촉진', '미수행', '미리 보기', '깜짝 상황', '다시 묻기', '쉬기', '교사 도움', '시연용 예시']];
    for (const s of data.sessions) {
      const c = (r) => s.steps.filter((x) => x.result === r).length;
      const ev = s.event ? `${s.event.name}: ${s.steps.find((x) => x.stepId === s.event.stepId)?.result || '기록 없음'}` : '';
      rows.push([s.startedAt.slice(0, 10), names[s.studentId] || s.studentId, getScene(s.sceneId)?.name || s.sceneId, s.round, s.level ?? '', s.sensory?.soundLevel ?? '', s.steps.length, PHASES[s.phase] || '', STRATEGIES[s.strategy] || '', c('독립'), c('말 촉진'), c('그림 촉진'), c('시범 촉진'), c('미수행'), s.previewed ? '예' : '', ev,
        (s.turns || []).filter((t) => t.analysis?.reask).length, (s.breaks || []).length, (s.teacherActions || []).length, s.demo ? '예' : '']);
    }
    const csv = '\ufeff' + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="practice-records-${day}.csv"` });
    return res.send(csv);
  }
  res.set({ 'Content-Disposition': `attachment; filename="practice-records-${day}.json"` });
  res.json({ note: '음성(녹음)은 저장하지 않아요. 글자로 바뀐 말과 분석 결과만 들어 있어요.', exportedAt: now(), ...data });
});
app.post('/api/data/clear', (req, res) => {
  if (req.body?.confirm !== '지우기') return res.status(400).json({ error: '확인 문구가 필요해요' });
  store.clearRecords({ withStudents: Boolean(req.body?.withStudents) });
  live.clear();
  broadcast('snapshot', []);
  broadcast('record', { students: true });
  res.json({ ok: true });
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

app.get('/api/sessions/:id', (req, res) => {
  const s = sessionOr404(req, res);
  if (s) res.json(s);
});

app.post('/api/sessions', (req, res) => {
  const { studentId, sceneId } = req.body || {};
  const student = store.getStudent(studentId);
  const scene = getScene(sceneId);
  if (!student || !scene) return res.status(400).json({ error: '학생이나 장면을 찾을 수 없어요' });
  const round = store.listSessions({ studentId, sceneId }).length + 1;
  // 연습 단계: 교사가 정한 값 (시연할 때는 학생 화면 주소의 ?level= 로 바꿀 수 있어요)
  const practice = withDefaults(student).settings.practice;
  // 오늘 수업 미션이 이 장면이면 미션의 단계를 써요
  const mission = store.lesson?.active ? store.lesson.missions?.[studentId] : null;
  const base = mission?.sceneId === sceneId ? { ...practice, level: mission.level } : practice;
  const level = cleanPractice({ level: Number(req.body?.level) || undefined }, base).level;
  const ev = pickEvent(sceneId, { level, enabled: practice.events, force: req.body?.event });
  const item = pickItem(sceneId, { level, force: req.body?.itemId });
  const steps = stepsFor(scene, { level, eventId: ev?.id, item });
  // 연습 단계(기초선 · 중재 · 유지 확인)와 촉진 계획
  autoAdvance(student, sceneId);
  const plan = planFor(store.getStudent(studentId), sceneId, steps);
  const previewed = store.previews.some((p) => p.studentId === studentId && p.sceneId === sceneId && Date.now() - new Date(p.at).getTime() < 30 * 60000);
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
    lessonId: store.lesson?.active ? store.lesson.startedAt : null,
    // 일반화 조건: 직원(성격), 물건 — 학생 화면이 정해서 알려 줘요
    conditions: {
      staff: String(req.body?.staff || '').slice(0, 30) || null,
      item: item ? ITEMS[item].name : String(req.body?.item || '').slice(0, 30) || null,
    },
    item, // 편의점 미션 물건 id (milk · ramen · water)
    teacherActions: [],
    phase: plan.phase,
    strategy: plan.mode === 'none' ? null : plan.strategy,
    previewed,
    // 깜짝 상황 (3~4단계): 무엇이 나왔고, 바람직한 행동을 했는지는 그 단계 결과로 봐요
    event: ev ? { id: ev.id, name: ev.name, goodAction: ev.goodAction || '', stepId: eventStepId(ev) } : null,
    steps: steps.map((st) => ({ stepId: st.id, name: st.name, result: null, hintMax: 0, startPrompt: plan.steps[st.id]?.start ?? null, delaySec: plan.steps[st.id]?.delaySec ?? null, misses: 0, startedAt: null, endedAt: null })),
    turns: [],
  });
  broadcast('record', { sessionId: session.id, studentId, sceneId });
  res.json({ ...session, stepDefs: publicSteps(steps), plan });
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
  const steps = stepsFor(scene, { level: s.level ?? 2, eventId: s.event?.id, keepAll: true, item: s.item });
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
  const { stepId, result, startedAt, endedAt } = req.body || {};
  if (!RESULTS.includes(result)) return res.status(400).json({ error: 'result가 올바르지 않아요' });
  // 실제로 받은 가장 높은 도움 (독립 / 말 촉진 / 그림 촉진 / 시범 촉진 / 미수행)
  store.updateSession(s.id, (x) => {
    const st = x.steps.find((k) => k.stepId === stepId);
    if (st) Object.assign(st, { result, hintMax: levelOf(result), misses: Math.max(0, Math.min(50, Number(req.body?.misses) || 0)), prompts: Array.isArray(req.body?.prompts) ? req.body.prompts.filter((p) => PROMPTS.includes(p)).slice(0, 10) : [], startedAt, endedAt });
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
  // 받은 도장 + 새로 열린 장소를 알려 줘요
  if (s.completed) sendToStudent(s.studentId, 'town', townFor(s.studentId));
  res.json({ ok: true, earned: earnedBy(s.id), town: townFor(s.studentId) });
});

// 시연용 예시 기록으로 되돌리기
app.post('/api/demo/reset', (req, res) => {
  store.resetToDemo();
  live.clear();
  for (const st of store.listStudents()) sendToStudent(st.id, 'lesson', lessonFor(st.id));
  broadcast('lesson', store.lesson);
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
