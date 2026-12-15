// 학생 첫 화면 · 동네 지도 · 도장
// - 그림 비밀번호: 동물 그림 3개를 순서대로 눌러요 (교사가 켜고 꺼요)
// - 동네 지도: 장소마다 여는 조건이 있어요 (교사가 바꾸거나 학생별로 바로 열어 줘요)
// - 도장: 연습을 끝낼 때마다 장면 도장 1개 + 노력 도장 (기록에서 계산해요)
import { store } from './store.js';
import { getScene } from './scenes.js';

// 그림 비밀번호에 쓰는 동물 9개
export const ANIMALS = [
  { id: 'bear', emoji: '🐻', name: '곰' },
  { id: 'cat', emoji: '🐱', name: '고양이' },
  { id: 'dog', emoji: '🐶', name: '강아지' },
  { id: 'rabbit', emoji: '🐰', name: '토끼' },
  { id: 'tiger', emoji: '🐯', name: '호랑이' },
  { id: 'fox', emoji: '🦊', name: '여우' },
  { id: 'penguin', emoji: '🐧', name: '펭귄' },
  { id: 'turtle', emoji: '🐢', name: '거북이' },
  { id: 'whale', emoji: '🐳', name: '고래' },
];
const ANIMAL_IDS = ANIMALS.map((a) => a.id);

export const PLACES = ['store', 'burger', 'pharmacy', 'crosswalk'];
// 처음 여는 조건 (교사가 장면 관리에서 바꿔요)
// open: 처음부터 열림 / after: {scene}을 {count}번 해내면 열림 / teacher: 선생님이 열어 줄 때
export const RULES_DEFAULT = {
  store: { type: 'open' },
  burger: { type: 'after', scene: 'store', count: 3 },
  pharmacy: { type: 'after', scene: 'burger', count: 3 },
  crosswalk: { type: 'after', scene: 'pharmacy', count: 3 },
};

export function townSettings() {
  const t = store.town;
  return { picturePassword: Boolean(t.picturePassword), rules: { ...RULES_DEFAULT, ...(t.rules || {}) } };
}

export function cleanRule(r = {}, place) {
  if (r.type === 'open' || r.type === 'teacher') return { type: r.type };
  if (r.type === 'after' && PLACES.includes(r.scene) && r.scene !== place) {
    const count = Math.max(1, Math.min(10, Math.round(Number(r.count) || 1)));
    return { type: 'after', scene: r.scene, count };
  }
  return null;
}

export function cleanPassword(p) {
  if (p === null) return null;
  if (!Array.isArray(p) || p.length !== 3 || !p.every((x) => ANIMAL_IDS.includes(x))) return undefined;
  return [...p];
}

const josa = (word, a, b) => {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b;
};
export const placeName = (id) => ({ store: '편의점', burger: '햄버거 가게', pharmacy: '약국', crosswalk: '횡단보도' })[id] || getScene(id)?.name || id;

// 끝까지 해낸 회차 수
const doneCount = (studentId, sceneId) => store.listSessions({ studentId, sceneId }).filter((s) => s.completed).length;

// 학생의 지도: 장소마다 열렸는지, 왜 열렸는지 / 열리려면 무엇을 해야 하는지
export function townFor(studentId) {
  const st = store.getStudent(studentId);
  if (!st) return null;
  const { rules } = townSettings();
  const L = store.lesson;
  const mission = L?.missions?.[studentId] || null;
  const places = {};
  for (const id of PLACES) {
    const rule = rules[id];
    const teacherOpen = (st.unlocked || []).includes(id);
    let open = false;
    let why = '';
    let need = '';
    let progress = null;
    if (rule.type === 'open') {
      open = true;
      why = '처음부터 열려 있어요';
    } else if (rule.type === 'after') {
      const done = doneCount(studentId, rule.scene);
      progress = { done: Math.min(done, rule.count), need: rule.count, scene: rule.scene };
      if (done >= rule.count) {
        open = true;
        why = `${placeName(rule.scene)}${josa(placeName(rule.scene), '을', '를')} ${rule.count}번 해내서 열렸어요`;
      } else {
        const left = rule.count - done;
        need = `${placeName(rule.scene)}${josa(placeName(rule.scene), '을', '를')} ${rule.count}번 해내면 열려요.${done ? ` 이제 ${left}번 남았어요.` : ''}`;
      }
    } else {
      need = '선생님이 열어 주면 갈 수 있어요.';
    }
    if (!open && teacherOpen) {
      open = true;
      why = '선생님이 열어 줬어요';
    }
    if (!open && mission?.sceneId === id) {
      open = true;
      why = '오늘 미션 장소라서 열렸어요';
    }
    places[id] = { id, name: placeName(id), open, why, need, progress, teacherOpen, rule };
  }
  return { places, mission };
}

// ── 도장 ──────────────────────────────────────────
export const EFFORT = {
  reask: { icon: '🙋', label: '다시 말해 달라고 했어요' },
  break: { icon: '☕', label: '쉬기를 스스로 눌렀어요' },
  firstSolo: { icon: '⭐', label: '처음으로 혼자 해냈어요' },
  quieter: { icon: '🔉', label: '소리를 스스로 줄였어요' },
};
export const BOARD_SIZE = 10;

// 기록으로 도장을 계산해요 (따로 저장하지 않아서 기록과 늘 같아요)
export function stampsOf(studentId) {
  const ss = store
    .listSessions({ studentId })
    .filter((s) => s.completed)
    .sort((a, b) => String(a.endedAt || a.startedAt).localeCompare(String(b.endedAt || b.startedAt)));
  const boards = {};
  const effort = [];
  const soloSeen = new Set();
  for (const s of ss) {
    const at = s.endedAt || s.startedAt;
    (boards[s.sceneId] ||= []).push({ at, sessionId: s.id });
    const add = (kind) => effort.push({ kind, ...EFFORT[kind], at, sessionId: s.id, sceneId: s.sceneId });
    if (!soloSeen.has(s.sceneId) && s.steps.length && s.steps.every((k) => k.result === '혼자')) {
      soloSeen.add(s.sceneId);
      add('firstSolo');
    }
    if (s.turns.some((t) => t.speaker === 'student' && t.analysis?.reask)) add('reask');
    if ((s.breaks || []).length) add('break');
    if ((s.volumeDowns || []).length) add('quieter');
  }
  return { boards, effort, boardSize: BOARD_SIZE };
}

// 이번 회차로 받은 도장 (연습이 끝나면 학생 화면이 보여 줘요)
export function earnedBy(sessionId) {
  const s = store.getSession(sessionId);
  if (!s || !s.completed) return null;
  const all = stampsOf(s.studentId);
  const board = all.boards[s.sceneId] || [];
  const effort = all.effort.filter((e) => e.sessionId === sessionId);
  const effortBefore = all.effort.length - effort.length;
  const full = (n, k) => Math.floor(n / BOARD_SIZE) > Math.floor((n - k) / BOARD_SIZE); // 10칸을 채웠나요?
  return {
    sceneId: s.sceneId,
    sceneTotal: board.length,
    effort,
    effortTotal: all.effort.length,
    effortBefore,
    sceneFull: full(board.length, 1),
    effortFull: effort.length > 0 && full(all.effort.length, effort.length),
  };
}
