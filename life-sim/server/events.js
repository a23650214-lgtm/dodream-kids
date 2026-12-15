import { applyItem } from './items.js';
// 회차마다 쓸 단계 목록 만들기
// - 연습 단계(1~4)에 맞게 직원 말을 고르고 (3~4단계는 짧고 빠른 말: npcOpeningFast, npcOnDoneFast)
// - 3~4단계면 장면 JSON(public/scenes/*.json)의 깜짝 상황(events) 중 하나를 무작위로 넣어요.
//
// 깜짝 상황 하나의 모양 (장면 JSON의 "events" 목록)
//   id, name           : 이름 (교사 기록에 나와요. 예: "품절")
//   goodAction         : 바람직한 행동 (교사 기록: "품절 → 다른 물건 고름 ✓")
//   before / after     : 어느 단계 앞(뒤)에 넣을지 (단계 id)
//   step               : 넣을 말하기 단계 (직원 첫마디 npcOpening, 성공 기준 criterion, 힌트, 낱말 규칙 …)
//   mark               : 단계를 넣지 않고 원래 단계를 바꾸기만 할 때, 결과를 볼 단계 id (override와 함께)
//   override           : 원래 단계의 말을 바꿀 때 { "단계 id": { "npcOnDone": "…" } }
//   enabled: false     : 이 장면에는 안 맞아서 쓰지 않는 상황 (목록에는 남겨 둬요)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { store } from './store.js';

const SCENE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'scenes');

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(SCENE_DIR, file), 'utf8'));
  } catch {
    return null;
  }
}

// 장면 id → 설정 파일 (index.json). 파일을 고치면 서버를 다시 켜지 않아도 다음 회차부터 반영돼요.
export function sceneConfig(sceneId) {
  const idx = readJson('index.json') || {};
  const file = idx[sceneId] || idx._사람?.[sceneId];
  return file ? readJson(file) : null;
}

// 교사가 장면 관리에서 정한 것: 끈 미션(단계)·깜짝 상황·직원, 직접 추가한 깜짝 상황
export function adminOf(sceneId) {
  const a = store.sceneAdmin[sceneId] || {};
  return { offSteps: a.offSteps || [], offEvents: a.offEvents || [], offPeople: a.offPeople || [], custom: a.custom || [] };
}

// 장면 파일의 깜짝 상황 + 교사가 추가한 것 (켜기·끄기 상관없이 전부)
export function allSceneEvents(sceneId) {
  const list = sceneConfig(sceneId)?.events;
  const base = Array.isArray(list) ? list.filter((e) => e && e.id && (e.step || e.mark) && e.enabled !== false) : [];
  return [...base, ...adminOf(sceneId).custom.map((c) => ({ ...c, custom: true }))];
}

// 이번 회차에 쓸 수 있는 깜짝 상황 (교사가 끈 것은 빼요)
export function sceneEvents(sceneId) {
  const off = adminOf(sceneId).offEvents;
  return allSceneEvents(sceneId).filter((e) => !off.includes(e.id));
}

// 끌 수 있는 미션: 말하기 단계만 (장소 이동·누르기 단계는 장면 진행에 필요해요). 첫 단계와 마지막 인사는 남겨요.
export function canToggleStep(scene, step) {
  const i = scene.steps.indexOf(step);
  return step.type === 'speak' && i > 0 && i < scene.steps.length - 1;
}

// 교사가 쓴 깜짝 상황 문장으로 말하기 단계를 만들어요
export function customEventStep(scene, c) {
  const npc = scene.steps.find((s) => s.id === c.after)?.npc || scene.steps.find((s) => s.npc)?.npc;
  const words = String(c.examples || '').split(/[,，]/).map((w) => w.trim()).filter(Boolean);
  return {
    npc,
    name: c.name,
    task: `직원이 말해요. 잘 듣고 알맞게 대답해요.`,
    npcOpening: c.line,
    npcSimple: c.line,
    hint1: `${c.goodAction}. 어떻게 말하면 좋을까요?`,
    hint2: words[0] ? `${words[0]}.` : '네, 알겠어요.',
    criterion: `${c.goodAction}. (교사가 정한 바람직한 행동)`,
    npcOnDone: '네, 알겠어요.',
    npcRedirect: c.line,
    keywords: words.length ? words : ['알겠', '네', '괜찮'],
    partial: ['네', '예'],
  };
}

// 이번 회차에 나올 깜짝 상황 고르기 (3~4단계에서만, 교사가 끄면 안 나와요)
export const eventStepId = (ev) => (ev.step ? 'ev_' + ev.id : ev.mark);

export function pickEvent(sceneId, { level, enabled = true, force } = {}) {
  const list = sceneEvents(sceneId);
  if (force) return list.find((e) => e.id === force) || null;
  if (!enabled || !(level >= 3) || !list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}

export function stepsFor(scene, { level = 2, eventId = null, keepAll = false, item = null } = {}) {
  return applyItem(stepsForBase(scene, { level, eventId, keepAll }), item);
}
function stepsForBase(scene, { level, eventId, keepAll }) {
  const fast = level >= 3;
  const off = keepAll ? [] : adminOf(scene.id).offSteps;
  let steps = scene.steps.filter((s) => !(off.includes(s.id) && canToggleStep(scene, s))).map((s) => {
    const x = { ...s };
    if (fast) {
      if (x.npcOpeningFast) x.npcOpening = x.npcOpeningFast;
      if (x.npcOnDoneFast) x.npcOnDone = x.npcOnDoneFast;
    }
    delete x.npcOpeningFast;
    delete x.npcOnDoneFast;
    return x;
  });
  let ev = eventId ? allSceneEvents(scene.id).find((e) => e.id === eventId) : null;
  if (ev?.custom) ev = { ...ev, step: customEventStep(scene, ev) };
  if (ev) {
    for (const [sid, patch] of Object.entries(ev.override || {})) {
      const t = steps.find((s) => s.id === sid);
      if (t && patch && typeof patch === 'object') Object.assign(t, patch);
    }
    const info = { id: ev.id, name: ev.name, goodAction: ev.goodAction || '' };
    if (!ev.step) {
      const t = steps.find((x) => x.id === ev.mark);
      if (t) t.event = info;
      return steps;
    }
    const evStep = { type: 'speak', ...ev.step, id: 'ev_' + ev.id, event: info };
    let at = steps.length;
    if (ev.before) {
      const k = steps.findIndex((s) => s.id === ev.before);
      if (k >= 0) at = k;
    } else if (ev.after) {
      const k = steps.findIndex((s) => s.id === ev.after);
      if (k >= 0) at = k + 1;
    }
    steps.splice(at, 0, evStep);
  }
  return steps;
}

// 학생 화면에 보낼 때는 낱말 규칙을 빼요
export const publicSteps = (steps) => steps.map(({ keywords, partial, reaskOk, ...rest }) => rest);
