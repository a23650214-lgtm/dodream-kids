// 🍔 햄버거 가게 장면 (가상의 '동네 버거')
const MY_NUMBER = 27;

export default {
  id: 'burger',
  npcNames: { cook: '주방 직원' },
  build(k, w) {
    const { box, cyl, sphere, label, person, floor, floorTexture } = k;
    w.addFloor(floor(12, 12, null, 0, 0, floorTexture('#f3e9d8', '#eadcc4')));
    const wall = '#fff4e0';
    w.add(box(0.2, 3.2, 12, wall, -6, 0, 0));
    w.add(box(0.2, 3.2, 12, wall, 6, 0, 0));
    w.add(box(12, 3.2, 0.2, '#f6d6a8', 0, 0, -6));
    w.add(box(12, 3.2, 0.2, wall, 0, 0, 6));
    w.add(box(12.2, 0.2, 12.2, '#fffaf0', 0, 3.2, 0));
    for (const x of [-3, 0, 3]) for (const z of [-3, 1, 4]) w.add(cyl(0.35, 0.35, 0.05, '#ffffff', x, 3.12, z, 20, { emissive: '#ffffff', emissiveIntensity: 0.5 }));
    // 벽 줄무늬
    w.add(box(12, 0.3, 0.05, '#e4572e', 0, 1.0, 5.88));
    w.add(box(0.05, 0.3, 12, '#e4572e', -5.88, 1.0, 0));
    w.add(box(0.05, 0.3, 12, '#e4572e', 5.88, 1.0, 0));

    // 주문 계산대
    w.add(box(6, 1.05, 0.9, '#e4572e', -1, 0, -2.5));
    w.add(box(6.1, 0.06, 1.0, '#fff1d6', -1, 1.05, -2.5));
    w.block(-1, -3.2, 6.2, 2.4);
    w.add(box(0.45, 0.28, 0.35, '#374151', -0.4, 1.1, -2.5)); // 계산기
    w.add(box(0.36, 0.25, 0.04, '#93c5fd', -0.4, 1.42, -2.35, { emissive: '#3b82f6', emissiveIntensity: 0.3 }));
    const orderSign = w.add(label('주문하는 곳', { w: 1.5, h: 0.34, bg: '#fff1d6', fg: '#b42318', font: 'bold 72px sans-serif' }));
    orderSign.position.set(-1, 0.62, -2.04);

    // 주방
    w.add(box(5.6, 1.0, 0.8, '#9ca3af', -1, 0, -5.3));
    w.add(box(1.2, 0.05, 0.6, '#4b5563', -2.5, 1.0, -5.3));
    w.add(box(1.0, 0.4, 0.6, '#d1d5db', 0.5, 1.0, -5.3));

    // 메뉴판 (메뉴는 지어낸 이름)
    const menu = w.add(
      label('불고기버거  4,000원\n치즈버거  4,500원\n새우버거  4,500원\n감자튀김  2,000원\n콜라 · 주스  1,500원', {
        w: 3.6, h: 1.5, bg: '#2b2118', fg: '#ffe8b5', font: 'bold 54px sans-serif',
      }),
    );
    menu.position.set(-1, 2.12, -5.88);
    const menuTitle = w.add(label('메뉴', { w: 0.8, h: 0.26, bg: '#e4572e', fg: '#fff', font: 'bold 90px sans-serif' }));
    menuTitle.position.set(-1, 3.02, -5.87);
    // 메뉴 그림 (상자로 만든 버거)
    const burgerIcon = (x, y, z) => {
      w.add(cyl(0.16, 0.18, 0.08, '#d4a056', x, y, z));
      w.add(cyl(0.19, 0.19, 0.05, '#5b3a29', x, y + 0.08, z));
      w.add(cyl(0.2, 0.2, 0.02, '#facc15', x, y + 0.13, z));
      w.add(sphere(0.17, '#d4a056', x, y + 0.17, z));
    };
    burgerIcon(-3.6, 2.3, -5.7);
    burgerIcon(1.6, 2.3, -5.7);

    const cashier = person({ shirt: '#e4572e', cap: '#e4572e', hair: '#2b2118' });
    cashier.position.set(-1, 0, -3.4);
    w.addNpc('cashier', cashier, { stand: { x: -1, z: -1.35 }, face: { x: -1, z: 0 } });

    // 음식 받는 곳
    w.add(box(2.0, 1.05, 0.9, '#f2b134', 4.4, 0, -2.5));
    w.add(box(2.1, 0.06, 1.0, '#fff1d6', 4.4, 1.05, -2.5));
    w.block(4.4, -3.2, 2.2, 2.4);
    const pickSign = w.add(label('받는 곳', { w: 1.2, h: 0.34, bg: '#fff1d6', fg: '#92400e', font: 'bold 80px sans-serif' }));
    pickSign.position.set(4.4, 0.62, -2.04);
    // 번호 화면
    w.add(box(1.9, 0.85, 0.1, '#111827', 4.4, 2.1, -5.85));
    const screen = w.add(label('주문 번호\n준비 중', { w: 1.8, h: 0.75, bg: '#111827', fg: '#fde68a', font: 'bold 80px sans-serif' }));
    screen.position.set(4.4, 2.53, -5.78);
    this.screen = screen;
    const cook = person({ shirt: '#ffffff', hat: '#ffffff', apron: '#f2b134' });
    cook.position.set(4.4, 0, -3.5);
    w.addNpc('cook', cook, { stand: { x: 4.4, z: -0.95 }, face: { x: 4.4, z: 0 } });

    // 쟁반 (번호를 부르면 나타나요)
    const tray = new (cashier.constructor)();
    tray.add(box(0.6, 0.04, 0.4, '#b45309', 0, 0, 0));
    tray.add(cyl(0.11, 0.12, 0.06, '#d4a056', -0.12, 0.04, 0));
    tray.add(cyl(0.13, 0.13, 0.04, '#5b3a29', -0.12, 0.1, 0));
    tray.add(sphere(0.11, '#d4a056', -0.12, 0.16, 0));
    tray.add(box(0.1, 0.16, 0.08, '#ef4444', 0.12, 0.04, 0.05));
    tray.add(cyl(0.06, 0.05, 0.2, '#f8fafc', 0.2, 0.04, -0.08));
    tray.position.set(4.4, 1.09, -2.4);
    tray.visible = false;
    w.add(tray);
    w.tappable(tray, 'tray', { stand: { x: 4.4, z: -0.95 } });
    this.tray = tray;

    // 식탁과 의자
    for (const [x, z] of [[-4, 1.2], [-4, 4], [0.8, 3.2], [4, 1.2], [4, 4]]) {
      w.add(box(1.2, 0.75, 0.8, '#ffffff', x, 0, z));
      w.add(box(0.12, 0.75, 0.12, '#9ca3af', x, 0, z));
      w.add(box(0.45, 0.45, 0.45, '#e4572e', x - 0.95, 0, z));
      w.add(box(0.45, 0.45, 0.45, '#e4572e', x + 0.95, 0, z));
      w.block(x, z, 3.0, 0.9);
    }
    // 다른 손님 (말하지 않아요)
    const guest = person({ shirt: '#22c55e', hair: '#6b4423' });
    guest.position.set(3.05, 0, 4.0);
    guest.lookAt(4, 0, 4);
    w.add(guest);

    // 입구 표시
    const door = w.add(label('나가는 곳', { w: 1.3, h: 0.3, bg: '#22c55e', fg: '#fff', font: 'bold 70px sans-serif' }));
    door.position.set(0, 2.5, 5.88);
    door.rotation.y = Math.PI;

    return {
      spawn: { x: 0, z: 4.8, yaw: 0.1 },
      bounds: { minX: -5.9, maxX: 5.9, minZ: -5.9, maxZ: 5.9 },
      sky: '#fde7c8',
    };
  },

  steps: {
    pickup: {
      manualHints: true,
      start(g) {
        const m = g.module;
        m.called = null;
        m.screen.userData.redraw('주문 번호\n준비 중', '#111827', '#fde68a');
        const token = g.token;
        const call = (n, delay, then) =>
          setTimeout(async () => {
            if (token !== g.token) return;
            m.called = n;
            m.tray.visible = true;
            m.screen.userData.redraw(`주문 번호\n${n}번`, '#111827', '#fde68a');
            await g.npcSay('cook', `${n}번 손님, 주문하신 음식 나왔어요!`);
            then?.();
          }, delay);
        // 25번 → (다른 손님이 가져감) → 27번
        call(25, 6000, () =>
          setTimeout(() => {
            if (token !== g.token) return;
            m.tray.visible = false;
            m.called = null;
            m.screen.userData.redraw('주문 번호\n준비 중', '#111827', '#fde68a');
            // 내 번호를 부른 뒤부터 힌트 시계를 켜요
            call(MY_NUMBER, 3500, () => token === g.token && g.armMoveHint(token));
          }, 4500),
        );
      },
      hintTarget(g) {
        return g.module.called === MY_NUMBER ? g.module.tray : { x: 4.4, z: -0.95 };
      },
      tap(g, id) {
        if (id !== 'tray') return;
        if (g.module.called !== MY_NUMBER) {
          g.wrongAction(
            g.module.called
              ? `지금은 ${g.module.called}번을 불렀어요. 내 번호는 27번이에요. 조금 더 기다려요.`
              : '아직 음식이 나오지 않았어요. 27번을 부르면 받아요.',
          );
          return true;
        }
        g.module.tray.visible = false;
        g.setInventory('🍔 햄버거 세트');
        g.completeStep();
        return true;
      },
      done(g) {
        g.npcSay('cook', '맛있게 드세요!');
      },
    },
  },
};
