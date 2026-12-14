// 🏪 편의점 장면 (실제 브랜드 이름·로고 없이 만든 가상의 '우리 편의점')
import * as THREE from 'three';

// 받침에 따라 '이에요/예요'
const eyo = (w) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? w + '이에요' : w + '예요');

export default {
  id: 'store',
  build(k, w) {
    const { box, cyl, label, person, floor, floorTexture } = k;
    // 바닥: 바깥 인도 + 가게 안
    w.addFloor(floor(14, 6, '#c9c4bb', 0, 5));
    w.addFloor(floor(10, 10, null, 0, -3, floorTexture('#f1ede4', '#e6e0d3')));
    w.add(floor(14, 6, '#8d939b', 0, 11)); // 찻길 (걸을 수 없음)
    w.add(box(14, 0.12, 0.3, '#b7b0a3', 0, 0, 7.9)); // 연석

    // 벽
    const wall = '#f7f3ea';
    w.add(box(0.2, 3.2, 10, wall, -5, 0, -3));
    w.add(box(0.2, 3.2, 10, wall, 5, 0, -3));
    w.add(box(10, 3.2, 0.2, wall, 0, 0, -8));
    w.add(box(10.2, 0.2, 10.2, '#fbfaf6', 0, 3.2, -3)); // 천장
    // 천장 조명
    for (const z of [-6, -3, 0]) for (const x of [-2.5, 2.5]) w.add(box(1.6, 0.04, 0.4, '#ffffff', x, 3.14, z, { emissive: '#ffffff', emissiveIntensity: 0.6 }));

    // 앞벽(유리창) + 문
    const glass = { transparent: true, opacity: 0.35, color: '#bfe3f5', roughness: 0.1 };
    w.add(box(4, 0.6, 0.2, '#4a8f6b', -3, 0, 2));
    w.add(box(4, 0.6, 0.2, '#4a8f6b', 3, 0, 2));
    w.add(box(4, 2.2, 0.08, '#bfe3f5', -3, 0.6, 2, glass));
    w.add(box(4, 2.2, 0.08, '#bfe3f5', 3, 0.6, 2, glass));
    w.add(box(10.2, 0.6, 0.25, '#4a8f6b', 0, 2.8, 2));
    w.block(-3, 2, 4, 0.3);
    w.block(3, 2, 4, 0.3);
    const doorL = w.add(box(1, 2.6, 0.06, '#bfe3f5', -0.5, 0, 2.05, glass));
    const doorR = w.add(box(1, 2.6, 0.06, '#bfe3f5', 0.5, 0, 2.05, glass));
    // 간판 (가상의 이름)
    const sign = w.add(label('우리 편의점', { w: 4, h: 0.6, bg: '#4a8f6b', fg: '#ffffff', font: 'bold 110px sans-serif' }));
    sign.position.set(0, 3.1, 2.14);
    const open = w.add(label('어서 오세요', { w: 1.1, h: 0.3, bg: '#ffffff', fg: '#4a8f6b', font: 'bold 60px sans-serif' }));
    open.position.set(-2.6, 1.9, 2.1);

    // 냉장고 (왼쪽 벽) — 우유는 여기에!
    // 앞이 열린 냉장고 (뒤판·위·아래·옆판 + 얇은 유리)
    w.add(box(0.1, 2.2, 5.2, '#cfd8e0', -4.9, 0, -4.6));
    w.add(box(0.9, 0.3, 5.2, '#9fb0bf', -4.5, 0, -4.6));
    w.add(box(0.9, 0.12, 5.2, '#dfe7ee', -4.5, 2.1, -4.6));
    w.add(box(0.9, 2.2, 0.08, '#dfe7ee', -4.5, 0, -7.16));
    w.add(box(0.9, 2.2, 0.08, '#dfe7ee', -4.5, 0, -2.04));
    for (const z of [-6.3, -4.6, -2.9]) w.add(box(0.06, 1.8, 0.05, '#9fb0bf', -4.06, 0.3, z));
    w.add(box(0.02, 1.8, 5.0, '#dff3ff', -4.06, 0.3, -4.6, { transparent: true, opacity: 0.12 }));
    w.block(-4.5, -4.6, 0.9, 5.2);
    const fridgeSign = w.add(label('시원한 음료', { w: 2.2, h: 0.4, bg: '#2f6fde', fg: '#fff', font: 'bold 80px sans-serif' }));
    fridgeSign.position.set(-4.0, 2.45, -4.6);
    fridgeSign.rotation.y = Math.PI / 2;
    for (const y of [0.35, 0.85, 1.35, 1.85]) w.add(box(0.7, 0.03, 5, '#c5ced6', -4.45, y, -4.6));

    // 음료들
    const drinks = new THREE.Group();
    const addRow = (y, z0, n, make) => {
      for (let i = 0; i < n; i++) drinks.add(make(-4.2, y, z0 + i * 0.24));
    };
    // 주스(주황), 물(하늘), 탄산(빨강)
    const juice = new THREE.Group();
    addRow(1.38, -6.9, 8, (x, y, z) => juice.add(box(0.14, 0.26, 0.14, '#f59e0b', x, y, z)));
    const water = new THREE.Group();
    addRow(1.88, -6.9, 8, (x, y, z) => water.add(cyl(0.05, 0.05, 0.3, '#7dd3fc', x, y, z, 10)));
    const soda = new THREE.Group();
    addRow(0.38, -6.9, 8, (x, y, z) => soda.add(cyl(0.045, 0.045, 0.16, '#ef4444', x, y, z, 10)));
    // 우유 (흰 팩 + 파란 띠)
    const milk = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const z = -4.6 + i * 0.26;
      milk.add(box(0.15, 0.3, 0.15, '#ffffff', -4.2, 0.88, z));
      milk.add(box(0.152, 0.08, 0.152, '#2f6fde', -4.2, 0.98, z));
      const roof = box(0.15, 0.06, 0.1, '#ffffff', -4.2, 1.18, z);
      roof.rotation.x = 0.5;
      milk.add(roof);
    }
    const milkTag = label('우유', { w: 0.6, h: 0.22, bg: '#2f6fde', fg: '#fff', font: 'bold 120px sans-serif' });
    milkTag.position.set(-4.02, 0.78, -3.95);
    milkTag.rotation.y = Math.PI / 2;
    milk.add(milkTag);
    w.add(juice);
    w.add(water);
    w.add(soda);
    w.add(milk);
    w.tappable(milk, 'milk', { stand: { x: -3.3, z: -4.0 } });
    w.tappable(juice, 'drink:주스', { stand: { x: -3.3, z: -6.2 } });
    w.tappable(water, 'drink:물', { stand: { x: -3.3, z: -6.2 } });
    w.tappable(soda, 'drink:탄산음료', { stand: { x: -3.3, z: -6.2 } });
    this.milk = milk;

    // 가운데 진열대 (과자, 라면)
    const colors = ['#f97316', '#eab308', '#22c55e', '#a855f7', '#ef4444', '#0ea5e9'];
    for (const gx of [-1.4, 1.0]) {
      w.add(box(0.9, 1.5, 3.2, '#d6cfc0', gx, 0, -4.6));
      w.block(gx, -4.6, 0.9, 3.2);
      for (const y of [0.4, 0.85, 1.3]) {
        for (let i = 0; i < 10; i++) {
          const c = colors[(i + Math.round(y * 10) + (gx > 0 ? 2 : 0)) % colors.length];
          w.add(box(0.22, 0.28, 0.25, c, gx - 0.34, y, -6 + i * 0.3));
          w.add(box(0.22, 0.28, 0.25, colors[(i + 3) % colors.length], gx + 0.34, y, -6 + i * 0.3));
        }
      }
    }
    const snackSign = w.add(label('과자 · 라면', { w: 1.6, h: 0.35, bg: '#ffffff', fg: '#1f2a37', font: 'bold 70px sans-serif', border: '#f59e0b' }));
    snackSign.position.set(-0.2, 2.2, -2.9);

    // 계산대 (오른쪽 앞)
    w.add(box(1.0, 1.0, 2.6, '#8b6b4a', 3.3, 0, -1.2));
    w.add(box(1.1, 0.06, 2.7, '#e8dccb', 3.3, 1.0, -1.2));
    w.add(box(0.4, 0.3, 0.35, '#374151', 3.4, 1.06, -0.4)); // 계산기
    w.add(box(0.3, 0.22, 0.04, '#93c5fd', 3.25, 1.4, -0.4, { emissive: '#3b82f6', emissiveIntensity: 0.3 }));
    w.block(3.9, -1.2, 2.2, 2.8);
    const counterSign = w.add(label('계산하는 곳', { w: 1.4, h: 0.32, bg: '#fef3c7', fg: '#92400e', font: 'bold 70px sans-serif' }));
    counterSign.position.set(2.78, 0.6, -1.2);
    counterSign.rotation.y = -Math.PI / 2;
    // 뒤쪽 선반
    w.add(box(0.5, 2.2, 2.6, '#d6cfc0', 4.7, 0, -1.2));
    for (let i = 0; i < 8; i++) w.add(box(0.2, 0.18, 0.25, colors[i % 6], 4.42, 1.3 + (i % 2) * 0.4, -2.2 + Math.floor(i / 2) * 0.6));

    const clerk = person({ shirt: '#ffffff', apron: '#4a8f6b', hair: '#3b2a1e' });
    clerk.position.set(4.2, 0, -1.2);
    w.addNpc('clerk', clerk, { stand: { x: 1.85, z: -1.2 }, face: { x: 2, z: -1.2 } });

    // 바깥 꾸미기: 화분과 가로수
    for (const x of [-4.5, 4.5]) {
      w.add(cyl(0.3, 0.25, 0.5, '#a16207', x, 0, 3));
      w.add(k.sphere(0.45, '#4ade80', x, 0.85, 3));
    }

    // 자동문: 가까이 가면 열려요
    w.onFrame((dt) => {
      const near = w.distTo(0, 2) < 2.4;
      const target = near ? 1.0 : 0;
      doorL.position.x += (-0.5 - target - doorL.position.x) * Math.min(1, dt * 6);
      doorR.position.x += (0.5 + target - doorR.position.x) * Math.min(1, dt * 6);
    });

    return {
      spawn: { x: 0, z: 6.8, yaw: 0 },
      bounds: { minX: -4.95, maxX: 4.95, minZ: -7.9, maxZ: 7.4 },
      sky: '#cfe6f7',
      // 문을 지나야 할 때는 문을 거쳐서 걸어가요
      route(from, to) {
        const outFrom = from.z > 2;
        const outTo = to.z > 2;
        if (outFrom === outTo) return [to];
        const x = Math.max(-0.4, Math.min(0.4, from.x));
        return outFrom
          ? [{ x, z: 3 }, { x: 0, z: 1.2 }, to]
          : [{ x, z: 1.2 }, { x: 0, z: 3 }, to];
      },
    };
  },

  steps: {
    enter: {
      hintTarget: () => ({ x: 0, z: 0.6 }),
      tick(g) {
        if (g.world.player.pos.z < 1.3) g.completeStep();
      },
      done(g) {
        g.npcSay('clerk', '어서 오세요!');
      },
    },
    milk: {
      hintTarget(g) {
        return g.module.milk;
      },
      tap(g, id) {
        if (id === 'milk') {
          g.module.milk.children[5].visible = false;
          g.module.milk.children[4].visible = false;
          g.module.milk.children[3].visible = false;
          g.setInventory('🥛 우유');
          g.completeStep();
          return true;
        }
        if (id.startsWith('drink:')) {
          g.wrongAction(`이건 ${eyo(id.slice(6))}. 우유를 찾아봐요.`);
          return true;
        }
      },
    },
  },
};
