// 학생별 설정 (교사가 정해요): 감각 설정 + 연습 단계 설정
// 저장된 값이 없거나 잘못된 값이면 기본값을 써요.

export const SENSORY_DEFAULT = {
  soundLevel: 1, // 지금 연습하는 배경 소리 단계 (0~3)
  goalSound: 3, // 목표 소리 단계
  brightness: '기본', // 기본 / 어둡게
  reduceMotion: false, // 움직임 줄이기
  simplify: false, // 화면 단순하게 (목표만 또렷하게)
  caption: '보통', // 보통 / 크게 / 아주 크게
  earVolume: 0.7, // 이어폰 음량 (학생 화면에서 정해요)
};

const pickOne = (v, list, d) => (list.includes(v) ? v : d);
const lvl = (v, d) => (Number.isInteger(v) && v >= 0 && v <= 3 ? v : d);

export function cleanSensory(x = {}, base = SENSORY_DEFAULT) {
  const b = { ...SENSORY_DEFAULT, ...base };
  return {
    soundLevel: lvl(x.soundLevel, b.soundLevel),
    goalSound: lvl(x.goalSound, b.goalSound),
    brightness: pickOne(x.brightness, ['기본', '어둡게'], b.brightness),
    reduceMotion: typeof x.reduceMotion === 'boolean' ? x.reduceMotion : b.reduceMotion,
    simplify: typeof x.simplify === 'boolean' ? x.simplify : b.simplify,
    caption: pickOne(x.caption, ['보통', '크게', '아주 크게'], b.caption),
    earVolume: typeof x.earVolume === 'number' && x.earVolume >= 0 && x.earVolume <= 1 ? Math.round(x.earVolume * 100) / 100 : b.earVolume,
  };
}

// 연습 단계 (1~4)
// 1~2단계: 직원이 천천히, 문장을 끝까지 말해요. 깜짝 상황 없음.
// 3~4단계: 실제처럼 빠르고 짧게 말해요 ("봉투요?"). 깜짝 상황이 하나씩 무작위로 나와요.
export const PRACTICE_DEFAULT = { level: 2, events: true };
export const LEVEL_INFO = {
  1: { name: '1단계 · 천천히', desc: '직원이 아주 천천히, 끝까지 말해요.' },
  2: { name: '2단계 · 또박또박', desc: '직원이 천천히, 문장을 끝까지 말해요.' },
  3: { name: '3단계 · 실제처럼', desc: '직원이 보통 빠르기로 짧게 말해요. 깜짝 상황이 나와요.' },
  4: { name: '4단계 · 바쁜 가게', desc: '직원이 빠르고 아주 짧게 말해요. 깜짝 상황이 나와요.' },
};
export function cleanPractice(x = {}, base = PRACTICE_DEFAULT) {
  const b = { ...PRACTICE_DEFAULT, ...base };
  return {
    level: Number.isInteger(x.level) && x.level >= 1 && x.level <= 4 ? x.level : b.level,
    events: typeof x.events === 'boolean' ? x.events : b.events,
  };
}

export function withDefaults(student) {
  const settings = student.settings || {};
  // 그림 비밀번호는 밖으로 보내지 않아요 (있는지만 알려 줘요)
  const { password, ...rest } = student;
  return { ...rest, hasPassword: Array.isArray(password), unlocked: student.unlocked || [], settings: { ...settings, sensory: cleanSensory(settings.sensory || {}), practice: cleanPractice(settings.practice || {}) } };
}

// 학생 프로필 (교사가 학생 페이지에서 바로 고쳐요)
// gradeStage: 학년 단계(교육과정 단계), iepGoal: IEP 목표 문장, iepTarget: 혼자 해내기 기준(%),
// favorites: 좋아하는 물건, commMode: 의사소통 방식
export const COMM_MODES = ['말하기', '그림 카드', '둘 다'];
export const GRADE_STAGES = ['중1', '중2', '중3', '고1', '고2', '고3', '전공과'];
export function cleanProfile(x = {}, base = {}) {
  const str = (v, n, d) => (typeof v === 'string' ? v.trim().slice(0, n) : d);
  const out = {
    name: str(x.name, 20, base.name) || base.name,
    avatar: str(x.avatar, 4, base.avatar) || base.avatar || '🙂',
    gradeStage: GRADE_STAGES.includes(x.gradeStage) ? x.gradeStage : base.gradeStage || '중1',
    iepGoal: str(x.iepGoal, 200, base.iepGoal) ?? '장면 단계 중 80% 이상 혼자 해내기',
    iepTarget: Number.isInteger(x.iepTarget) && x.iepTarget >= 10 && x.iepTarget <= 100 ? x.iepTarget : base.iepTarget ?? 80,
    favorites: Array.isArray(x.favorites) ? x.favorites.map((f) => String(f).trim().slice(0, 20)).filter(Boolean).slice(0, 8) : base.favorites || [],
    commMode: COMM_MODES.includes(x.commMode) ? x.commMode : base.commMode || '말하기',
  };
  if (!out.name) delete out.name;
  return out;
}
export function newStudentId(list) {
  let n = list.length + 1;
  while (list.some((s) => s.id === 's' + n)) n++;
  return 's' + n;
}
