// 1인칭 3D 세계
// - 화면을 끌면(밀면) 둘러봐요.
// - 바닥이나 물건을 누르면(클릭하면) 그쪽으로 걸어가요.
// - ◀ ▶ 버튼으로 돌아요. (키보드 걷기는 일부러 넣지 않았어요)
import * as THREE from 'three';

const EYE = 1.5;
const SPEED = 1.9; // 걷는 빠르기 (m/s)
const RADIUS = 0.3;
const GAP = 0.15; // 길 찾을 때 물건과 띄우는 여유

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.05, 200);
    this.camera.rotation.order = 'YXZ';

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a0, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(4, 10, 6);
    this.scene.add(sun);

    this.player = { pos: new THREE.Vector3(0, EYE, 0), yaw: 0, pitch: -0.05 };
    this.yawTarget = null;
    this.path = [];
    this.onArrive = null;
    this.frameHandlers = new Set();
    this.onTap = null; // (hit) => void
    this.time = 0;
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.locked = false; // true면 걷기·돌기 막기 (예: 대화 중이 아님, 필요 시)

    this._bindInput();
    this._resize();
    new ResizeObserver(() => this._resize()).observe(canvas);
    this.setActive(true);
  }

  // 화면에 안 보일 때는 그리기를 멈춰요 (태블릿 배터리 아끼기)
  setActive(on) {
    this.renderer.setAnimationLoop(on ? () => this._loop() : null);
  }

  // ── 장면 불러오기 ───────────────────────────────
  load(sceneModule, kitHelpers) {
    if (this.root) this.scene.remove(this.root);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.obstacles = [];
    this.floors = [];
    this.tappables = [];
    this.npcs = {};
    this.marker = null;
    this.clearHighlight();
    this.path = [];
    this.frameHandlers.clear();
    const info = sceneModule.build(kitHelpers, this);
    this.route = info.route || null;
    this.bounds = info.bounds; // {minX,maxX,minZ,maxZ}
    this.scene.background = new THREE.Color(info.sky || '#cfe6f7');
    this.scene.fog = new THREE.Fog(info.sky || '#cfe6f7', 18, 60);
    this.player.pos.set(info.spawn.x, EYE, info.spawn.z);
    this.player.yaw = info.spawn.yaw ?? 0;
    this.player.pitch = -0.05;
    this._makeMarker();
    return info;
  }

  add(obj) {
    this.root.add(obj);
    return obj;
  }
  addFloor(mesh) {
    this.root.add(mesh);
    this.floors.push(mesh);
    return mesh;
  }
  // 부딪히는 물건 (위에서 본 사각형)
  block(x, z, w, d) {
    this.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }
  // 누를 수 있는 물건
  tappable(obj, id, opts = {}) {
    obj.traverse((o) => (o.userData.tapId = id));
    obj.userData.tapId = id;
    obj.userData.tapOpts = opts; // { stand: {x,z} 걸어가서 설 곳 }
    this.tappables.push(obj);
    return obj;
  }
  addNpc(id, obj, { stand, face }) {
    this.root.add(obj);
    this.tappable(obj, 'npc:' + id, { stand });
    this.npcs[id] = { obj, stand, face, speaking: false };
    if (face) obj.lookAt(face.x, 0, face.z);
    return obj;
  }

  // 3D 사람 모형 대신 배경을 지운 직원 사진을 계산대 뒤에 세워요.
  // stand: { bottom: 계산대 높이(사진 아래 끝), top: 머리 위 높이, forward: 모형 자리에서 앞으로 나올 거리 }
  // 사진을 못 불러오면 3D 모형을 그대로 써요.
  useCutout(id, src, stand = {}) {
    const n = this.npcs[id];
    if (!n || !src) return Promise.resolve(false);
    const root = this.root;
    return new Promise((resolve) => {
      new THREE.TextureLoader().load(
        src,
        (tex) => {
          if (this.root !== root || this.npcs[id] !== n) return resolve(false); // 그사이 장면이 바뀜
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          const bottom = stand.bottom ?? 1.0;
          const top = stand.top ?? 1.74;
          const h = top - bottom;
          const w = h * (tex.image.width / tex.image.height);
          const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, depthWrite: false });
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
          pl.renderOrder = 2;
          pl.position.set(0, bottom + h / 2, stand.forward ?? 0.3);
          for (const c of n.obj.children) c.visible = false; // 모형은 숨기기만 (누르기·위치는 그대로)
          pl.userData.tapId = 'npc:' + id;
          n.obj.add(pl);
          n.obj.userData.head = null;
          n.obj.userData.mouth = null;
          n.obj.userData.headY = top + 0.12;
          n.cutout = pl;
          resolve(true);
        },
        undefined,
        () => resolve(false),
      );
    });
  }

  // ── 입력: 끌어서 둘러보기 + 눌러서 걷기 ───────────────
  _bindInput() {
    const c = this.canvas;
    let down = null;
    c.addEventListener('pointerdown', (e) => {
      if (down) return; // 두 번째 손가락은 무시
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.lx;
      const dy = e.clientY - down.ly;
      down.lx = e.clientX;
      down.ly = e.clientY;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down.moved = true;
      if (down.moved) {
        const k = e.pointerType === 'touch' ? 0.006 : 0.004;
        this.player.yaw += dx * k;
        this.player.pitch = THREE.MathUtils.clamp(this.player.pitch + dy * k * 0.7, -0.6, 0.35);
        this.yawTarget = null;
      }
    });
    const up = (e) => {
      if (!down || e.pointerId !== down.id) return;
      const wasTap = !down.moved && performance.now() - down.t < 600;
      down = null;
      if (wasTap) this._tap(e.clientX, e.clientY);
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', () => (down = null));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _tap(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects([...this.tappables, ...this.floors], true);
    const shown = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };
    for (const h of hits) {
      if (h.distance > 40) break;
      if (!shown(h.object)) continue; // 숨겨진 물건은 누를 수 없어요
      let o = h.object;
      while (o && !o.userData.tapId && o.parent) o = o.parent;
      if (o?.userData.tapId) {
        let root = o;
        while (root.parent && root.parent.userData.tapId === o.userData.tapId) root = root.parent;
        this.onTap?.({ kind: 'object', id: o.userData.tapId, object: root, point: h.point });
        return;
      }
      if (this.floors.includes(h.object)) {
        this.onTap?.({ kind: 'floor', point: h.point });
        return;
      }
    }
  }

  // ── 걷기 ──────────────────────────────────────
  walkTo(x, z, onArrive) {
    const p = this._clampToBounds(x, z);
    const from = { x: this.player.pos.x, z: this.player.pos.z };
    const pts = (this.route ? this.route(from, p) : [p]).map((q) => this._clampToBounds(q.x, q.z));
    // 물건을 돌아서 가는 길 찾기
    const full = [];
    let cur = from;
    for (const q of pts) {
      full.push(...(this._findPath(cur, q) || [q]));
      cur = q;
    }
    this.path = full;
    this._replanned = false;
    this.onArrive = onArrive || null;
    this.yawTarget = null;
    this._showMarker(p.x, p.z);
  }
  stop() {
    this.path = [];
    this.onArrive = null;
    this._hideMarker();
  }
  get walking() {
    return this.path.length > 0;
  }
  distTo(x, z) {
    return Math.hypot(this.player.pos.x - x, this.player.pos.z - z);
  }
  // 버튼으로 돌기 (부드럽게)
  turn(rad) {
    const base = this.yawTarget ?? this.player.yaw;
    this.yawTarget = base + rad;
  }
  faceTo(x, z) {
    const dx = x - this.player.pos.x;
    const dz = z - this.player.pos.z;
    let target = Math.atan2(-dx, -dz);
    // 가까운 쪽으로 돌기
    while (target - this.player.yaw > Math.PI) target -= Math.PI * 2;
    while (target - this.player.yaw < -Math.PI) target += Math.PI * 2;
    this.yawTarget = target;
  }

  _clampToBounds(x, z) {
    const b = this.bounds;
    if (!b) return { x, z };
    return {
      x: THREE.MathUtils.clamp(x, b.minX + RADIUS, b.maxX - RADIUS),
      z: THREE.MathUtils.clamp(z, b.minZ + RADIUS, b.maxZ - RADIUS),
    };
  }
  // ── 길 찾기 (격자 A*) ──────────────────────────────
  _grid() {
    if (this._g && this._g.obstacles === this.obstacles.length) return this._g;
    const b = this.bounds;
    const cs = 0.25;
    const nx = Math.ceil((b.maxX - b.minX) / cs);
    const nz = Math.ceil((b.maxZ - b.minZ) / cs);
    const free = new Uint8Array(nx * nz);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = b.minX + (i + 0.5) * cs;
        const z = b.minZ + (j + 0.5) * cs;
        free[j * nx + i] = x > b.minX + RADIUS && x < b.maxX - RADIUS && z > b.minZ + RADIUS && z < b.maxZ - RADIUS && !this._collides(x, z, GAP) ? 1 : 0;
      }
    this._g = { cs, nx, nz, free, obstacles: this.obstacles.length };
    return this._g;
  }
  _clearLine(a, b, extra = GAP) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.ceil(d / 0.1);
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      if (this._collides(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, extra)) return false;
    }
    return true;
  }
  _findPath(from, to) {
    if (!this.bounds || this._clearLine(from, to, 0.02)) return [to];
    const g = this._grid();
    const b = this.bounds;
    const cell = (p) => [
      Math.max(0, Math.min(g.nx - 1, Math.floor((p.x - b.minX) / g.cs))),
      Math.max(0, Math.min(g.nz - 1, Math.floor((p.z - b.minZ) / g.cs))),
    ];
    const center = (i, j) => ({ x: b.minX + (i + 0.5) * g.cs, z: b.minZ + (j + 0.5) * g.cs });
    // 막힌 칸이면 가장 가까운 빈칸으로
    const nearestFree = ([i, j]) => {
      if (g.free[j * g.nx + i]) return [i, j];
      for (let r = 1; r < 40; r++)
        for (let di = -r; di <= r; di++)
          for (const dj of [-r, r]) {
            for (const [a, c] of [[i + di, j + dj], [i + dj, j + di]]) {
              if (a >= 0 && c >= 0 && a < g.nx && c < g.nz && g.free[c * g.nx + a]) return [a, c];
            }
          }
      return null;
    };
    const s = nearestFree(cell(from));
    const t = nearestFree(cell(to));
    if (!s || !t) return null;
    const N = g.nx * g.nz;
    const gs = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const si = s[1] * g.nx + s[0];
    const ti = t[1] * g.nx + t[0];
    const h = (k) => Math.hypot((k % g.nx) - t[0], Math.floor(k / g.nx) - t[1]);
    // 작은 우선순위 큐
    const heap = [];
    const push = (k, f) => {
      heap.push([f, k]);
      let i = heap.length - 1;
      while (i > 0) {
        const pI = (i - 1) >> 1;
        if (heap[pI][0] <= heap[i][0]) break;
        [heap[pI], heap[i]] = [heap[i], heap[pI]];
        i = pI;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          const r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top[1];
    };
    gs[si] = 0;
    push(si, h(si));
    const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let found = false;
    while (heap.length) {
      const k = pop();
      if (k === ti) {
        found = true;
        break;
      }
      if (closed[k]) continue;
      closed[k] = 1;
      const ki = k % g.nx;
      const kj = Math.floor(k / g.nx);
      for (const [dx, dz, c] of dirs) {
        const a = ki + dx;
        const bb = kj + dz;
        if (a < 0 || bb < 0 || a >= g.nx || bb >= g.nz) continue;
        const n = bb * g.nx + a;
        if (!g.free[n] || closed[n]) continue;
        if (dx && dz && (!g.free[kj * g.nx + a] || !g.free[bb * g.nx + ki])) continue; // 모서리 끼임 방지
        const ng = gs[k] + c;
        if (ng < gs[n]) {
          gs[n] = ng;
          came[n] = k;
          push(n, ng + h(n));
        }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let k = ti; k !== -1; k = came[k]) cells.unshift(center(k % g.nx, Math.floor(k / g.nx)));
    const endFree = !this._collides(to.x, to.z);
    cells.push(endFree ? to : cells[cells.length - 1]);
    // 길 다듬기: 곧게 갈 수 있는 곳은 건너뛰어요
    const out = [];
    let a = from;
    let i = 0;
    while (i < cells.length) {
      let j = cells.length - 1;
      while (j > i && !this._clearLine(a, cells[j])) j--;
      out.push(cells[j]);
      a = cells[j];
      i = j + 1;
    }
    return out;
  }

  _collides(x, z, extra = 0) {
    const r = RADIUS + extra;
    for (const o of this.obstacles) {
      if (x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r) return true;
    }
    return false;
  }

  _move(dt) {
    if (!this.path.length) return;
    const target = this.path[0];
    const p = this.player.pos;
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < (this.path.length > 1 ? 0.03 : 0.08)) {
      this.path.shift();
      if (!this.path.length) {
        this._hideMarker();
        const cb = this.onArrive;
        this.onArrive = null;
        cb?.();
      }
      return;
    }
    // 걷는 방향을 바라보기
    let want = Math.atan2(-dx, -dz);
    while (want - this.player.yaw > Math.PI) want -= Math.PI * 2;
    while (want - this.player.yaw < -Math.PI) want += Math.PI * 2;
    this.player.yaw += (want - this.player.yaw) * Math.min(1, dt * 5);

    const step = Math.min(dist, SPEED * dt);
    const nx = p.x + (dx / dist) * step;
    const nz = p.z + (dz / dist) * step;
    if (!this._collides(nx, nz)) {
      p.x = nx;
      p.z = nz;
    } else if (!this._collides(nx, p.z)) {
      p.x = nx;
    } else if (!this._collides(p.x, nz)) {
      p.z = nz;
    } else if (!this._replanned) {
      // 막혔어요: 한 번 길을 다시 찾아봐요
      this._replanned = true;
      const goal = this.path[this.path.length - 1];
      this.path = this._findPath({ x: p.x, z: p.z }, goal) || [];
    } else {
      // 그래도 막히면 그 자리에서 멈춰요
      this.path = [];
      this._hideMarker();
      const cb = this.onArrive;
      this.onArrive = null;
      cb?.({ blocked: true });
    }
    // 걸을 때 살짝 흔들림
    p.y = EYE + Math.sin(this.time * 9) * 0.015;
  }

  // ── 눌렀을 때 표시와 반짝이는 도움 표시 ─────────────
  _makeMarker() {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.32, 32),
      new THREE.MeshBasicMaterial({ color: 0x2f6fde, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    this.root.add(ring);
    this.marker = ring;
  }
  _showMarker(x, z) {
    this.marker.position.set(x, 0.02, z);
    this.marker.visible = true;
  }
  _hideMarker() {
    if (this.marker) this.marker.visible = false;
  }

  // 반짝이는 화살표와 바닥 원 (2단계 힌트)
  highlight(target) {
    this.clearHighlight();
    const g = new THREE.Group();
    const color = 0xffb703;
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), new THREE.MeshBasicMaterial({ color }));
    arrow.rotation.x = Math.PI;
    g.add(arrow);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.5, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(g);
    this.scene.add(ring);
    let pos;
    let glowObj = null;
    if (target.isObject3D) {
      glowObj = target;
      const b = new THREE.Box3().setFromObject(target);
      pos = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y + 0.35, (b.min.z + b.max.z) / 2);
      ring.position.set(pos.x, 0.03, pos.z);
      ring.visible = false;
      // 물건을 반짝이게
      const saved = [];
      target.traverse((o) => {
        if (o.isMesh && o.material?.emissive) {
          saved.push([o, o.material]);
          o.material = o.material.clone();
        }
      });
      this._glow = saved;
    } else {
      pos = new THREE.Vector3(target.x, 1.2, target.z);
      ring.position.set(target.x, 0.03, target.z);
    }
    g.position.copy(pos);
    this._hl = { g, ring, base: pos.y, glowObj };
  }
  clearHighlight() {
    if (this._hl) {
      this.scene.remove(this._hl.g);
      this.scene.remove(this._hl.ring);
      this._hl = null;
    }
    if (this._glow) {
      for (const [o, m] of this._glow) {
        o.material.dispose();
        o.material = m;
      }
      this._glow = null;
    }
  }

  // ── 말풍선 위치 계산 ───────────────────────────────
  screenPos(vec3) {
    const v = vec3.clone().project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return {
      x: r.left + ((v.x + 1) / 2) * r.width,
      y: r.top + ((1 - v.y) / 2) * r.height,
      visible: v.z < 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1,
    };
  }
  npcHeadPos(id) {
    const n = this.npcs[id];
    if (!n) return null;
    const p = new THREE.Vector3();
    n.obj.getWorldPosition(p);
    p.y += n.obj.userData.headY || 1.9;
    return p;
  }
  setSpeaking(id, on) {
    if (this.npcs[id]) this.npcs[id].speaking = on;
  }

  // 화면 단순하게: 목표의 위치와 크기
  goalPoint(target) {
    if (target?.isObject3D) {
      const b = new THREE.Box3().setFromObject(target);
      if (b.isEmpty()) return null;
      const size = b.getSize(new THREE.Vector3());
      return { point: b.getCenter(new THREE.Vector3()), radius: Math.max(0.5, Math.max(size.x, size.y, size.z) * 0.6) };
    }
    if (target && 'x' in target) return { point: new THREE.Vector3(target.x, 0.9, target.z), radius: 0.8 };
    return null;
  }

  onFrame(fn) {
    this.frameHandlers.add(fn);
    return () => this.frameHandlers.delete(fn);
  }

  // ── 매 프레임 ─────────────────────────────────────
  _loop() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;
    if (!this.root) return;
    this._move(dt);
    if (this.yawTarget != null) {
      const d = this.yawTarget - this.player.yaw;
      this.player.yaw += this.reduceMotion ? d : d * Math.min(1, dt * 6);
      if (Math.abs(d) < 0.002) this.yawTarget = null;
    }
    const cam = this.camera;
    cam.position.copy(this.player.pos);
    cam.rotation.y = this.player.yaw;
    cam.rotation.x = this.player.pitch;

    // NPC: 숨쉬기 + 말할 때 고개·입 움직임
    for (const n of Object.values(this.npcs)) {
      const head = n.obj.userData.head;
      const mouth = n.obj.userData.mouth;
      if (head) head.position.y = 1.62 + Math.sin(this.time * 2) * 0.008 + (n.speaking ? Math.abs(Math.sin(this.time * 9)) * 0.02 : 0);
      if (mouth) mouth.scale.y = n.speaking ? 1 + Math.abs(Math.sin(this.time * 14)) * 3 : 1;
    }
    if (this._hl) {
      const s = Math.sin(this.time * 4);
      this._hl.g.position.y = this._hl.base + s * 0.1;
      this._hl.g.rotation.y += dt * 2;
      this._hl.ring.scale.setScalar(1 + s * 0.12);
      if (this._glow) {
        const k = 0.35 + 0.3 * (s + 1);
        for (const [o] of this._glow) o.material.emissive.setRGB(k, k * 0.75, 0);
      }
    }
    if (this.marker?.visible) this.marker.rotation.z += dt;
    for (const fn of this.frameHandlers) fn(dt, this.time);
    this.renderer.render(this.scene, cam);
  }

  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // 세로 화면(태블릿 세워 들기)에서도 너무 좁아 보이지 않게
    this.camera.fov = w < h ? 80 : 68;
    this.camera.updateProjectionMatrix();
  }
}
