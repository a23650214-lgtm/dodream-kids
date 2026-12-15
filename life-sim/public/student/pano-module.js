// 360도 사진 장면의 단계 규칙을 설정 파일(JSON)에서 만들어요.
// steps 에 쓸 수 있는 것
//   reach: "위치 id"         → 그 위치에 가면 단계 완료 (예: 가게 안으로 들어가기)
//   tap: "영역 id"           → 그 영역을 누르면 단계 완료 (예: 우유 누르기)
//   inventory: "🥛 우유"     → 누른 뒤 가방에 넣을 물건
//   wrong: { "영역 id": "안내 말" } → 잘못 누르면 부드럽게 안내 + 힌트
//   npcSayOnDone: { "직원 id": "말" } → 단계가 끝나면 직원이 하는 말
//   showOnStart / hideOnStart / showOnDone / hideOnDone: ["물건 id"] → 사진 위 물건(props) 보이기·숨기기
//   wait: { "sec": 5, "say": { "직원 id": "말" }, "show": [...], "hide": [...], "sound": "buzz", "alert": "글자" }
//         → 기다리기 단계: 몇 초 뒤 일이 생기고(소리·글자·물건) 단계 완료
// 말하기·버튼 단계(주문하기, 돈 내기 등)는 서버 장면 설정대로 그대로 진행돼요.
export function makePanoModule(cfg) {
  const steps = {};
  for (const [id, s] of Object.entries(cfg.steps || {})) {
    const b = {};
    if (s.reach) {
      b.hintTarget = () => ({ node: s.reach });
      // 시범 · 미리 보기: 그 위치로 대신 걸어가요
      b.model = (g) => g.world.goTo(s.reach);
      b.tick = (g) => {
        if (g.world.nodeId === s.reach && !g.world.walking) g.completeStep();
      };
    }
    if (s.tap) {
      b.hintTarget = (g) => g.world.area(s.tap);
      // 시범 · 미리 보기: 그 영역을 대신 눌러요
      b.model = (g) => {
        const a = g.world.area(s.tap);
        const node = a && Object.values(g.world.nodes).find((n) => n.areas.includes(a));
        const token = g.token;
        const press = () => {
          if (a) g.world.highlight(a);
          setTimeout(() => token === g.token && !g.st.done && b.tap(g, s.tap), 900);
        };
        if (node && node.id !== g.world.nodeId) g.world.goTo(node.id, press);
        else press();
      };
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
    const props = (g, list, on) => (list || []).forEach((id) => g.world.setProp?.(id, on));
    if (s.showOnStart || s.hideOnStart || s.wait) {
      b.start = (g) => {
        props(g, s.showOnStart, true);
        props(g, s.hideOnStart, false);
        if (s.wait) {
          const token = g.token;
          const t0 = performance.now();
          // 쉬는 동안은 시간이 흐르지 않게: 쉬기가 끝날 때까지 기다렸다가 남은 시간만큼
          const run = async () => {
            let left = (g.preview ? 2 : s.wait.sec ?? 5) * 1000; // 미리 보기는 짧게
            while (left > 0) {
              const a = performance.now();
              await new Promise((r) => setTimeout(r, Math.min(left, 250)));
              if (token !== g.token) return;
              if (g.brk) await g.brk.promise;
              else left -= performance.now() - a;
            }
            void t0;
            props(g, s.wait.show, true);
            props(g, s.wait.hide, false);
            if (s.wait.sound) g.ambience?.oneShot?.(s.wait.sound);
            if (s.wait.alert) g.ui.praise?.(s.wait.alert);
            for (const [npc, text] of Object.entries(s.wait.say || {})) await g.npcSay(npc, text);
            if (token === g.token) g.completeStep();
          };
          run();
        }
      };
    }
    if (s.npcSayOnDone || s.showOnDone || s.hideOnDone) {
      b.done = (g) => {
        props(g, s.showOnDone, true);
        props(g, s.hideOnDone, false);
        for (const [npc, text] of Object.entries(s.npcSayOnDone || {})) g.npcSay(npc, text);
      };
    }
    steps[id] = b;
  }
  return { steps, npcNames: cfg.npcNames || {}, pano: true };
}
