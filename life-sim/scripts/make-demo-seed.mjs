// 시연용 예시 데이터 만들기 (가상의 학생 5명과 최근 4주 연습 기록)
// 실행: node scripts/make-demo-seed.mjs  → data/demo-seed.json
// 모든 이름과 기록은 시연을 위해 지어낸 것이에요. (교사 화면에 "시연용 예시"로 표시돼요)
// 단계 결과는 받은 가장 큰 도움으로 남겨요: 독립 / 말 촉진 / 그림 촉진 / 시범 촉진 (기초선·유지 확인에서 못 하면 미수행)
// 김하늘 · 편의점은 기초선 → 중재(최소-최대 촉진) → 목표 달성 → 유지 확인 → 실제 가게(일반화) 기록이 모두 있어요.
import fs from 'node:fs';
import { SCENES } from '../server/scenes.js';
import { estimateClarity } from '../server/ai.js';
import { stepsFor, sceneEvents, eventStepId } from '../server/events.js';

let seed = 20261215;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const around = (v, spread) => Math.round((v + (rnd() - 0.5) * spread) * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const sens = (soundLevel, goalSound, more = {}) => ({ soundLevel, goalSound, brightness: '기본', reduceMotion: false, simplify: false, caption: '보통', earVolume: 0.7, ...more });

// 학생 (가상): 프로필 + 지금 설정
const students = [
  { id: 's1', name: '김하늘', avatar: '🐻', demo: true, gradeStage: '중2', commMode: '말하기', favorites: ['딸기우유', '치즈버거'],
    iepGoal: '생활 장면에서 필요한 말을 80% 이상 독립적으로 하기', iepTarget: 80,
    settings: { sensory: sens(2, 3), practice: { level: 3, events: true } } },
  { id: 's2', name: '이바다', avatar: '🐰', demo: true, gradeStage: '중1', commMode: '둘 다', favorites: ['젤리', '사이다'],
    iepGoal: '가게 직원에게 원하는 물건을 말로 요청하기 (60% 이상 독립)', iepTarget: 60,
    settings: { sensory: sens(1, 2, { brightness: '어둡게', simplify: true, caption: '크게', earVolume: 0.5 }), practice: { level: 2, events: true } } },
  { id: 's3', name: '박구름', avatar: '🦊', demo: true, gradeStage: '중3', commMode: '말하기', favorites: ['콜라', '불고기버거'],
    iepGoal: '알맞은 목소리 크기로 짧은 문장 말하기 (80% 이상 독립)', iepTarget: 80,
    settings: { sensory: sens(2, 3, { reduceMotion: true, earVolume: 0.8 }), practice: { level: 4, events: true } } },
  { id: 's4', name: '최별', avatar: '🐢', demo: true, gradeStage: '중1', commMode: '그림 카드', favorites: ['바나나우유'],
    iepGoal: '도움을 받아 인사와 요청 말하기 (50% 이상 독립)', iepTarget: 50,
    settings: { sensory: sens(0, 2, { caption: '아주 크게', simplify: true, earVolume: 0.6 }), practice: { level: 1, events: false } } },
  { id: 's5', name: '정솔', avatar: '🐬', demo: true, gradeStage: '중2', commMode: '말하기', favorites: ['초코우유', '감자튀김'],
    iepGoal: '여러 장소에서 같은 요청 말하기 (70% 이상 독립)', iepTarget: 70,
    settings: { sensory: sens(1, 3), practice: { level: 3, events: true } } },
];

// 최근 4주 (11/16 월 ~ 12/14 월): 월·수·금
const DATES = [];
for (let d = new Date('2026-11-16T12:00:00+09:00'); d <= new Date('2026-12-14T13:00:00+09:00'); d = new Date(d.getTime() + 86400000)) {
  if ([1, 3, 5].includes(d.getUTCDay())) DATES.push(d.toISOString().slice(0, 10));
}

// 학생별 성장 모양: 시작/끝 혼자 비율, 반응 시간, 목소리, 인식 신뢰도, 연습 단계·소리 단계 변화, 장면별 쉬움
const PROFILE = {
  s1: { strategy: 'L2M', waitSec: 8, from: 0.45, to: 0.92, lat: [7.2, 3.0], db: [-40, -29], conf: [0.64, 0.86], levels: [2, 2, 3], sound: [1, 1, 2], breakP: 0.15, reaskP: 0.35, scenes: ['store', 'burger', 'store', 'pharmacy', 'burger'], ease: { store: 0.05, burger: 0, pharmacy: -0.1, crosswalk: -0.05 } },
  s2: { strategy: 'TD', tdDelays: [0, 3, 5], from: 0.2, to: 0.62, lat: [9.8, 6.0], db: [-47, -40], conf: [0.55, 0.68], levels: [1, 2, 2], sound: [0, 1, 1], breakP: 0.5, reaskP: 0.2, scenes: ['store', 'store', 'pharmacy', 'store', 'burger'], ease: { store: 0.08, burger: -0.1, pharmacy: -0.05, crosswalk: -0.1 } },
  s3: { strategy: 'L2M', waitSec: 6, from: 0.4, to: 0.78, lat: [6.4, 4.4], db: [-18, -13], conf: [0.52, 0.66], levels: [3, 3, 4], sound: [2, 2, 2], breakP: 0.1, reaskP: 0.15, scenes: ['store', 'crosswalk', 'burger', 'pharmacy', 'store'], ease: { store: 0.05, burger: 0, pharmacy: -0.05, crosswalk: -0.1 } },
  s4: { strategy: 'M2L', waitSec: 10, from: 0.1, to: 0.45, lat: [11.5, 8.5], db: [-50, -45], conf: [0.45, 0.58], levels: [1, 1, 1], sound: [0, 0, 0], breakP: 0.6, reaskP: 0.1, scenes: ['store', 'store', 'burger', 'store'], ease: { store: 0.08, burger: -0.08, pharmacy: -0.1, crosswalk: -0.1 }, teacherP: 0.7 },
  s5: { strategy: 'L2M', waitSec: 8, from: 0.4, to: 0.82, lat: [6.0, 3.6], db: [-35, -27], conf: [0.66, 0.8], levels: [2, 3, 3], sound: [1, 1, 1], breakP: 0.1, reaskP: 0.3, scenes: ['store', 'burger', 'pharmacy', 'store', 'pharmacy'], ease: { store: 0.12, burger: 0.02, pharmacy: -0.18, crosswalk: -0.1 } },
};
// 학생마다 연습한 날 (모든 날에 하지는 않아요)
const SKIP = { s1: [4], s2: [2, 8], s3: [5, 10], s4: [1, 6, 9], s5: [4] };

const OFF = ['어…', '음', '네?', '몰라요', '저거'];
const okSayings = (step) => {
  const base = (step.hint2 || '').replace(/\.$/, '');
  const kws = (step.keywords || []).slice(0, 3).map((k) => `${k}요`);
  return [base, base, ...kws].filter(Boolean);
};
const volLabel = (db) => (db < -42 ? '너무 작음' : db > -14 ? '너무 큼' : '적당함');
const ITEMS = { store: ['우유', '라면', '물', '우유'], burger: ['햄버거 세트'], pharmacy: ['약 봉투'], crosswalk: [null] };
const STAFF = { store: ['다정한 직원', '바쁜 직원'], burger: ['주문 받는 직원'], pharmacy: ['약사'], crosswalk: ['경찰관', '가게 직원'] };

const PROMPTS = ['독립', '말 촉진', '그림 촉진', '시범 촉진', '미수행'];
const CRITERION = 2;
// 최대-최소 · 시간 지연은 단계마다 지금 어디까지 줄였는지 기억해요 (서버의 계획 계산과 같은 규칙)
const fade = {}; // `${studentId}:${sceneId}:${stepId}` → { lvl, di, streak }

// opt: { phase, strategy, level, results: [단계별 결과 번호], noEvent, previewed }
function makeSession(student, sceneId, date, round, p, P, opt = {}) {
  const scene = SCENES.find((s) => s.id === sceneId);
  const lvIdx = Math.min(2, Math.floor(p * 3));
  const level = opt.level ?? P.levels[lvIdx];
  const soundLevel = P.sound[lvIdx];
  const phase = opt.phase || 'intervention';
  const mode = phase === 'intervention' ? opt.strategy || P.strategy || 'L2M' : 'none';
  const events = level >= 3 && !opt.noEvent ? sceneEvents(sceneId) : [];
  const ev = events.length ? pick(events) : null;
  const steps0 = stepsFor(scene, { level, eventId: ev?.id, keepAll: true });
  const rate = clamp(P.from + (P.to - P.from) * p + (P.ease[sceneId] || 0) + (rnd() - 0.5) * 0.18, 0.05, 1);
  const latency = P.lat[0] + (P.lat[1] - P.lat[0]) * p;
  const db = P.db[0] + (P.db[1] - P.db[0]) * p;
  const conf = P.conf[0] + (P.conf[1] - P.conf[0]) * p;
  const delays = P.tdDelays || [0, 3, 5];

  let t = new Date(`${date}T${String(9 + Math.floor(rnd() * 4)).padStart(2, '0')}:${String(5 + Math.floor(rnd() * 45)).padStart(2, '0')}:00+09:00`).getTime();
  const at = (sec) => new Date((t += sec * 1000)).toISOString();
  const startedAt = new Date(t).toISOString();
  const turns = [];
  const steps = [];
  const teacherActions = [];
  let reasked = false;

  steps0.forEach((step, i) => {
    const key = `${student.id}:${sceneId}:${step.id}`;
    const F = (fade[key] ||= { lvl: 3, di: 0, streak: 0 });
    const isEvent = ev && step.id === eventStepId(ev);
    // 이번 단계의 시작 도움과 결과 (0 독립 · 1 말 · 2 그림 · 3 시범 · 4 미수행)
    let start = 0, delaySec = P.waitSec || 8, r, misses = 0;
    const fixed = opt.results?.[i];
    if (mode === 'none') {
      r = fixed ?? (rnd() < rate ? 0 : 4);
      if (r === 4) misses = rnd() < 0.5 ? 1 : 0;
    } else if (mode === 'M2L') {
      start = F.lvl;
      const ok = rnd() < 0.72 + p * 0.25;
      r = fixed ?? (ok ? start : Math.min(3, start + 1));
      if (r > start) misses = 1;
    } else if (mode === 'TD') {
      delaySec = delays[F.di];
      r = fixed ?? (delaySec === 0 ? 3 : rnd() < rate ? 0 : 3);
      if (r === 3 && delaySec > 0 && rnd() < 0.3) misses = 1;
    } else {
      r = fixed ?? (rnd() < rate ? 0 : pick([1, 1, 1, 2, 2, 3]));
      if (isEvent && r === 0 && rnd() < 0.3) r = 1; // 돌발 상황은 조금 더 어려워요
      if (r >= 1 && rnd() < 0.5) misses = 1;
    }
    // 기록 다음에 쓸 '줄이기' 상태 갱신
    if (mode === 'M2L') {
      if (r <= start) {
        if (++F.streak >= CRITERION) { F.lvl = Math.max(0, start - 1); F.streak = 0; } else F.lvl = start;
      } else { F.lvl = Math.min(3, start + 1); F.streak = 0; }
    } else if (mode === 'TD') {
      if (r !== 4 && !misses) {
        if (++F.streak >= CRITERION) { F.di = Math.min(delays.length - 1, F.di + 1); F.streak = 0; }
      } else F.streak = 0;
    }
    // 실제로 준 도움 순서
    const given = [];
    if (mode === 'L2M') for (let k = 1; k <= Math.min(3, r); k++) given.push(k);
    else if (mode === 'M2L') { if (start > 0) given.push(start); if (r > start) given.push(r); }
    else if (mode === 'TD' && r === 3) given.push(3);

    const stepStart = at(1);
    turns.push({ at: stepStart, stepId: step.id, speaker: 'guide', kind: 'task', text: step.task });
    const speak = step.type === 'speak';
    const promptTurn = (k) => {
      if (k === 1) turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'hint1', text: step.hint1 });
      else if (k === 2) turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'hint2', text: speak ? '그림 카드를 보고 말해 보세요.' : '반짝이는 곳을 보세요.' });
      else turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'model', text: speak ? `따라 말해 보세요. ${step.hint2}` : '이렇게 해요. 같이 가 봐요.' });
    };
    if (speak) {
      if (step.npcOpening) turns.push({ at: at(3), stepId: step.id, speaker: 'npc', kind: 'npc', text: step.npcOpening });
      const studentTurn = (text, fit, lat, hintLevel, reason, extra = {}) => {
        const vdb = Math.round(around(db, 6));
        const c = clamp(around(conf, 0.12), 0.3, 0.97);
        const intel = c > 0.7 ? '잘 알아들을 수 있음' : '대체로 알아들을 수 있음';
        const cl = estimateClarity(c, intel);
        turns.push({
          at: at(Math.max(1, lat) + 1), stepId: step.id, speaker: 'student', text,
          analysis: {
            fit, fitReason: reason, stepDone: fit !== '맞지 않음' && !extra.reask, reask: Boolean(extra.reask), latencySec: Math.max(0.6, Math.round(lat * 10) / 10), hintLevel,
            volumeDb: vdb, volumeLabel: volLabel(vdb), confidence: Math.round(c * 100) / 100, intelligibility: intel, clarity: cl.score, clarityLabel: cl.label, source: 'demo',
          },
        });
      };
      // 다시 묻기 (좋은 행동): 3~4단계의 빠른 말이나 돌발 상황에서 잘 나와요
      if (!reasked && rnd() < P.reaskP * (level >= 3 ? 1.3 : 0.6) && step.npcOpening) {
        reasked = true;
        studentTurn(pick(['다시 말해 주세요', '잘 모르겠어요', '천천히 말해 주세요']), '맞음', around(latency, 2), 0, '다시 말해 달라고 스스로 부탁함', { reask: true });
        turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: `네, 다시 말할게요. ${step.npcSimple || step.npcOpening}` });
      }
      if (misses) {
        studentTurn(pick(OFF), '맞지 않음', around(latency + 2, 3), 0, '지금 단계와 관련된 말이 들리지 않음');
        turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: step.npcRedirect || '천천히 다시 말해 줄래요?' });
      }
      if (r === 4) {
        at(20);
        turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'notDone', text: '괜찮아요. 다음으로 가요.' });
      } else {
        given.forEach((k, j) => {
          // 교사가 직접 말로 도운 경우 (도움이 많이 필요한 학생)
          if (k === 1 && P.teacherP && rnd() < P.teacherP * 0.4) {
            const txt = `천천히 해도 돼요. ${step.hint1}`;
            const a = { at: at(2), kind: 'hint', label: '교사 힌트', text: txt, stepId: step.id };
            teacherActions.push(a);
            turns.push({ at: a.at, stepId: step.id, speaker: 'teacher', kind: 'hint', text: txt });
          } else {
            if (mode === 'L2M' || j > 0) at(P.waitSec || 8);
            promptTurn(k);
          }
        });
        if (r === 3) studentTurn((step.hint2 || '네').replace(/\.$/, ''), rnd() < 0.7 ? '맞음' : '부분적으로 맞음', around(latency + 1.5, 2), 3, '예시 문장을 따라 말함');
        else studentTurn(pick(okSayings(step)), '맞음', around(r ? latency + 1 : latency, 2), r, '단계에 맞게 뜻을 전함');
        turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: step.npcOnDone || '네, 좋아요.' });
      }
    } else {
      if (r === 4) {
        at(30);
        turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'notDone', text: '괜찮아요. 다음으로 가요.' });
      } else {
        given.forEach((k) => {
          at(mode === 'L2M' ? 10 : 1);
          promptTurn(k);
        });
        at(6);
        if (step.npcOnDone) turns.push({ at: at(1), stepId: step.id, speaker: 'npc', kind: 'npc', text: step.npcOnDone });
      }
    }
    steps.push({ stepId: step.id, name: step.name, result: PROMPTS[r], hintMax: r, startPrompt: mode === 'none' ? null : start, delaySec: mode === 'none' ? null : delaySec, misses, prompts: given.map((k) => PROMPTS[k]), startedAt: stepStart, endedAt: at(1) });
  });

  // 쉬기 · 스스로 소리 줄이기
  const breaks = [];
  if (rnd() < P.breakP) {
    const st = steps[Math.min(steps.length - 1, 1 + Math.floor(rnd() * 3))];
    breaks.push({ at: st.startedAt, sec: 20 + Math.floor(rnd() * 50), stepId: st.stepId });
    if (P.teacherP && rnd() < 0.5) teacherActions.push({ at: st.startedAt, kind: 'break', label: '쉬기 권하기', text: '', stepId: st.stepId });
  }
  const volumeDowns = soundLevel > 0 && rnd() < 0.12 ? [{ at: steps[2].startedAt, from: soundLevel, to: soundLevel - 1, stepId: steps[2].stepId }] : [];
  const items = ITEMS[sceneId];
  const staffList = STAFF[sceneId];
  return {
    id: `demo-${student.id}-${sceneId}-${round}`,
    studentId: student.id, sceneId, round, demo: true,
    startedAt, endedAt: at(2), completed: true, aiMode: 'demo',
    sensory: { ...student.settings.sensory, soundLevel, soundLevelEnd: volumeDowns.length ? soundLevel - 1 : null },
    breaks, volumeDowns, level,
    phase, strategy: mode === 'none' ? null : mode, previewed: opt.previewed ?? (phase === 'intervention' && rnd() < 0.55),
    lessonId: `${date}T09:00:00.000Z`,
    conditions: { staff: sceneId === 'store' ? ((student.id === 's1' && p > 0.55) || (level >= 3 && rnd() < 0.5) ? staffList[1] : staffList[0]) : pick(staffList), item: pick(items) },
    teacherActions,
    event: ev ? { id: ev.id, name: ev.name, goodAction: ev.goodAction || '', stepId: eventStepId(ev) } : null,
    steps, turns,
  };
}

// 김하늘 · 편의점: 단계별 결과를 정해 둔 시나리오 (편의점 5단계: 들어가기 · 우유 찾기 · 요청하기 · 돈 내기 · 인사)
// 기초선 3회 (11/9 · 11/11 · 11/13, 도움 없이) → 중재 최소-최대 촉진 → 11/27 목표 달성(3회 연속 4단계 이상 독립)
// → 2주 뒤 유지 확인 2회 (12/11 · 12/14, 도움 없이) · 12/4 실제 편의점 (일반화)
const S1_STORE = {
  '2026-11-09': { phase: 'baseline', results: [0, 0, 4, 4, 4] },
  '2026-11-11': { phase: 'baseline', results: [0, 4, 4, 0, 4] },
  '2026-11-13': { phase: 'baseline', results: [0, 0, 4, 0, 4] },
  '2026-11-16': { phase: 'intervention', results: [0, 0, 3, 1, 2], previewed: true },
  '2026-11-18': { phase: 'intervention', results: [0, 0, 2, 0, 1], previewed: true },
  '2026-11-23': { phase: 'intervention', results: [0, 0, 1, 0, 0], previewed: true },
  '2026-11-25': { phase: 'intervention', results: [0, 0, 0, 0, 1], previewed: false },
  '2026-11-27': { phase: 'intervention', results: [0, 0, 0, 0, 0], previewed: false },
  '2026-12-11': { phase: 'maintenance', results: [0, 0, 0, 0, 0], previewed: false },
  '2026-12-14': { phase: 'maintenance', results: [0, 0, 4, 0, 0], previewed: false },
};
const S1_OTHER = { '2026-11-20': 'burger', '2026-11-30': 'burger', '2026-12-02': 'pharmacy', '2026-12-04': 'burger', '2026-12-07': 'pharmacy', '2026-12-09': 'burger' };
// 정솔 · 편의점: 11/27에 목표를 이뤘고 아직 유지 확인을 안 해서 "유지 확인할 때가 됐어요" 알림이 떠요
const S5_STORE = { 0: [0, 0, 1, 0, 0], 3: [0, 0, 0, 0, 1], 5: [0, 0, 0, 0, 0] };
// 이바다 · 햄버거 가게: 기초선 중 (3회 중 2회 했어요)
const S2_BASELINE = 'burger';

const sessions = [];
const span = DATES.length - 1;
for (const st of students) {
  const P = PROFILE[st.id];
  const rounds = {};
  const add = (sceneId, d, p, opt) => {
    rounds[sceneId] = (rounds[sceneId] || 0) + 1;
    sessions.push(makeSession(st, sceneId, d, rounds[sceneId], p, P, opt));
  };
  if (st.id === 's1') {
    for (const d of ['2026-11-09', '2026-11-11', '2026-11-13', ...DATES]) {
      const k = Math.max(0, DATES.indexOf(d));
      if (S1_STORE[d]) add('store', d, k / span, { ...S1_STORE[d], level: 2, noEvent: true });
      if (S1_OTHER[d]) add(S1_OTHER[d], d, k / span, {});
    }
    continue;
  }
  DATES.forEach((d, k) => {
    if (SKIP[st.id].includes(k)) return;
    const sceneId = P.scenes[k % P.scenes.length];
    const opt = {};
    if (st.id === 's5' && sceneId === 'store' && S5_STORE[k]) Object.assign(opt, { results: S5_STORE[k], level: 2, noEvent: true });
    if (st.id === 's2' && sceneId === S2_BASELINE) opt.phase = 'baseline';
    add(sceneId, d, k / span, opt);
  });
}
sessions.sort((a, b) => a.startedAt.localeCompare(b.startedAt));

// 촉진 방식 · 연습 단계 · IEP 목표 · 실제 가게 기록
const storeScene = SCENES.find((x) => x.id === 'store');
const burgerScene = SCENES.find((x) => x.id === 'burger');
const COND = { 0: '촉진 없이', 1: '그림 촉진과 시범 촉진 없이', 2: '시범 촉진 없이' };
const ACT = { store: '물건을 사는', burger: '음식을 주문하는', pharmacy: '약을 사는', crosswalk: '횡단보도를 안전하게 건너는' };
const sentence = (sc, g) => `${sc.name} 가상 장면에서, ${COND[g.allow]} ${ACT[sc.id]} ${g.total}단계 중 ${g.need}단계 이상을 ${g.allow === 0 ? '독립적으로 ' : ''}수행한다. ${g.times}회 연속 달성.`;
const iso = (d, h = 9) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00+09:00`).toISOString();
const PR = (strategy, more = {}) => ({ strategy, waitSec: 8, tdDelays: [0, 3, 5], criterion: CRITERION, baselineCount: 3, maintWeeks: 2, ...more });
students[0].settings.prompting = PR('L2M');
students[1].settings.prompting = PR('TD');
students[2].settings.prompting = PR('L2M', { waitSec: 6 });
students[3].settings.prompting = PR('M2L', { waitSec: 10 });
students[4].settings.prompting = PR('L2M');
const phaseSet = (st, list) => {
  st.phases = {};
  st.phaseLog = [];
  for (const [sceneId, phase, d, by] of list) {
    st.phases[sceneId] = { phase, since: iso(d, 10), by };
    st.phaseLog.push({ sceneId, phase, at: iso(d, 10), by });
  }
};
phaseSet(students[0], [
  ['store', 'baseline', '2026-11-09', '교사'], ['store', 'intervention', '2026-11-16', '자동'], ['store', 'maintenance', '2026-12-11', '교사'],
  ['burger', 'intervention', '2026-11-20', '교사'], ['pharmacy', 'intervention', '2026-12-02', '교사'],
]);
phaseSet(students[1], [['store', 'intervention', '2026-11-16', '교사'], ['pharmacy', 'intervention', '2026-11-20', '교사'], ['burger', 'baseline', '2026-11-25', '교사']]);
phaseSet(students[4], [['store', 'intervention', '2026-11-16', '교사']]);
const g1 = { id: 'g-s1-store', sceneId: 'store', allow: 0, need: 4, total: storeScene.steps.length, times: 3, createdAt: iso('2026-11-13', 15) };
const g2 = { id: 'g-s1-burger', sceneId: 'burger', allow: 1, need: burgerScene.steps.length - 2, total: burgerScene.steps.length, times: 3, createdAt: iso('2026-11-30', 15) };
students[0].goals = [g1, g2];
students[0].iepGoal = sentence(storeScene, g1);
students[0].general = [{
  id: 'gen-s1-1', sceneId: 'store', date: '2026-12-04', place: '학교 앞 편의점', at: iso('2026-12-04', 14),
  memo: '계산대 앞에서 5초쯤 기다리다가 교사가 "뭐라고 말할까요?" 하자 "이거 주세요"라고 말함',
  steps: { enter: '독립', milk: '독립', ask: '말 촉진', pay: '독립', bye: '독립' },
}];
const g5 = { id: 'g-s5-store', sceneId: 'store', allow: 0, need: 4, total: storeScene.steps.length, times: 3, createdAt: iso('2026-11-13', 15) };
students[4].goals = [g5];
students[4].iepGoal = sentence(storeScene, g5);

// 미리 보기 기록: 미리 보기를 보고 시작한 회차
const previews = sessions.filter((x) => x.previewed).map((x) => ({ studentId: x.studentId, sceneId: x.sceneId, at: new Date(new Date(x.startedAt).getTime() - 70000).toISOString(), completed: true }));

// 수업 진행 점검표: 수업 날마다 (처음엔 미리 보기를 자주 빼먹다가 점점 좋아져요)
const lessonDays = ['2026-11-09', '2026-11-11', '2026-11-13', ...DATES];
const lessonLog = lessonDays.map((d, k) => {
  const early = k < 6;
  const yes = (pNo) => (rnd() < pNo ? '아니요' : '예');
  return {
    id: iso(d), date: d, startedAt: iso(d), endedAt: iso(d, 10),
    checklist: {
      preview: yes(early ? 0.5 : 0.12),
      fidelity: yes(early ? 0.25 : 0.05),
      praise: yes(0.08),
      sensory: yes(early ? 0.2 : 0.04),
      mission: k % 4 === 3 ? '해당 없음' : yes(early ? 0.3 : 0.1),
    },
  };
});

// 승인·넘김 기록 예시 (추천 알림)
students[0].recs = [{ key: 'level:s1:2', decision: '승인', at: '2026-12-02T06:00:00.000Z', text: '연습 단계 2 → 3 추천' }];

// 그림 비밀번호 (동물 3개 순서) · 교사가 바로 열어 준 장소
const PW = { s1: ['bear', 'rabbit', 'whale'], s2: ['cat', 'dog', 'penguin'], s3: ['fox', 'tiger', 'turtle'], s4: ['turtle', 'bear', 'cat'], s5: ['whale', 'penguin', 'fox'] };
for (const st of students) st.password = PW[st.id];
students[2].unlocked = ['crosswalk'];
const town = { picturePassword: true, rules: {} };

// 오늘(12/15) 수업 미션은 미리 정해 두었어요 (수업 시작은 교사가 눌러요)
const lesson = {
  active: false, startedAt: null, endedAt: null,
  missions: { s1: { sceneId: 'pharmacy', level: 3 }, s2: { sceneId: 'store', level: 2 }, s3: { sceneId: 'burger', level: 4 }, s4: { sceneId: 'store', level: 1 }, s5: { sceneId: 'pharmacy', level: 3 } },
};

const out = new URL('../data/demo-seed.json', import.meta.url);
fs.writeFileSync(out, JSON.stringify({ demo: true, note: '시연용 예시: 가상의 학생과 기록이에요.', classInfo: { name: '2학년 희망반 (시연용 예시)' }, lesson, sceneAdmin: {}, town, students, sessions, lessonLog, previews }, null, 2));
console.log(`시연용 예시 데이터를 만들었어요: 학생 ${students.length}명, 연습 ${sessions.length}회 (${lessonDays[0]} ~ ${DATES[DATES.length - 1]}), 수업 점검표 ${lessonLog.length}회, 미리 보기 ${previews.length}회`);
