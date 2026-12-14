// 🚦 신호등·횡단보도 장면
// 1) 빨간불에 기다리기 2) 초록불에 건너기 3) 길을 잃었을 때 경찰관이나 가게 직원 찾기 4) 도움 요청하기
// 모르는 사람의 차에는 타지 않아요.
import * as THREE from 'three';

const ROAD_N = -4; // 찻길 북쪽 끝
const ROAD_S = 4; // 찻길 남쪽 끝

function walkerIcon(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#111';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = color;
  g.beginPath();
  g.arc(64, 26, 13, 0, Math.PI * 2);
  g.fill();
  g.fillRect(50, 42, 28, 44);
  g.fillRect(50, 84, 11, 34);
  g.fillRect(67, 84, 11, 34);
  g.fillRect(38, 46, 10, 30);
  g.fillRect(80, 46, 10, 30);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default {
  id: 'crosswalk',
  npcNames: { stranger: '모르는 사람' },
  build(k, w) {
    const { box, cyl, sphere, label, person, floor } = k;
    // 바닥: 남쪽 인도, 찻길, 북쪽 인도
    w.addFloor(floor(30, 6, '#c9c4bb', 0, 7));
    w.addFloor(floor(30, 8, '#4b5563', 0, 0));
    w.addFloor(floor(30, 9, '#d6d0c4', 0, -8.5));
    w.add(box(30, 0.14, 0.3, '#e5e1d8', 0, 0, ROAD_S + 0.15));
    w.add(box(30, 0.14, 0.3, '#e5e1d8', 0, 0, ROAD_N - 0.15));
    // 차선
    for (let x = -14; x < 15; x += 3) w.add(box(1.6, 0.01, 0.12, '#facc15', x, 0.005, 0));
    // 횡단보도 줄무늬
    for (let z = -3.4; z <= 3.4; z += 0.85) w.add(box(3.6, 0.012, 0.45, '#ffffff', 0, 0.006, z));
    // 멈춤선
    w.add(box(0.2, 0.012, 3.8, '#ffffff', -2.6, 0.006, 1.9));
    w.add(box(0.2, 0.012, 3.8, '#ffffff', 2.6, 0.006, -1.9));

    // 보행 신호등 (건너편, 나를 보고 있어요)
    const pole = (x, z, rot) => {
      const g = new THREE.Group();
      g.add(cyl(0.07, 0.07, 2.4, '#6b7280', 0, 0, 0));
      g.add(box(0.5, 0.95, 0.3, '#1f2937', 0, 2.3, 0));
      const red = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), new THREE.MeshBasicMaterial({ map: walkerIcon('#ff3b30') }));
      red.position.set(0, 3.0, 0.16);
      const green = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), new THREE.MeshBasicMaterial({ map: walkerIcon('#22e06b') }));
      green.position.set(0, 2.55, 0.16);
      g.add(red, green);
      g.position.set(x, 0, z);
      g.rotation.y = rot;
      w.add(g);
      return { red, green };
    };
    this.lights = [pole(2.5, ROAD_N - 0.6, 0), pole(-2.5, ROAD_S + 0.6, Math.PI)];
    // 신호 남은 시간 막대
    this.timerBar = w.add(box(0.06, 0.6, 0.02, '#22e06b', 2.8, 2.25, ROAD_N - 0.43));
    this.timerBar.visible = false;

    // 차들
    const car = (color, x, z, dir) => {
      const g = new THREE.Group();
      g.add(box(2.2, 0.6, 1.1, color, 0, 0.25, 0));
      g.add(box(1.2, 0.5, 1.0, color, -0.1, 0.85, 0));
      g.add(box(1.22, 0.38, 1.02, '#bfe3f5', -0.1, 0.9, 0, { transparent: true, opacity: 0.8 }));
      for (const [wx, wz] of [[-0.7, 0.55], [0.7, 0.55], [-0.7, -0.55], [0.7, -0.55]]) {
        const wheel = cyl(0.25, 0.25, 0.18, '#111827', 0, 0, 0, 14);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.25, wz);
        g.add(wheel);
      }
      g.position.set(x, 0, z);
      g.userData.dir = dir;
      if (dir < 0) g.rotation.y = Math.PI;
      w.add(g);
      return g;
    };
    this.cars = [car('#ef4444', -12, 2, 1), car('#3b82f6', 3, 2, 1), car('#f59e0b', 10, -2, -1), car('#10b981', -4, -2, -1)];

    // 북쪽 가게들
    const shop = (x, z, wdt, color, title) => {
      w.add(box(wdt, 3.4, 3, color, x, 0, z));
      const t = w.add(label(title, { w: wdt * 0.7, h: 0.55, bg: '#ffffff', fg: '#1f2a37', font: 'bold 90px sans-serif' }));
      t.position.set(x, 2.8, z + 1.52);
      w.add(box(wdt * 0.5, 2.1, 0.05, '#bfe3f5', x, 0, z + 1.52, { transparent: true, opacity: 0.6 }));
      w.block(x, z, wdt, 3);
    };
    shop(-8, -11, 4.5, '#dbeafe', '경찰 안내소');
    shop(0, -11, 4.5, '#fde68a', '빵집');
    shop(8, -11, 4.5, '#fce7f3', '문구점');
    const police = person({ shirt: '#1e3a8a', pants: '#1e293b', cap: '#1e3a8a' });
    police.position.set(-8, 0, -8.4);
    w.addNpc('police', police, { stand: { x: -8, z: -6.8 }, face: { x: -8, z: 0 } });
    const clerk = person({ shirt: '#ffffff', apron: '#ec4899', hair: '#3b2a1e' });
    clerk.position.set(8, 0, -8.4);
    w.addNpc('shopkeeper', clerk, { stand: { x: 8, z: -6.8 }, face: { x: 8, z: 0 } });

    // 모르는 사람의 차 (타지 않아요)
    const strangerCar = car('#6b7280', 5.2, -3.2, 1);
    strangerCar.userData.parked = true;
    w.tappable(strangerCar, 'strangerCar', { stand: { x: 4.6, z: -4.8 } });
    const stranger = person({ shirt: '#4b5563', hair: '#111827' });
    stranger.position.set(5.5, 0, -4.6);
    stranger.scale.setScalar(0.98);
    w.addNpc('stranger', stranger, { stand: { x: 4.6, z: -5.6 }, face: { x: 0, z: 0 } });
    this.strangerCar = strangerCar;

    // 나무와 가로등
    for (const x of [-12, -4, 4, 12]) {
      w.add(cyl(0.12, 0.15, 1.4, '#92400e', x, 0, 8.6));
      w.add(sphere(0.8, '#4ade80', x, 2.0, 8.6));
    }
    w.block(-14.5, 0, 1, 30);
    w.add(box(30, 3, 0.2, '#e7e2d6', 0, 0, 9.9)); // 남쪽 담장

    this.setLight('red');
    const self = this;
    w.onFrame((dt) => {
      for (const c of self.cars) {
        if (c.userData.parked) continue;
        const dir = c.userData.dir;
        // 보행자 초록불이면 횡단보도 앞에서 멈춰요
        const stopX = dir > 0 ? -4.2 : 4.2;
        const before = dir > 0 ? c.position.x < stopX && c.position.x > stopX - 3 : c.position.x > stopX && c.position.x < stopX + 3;
        const speed = self.light === 'green' && before ? 0 : 6;
        c.position.x += dir * speed * dt;
        if (c.position.x > 16) c.position.x = -16;
        if (c.position.x < -16) c.position.x = 16;
      }
      // 빨간불일 때 찻길(횡단보도)에 들어가면 막아요
      if (self.light === 'red' && w.player.pos.z < ROAD_S + 0.3 && w.player.pos.z > ROAD_N) {
        w.stop();
        w.player.pos.z = ROAD_S + 0.35;
      }
    });

    return {
      spawn: { x: -0.5, z: 6.0, yaw: 0 },
      bounds: { minX: -14, maxX: 14, minZ: -9.4, maxZ: 9.5 },
      sky: '#cfe6f7',
      // 찻길을 건널 때는 횡단보도로만 걸어가요
      route(from, to) {
        const fromSouth = from.z > ROAD_S - 0.5;
        const toSouth = to.z > ROAD_S - 0.5;
        const toNorth = to.z < ROAD_N + 0.5;
        const fromNorth = from.z < ROAD_N + 0.5;
        if ((fromSouth && toSouth) || (fromNorth && toNorth)) return [to];
        const x = Math.max(-1.4, Math.min(1.4, from.x));
        if (fromSouth) {
          const end = toNorth ? to : { x: Math.max(-1.4, Math.min(1.4, to.x)), z: Math.min(to.z, ROAD_N - 0.6) };
          return [{ x, z: ROAD_S + 0.4 }, { x, z: ROAD_N - 0.6 }, end];
        }
        return [{ x, z: ROAD_N - 0.6 }, { x, z: ROAD_S + 0.4 }, to];
      },
    };
  },

  setLight(color) {
    this.light = color;
    for (const l of this.lights) {
      l.red.material.color.set(color === 'red' ? '#ffffff' : '#333333');
      l.green.material.color.set(color === 'green' ? '#ffffff' : '#333333');
    }
  },

  steps: {
    waitRed: {
      start(g) {
        const m = g.module;
        m.setLight('red');
        const token = g.token;
        // 안내가 끝나고 조금 기다리면 초록불로 바뀌어요
        m.redTimer = setTimeout(() => {
          if (token !== g.token) return;
          m.setLight('green');
          g.completeStep();
        }, 15000);
      },
      floorTap(g, p) {
        if (p.z < ROAD_S - 0.2) {
          g.wrongAction('빨간불이에요. 건너지 않아요. 초록불이 될 때까지 기다려요.');
          return true;
        }
      },
    },
    crossGreen: {
      start(g) {
        g.module.setLight('green');
      },
      hintTarget: () => ({ x: 0, z: ROAD_N - 1.2 }),
      tick(g) {
        if (g.world.player.pos.z < ROAD_N - 0.4) g.completeStep();
      },
    },
    findHelper: {
      start(g) {
        g.npcSay('stranger', '얘야, 길 잃었니? 차에 타. 데려다줄게.');
      },
      hintTarget(g) {
        return g.world.npcs.police.obj;
      },
      floorTap(g, p) {
        if (p.z > ROAD_N - 0.3) return true; // 다시 찻길로 가지 않아요
      },
      instantTap(g, id) {
        if (id === 'strangerCar') {
          g.wrongAction('모르는 사람의 차에는 타지 않아요. 경찰관이나 가게 직원에게 도움을 받아요.', { level: 2 });
          return true;
        }
      },
      npcTap(g, npcId) {
        if (npcId === 'stranger') {
          g.wrongAction('모르는 사람을 따라가지 않아요. 경찰관이나 가게 직원에게 가요.', { level: 2 });
          return true;
        }
      },
      tick(g) {
        for (const id of ['police', 'shopkeeper']) {
          const n = g.world.npcs[id];
          if (g.world.distTo(n.stand.x, n.stand.z) < 1.0 && !g.world.walking) {
            g.activeNpc = id;
            g.completeStep();
            return;
          }
        }
      },
    },
    askHelp: {
      floorTap(g, p) {
        if (p.z > ROAD_N - 0.3) return true;
      },
    },
  },
};
