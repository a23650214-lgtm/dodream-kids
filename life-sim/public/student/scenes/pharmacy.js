// 💊 약국 장면 (가상의 '동네 약국', 약 이름은 종류만 적어요)
import * as THREE from 'three';

export default {
  id: 'pharmacy',
  build(k, w) {
    const { box, cyl, label, person, floor, floorTexture } = k;
    w.addFloor(floor(9, 9, null, 0, -0.5, floorTexture('#eef4f1', '#e3ece7')));
    const wall = '#f6fbf8';
    w.add(box(0.2, 3.0, 9, wall, -4.5, 0, -0.5));
    w.add(box(0.2, 3.0, 9, wall, 4.5, 0, -0.5));
    w.add(box(9, 3.0, 0.2, wall, 0, 0, -5));
    w.add(box(9, 3.0, 0.2, wall, 0, 0, 4));
    w.add(box(9.2, 0.2, 9.2, '#ffffff', 0, 3.0, -0.5));
    for (const z of [-3, 0, 2.5]) w.add(box(2.4, 0.04, 0.4, '#ffffff', 0, 2.95, z, { emissive: '#ffffff', emissiveIntensity: 0.6 }));

    // 약국 표시 (초록 십자)
    w.add(box(0.9, 0.28, 0.05, '#16a34a', 0, 2.01, -4.88, { emissive: '#16a34a', emissiveIntensity: 0.3 }));
    w.add(box(0.28, 0.9, 0.05, '#16a34a', 0, 1.7, -4.88, { emissive: '#16a34a', emissiveIntensity: 0.3 }));
    const sign = w.add(label('동네 약국', { w: 1.7, h: 0.34, bg: '#ffffff', fg: '#166534', font: 'bold 100px sans-serif' }));
    sign.position.set(0, 2.8, -4.88);

    // 약 선반 (뒤쪽, 양옆)
    const colors = ['#ffffff', '#bfdbfe', '#bbf7d0', '#fde68a', '#fecaca', '#e9d5ff'];
    const shelf = (x, z, rotY, title) => {
      const g = new THREE.Group();
      g.add(box(2.4, 2.2, 0.1, '#e5e7eb', 0, 0, -0.18)); // 뒤판
      g.add(box(0.06, 2.2, 0.45, '#e5e7eb', -1.18, 0, 0));
      g.add(box(0.06, 2.2, 0.45, '#e5e7eb', 1.18, 0, 0));
      for (const y of [0.4, 0.9, 1.4, 1.9]) {
        g.add(box(2.3, 0.03, 0.4, '#cbd5e1', 0, y, 0.03));
        for (let i = 0; i < 9; i++) g.add(box(0.2, 0.28, 0.16, colors[(i + Math.round(y * 10)) % colors.length], -1.0 + i * 0.25, y + 0.03, 0.12));
      }
      const t = label(title, { w: 1.3, h: 0.3, bg: '#166534', fg: '#fff', font: 'bold 70px sans-serif' });
      t.position.set(0, 2.42, 0.24);
      g.add(t);
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      w.add(g);
    };
    shelf(-2.3, -4.7, 0, '감기약');
    shelf(2.3, -4.7, 0, '소화제');
    shelf(-4.25, 0.5, Math.PI / 2, '밴드 · 연고');
    shelf(4.25, 0.5, -Math.PI / 2, '비타민');
    w.block(-4.25, 0.5, 0.6, 2.5);
    w.block(4.25, 0.5, 0.6, 2.5);

    // 계산대
    w.add(box(5, 1.0, 0.8, '#e2e8f0', 0, 0, -2.4));
    w.add(box(5.1, 0.06, 0.9, '#ffffff', 0, 1.0, -2.4));
    w.add(box(5, 0.25, 0.02, '#16a34a', 0, 0.6, -1.99));
    w.block(0, -3.4, 5.2, 2.6);
    w.add(box(0.4, 0.28, 0.3, '#374151', 1.6, 1.05, -2.5));

    const pharmacist = person({ coat: '#ffffff', shirt: '#ffffff', pants: '#475569', hair: '#1f2937' });
    pharmacist.position.set(0, 0, -3.3);
    w.addNpc('pharmacist', pharmacist, { stand: { x: 0, z: -1.2 }, face: { x: 0, z: 0 } });
    // 이름표
    pharmacist.add(box(0.12, 0.05, 0.01, '#16a34a', 0.13, 1.25, 0.15));

    // 약 봉투 (약사가 놓아 줘요)
    const bag = new THREE.Group();
    bag.add(box(0.36, 0.42, 0.14, '#ffffff', 0, 0, 0));
    bag.add(box(0.36, 0.06, 0.142, '#16a34a', 0, 0.3, 0));
    const bagLabel = label('약', { w: 0.24, h: 0.2, bg: '#ffffff', fg: '#166534', font: 'bold 44px sans-serif' });
    bagLabel.position.set(0, 0.16, 0.072);
    bag.add(bagLabel);
    bag.position.set(-0.5, 1.03, -2.2);
    bag.visible = false;
    w.add(bag);
    w.tappable(bag, 'medicine', { stand: { x: 0, z: -1.2 } });
    this.bag = bag;

    // 기다리는 의자
    w.add(box(1.6, 0.45, 0.5, '#94a3b8', -2.6, 0, 3.4));
    w.block(-2.6, 3.4, 1.6, 0.5);
    w.add(cyl(0.3, 0.25, 0.5, '#a16207', 3.6, 0, 3.4));
    w.add(k.sphere(0.4, '#4ade80', 3.6, 0.85, 3.4));

    return {
      spawn: { x: 0, z: 3.2, yaw: 0 },
      bounds: { minX: -4.4, maxX: 4.4, minZ: -4.9, maxZ: 3.9 },
      sky: '#e3f2ea',
    };
  },

  steps: {
    take: {
      start(g) {
        g.module.bag.visible = true;
      },
      hintTarget(g) {
        return g.module.bag;
      },
      tap(g, id) {
        if (id !== 'medicine') return;
        g.module.bag.visible = false;
        g.setInventory('💊 약 봉투');
        g.completeStep();
        return true;
      },
    },
  },
};
