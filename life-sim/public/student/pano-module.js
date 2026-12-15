// 360도 사진 장면의 단계 규칙을 설정 파일(JSON)에서 만들어요.
// steps 에 쓸 수 있는 것
//   reach: "위치 id" 또는 ["위치 id", ...] → 그 위치(들 중 하나)에 가면 단계 완료 (예: 가게 안으로 들어가기)
//         여러 곳이면 도착한 곳의 직원이 다음 말하기 단계의 상대가 돼요 (예: 경찰관 또는 가게 직원)
//   block: { "위치 id": "안내 말" 또는 null } → 이 단계에서는 그 위치로 못 가요 (말이 있으면 부드럽게 안내)
//   sayOnStart: { "사람 id": "말" } → 단계가 시작되면 그 사람이 하는 말 (예: 모르는 사람)
//   lookOnStart: "영역 id"   → 단계가 시작되면 그쪽으로 돌아봐요 (예: 모르는 사람의 차)
//   tap: "영역 id"           → 그 영역을 누르면 단계 완료 (예: 우유 누르기)
//   inventory: "🥛 우유"     → 누른 뒤 가방에 넣을 물건
//   byItem: { "ramen": { tap, inventory, wrong } } → 미션 물건(서버가 정해요)에 따라 바꿀 것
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
      const goals = [].concat(s.reach);
      b.hintTarget = () => ({ node: goals[0] });
      // 시범 · 미리 보기: (첫) 위치로 대신 걸어가요
      b.model = (g) => g.world.goTo(goals[0]);
      b.tick = (g) => {
        const here = g.world.nodeId;
        if (!goals.includes(here) || g.world.walking) return;
        if (goals.length > 1) {
          const npc = g.world.nodes[here]?.npc?.id;
          if (npc) g.activeNpc = npc;
        }
        g.completeStep();
      };
    }
    if (s.block) {
      // 링크를 누르면 그 위치의 가운데 점이 와요 → 어느 위치인지 찾아서 막아요
      b.floorTap = (g, point) => {
        const to = Object.values(g.world.nodes).find((n) => Math.hypot(n.center.x - point.x, n.center.z - point.z) < 0.3);
        if (!to || !(to.id in s.block)) return false;
        if (s.block[to.id]) g.wrongAction(s.block[to.id]);
        return true;
      };
    }
    if (s.tap) {
      // 미션 물건(우유 · 라면 · 물)에 따라 누를 곳이 바뀌어요
      const S = (g) => ({ ...s, ...(s.byItem?.[g.session?.item] || {}) });
      b.hintTarget = (g) => g.world.area(S(g).tap);
      // 시범 · 미리 보기: 그 영역을 대신 눌러요
      b.model = (g) => {
        const a = g.world.area(S(g).tap);
        const node = a && Object.values(g.world.nodes).find((n) => n.areas.includes(a));
        const token = g.token;
        const press = () => {
          if (a) g.world.highlight(a);
          setTimeout(() => token === g.token && !g.st.done && b.tap(g, S(g).tap), 900);
        };
        if (node && node.id !== g.world.nodeId) g.world.goTo(node.id, press);
        else press();
      };
      b.tap = (g, tapId) => {
        const x = S(g);
        if (tapId === x.tap) {
          if (x.inventory) g.setInventory(x.inventory);
          g.completeStep();
          return true;
        }
        if (x.wrong?.[tapId]) {
          g.wrongAction(x.wrong[tapId]);
          return true;
        }
      };
    }
    if (s.wrong && !s.tap) {
      b.tap = (g, tapId) => {
        if (s.wrong[tapId]) {
          g.wrongAction(s.wrong[tapId]);
          return true;
        }
      };
    }
    const props = (g, list, on) => (list || []).forEach((id) => g.world.setProp?.(id, on));
    if (s.showOnStart || s.hideOnStart || s.wait || s.sayOnStart || s.lookOnStart) {
      b.start = (g) => {
        props(g, s.showOnStart, true);
        props(g, s.hideOnStart, false);
        const look = s.lookOnStart && g.world.area(s.lookOnStart)?.userData.area;
        if (look && g.world.nodes[g.world.nodeId]?.areas.some((m) => m.userData.area === look)) g.world.lookAtDeg(look.yaw, look.pitch ?? 0);
        for (const [npc, text] of Object.entries(s.sayOnStart || {})) g.npcSay(npc, text);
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
