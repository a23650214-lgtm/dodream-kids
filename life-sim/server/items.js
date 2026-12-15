// 편의점 미션 물건: 매번 조금씩 바뀌어요 (우유 · 라면 · 물). 1단계는 늘 우유로 시작해요.
// 장면 문장 속 "우유"를 고른 물건으로 바꿔요 (받침에 맞게 을/를, 은/는, 이/가, 으로/로).
export const ITEMS = {
  milk: { name: '우유', emoji: '🥛', price: '천오백 원', change: '오백 원' },
  ramen: {
    name: '라면',
    emoji: '🍜',
    price: '천이백 원',
    change: '팔백 원',
    find: {
      name: '라면 찾기',
      task: '라면을 찾아서 눌러요.',
      hint1: '라면은 과자 옆 선반에 있어요. 뒤쪽 선반을 둘러봐요.',
      hint2: '반짝이는 라면을 눌러요.',
      criterion: '선반에서 라면을 골라 집는다.',
    },
  },
  water: {
    name: '물',
    emoji: '💧',
    price: '천 원',
    change: '천 원',
    find: {
      name: '물 찾기',
      task: '물을 찾아서 눌러요.',
      hint1: '물은 시원한 냉장고 맨 왼쪽 칸에 있어요.',
      hint2: '반짝이는 물을 눌러요.',
      criterion: '냉장고에서 물(생수)을 골라 집는다.',
    },
  },
};
export const ITEM_IDS = Object.keys(ITEMS);

export function pickItem(sceneId, { level = 2, force = null } = {}) {
  if (sceneId !== 'store') return null;
  if (force && ITEMS[force]) return force;
  if (level <= 1) return 'milk';
  return ITEM_IDS[Math.floor(Math.random() * ITEM_IDS.length)];
}

const hasBatchim = (w) => {
  const c = w.charCodeAt(w.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 !== 0;
};
const isRieul = (w) => (w.charCodeAt(w.length - 1) - 0xac00) % 28 === 8;

export function swapWord(text, to) {
  if (typeof text !== 'string' || to === '우유') return text;
  const b = hasBatchim(to);
  return text.replace(/우유(를|는|가|예요|로)?/g, (_, j) => {
    if (!j) return to;
    if (j === '를') return to + (b ? '을' : '를');
    if (j === '는') return to + (b ? '은' : '는');
    if (j === '가') return to + (b ? '이' : '가');
    if (j === '예요') return to + (b ? '이에요' : '예요');
    return to + (b && !isRieul(to) ? '으로' : '로');
  });
}

// 단계 목록 안의 글자를 모두 바꿔요 (값만, 원본은 그대로)
export function applyItem(steps, itemId) {
  const it = ITEMS[itemId];
  if (!it || itemId === 'milk') return steps;
  const fix = (v) => {
    if (typeof v === 'string') {
      return swapWord(v, it.name)
        .replace(/천오백 원/g, it.price)
        .replace(/거스름돈 오백 원/g, `거스름돈 ${it.change}`)
        .replace(/^오백 원이요/, `${it.change}이요`);
    }
    if (Array.isArray(v)) return v.map(fix);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]));
    return v;
  };
  return steps.map((s) => {
    const x = fix(s);
    if (s.id === 'milk' && it.find) Object.assign(x, it.find);
    if (Array.isArray(x.partial)) x.partial = [...new Set([...x.partial, it.name])];
    return x;
  });
}
