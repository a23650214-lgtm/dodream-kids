// 시연용 예시 데이터 만들기 (가상의 학생 5명과 최근 4주 연습 기록)
// 실행: node scripts/make-demo-seed.mjs  → data/demo-seed.json
// 모든 이름과 기록은 시연을 위해 지어낸 것이에요. (교사 화면에 "시연용 예시"로 표시돼요)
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
    iepGoal: '생활 장면에서 필요한 말을 80% 이상 혼자 해내기', iepTarget: 80,
    settings: { sensory: sens(2, 3), practice: { level: 3, events: true } } },
  { id: 's2', name: '이바다', avatar: '🐰', demo: true, gradeStage: '중1', commMode: '둘 다', favorites: ['젤리', '사이다'],
    iepGoal: '가게 직원에게 원하는 물건을 말로 요청하기 (60% 이상 혼자)', iepTarget: 60,
    settings: { sensory: sens(1, 2, { brightness: '어둡게', simplify: true, caption: '크게', earVolume: 0.5 }), practice: { level: 2, events: true } } },
  { id: 's3', name: '박구름', avatar: '🦊', demo: true, gradeStage: '중3', commMode: '말하기', favorites: ['콜라', '불고기버거'],
    iepGoal: '알맞은 목소리 크기로 짧은 문장 말하기 (80% 이상 혼자)', iepTarget: 80,
    settings: { sensory: sens(2, 3, { reduceMotion: true, earVolume: 0.8 }), practice: { level: 4, events: true } } },
  { id: 's4', name: '최별', avatar: '🐢', demo: true, gradeStage: '중1', commMode: '그림 카드', favorites: ['바나나우유'],
    iepGoal: '도움을 받아 인사와 요청 말하기 (50% 이상 혼자)', iepTarget: 50,
    settings: { sensory: sens(0, 2, { caption: '아주 크게', simplify: true, earVolume: 0.6 }), practice: { level: 1, events: false } } },
  { id: 's5', name: '정솔', avatar: '🐬', demo: true, gradeStage: '중2', commMode: '말하기', favorites: ['초코우유', '감자튀김'],
    iepGoal: '여러 장소에서 같은 요청 말하기 (70% 이상 혼자)', iepTarget: 70,
    settings: { sensory: sens(1, 3), practice: { level: 3, events: true } } },
];

// 최근 4주 (11/16 월 ~ 12/14 월): 월·수·금
const DATES = [];
for (let d = new Date('2026-11-16T12:00:00+09:00'); d <= new Date('2026-12-14T13:00:00+09:00'); d = new Date(d.getTime() + 86400000)) {
  if ([1, 3, 5].includes(d.getUTCDay())) DATES.push(d.toISOString().slice(0, 10));
}

// 학생별 성장 모양: 시작/끝 혼자 비율, 반응 시간, 목소리, 인식 신뢰도, 연습 단계·소리 단계 변화, 장면별 쉬움
const PROFILE = {
  s1: { from: 0.45, to: 0.92, lat: [7.2, 3.0], db: [-40, -29], conf: [0.64, 0.86], levels: [2, 2, 3], sound: [1, 1, 2], breakP: 0.15, reaskP: 0.35, scenes: ['store', 'burger', 'store', 'pharmacy', 'burger'], ease: { store: 0.05, burger: 0, pharmacy: -0.1, crosswalk: -0.05 } },
  s2: { from: 0.2, to: 0.62, lat: [9.8, 6.0], db: [-47, -40], conf: [0.55, 0.68], levels: [1, 2, 2], sound: [0, 1, 1], breakP: 0.5, reaskP: 0.2, scenes: ['store', 'store', 'pharmacy', 'store', 'burger'], ease: { store: 0.08, burger: -0.1, pharmacy: -0.05, crosswalk: -0.1 } },
  s3: { from: 0.4, to: 0.78, lat: [6.4, 4.4], db: [-18, -13], conf: [0.52, 0.66], levels: [3, 3, 4], sound: [2, 2, 2], breakP: 0.1, reaskP: 0.15, scenes: ['store', 'crosswalk', 'burger', 'pharmacy', 'store'], ease: { store: 0.05, burger: 0, pharmacy: -0.05, crosswalk: -0.1 } },
  s4: { from: 0.1, to: 0.45, lat: [11.5, 8.5], db: [-50, -45], conf: [0.45, 0.58], levels: [1, 1, 1], sound: [0, 0, 0], breakP: 0.6, reaskP: 0.1, scenes: ['store', 'store', 'burger', 'store'], ease: { store: 0.08, burger: -0.08, pharmacy: -0.1, crosswalk: -0.1 }, teacherP: 0.7 },
  s5: { from: 0.4, to: 0.82, lat: [6.0, 3.6], db: [-35, -27], conf: [0.66, 0.8], levels: [2, 3, 3], sound: [1, 1, 1], breakP: 0.1, reaskP: 0.3, scenes: ['store', 'burger', 'pharmacy', 'store', 'pharmacy'], ease: { store: 0.12, burger: 0.02, pharmacy: -0.18, crosswalk: -0.1 } },
};
// 학생마다 연습한 날 (모든 날에 하지는 않아요)
const SKIP = { s1: [4], s2: [2, 8], s3: [5, 10], s4: [1, 6, 9], s5: [3] };

const OFF = ['어…', '음', '네?', '몰라요', '저거'];
const okSayings = (step) => {
  const base = (step.hint2 || '').replace(/\.$/, '');
  const kws = (step.keywords || []).slice(0, 3).map((k) => `${k}요`);
  return [base, base, ...kws].filter(Boolean);
};
const volLabel = (db) => (db < -42 ? '너무 작음' : db > -14 ? '너무 큼' : '적당함');
const ITEMS = { store: ['우유', '딸기우유', '과자', '우유'], burger: ['햄버거 세트'], pharmacy: ['약 봉투'], crosswalk: [null] };
const STAFF = { store: ['다정한 직원', '바쁜 직원'], burger: ['주문 받는 직원'], pharmacy: ['약사'], crosswalk: ['경찰관', '가게 직원'] };

function makeSession(student, sceneId, date, round, p, P) {
  const scene = SCENES.find((s) => s.id === sceneId);
  const lvIdx = Math.min(2, Math.floor(p * 3));
  const level = P.levels[lvIdx];
  const soundLevel = P.sound[lvIdx];
  const events = level >= 3 ? sceneEvents(sceneId) : [];
  const ev = events.length ? pick(events) : null;
  const steps0 = stepsFor(scene, { level, eventId: ev?.id, keepAll: true });
  const rate = clamp(P.from + (P.to - P.from) * p + (P.ease[sceneId] || 0) + (rnd() - 0.5) * 0.18, 0.05, 1);
  const latency = P.lat[0] + (P.lat[1] - P.lat[0]) * p;
  const db = P.db[0] + (P.db[1] - P.db[0]) * p;
  const conf = P.conf[0] + (P.conf[1] - P.conf[0]) * p;

  let t = new Date(`${date}T${String(9 + Math.floor(rnd() * 4)).padStart(2, '0')}:${String(5 + Math.floor(rnd() * 45)).padStart(2, '0')}:00+09:00`).getTime();
  const at = (sec) => new Date((t += sec * 1000)).toISOString();
  const startedAt = new Date(t).toISOString();
  const turns = [];
  const steps = [];
  const teacherActions = [];
  let reasked = false;

  steps0.forEach((step, i) => {
    let level01 = rnd() < rate ? 0 : rnd() < 0.55 ? 1 : 2;
    // 깜짝 상황은 조금 더 어려워요
    if (ev && step.id === eventStepId(ev) && level01 === 0 && rnd() < 0.3) level01 = 1;
    const stepStart = at(1);
    turns.push({ at: stepStart, stepId: step.id, speaker: 'guide', kind: 'task', text: step.task });
    if (step.type === 'speak') {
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
      // 다시 묻기 (좋은 행동): 3~4단계의 빠른 말이나 깜짝 상황에서 잘 나와요
      if (!reasked && rnd() < P.reaskP * (level >= 3 ? 1.3 : 0.6) && step.npcOpening) {
        reasked = true;
        studentTurn(pick(['다시 말해 주세요', '잘 모르겠어요', '천천히 말해 주세요']), '맞음', around(latency, 2), 0, '다시 말해 달라고 스스로 부탁함', { reask: true });
        turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: `네, 다시 말할게요. ${step.npcSimple || step.npcOpening}` });
      }
      if (level01 >= 1) {
        if (rnd() < 0.5) {
          studentTurn(pick(OFF), '맞지 않음', around(latency + 2, 3), 0, '지금 단계와 관련된 말이 들리지 않음');
          turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: step.npcRedirect || '천천히 다시 말해 줄래요?' });
        } else at(8);
        // 교사가 직접 힌트를 보낸 경우 (도움이 많이 필요한 학생)
        if (P.teacherP && rnd() < P.teacherP * 0.4) {
          const txt = step.hint2 ? `천천히 해도 돼요. "${step.hint2.replace(/\.$/, '')}" 하고 말해 볼까요?` : '천천히 해도 돼요.';
          const a = { at: at(2), kind: 'hint', label: '교사 힌트', text: txt, stepId: step.id };
          teacherActions.push(a);
          turns.push({ at: a.at, stepId: step.id, speaker: 'teacher', kind: 'hint', text: txt });
        } else turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'hint1', text: step.hint1 });
      }
      if (level01 === 2) {
        at(8);
        turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'hint2', text: `따라 말해 보세요. ${step.hint2}` });
        studentTurn((step.hint2 || '네').replace(/\.$/, ''), rnd() < 0.7 ? '맞음' : '부분적으로 맞음', around(latency + 1.5, 2), 2, '예시 문장을 따라 말함');
      } else {
        studentTurn(pick(okSayings(step)), '맞음', around(level01 ? latency + 1 : latency, 2), level01, '단계에 맞게 뜻을 전함');
      }
      turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: step.npcOnDone || '네, 좋아요.' });
    } else {
      if (level01 >= 1) turns.push({ at: at(12), stepId: step.id, speaker: 'guide', kind: 'hint1', text: step.hint1 });
      if (level01 === 2) turns.push({ at: at(12), stepId: step.id, speaker: 'guide', kind: 'hint2', text: step.hint2 });
      at(6);
      if (step.npcOnDone) turns.push({ at: at(1), stepId: step.id, speaker: 'npc', kind: 'npc', text: step.npcOnDone });
    }
    steps.push({ stepId: step.id, name: step.name, result: ['혼자', '힌트', '도움'][level01], hintMax: level01, startedAt: stepStart, endedAt: at(1) });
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
    lessonId: `${date}T09:00:00.000Z`,
    conditions: { staff: sceneId === 'store' ? (level >= 3 && rnd() < 0.5 ? staffList[1] : staffList[0]) : pick(staffList), item: pick(items) },
    teacherActions,
    event: ev ? { id: ev.id, name: ev.name, goodAction: ev.goodAction || '', stepId: eventStepId(ev) } : null,
    steps, turns,
  };
}

const sessions = [];
for (const st of students) {
  const P = PROFILE[st.id];
  const rounds = {};
  DATES.forEach((d, k) => {
    if (SKIP[st.id].includes(k)) return;
    const sceneId = P.scenes[k % P.scenes.length];
    rounds[sceneId] = (rounds[sceneId] || 0) + 1;
    sessions.push(makeSession(st, sceneId, d, rounds[sceneId], k / (DATES.length - 1), P));
  });
}
sessions.sort((a, b) => a.startedAt.localeCompare(b.startedAt));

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
fs.writeFileSync(out, JSON.stringify({ demo: true, note: '시연용 예시: 가상의 학생과 기록이에요.', classInfo: { name: '2학년 희망반 (시연용 예시)' }, lesson, sceneAdmin: {}, town, students, sessions }, null, 2));
console.log(`시연용 예시 데이터를 만들었어요: 학생 ${students.length}명, 연습 ${sessions.length}회 (${DATES[0]} ~ ${DATES[DATES.length - 1]})`);
