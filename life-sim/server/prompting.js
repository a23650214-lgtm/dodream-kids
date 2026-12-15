// 특수교육 교수 방법: 촉진(도움) 방식 · 연습 단계(기초선-중재-유지) · IEP 목표 · 일반화 · 수업 점검표
// - 단계마다 실제로 받은 가장 높은 도움을 기록해요: 독립 / 말 촉진 / 그림 촉진 / 시범 촉진
//   (기초선 · 유지 확인 회차에서는 도움을 주지 않아서, 시간 안에 못 하면 '미수행'으로 기록해요)
import { store } from './store.js';
import { getScene } from './scenes.js';

export const PROMPTS = ['독립', '말 촉진', '그림 촉진', '시범 촉진']; // 번호 = 도움 정도 (0~3)
export const NOT_DONE = '미수행';
export const RESULTS = [...PROMPTS, NOT_DONE];
export const LEGACY = { 혼자: '독립', 힌트: '말 촉진', 도움: '시범 촉진' };
export const levelOf = (r) => (r === NOT_DONE ? 4 : Math.max(0, PROMPTS.indexOf(r)));

export const STRATEGIES = { L2M: '최소-최대 촉진', M2L: '최대-최소 촉진', TD: '시간 지연' };
export const PHASES = { baseline: '기초선', intervention: '중재', maintenance: '유지 확인' };

// 학생마다 교사가 정해요 (학생 페이지)
export const PROMPTING_DEFAULT = {
  strategy: 'L2M',
  waitSec: 8, // 최소-최대 · 최대-최소: 도움을 한 칸 올리기 전에 기다리는 시간
  tdDelays: [0, 3, 5], // 시간 지연: 기다리는 시간 순서
  criterion: 2, // 촉진을 줄이는 기준: 그 단계를 몇 회 연속 성공하면
  baselineCount: 3, // 기초선 회차 수
  maintWeeks: 2, // 목표를 이룬 뒤 몇 주 지나 유지 확인
};
const int = (v, lo, hi, d) => (Number.isFinite(Number(v)) && Number(v) >= lo && Number(v) <= hi ? Math.round(Number(v)) : d);
export function cleanPrompting(x = {}, base = PROMPTING_DEFAULT) {
  const b = { ...PROMPTING_DEFAULT, ...base };
  let delays = Array.isArray(x.tdDelays) ? x.tdDelays.map((v) => int(v, 0, 30, null)).filter((v) => v !== null).slice(0, 5) : b.tdDelays;
  if (!delays.length) delays = b.tdDelays;
  return {
    strategy: STRATEGIES[x.strategy] ? x.strategy : b.strategy,
    waitSec: int(x.waitSec, 3, 30, b.waitSec),
    tdDelays: [...delays].sort((p, q) => p - q),
    criterion: int(x.criterion, 1, 5, b.criterion),
    baselineCount: int(x.baselineCount, 2, 5, b.baselineCount),
    maintWeeks: int(x.maintWeeks, 1, 8, b.maintWeeks),
  };
}
export const promptingOf = (st) => cleanPrompting(st?.settings?.prompting || {});

// ── 예전 기록 옮기기: 혼자 → 독립, 힌트 → 말 촉진, 도움 → 시범 촉진 (원래 값은 legacyResult에 남겨요)
export function migrateSessions(db) {
  let n = 0;
  for (const s of db.sessions || []) {
    for (const st of s.steps || []) {
      if (st.result && LEGACY[st.result]) {
        st.legacyResult = st.result;
        st.result = LEGACY[st.result];
        st.hintMax = levelOf(st.result);
        n++;
      }
    }
  }
  return n;
}

// ── 연습 단계 (학생 × 장면) ─────────────────────────
const done = (studentId, sceneId) =>
  store
    .listSessions({ studentId, sceneId })
    .filter((s) => s.completed)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

export function phaseOf(st, sceneId) {
  const p = st?.phases?.[sceneId];
  if (p?.phase && PHASES[p.phase]) return p.phase;
  // 정하지 않았으면: 기록이 있으면 중재, 처음이면 기초선부터
  return done(st.id, sceneId).length ? 'intervention' : 'baseline';
}
export function setPhase(studentId, sceneId, phase, by = '교사') {
  if (!PHASES[phase] || !getScene(sceneId)) return false;
  store.updateStudent(studentId, (x) => {
    (x.phases ||= {})[sceneId] = { phase, since: new Date().toISOString(), by };
    (x.phaseLog ||= []).push({ sceneId, phase, at: new Date().toISOString(), by });
  });
  return true;
}
// 기초선을 정한 회차만큼 했으면 중재로 넘어가요 (교사가 다시 바꿀 수 있어요)
export function autoAdvance(st, sceneId) {
  if (phaseOf(st, sceneId) !== 'baseline') return null;
  const n = done(st.id, sceneId).filter((s) => s.phase === 'baseline').length;
  if (n >= promptingOf(st).baselineCount) {
    setPhase(st.id, sceneId, 'intervention', '자동');
    return 'intervention';
  }
  return null;
}

// ── 이번 회차의 촉진 계획 (단계마다 시작 도움 · 기다리는 시간) ──
// 최대-최소: 시범부터 시작 → 기준(N회 연속 성공)을 채우면 다음 회차에서 한 칸 줄여요. 더 많은 도움이 필요했으면 한 칸 올려요.
// 시간 지연: 0초부터 → 기준을 채우면 다음 기다리는 시간으로 (예: 0 → 3 → 5초).
export function planFor(st, sceneId, steps) {
  const P = promptingOf(st);
  const phase = phaseOf(st, sceneId);
  const plan = { phase, phaseName: PHASES[phase], strategy: P.strategy, strategyName: STRATEGIES[P.strategy], waitSec: P.waitSec, criterion: P.criterion, steps: {} };
  if (phase !== 'intervention') {
    plan.mode = 'none'; // 기초선 · 유지 확인: 도움 없이
    return plan;
  }
  plan.mode = P.strategy;
  const hist = done(st.id, sceneId).filter((s) => s.phase === 'intervention' && s.strategy === P.strategy);
  for (const step of steps) {
    let lvl = 3, di = 0, streak = 0;
    for (const s of hist) {
      const k = s.steps.find((x) => x.stepId === step.id);
      if (!k?.result) continue;
      const r = levelOf(k.result);
      if (P.strategy === 'M2L') {
        const start = Number.isInteger(k.startPrompt) ? k.startPrompt : lvl;
        if (r <= start) {
          if (++streak >= P.criterion) { lvl = Math.max(0, start - 1); streak = 0; } else lvl = start;
        } else { lvl = Math.min(3, start + 1); streak = 0; }
      } else if (P.strategy === 'TD') {
        const ok = r !== 4 && !(k.misses > 0);
        if (ok) {
          if (++streak >= P.criterion) { di = Math.min(P.tdDelays.length - 1, di + 1); streak = 0; }
        } else streak = 0;
      }
    }
    if (P.strategy === 'M2L') plan.steps[step.id] = { start: lvl, delaySec: P.waitSec, streak };
    else if (P.strategy === 'TD') plan.steps[step.id] = { start: 0, delaySec: P.tdDelays[di], streak };
    else plan.steps[step.id] = { start: 0, delaySec: P.waitSec };
  }
  return plan;
}

// ── 기초선 결과로 "현행 수준" 문장 초안 (기록에 있는 사실만) ──
export function presentLevel(st, sceneId) {
  const sc = getScene(sceneId);
  const base = done(st.id, sceneId).filter((s) => s.phase === 'baseline');
  if (!base.length || !sc) return null;
  const ids = sc.steps.map((x) => x.id);
  const counts = base.map((s) => s.steps.filter((k) => ids.includes(k.stepId) && k.result === '독립').length);
  const avg = Math.round((counts.reduce((a, b) => a + b, 0) / counts.length) * 10) / 10;
  const can = sc.steps.filter((step) => base.every((s) => s.steps.find((k) => k.stepId === step.id)?.result === '독립')).map((x) => `'${x.name}'`);
  const cannot = sc.steps.filter((step) => base.every((s) => s.steps.find((k) => k.stepId === step.id)?.result !== '독립')).map((x) => `'${x.name}'`);
  const d = (iso) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`;
  let t = `${sc.name} 가상 장면에서 도움 없이 수행한 결과(기초선 ${base.length}회, ${d(base[0].startedAt)}~${d(base[base.length - 1].startedAt)}), ${sc.steps.length}단계 중 평균 ${avg}단계를 독립적으로 수행함(회차별 ${counts.join(', ')}단계).`;
  if (can.length) t += ` ${can.join(', ')}은(는) 매 회차 독립적으로 수행함.`;
  if (cannot.length) t += ` ${cannot.join(', ')}은(는) 도움 없이 수행하지 못함.`;
  return t;
}

// ── IEP 목표 ───────────────────────────────────────
// allow: 성공으로 셀 도움 정도 (0 = 독립만, 1 = 말 촉진까지, 2 = 그림 촉진까지)
export const GOAL_COND = { 0: '촉진 없이', 1: '그림 촉진과 시범 촉진 없이', 2: '시범 촉진 없이' };
export const GOAL_ACT = { store: '물건을 사는', burger: '음식을 주문하는', pharmacy: '약을 사는', crosswalk: '횡단보도를 안전하게 건너는' };
export function cleanGoal(g = {}) {
  const sc = getScene(g.sceneId);
  if (!sc) return null;
  const total = sc.steps.length;
  const need = int(g.need, 1, total, Math.max(1, total - 1));
  return {
    id: typeof g.id === 'string' && g.id ? g.id.slice(0, 20) : 'g' + Date.now().toString(36),
    sceneId: sc.id,
    allow: int(g.allow, 0, 2, 0),
    need,
    total,
    times: int(g.times, 1, 5, 3),
    createdAt: g.createdAt || new Date().toISOString(),
  };
}
export function goalSentence(g) {
  const sc = getScene(g.sceneId);
  const indep = g.allow === 0 ? '독립적으로 ' : '';
  return `${sc.name} 가상 장면에서, ${GOAL_COND[g.allow]} ${GOAL_ACT[g.sceneId] || ''} ${g.total}단계 중 ${g.need}단계 이상을 ${indep}수행한다. ${g.times}회 연속 달성.`.replace(/\s+/g, ' ');
}
// 기록으로 자동 계산: 회차마다 기준을 채웠는지, 몇 회 연속인지, 언제 처음 달성했는지
export function evalGoal(st, g) {
  const sc = getScene(g.sceneId);
  const ids = sc.steps.map((x) => x.id);
  const list = done(st.id, g.sceneId);
  let run = 0, achievedAt = null, best = 0;
  const marks = list.map((s) => {
    const ok = s.steps.filter((k) => ids.includes(k.stepId) && k.result && levelOf(k.result) <= g.allow).length;
    const met = ok >= g.need;
    run = met ? run + 1 : 0;
    best = Math.max(best, run);
    if (!achievedAt && run >= g.times) achievedAt = s.startedAt;
    return { sessionId: s.id, at: s.startedAt, ok, met };
  });
  return { sentence: goalSentence(g), achieved: Boolean(achievedAt), achievedAt, run, best, left: Math.max(0, g.times - run), marks };
}

// ── 유지 확인할 때가 됐어요 ─────────────────────────
export function maintenanceDue(st, today = new Date()) {
  const P = promptingOf(st);
  const out = [];
  for (const g of st.goals || []) {
    const e = evalGoal(st, g);
    if (!e.achieved) continue;
    const phase = phaseOf(st, g.sceneId);
    if (phase === 'maintenance') continue;
    const maint = done(st.id, g.sceneId).filter((s) => s.phase === 'maintenance' && s.startedAt > e.achievedAt);
    if (maint.length) continue;
    const dueAt = new Date(new Date(e.achievedAt).getTime() + P.maintWeeks * 7 * 86400000);
    if (today >= dueAt) out.push({ sceneId: g.sceneId, goalId: g.id, achievedAt: e.achievedAt, dueAt: dueAt.toISOString(), weeks: P.maintWeeks });
  }
  return out;
}

// ── 일반화 (실제 가게에서 해 본 결과, 교사가 입력) ─────
export function cleanGeneral(x = {}) {
  const sc = getScene(x.sceneId);
  if (!sc) return null;
  const steps = {};
  for (const step of sc.steps) if (RESULTS.includes(x.steps?.[step.id])) steps[step.id] = x.steps[step.id];
  if (!Object.keys(steps).length) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') ? x.date : new Date().toISOString().slice(0, 10);
  return { id: 'gen' + Date.now().toString(36), sceneId: sc.id, date, place: String(x.place || '').trim().slice(0, 40), memo: String(x.memo || '').trim().slice(0, 200), steps, at: new Date().toISOString() };
}

// ── 수업 진행 점검표 ────────────────────────────────
export const CHECKLIST = [
  { id: 'preview', text: '미리 보기를 보여 줬나요?' },
  { id: 'fidelity', text: '정한 촉진 방식대로 도왔나요?' },
  { id: 'praise', text: '성공했을 때 바로 칭찬했나요?' },
  { id: 'sensory', text: '감각 설정을 확인했나요?' },
  { id: 'mission', text: '실제 미션을 안내했나요?' },
];
export const CHECK_ANSWERS = ['예', '아니요', '해당 없음'];
export function cleanChecklist(x = {}) {
  const out = {};
  for (const c of CHECKLIST) if (CHECK_ANSWERS.includes(x[c.id])) out[c.id] = x[c.id];
  return out;
}
