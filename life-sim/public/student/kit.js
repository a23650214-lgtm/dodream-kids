// 3D 도형 도우미: 상자·원기둥 같은 기본 도형으로 물건과 사람을 만들어요.
// (외부 3D 모델 파일을 쓰지 않아서 저작권·브랜드 걱정이 없어요)
import * as THREE from 'three';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02, ...opts }));
  }
  return matCache.get(key);
}

// 상자: 바닥 중심(x, z), 바닥 높이 y 기준
export function box(w, h, d, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y + h / 2, z);
  return m;
}

export function cyl(rTop, rBot, h, color, x = 0, y = 0, z = 0, seg = 16, opts) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat(color, opts));
  m.position.set(x, y + h / 2, z);
  return m;
}

export function sphere(r, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat(color, opts));
  m.position.set(x, y, z);
  return m;
}

// 글자 판: 한국어 글자를 캔버스로 그려 붙여요
export function label(text, { w = 2, h = 0.5, bg = '#ffffff', fg = '#1f2a37', font = 'bold 72px sans-serif', border } = {}) {
  const c = document.createElement('canvas');
  const scale = 256;
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = 12;
    g.strokeRect(6, 6, c.width - 12, c.height - 12);
  }
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lines = String(text).split('\n');
  const lh = c.height / lines.length;
  lines.forEach((ln, i) => g.fillText(ln, c.width / 2, lh * i + lh / 2 + 4));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: bg === 'transparent' }));
  m.userData.redraw = (newText, newBg = bg, newFg = fg) => {
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = newBg;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = newFg;
    g.font = font;
    const ls = String(newText).split('\n');
    const lh2 = c.height / ls.length;
    ls.forEach((ln, i) => g.fillText(ln, c.width / 2, lh2 * i + lh2 / 2 + 4));
    tex.needsUpdate = true;
  };
  return m;
}

// 사람(NPC): 머리 위치는 userData.headY
export function person({ shirt = '#3b82f6', pants = '#334155', skin = '#f2c9a0', hair = '#2b2118', apron, hat, coat, cap } = {}) {
  const g = new THREE.Group();
  // 다리
  g.add(box(0.16, 0.8, 0.2, pants, -0.11, 0, 0));
  g.add(box(0.16, 0.8, 0.2, pants, 0.11, 0, 0));
  // 몸통
  const torso = box(0.5, 0.62, 0.28, coat || shirt, 0, 0.8, 0);
  g.add(torso);
  if (apron) g.add(box(0.44, 0.5, 0.02, apron, 0, 0.78, 0.15));
  // 팔
  g.add(box(0.12, 0.58, 0.14, coat || shirt, -0.32, 0.84, 0));
  g.add(box(0.12, 0.58, 0.14, coat || shirt, 0.32, 0.84, 0));
  g.add(sphere(0.065, skin, -0.32, 0.82, 0));
  g.add(sphere(0.065, skin, 0.32, 0.82, 0));
  // 목과 머리
  g.add(cyl(0.07, 0.07, 0.08, skin, 0, 1.42, 0));
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  head.add(sphere(0.17, skin));
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.178, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(hair));
  hairCap.rotation.x = -0.25;
  head.add(hairCap);
  // 눈과 입 (친근한 얼굴)
  head.add(sphere(0.022, '#1f2a37', -0.06, 0.02, 0.155));
  head.add(sphere(0.022, '#1f2a37', 0.06, 0.02, 0.155));
  const mouth = box(0.07, 0.018, 0.01, '#b4534b', 0, -0.075, 0.158);
  head.add(mouth);
  // 볼
  head.add(sphere(0.025, '#f5a3a3', -0.1, -0.03, 0.135));
  head.add(sphere(0.025, '#f5a3a3', 0.1, -0.03, 0.135));
  if (hat) {
    head.add(cyl(0.18, 0.18, 0.1, hat, 0, 0.1, 0));
    head.add(box(0.36, 0.02, 0.18, hat, 0, 0.1, 0.12));
  }
  if (cap) {
    head.add(cyl(0.19, 0.2, 0.14, cap, 0, 0.08, 0));
    head.add(box(0.3, 0.025, 0.16, '#1f2a37', 0, 0.08, 0.15));
    head.add(box(0.08, 0.06, 0.01, '#f2c14e', 0, 0.16, 0.2));
  }
  g.add(head);
  g.userData.head = head;
  g.userData.mouth = mouth;
  g.userData.headY = 1.95;
  return g;
}

// 바닥 타일 무늬
export function floorTexture(c1 = '#e9e4d8', c2 = '#e0dacb', tiles = 8) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const s = 256 / tiles;
  for (let i = 0; i < tiles; i++)
    for (let j = 0; j < tiles; j++) {
      g.fillStyle = (i + j) % 2 ? c1 : c2;
      g.fillRect(i * s, j * s, s, s);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function floor(w, d, color, x = 0, z = 0, texture) {
  const material = texture
    ? new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95 })
    : mat(color);
  if (texture) texture.repeat.set(w / 2, d / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0, z);
  return m;
}
