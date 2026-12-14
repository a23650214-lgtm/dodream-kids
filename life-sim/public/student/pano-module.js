// 360도 사진 장면의 단계 규칙을 설정 파일(JSON)에서 만들어요.
// steps 에 쓸 수 있는 것
//   reach: "위치 id"         → 그 위치에 가면 단계 완료 (예: 가게 안으로 들어가기)
//   tap: "영역 id"           → 그 영역을 누르면 단계 완료 (예: 우유 누르기)
//   inventory: "🥛 우유"     → 누른 뒤 가방에 넣을 물건
//   wrong: { "영역 id": "안내 말" } → 잘못 누르면 부드럽게 안내 + 힌트
//   npcSayOnDone: { "직원 id": "말" } → 단계가 끝나면 직원이 하는 말
// 말하기·버튼 단계(주문하기, 돈 내기 등)는 서버 장면 설정대로 그대로 진행돼요.
export function makePanoModule(cfg) {
  const steps = {};
  for (const [id, s] of Object.entries(cfg.steps || {})) {
    const b = {};
    if (s.reach) {
      b.hintTarget = () => ({ node: s.reach });
      b.tick = (g) => {
        if (g.world.nodeId === s.reach && !g.world.walking) g.completeStep();
      };
    }
    if (s.tap) {
      b.hintTarget = (g) => g.world.area(s.tap);
      b.tap = (g, tapId) => {
        if (tapId === s.tap) {
          if (s.inventory) g.setInventory(s.inventory);
          g.completeStep();
          return true;
        }
        if (s.wrong?.[tapId]) {
          g.wrongAction(s.wrong[tapId]);
          return true;
        }
      };
    }
    if (s.npcSayOnDone) {
      b.done = (g) => {
        for (const [npc, text] of Object.entries(s.npcSayOnDone)) g.npcSay(npc, text);
      };
    }
    steps[id] = b;
  }
  return { steps, npcNames: cfg.npcNames || {}, pano: true };
}
