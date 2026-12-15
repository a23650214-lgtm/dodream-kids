// 시연용 예시 데이터 만들기 (가상의 학생 3명과 지난 연습 기록)
// 실행: node scripts/make-demo-seed.mjs  → data/demo-seed.json
// 모든 이름과 기록은 시연을 위해 지어낸 것이에요.
import fs from 'node:fs';
import { SCENES } from '../server/scenes.js';
import { estimateClarity } from '../server/ai.js';

let seed = 20261214;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const around = (v, spread) => Math.round((v + (rnd() - 0.5) * spread) * 10) / 10;

const students = [
  { id: 's1', name: '김하늘', avatar: '🐻', demo: true, iepGoal: '장면 단계 중 80% 이상 혼자 해내기', iepTarget: 80,
    settings: { sensory: { soundLevel: 1, goalSound: 3, brightness: '기본', reduceMotion: false, simplify: false, caption: '보통', earVolume: 0.7 } } },
  { id: 's2', name: '이바다', avatar: '🐰', demo: true, iepGoal: '장면 단계 중 80% 이상 혼자 해내기', iepTarget: 80,
    settings: { sensory: { soundLevel: 1, goalSound: 2, brightness: '어둡게', reduceMotion: false, simplify: true, caption: '크게', earVolume: 0.5 } } },
  { id: 's3', name: '박구름', avatar: '🦊', demo: true, iepGoal: '장면 단계 중 60% 이상 혼자 해내기', iepTarget: 60,
    settings: { sensory: { soundLevel: 2, goalSound: 3, brightness: '기본', reduceMotion: true, simplify: false, caption: '보통', earVolume: 0.8 } } },
];

// 단계별로 학생이 할 법한 말 (맞는 말 / 엉뚱하거나 덜 된 말)
const SAY = {
  'store/ask': { ok: ['이거 주세요', '우유 주세요', '이거 계산해 주세요', '우유 살게요'], off: ['어…', '과자', '네?', '음'] },
  'store/bye': { ok: ['감사합니다', '안녕히 계세요', '고맙습니다'], off: ['네', '음…'] },
  'burger/order': { ok: ['치즈버거 하나 주세요', '불고기버거 주세요', '감자튀김이랑 콜라 주세요'], off: ['어…', '배고파요', '저거'] },
  'burger/where': { ok: ['매장에서 먹어요', '포장이요', '여기서 먹을게요'], off: ['네', '어…'] },
  'pharmacy/symptom': { ok: ['머리가 아파요', '배가 아파요', '목이 아파요'], off: ['약이요', '음…'] },
  'pharmacy/answer': { ok: ['아침부터 아팠어요', '어제부터요', '조금 아파요'], off: ['네', '몰라요'] },
  'pharmacy/bye': { ok: ['감사합니다', '안녕히 계세요'], off: ['네'] },
  'crosswalk/askHelp': { ok: ['길을 잃었어요 도와주세요', '도와주세요', '집에 가는 길을 모르겠어요'], off: ['어…', '저기요'] },
};

// 학생별 연습 계획: [장면, 날짜들, 회차별 혼자 비율 목표(대략), 반응 시간, 목소리 dB, 인식 신뢰도,
//                   배경 소리 단계, 쉬기(초) 목록, 스스로 소리 줄이기 횟수]
const PLAN = {
  s1: [
    ['store', ['2026-11-24', '2026-11-27', '2026-12-01', '2026-12-04', '2026-12-08'], [0.4, 0.6, 0.6, 0.8, 1.0], [7.5, 6.1, 5.0, 3.8, 3.1], [-40, -37, -33, -30, -28], [0.62, 0.7, 0.74, 0.82, 0.86],
      [0, 0, 1, 1, 1], [[45], [], [30], [], []], [0, 0, 1, 0, 0]],
    ['burger', ['2026-12-02', '2026-12-11'], [0.5, 1.0], [6.0, 4.6], [-32, -30], [0.75, 0.8], [1, 1], [[25], []], [0, 0]],
  ],
  s2: [
    ['store', ['2026-11-25', '2026-11-28', '2026-12-02', '2026-12-05'], [0.2, 0.4, 0.4, 0.6], [9.8, 8.4, 7.9, 6.2], [-47, -46, -43, -41], [0.55, 0.58, 0.63, 0.66],
      [0, 0, 0, 1], [[60, 40], [50], [], [35]], [0, 0, 0, 1]],
    ['pharmacy', ['2026-12-09'], [0.25], [8.8], [-45], [0.57], [1], [[40]], [1]],
  ],
  s3: [
    ['store', ['2026-11-26', '2026-12-03', '2026-12-10'], [0.2, 0.4, 0.6], [6.5, 5.2, 4.9], [-20, -16, -12], [0.5, 0.6, 0.64], [1, 2, 2], [[], [25], []], [0, 0, 0]],
    ['crosswalk', ['2026-12-04', '2026-12-11'], [0.25, 0.5], [5.5, 4.4], [-14, -12], [0.58, 0.63], [2, 2], [[], [20]], [0, 0]],
    ['pharmacy', ['2026-12-12'], [0.5], [5.0], [-13], [0.62], [2], [[]], [0]],
  ],
};

const volLabel = (db) => (db < -42 ? '너무 작음' : db > -14 ? '너무 큼' : '적당함');

function makeSession(studentId, sceneId, date, round, indepRate, latency, db, conf, soundLevel = 1, breakSecs = [], volDowns = 0) {
  const scene = SCENES.find((s) => s.id === sceneId);
  const n = scene.steps.length;
  // 혼자 해낸 단계 수를 정하고, 나머지는 힌트/도움으로
  const indepCount = Math.round(indepRate * n);
  const order = scene.steps.map((_, i) => i).sort(() => rnd() - 0.5);
  const indepSet = new Set(order.slice(0, indepCount));
  let t = new Date(`${date}T10:${String(10 + Math.floor(rnd() * 30)).padStart(2, '0')}:00+09:00`).getTime();
  const at = (sec) => new Date((t += sec * 1000)).toISOString();
  const turns = [];
  const steps = [];
  const startedAt = new Date(t).toISOString();

  scene.steps.forEach((step, i) => {
    const level = indepSet.has(i) ? 0 : rnd() < 0.55 ? 1 : 2;
    const stepStart = at(1);
    turns.push({ at: stepStart, stepId: step.id, speaker: 'guide', kind: 'task', text: step.task });
    if (step.type === 'speak') {
      const bank = SAY[`${sceneId}/${step.id}`] || { ok: ['네'], off: ['어…'] };
      if (step.npcOpening) turns.push({ at: at(3), stepId: step.id, speaker: 'npc', kind: 'npc', text: step.npcOpening });
      const studentTurn = (text, fit, lat, hintLevel, reason) => {
        const vdb = Math.round(around(db, 6));
        const c = Math.max(0.3, Math.min(0.97, around(conf, 0.12)));
        const intel = fit === '맞지 않음' && rnd() < 0.5 ? '대체로 알아들을 수 있음' : c > 0.7 ? '잘 알아들을 수 있음' : '대체로 알아들을 수 있음';
        const cl = estimateClarity(c, intel);
        turns.push({
          at: at(Math.max(1, lat) + 1),
          stepId: step.id,
          speaker: 'student',
          text,
          analysis: {
            fit, fitReason: reason, stepDone: fit !== '맞지 않음', latencySec: Math.max(0.6, Math.round(lat * 10) / 10), hintLevel,
            volumeDb: vdb, volumeLabel: volLabel(vdb), confidence: Math.round(c * 100) / 100, intelligibility: intel,
            clarity: cl.score, clarityLabel: cl.label, source: 'demo',
          },
        });
      };
      if (level >= 1) {
        if (rnd() < 0.5) {
          studentTurn(pick(bank.off), '맞지 않음', around(latency + 2, 3), 0, '지금 단계와 관련된 말이 들리지 않음');
          turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: step.npcRedirect || '천천히 다시 말해 줄래요?' });
        } else at(8);
        turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'hint1', text: step.hint1 });
      }
      if (level === 2) {
        at(8);
        turns.push({ at: at(1), stepId: step.id, speaker: 'guide', kind: 'hint2', text: `따라 말해 보세요. ${step.hint2}` });
        studentTurn(step.hint2.replace(/\.$/, ''), rnd() < 0.7 ? '맞음' : '부분적으로 맞음', around(latency + 1.5, 2), 2, '예시 문장을 따라 말함');
      } else {
        studentTurn(pick(bank.ok), '맞음', around(level ? latency + 1 : latency, 2), level, '단계에 맞게 뜻을 전함');
      }
      turns.push({ at: at(2), stepId: step.id, speaker: 'npc', text: step.npcOnDone || '네, 좋아요.' });
    } else {
      if (level >= 1) turns.push({ at: at(12), stepId: step.id, speaker: 'guide', kind: 'hint1', text: step.hint1 });
      if (level === 2) turns.push({ at: at(12), stepId: step.id, speaker: 'guide', kind: 'hint2', text: step.hint2 });
      at(6);
      if (step.npcOnDone) turns.push({ at: at(1), stepId: step.id, speaker: 'npc', kind: 'npc', text: step.npcOnDone });
    }
    steps.push({ stepId: step.id, name: step.name, result: ['혼자', '힌트', '도움'][level], hintMax: level, startedAt: stepStart, endedAt: at(1) });
  });

  // 감각 기록: 쉬기와 스스로 소리 줄이기는 회차 안의 어느 단계에서 있었던 것으로 만들어요
  const base = students.find((s) => s.id === studentId).settings.sensory;
  const stepAt = (k) => steps[Math.min(steps.length - 1, k)];
  const breaks = breakSecs.map((sec, k) => {
    const st = stepAt(1 + k);
    return { at: st.startedAt, sec, stepId: st.stepId };
  });
  const volumeDowns = Array.from({ length: volDowns }, (_, k) => {
    const st = stepAt(2 + k);
    return { at: st.startedAt, from: soundLevel - k, to: soundLevel - k - 1, stepId: st.stepId };
  });
  return {
    id: `demo-${studentId}-${sceneId}-${round}`,
    studentId, sceneId, round, demo: true,
    startedAt, endedAt: at(2), completed: true, aiMode: 'demo',
    sensory: { ...base, soundLevel, soundLevelEnd: volDowns ? soundLevel - volDowns : null },
    breaks, volumeDowns,
    steps, turns,
  };
}

const sessions = [];
for (const [sid, plans] of Object.entries(PLAN)) {
  for (const [sceneId, dates, rates, lats, dbs, confs, levels, brks, vds] of plans) {
    dates.forEach((d, k) => sessions.push(makeSession(sid, sceneId, d, k + 1, rates[k], lats[k], dbs[k], confs[k], levels[k], brks[k], vds[k])));
  }
}
sessions.sort((a, b) => a.startedAt.localeCompare(b.startedAt));

const out = new URL('../data/demo-seed.json', import.meta.url);
fs.writeFileSync(out, JSON.stringify({ demo: true, note: '시연용 예시: 가상의 학생과 기록이에요.', students, sessions }, null, 2));
console.log(`시연용 예시 데이터를 만들었어요: 학생 ${students.length}명, 연습 ${sessions.length}회`);
