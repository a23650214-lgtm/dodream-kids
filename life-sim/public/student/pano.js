// 360도 사진 세계 (스트리트뷰 방식)
// - 위치마다 360도 사진(가로:세로 = 2:1)을 구 안쪽에 입혀요. 화면을 밀면 둘러봐요.
// - 바닥의 이동 표시를 누르면 다음 위치 사진으로 부드럽게 넘어가요.
// - 물건은 사진 위에 겹친 투명한 '누를 수 있는 영역'이에요. 위치는 scenes/*.json 에 있어요.
// - 직원은 가상 인물 영상(idle / talk)이에요. 영상이 없으면 예전 3D 캐릭터를 보여 줘요.
// - 사진이 없으면 '사진을 넣어 주세요' 자리 표시를 보여 주고, 누를 영역을 눈에 보이게 그려요.
// 장면 진행(game.js)이 쓰는 기능은 3D 세계(world.js)와 같은 이름으로 맞췄어요.
import * as THREE from 'three';
import { person } from './kit.js';

const EYE = 1.5;
const R_SPHERE = 50;
const D_AREA = 6; // 누를 영역을 놓는 거리 (m)
const D_NPC = 3; // 직원 영상을 놓는 거리 (m)
const FADE_MS = 750;
const DEG = Math.PI / 180;
const MAX_TEX = 8192;

// 사진 좌표(도) → 구 안쪽 방향 (위치 묶음 기준)
export function localDir(yawDeg, pitchDeg) {
  const y = yawDeg * DEG;
  const p = pitchDeg * DEG;
  return new THREE.Vector3(-Math.cos(y) * Math.cos(p), Math.sin(p), -Math.sin(y) * Math.cos(p));
}
// 방향 → 사진 좌표(도)
export function dirToDeg(d) {
  const v = d.clone().normalize();
  return { yaw: Math.atan2(-v.z, -v.x) / DEG, pitch: Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)) / DEG };
}

export class PanoWorld {
  constructor(canvas, { edit = false } = {}) {
    this.canvas = canvas;
    this.edit = edit;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.maxTex = Math.min(this.renderer.capabilities.maxTextureSize || 4096, MAX_TEX);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1f2937');
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a0, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(4, 10, 6);
    this.scene.add(sun);
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 200);
    this.camera.rotation.order = 'YXZ';
    this.player = { pos: new THREE.Vector3(0, EYE, 0), yaw: 0, pitch: -0.05 };
    this.yawTarget = null;
    this.pitchTarget = null;
    this.frameHandlers = new Set();
    this.onTap = null;
    this.onNodeChange = null; // (nodeId) => void (편집 화면용)
    this.time = 0;
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.npcs = {};
    this.nodes = {};
    this.nodeId = null;
    this._walk = null;
    this._queue = [];
    this._bindInput();
    this._resize();
    new ResizeObserver(() => this._resize()).observe(canvas);
    this.setActive(true);
  }

  setActive(on) {
    this.active = on;
    this.renderer.setAnimationLoop(on ? () => this._loop() : null);
  }

  // ── 장면 불러오기 ───────────────────────────────
  async load(cfg) {
    if (this.root) {
      this.scene.remove(this.root);
      for (const v of this._videos || []) v.pause();
    }
    this.cfg = cfg;
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.nodes = {};
    this.npcs = {};
    this._videos = [];
    this.clearHighlight();
    this.frameHandlers.clear();
    this._walk = null;
    this._queue = [];
    const ids = Object.keys(cfg.nodes);
    await Promise.all(ids.map((id, i) => this._buildNode(id, cfg.nodes[id], i)));
    this._showNode(cfg.start || ids[0]);
    const n = this.nodes[this.nodeId];
    this.player.pos.copy(n.center);
    this._lookDeg(n.cfg.startYaw ?? 0, n.cfg.startPitch ?? -10, true);
    return { placeholders: ids.filter((id) => this.nodes[id].placeholder) };
  }

  _buildNode(id, nc, index) {
    const pos = nc.pos || [0, -index * 3];
    const center = new THREE.Vector3(pos[0], EYE, pos[1]);
    const group = new THREE.Group();
    group.position.copy(center);
    group.rotation.y = -Math.PI / 2 + (nc.heading || 0) * DEG;
    group.visible = false;
    this.root.add(group);
    group.updateMatrixWorld(true);
    const node = { id, cfg: nc, center, group, links: [], areas: [], npc: null, placeholder: true };
    this.nodes[id] = node;

    // 360도 사진 구
    const geo = new THREE.SphereGeometry(R_SPHERE, 64, 32);
    geo.scale(-1, 1, 1);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false, transparent: true, opacity: 1 });
    const sphere = new THREE.Mesh(geo, mat);
    sphere.renderOrder = -10;
    group.add(sphere);
    node.sphere = sphere;

    // 이동 표시
    for (const l of nc.links || []) {
      const arrow = this._makeArrow(l.label || this.cfg.nodes[l.to]?.name || '');
      const d = localDir(l.yaw, Math.min(-8, l.pitch ?? -24));
      const t = EYE / -d.y;
      arrow.position.copy(d.multiplyScalar(Math.min(t, 6)));
      arrow.position.y = -EYE + 0.02;
      const h = arrow.position.clone().setY(0);
      arrow.rotation.y = Math.atan2(-h.x, -h.z);
      arrow.userData.link = l;
      group.add(arrow);
      node.links.push(arrow);
    }

    // 누를 수 있는 영역
    for (const a of nc.areas || []) {
      const mesh = this._makeArea(a);
      node.areas.push(mesh);
      group.add(mesh);
    }

    // 단계에 맞춰 나타나는 물건 (약 봉투, 쟁반, 신호등 불빛 …)
    node.props = [];
    for (const pc of nc.props || []) this._buildProp(node, pc);

    // 직원
    if (nc.npc) this._buildNpc(node, nc.npc);

    return this._loadPhoto(node);
  }

  _loadPhoto(node) {
    const nc = node.cfg;
    return new Promise((resolve) => {
      const done = (tex, placeholder) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        node.sphere.material.map = tex;
        node.sphere.material.needsUpdate = true;
        node.placeholder = placeholder;
        this._refreshAreaLook(node);
        resolve();
      };
      if (!nc.photo) return done(this._placeholderTexture(node), true);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, this.maxTex / img.naturalWidth);
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        this._applyBlur(c, nc.blur || []);
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        done(tex, false);
      };
      img.onerror = () => done(this._placeholderTexture(node), true);
      img.src = nc.photo;
    });
  }

  // 로고·얼굴 가리기: 사진의 해당 부분을 모자이크로 바꿔요 (원본 파일은 그대로)
  _applyBlur(c, list) {
    const ctx = c.getContext('2d');
    for (const b of list) {
      const w = (b.w / 360) * c.width;
      const h = (b.h / 180) * c.height;
      const x = (b.yaw / 360 + 0.5) * c.width - w / 2;
      const y = (0.5 - b.pitch / 180) * c.height - h / 2;
      const sw = Math.max(1, Math.round(w / 16));
      const sh = Math.max(1, Math.round(h / 16));
      const tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      tmp.getContext('2d').drawImage(c, x, y, w, h, 0, 0, sw, sh);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.filter = 'blur(2px)';
      ctx.drawImage(tmp, 0, 0, sw, sh, x, y, w, h);
      ctx.restore();
    }
  }

  // 사진이 없을 때 보이는 자리 표시 (각도 눈금이 있어서 위치 맞추기에도 써요)
  _placeholderTexture(node) {
    const W = 4096;
    const H = 2048;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#e8edf3');
    sky.addColorStop(0.5, '#d5dde7');
    sky.addColorStop(0.5, '#b9b3a6');
    sky.addColorStop(1, '#8f897c');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // 눈금 (30도마다)
    g.strokeStyle = 'rgba(30,41,59,.18)';
    g.lineWidth = 3;
    g.fillStyle = 'rgba(30,41,59,.55)';
    g.font = 'bold 40px sans-serif';
    g.textAlign = 'center';
    for (let yaw = -180; yaw <= 180; yaw += 30) {
      const x = (yaw / 360 + 0.5) * W;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, H);
      g.stroke();
      g.fillText(`${yaw > 0 ? '+' : ''}${yaw}°`, Math.min(W - 60, Math.max(60, x)), H / 2 + 120);
    }
    for (let p = -60; p <= 60; p += 30) {
      const y = (0.5 - p / 180) * H;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    // 안내 글 (앞·옆·뒤 네 곳)
    const file = node.cfg.photo || '(사진 경로 없음)';
    for (const yaw of [0, 90, -90, 180]) {
      const x = (yaw / 360 + 0.5) * W;
      for (const dx of yaw === 180 ? [-W, 0] : [0]) {
        const cx = x + dx;
        g.fillStyle = 'rgba(255,255,255,.92)';
        g.strokeStyle = 'rgba(30,41,59,.35)';
        g.lineWidth = 4;
        const bw = 720;
        const bh = 290;
        g.beginPath();
        g.roundRect(cx - bw / 2, H * 0.475 - bh / 2, bw, bh, 36);
        g.fill();
        g.stroke();
        g.fillStyle = '#1e293b';
        g.font = 'bold 64px sans-serif';
        g.fillText('📷 사진을 넣어 주세요', cx, H * 0.475 - 50);
        g.font = 'bold 52px sans-serif';
        g.fillStyle = '#2563eb';
        g.fillText(node.cfg.name || node.id, cx, H * 0.475 + 25);
        g.font = '38px sans-serif';
        g.fillStyle = '#475569';
        g.fillText(file, cx, H * 0.475 + 95);
      }
    }
    return new THREE.CanvasTexture(c);
  }

  _makeArrow(label) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const g = c.getContext('2d');
    const draw = (color) => {
      g.clearRect(0, 0, 256, 320);
      g.fillStyle = 'rgba(0,0,0,.28)';
      g.beginPath();
      g.arc(128, 128, 116, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 12;
      g.strokeStyle = color;
      g.beginPath();
      g.arc(128, 128, 104, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(128, 46);
      g.lineTo(206, 150);
      g.lineTo(160, 150);
      g.lineTo(160, 206);
      g.lineTo(96, 206);
      g.lineTo(96, 150);
      g.lineTo(50, 150);
      g.closePath();
      g.fill();
      if (label) {
        g.font = 'bold 50px sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 10;
        g.strokeStyle = 'rgba(0,0,0,.6)';
        g.strokeText(label, 128, 300);
        g.fillStyle = '#fff';
        g.fillText(label, 128, 300);
      }
      tex.needsUpdate = true;
    };
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    draw('#ffffff');
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 1.0),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, side: THREE.DoubleSide }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.z = 0.1;
    mesh.renderOrder = 5;
    const g2 = new THREE.Group();
    g2.add(mesh);
    g2.userData.kind = 'link';
    g2.userData.mesh = mesh;
    g2.userData.draw = draw;
    return g2;
  }

  _makeArea(a) {
    const w = 2 * D_AREA * Math.tan((a.w / 2) * DEG);
    const h = 2 * D_AREA * Math.tan((a.h / 2) * DEG);
    const c = document.createElement('canvas');
    const k = 256 / Math.max(w, h);
    c.width = Math.max(64, Math.round(w * k));
    c.height = Math.max(64, Math.round(h * k));
    const g = c.getContext('2d');
    g.lineWidth = 10;
    g.strokeStyle = '#ffffff';
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.beginPath();
    g.roundRect(6, 6, c.width - 12, c.height - 12, 18);
    g.fill();
    g.stroke();
    g.font = `bold ${Math.round(Math.min(c.width, c.height) * 0.22)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(0,0,0,.6)';
    g.strokeText(a.label || a.id, c.width / 2, c.height / 2);
    g.fillStyle = '#fff';
    g.fillText(a.label || a.id, c.width / 2, c.height / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false }),
    );
    mesh.renderOrder = 4;
    mesh.position.copy(localDir(a.yaw, a.pitch).multiplyScalar(D_AREA));
    mesh.lookAt(0, 0, 0);
    mesh.userData = { kind: 'area', id: a.id, area: a };
    return mesh;
  }

  // 물건 그림: 배경을 지운 이미지(PNG/WebP)를 사진 속 자리에 세우거나(서 있는 물건) 눕혀요(flat: 계산대 위 봉투).
  // { id, img, yaw: 각도, dist: 거리(m), y: 아래 끝 높이(m), h: 높이(m) 또는 w: 너비(m), flat, tap: 누를 수 있음, hidden: 처음엔 숨김 }
  _buildProp(node, pc) {
    const group = new THREE.Group();
    group.visible = false;
    group.userData = { kind: pc.tap ? 'area' : 'prop', id: pc.id, prop: true, hidden: Boolean(pc.hidden), area: pc };
    node.group.add(group);
    if (pc.tap) node.areas.push(group);
    else node.props.push(group);
    new THREE.TextureLoader().load(pc.img, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const aspect = tex.image.width / tex.image.height;
      const h = pc.h ?? (pc.w ? pc.w / aspect : 0.3);
      const w = pc.w ?? h * aspect;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, depthWrite: false, opacity: 1 });
      if (pc.glow) mat.color.setScalar(pc.glow);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      pl.renderOrder = 3;
      pl.userData = group.userData;
      const flat = localDir(pc.yaw, 0).setY(0).normalize().multiplyScalar(pc.dist ?? 2);
      const y = (pc.y ?? 1) - EYE;
      if (pc.flat) {
        pl.position.set(flat.x, y + 0.005, flat.z);
        pl.rotation.order = 'YXZ';
        pl.rotation.y = Math.atan2(-flat.x, -flat.z);
        pl.rotation.x = -Math.PI / 2;
      } else {
        pl.position.set(flat.x, y + h / 2, flat.z);
        pl.lookAt(new THREE.Vector3(0, y + h / 2, 0));
      }
      group.add(pl);
    });
  }
  setProp(id, on) {
    for (const n of Object.values(this.nodes)) {
      for (const g of [...n.props, ...n.areas]) {
        if (g.userData.id !== id || !g.userData.prop) continue;
        g.userData.hidden = !on;
        g.visible = on && n.id === this.nodeId;
      }
    }
  }

  // 사진이 있으면 영역을 투명하게, 사진이 없거나 편집 화면이면 보이게
  _refreshAreaLook(node) {
    for (const m of node.areas) {
      if (m.userData.prop) continue;
      m.userData.baseOpacity = node.placeholder || this.edit ? 0.9 : 0;
      m.material.opacity = m.userData.baseOpacity;
    }
  }

  // ── 직원 (가상 인물 영상 또는 3D 캐릭터) ────────────────
  _buildNpc(node, nc) {
    const holder = { id: nc.id, node: node.id, cfg: nc, speaking: false };
    node.npc = holder;
    const dir = localDir(nc.yaw ?? 0, nc.pitch ?? 0);
    // 영상
    const mkVideo = (src) => {
      const v = document.createElement('video');
      v.src = src;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.crossOrigin = 'anonymous';
      v.preload = 'auto';
      this._videos.push(v);
      return v;
    };
    const ready = (v) =>
      new Promise((res) => {
        if (!v) return res(false);
        v.addEventListener('loadeddata', () => res(true), { once: true });
        v.addEventListener('error', () => res(false), { once: true });
        setTimeout(() => res(v.readyState >= 2), 6000);
      });
    const idle = nc.idle ? mkVideo(nc.idle) : null;
    const talk = nc.talk ? mkVideo(nc.talk) : null;

    // 영상이 준비되기 전에는 3D 캐릭터를 세워 둬요
    this._useFallbackNpc(node, holder, dir);
    // 사진에서 배경을 지운 사람 그림이 있으면 계산대 자리에 세워요 (대화 화면의 사진과 같은 사람)
    if (nc.cutoutSrc) this._useCutoutNpc(node, holder, nc);

    Promise.all([ready(idle), ready(talk)]).then(([okIdle, okTalk]) => {
      if (!okIdle && !okTalk) return; // 영상이 없으면 3D 캐릭터 그대로
      const vi = okIdle ? idle : talk;
      const vt = okTalk ? talk : idle;
      const ti = new THREE.VideoTexture(vi);
      const tt = new THREE.VideoTexture(vt);
      for (const t of [ti, tt]) t.colorSpace = THREE.SRGBColorSpace;
      // 배경색(예: "#00ff00")을 화면 색 그대로의 값으로 읽어요
      const keyed = nc.keyColor ? hexToVec3(nc.keyColor) : null;
      const material = keyed ? chromaMaterial(ti, keyed, nc.keyStrength ?? 0.32) : new THREE.MeshBasicMaterial({ map: ti, transparent: true });
      const aspect = (vi.videoWidth || 9) / (vi.videoHeight || 16);
      const h = 2 * D_NPC * Math.tan(((nc.size ?? 44) / 2) * DEG);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), material);
      plane.renderOrder = 2;
      const local = dir.clone().multiplyScalar(D_NPC);
      plane.position.copy(node.group.localToWorld(local));
      plane.lookAt(node.center);
      plane.userData.tapId = 'npc:' + nc.id;
      plane.userData.tapOpts = { stand: { x: node.center.x, z: node.center.z } };
      plane.userData.headTop = h * 0.42;
      plane.visible = holder.obj.visible;
      this.root.remove(holder.obj);
      this.root.add(plane);
      holder.obj = plane;
      holder.video = { vi, vt, ti, tt, material, keyed };
      this._setNpcTexture(holder);
      vi.play().catch(() => {});
      if (vt !== vi) vt.play().catch(() => {});
      this.npcs[nc.id].obj = plane;
    });
  }

  _useCutoutNpc(node, holder, nc) {
    const st = nc.stand || {};
    new THREE.TextureLoader().load(
      nc.cutoutSrc,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const bottom = st.bottom ?? 0.96;
        const top = st.top ?? 1.72;
        const h = top - bottom;
        const w = h * (tex.image.width / tex.image.height);
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, depthWrite: false });
        // 사진마다 방향이 달라서, 보이는 자리(위치)마다 그 사진 기준 각도로 따로 세워요
        const make = (viewNode, yaw, dist) => {
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
          pl.renderOrder = 2;
          const flat = localDir(yaw, 0).setY(0).normalize().multiplyScalar(dist);
          const wp = viewNode.group.localToWorld(flat);
          pl.position.set(wp.x, bottom + h / 2, wp.z);
          pl.lookAt(viewNode.center.x, bottom + h / 2, viewNode.center.z);
          pl.userData.tapId = 'npc:' + holder.id;
          pl.userData.tapOpts = { stand: { x: node.center.x, z: node.center.z } };
          pl.userData.headTop = h / 2 + 0.05;
          pl.userData.cutout = true;
          pl.userData.viewNode = viewNode.id;
          pl.visible = this.nodeId === viewNode.id;
          return pl;
        };
        const plane = make(node, nc.yaw ?? 0, st.distance ?? 1.8);
        holder.extra = [];
        for (const [vid, v] of Object.entries(nc.visibleFrom || {})) {
          const vn = this.nodes[vid];
          if (!vn) continue;
          const pl = make(vn, v.yaw, v.distance);
          this.root.add(pl);
          holder.extra.push(pl);
        }
        this.root.remove(holder.obj);
        this.root.add(plane);
        holder.obj = plane;
        this.npcs[holder.id].obj = plane;
      },
      undefined,
      () => console.warn('사람 그림을 불러오지 못했어요. 3D 캐릭터로 보여 줘요:', nc.cutoutSrc),
    );
  }

  _useFallbackNpc(node, holder, dir) {
    const f = holder.cfg.fallback || {};
    const p = person({ shirt: f.shirt, apron: f.apron, hair: f.hair, pants: f.pants, cap: f.cap });
    const flat = dir.clone().setY(0).normalize().multiplyScalar(f.distance ?? 2.6);
    const wp = node.group.localToWorld(flat);
    p.position.set(wp.x, 0, wp.z);
    p.lookAt(node.center.x, 0, node.center.z);
    p.traverse((o) => (o.userData.tapId = 'npc:' + holder.id));
    p.userData.tapId = 'npc:' + holder.id;
    p.userData.tapOpts = { stand: { x: node.center.x, z: node.center.z } };
    p.visible = false;
    this.root.add(p);
    holder.obj = p;
    this.npcs[holder.id] = { obj: p, stand: { x: node.center.x, z: node.center.z }, node: node.id, holder, speaking: false };
  }

  _setNpcTexture(holder) {
    const v = holder.video;
    if (!v) return;
    const tex = holder.speaking ? v.tt : v.ti;
    if (v.keyed) v.material.uniforms.map.value = tex;
    else {
      v.material.map = tex;
      v.material.needsUpdate = true;
    }
    // 말을 시작할 때 처음부터 재생하면 더 자연스러워요
    if (holder.speaking && v.vt !== v.vi) {
      try {
        v.vt.currentTime = 0;
      } catch {}
    }
  }

  // ── 입력: 끌어서 둘러보기 + 눌러서 이동 ───────────────
  _bindInput() {
    const c = this.canvas;
    let down = null;
    c.addEventListener('pointerdown', (e) => {
      if (down) return;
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
        const k = (this.camera.fov / 70) * (e.pointerType === 'touch' ? 0.006 : 0.004);
        this.player.yaw += dx * k;
        this.player.pitch = THREE.MathUtils.clamp(this.player.pitch + dy * k * 0.8, -1.1, 0.9);
        this.yawTarget = null;
        this.pitchTarget = null;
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

  _rayFrom(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.raycaster.ray;
  }

  // 화면의 한 점 → 지금 사진의 좌표(도)
  degAt(clientX, clientY) {
    const ray = this._rayFrom(clientX, clientY);
    const n = this.nodes[this.nodeId];
    const inv = new THREE.Quaternion().copy(n.group.quaternion).invert();
    return dirToDeg(ray.direction.clone().applyQuaternion(inv));
  }
  centerDeg() {
    const r = this.canvas.getBoundingClientRect();
    return this.degAt(r.left + r.width / 2, r.top + r.height / 2);
  }

  _tap(clientX, clientY) {
    if (this._walk) return;
    const n = this.nodes[this.nodeId];
    this._rayFrom(clientX, clientY);
    const objs = [...n.links, ...n.areas];
    const npc = n.npc && this.npcs[n.npc.id];
    if (npc) objs.push(npc.obj);
    const hits = this.raycaster.intersectObjects(objs, true);
    const deg = this.degAt(clientX, clientY);
    for (const h of hits) {
      let o = h.object;
      let hiddenHit = false;
      for (let q = o; q; q = q.parent) if (!q.visible) hiddenHit = true;
      if (hiddenHit) continue;
      while (o && !o.userData.kind && !o.userData.tapId && o.parent) o = o.parent;
      if (o.userData.kind === 'link') {
        const to = this.nodes[o.userData.link.to];
        if (this.edit) return this.goTo(to.id);
        this.onTap?.({ kind: 'floor', point: new THREE.Vector3(to.center.x, 0, to.center.z), deg });
        return;
      }
      if (o.userData.kind === 'area') {
        o.userData.tapOpts = { stand: { x: n.center.x, z: n.center.z } };
        this.onTap?.({ kind: 'object', id: o.userData.id, object: o, point: h.point, deg });
        return;
      }
      if (o.userData.tapId) {
        let root = o;
        while (root.parent && root.parent.userData.tapId === o.userData.tapId) root = root.parent;
        this.onTap?.({ kind: 'object', id: o.userData.tapId, object: root, point: h.point, deg });
        return;
      }
    }
    if (this.edit) this.onTap?.({ kind: 'empty', deg });
  }

  // ── 이동 ──────────────────────────────────────
  _nearestNode(x, z) {
    let best = null;
    let bd = Infinity;
    for (const n of Object.values(this.nodes)) {
      const d = Math.hypot(n.center.x - x, n.center.z - z);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }
  // 위치 사이 길 (이동 표시를 따라가요)
  _path(fromId, toId) {
    if (fromId === toId) return [];
    const prev = { [fromId]: null };
    const q = [fromId];
    while (q.length) {
      const cur = q.shift();
      for (const l of this.nodes[cur].cfg.links || []) {
        if (l.to in prev || !this.nodes[l.to]) continue;
        prev[l.to] = cur;
        if (l.to === toId) {
          const out = [toId];
          let p = cur;
          while (p !== fromId) {
            out.unshift(p);
            p = prev[p];
          }
          return out;
        }
        q.push(l.to);
      }
    }
    return null;
  }
  walkTo(x, z, onArrive) {
    const target = this._nearestNode(x, z);
    const path = this._path(this.nodeId, target.id);
    if (!path) return;
    this._queue = path;
    this._onArrive = onArrive || null;
    if (!this._walk) this._nextHop();
  }
  goTo(id, onArrive) {
    const n = this.nodes[id];
    if (n) this.walkTo(n.center.x, n.center.z, onArrive);
  }
  _nextHop() {
    const to = this._queue.shift();
    if (!to) {
      const cb = this._onArrive;
      this._onArrive = null;
      cb?.();
      return;
    }
    const from = this.nodes[this.nodeId];
    const next = this.nodes[to];
    const link = (from.cfg.links || []).find((l) => l.to === to);
    // 이동 표시 방향으로 조금 걸어 들어가면서 다음 사진이 서서히 나타나요
    let dir;
    if (link) {
      dir = localDir(link.yaw, 0).applyQuaternion(from.group.quaternion).setY(0).normalize();
      this.faceTo(this.player.pos.x + dir.x, this.player.pos.z + dir.z);
    } else dir = next.center.clone().sub(from.center).setY(0).normalize();
    this._setHotVisible(from, false);
    next.group.visible = true;
    next.group.position.copy(this.player.pos);
    next.sphere.material.opacity = 0;
    next.sphere.renderOrder = -5;
    for (const o of [...next.links, ...next.areas]) o.visible = false;
    this._walk = { from, next, link, dir, t0: performance.now(), start: this.player.pos.clone() };
  }
  _stepWalk() {
    const w = this._walk;
    // 움직임 줄이기: 확대·걸어 들어가기 없이 바로 다음 사진으로 바꿔요
    const k = this.reduceMotion ? 1 : Math.min(1, (performance.now() - w.t0) / FADE_MS);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    if (!this.reduceMotion) {
      this.player.pos.copy(w.start).addScaledVector(w.dir, e * 1.2);
      w.next.group.position.copy(this.player.pos);
      w.next.sphere.material.opacity = e;
      this.camera.fov = this._baseFov * (1 - 0.12 * Math.sin(Math.PI * k));
      this.camera.updateProjectionMatrix();
    }
    if (k >= 1) {
      this._walk = null;
      w.next.sphere.renderOrder = -10;
      this._showNode(w.next.id);
      this.player.pos.copy(w.next.center);
      const look = w.link?.lookYaw ?? w.next.cfg.startYaw;
      if (look != null) this._lookDeg(look, w.link?.lookPitch ?? w.next.cfg.startPitch ?? -10, true);
      this.camera.fov = this._baseFov;
      this.camera.updateProjectionMatrix();
      if (this._hlTarget) this.highlight(this._hlTarget);
      this._nextHop();
    }
  }
  _showNode(id) {
    for (const n of Object.values(this.nodes)) {
      n.group.visible = n.id === id;
      n.group.position.copy(n.center);
      n.sphere.material.opacity = 1;
      this._setHotVisible(n, n.id === id);
    }
    // 직원은 자기 자리에서 보이고, 설정에 적은 곳(visibleFrom)에서도 멀리 보여요
    for (const npc of Object.values(this.npcs)) {
      npc.obj.visible = npc.node === id;
      for (const pl of npc.holder?.extra || []) pl.visible = pl.userData.viewNode === id;
    }
    this.nodeId = id;
    this.onNodeChange?.(id);
  }
  _setHotVisible(n, on) {
    for (const o of [...n.links, ...n.areas, ...n.props]) o.visible = on && !o.userData.hidden;
    const npc = n.npc && this.npcs[n.npc.id];
    if (npc && !on) npc.obj.visible = false;
    if (!on) for (const nn of Object.values(this.npcs)) for (const pl of nn.holder?.extra || []) if (pl.userData.viewNode === n.id) pl.visible = false;
  }
  stop() {
    this._queue = [];
    this._onArrive = null;
  }
  get walking() {
    return !!this._walk || this._queue.length > 0;
  }
  distTo(x, z) {
    return Math.hypot(this.player.pos.x - x, this.player.pos.z - z);
  }
  turn(rad) {
    const base = this.yawTarget ?? this.player.yaw;
    this.yawTarget = base + rad;
  }
  faceTo(x, z, y) {
    const dx = x - this.player.pos.x;
    const dz = z - this.player.pos.z;
    if (Math.hypot(dx, dz) < 1e-4) return;
    let target = Math.atan2(-dx, -dz);
    while (target - this.player.yaw > Math.PI) target -= Math.PI * 2;
    while (target - this.player.yaw < -Math.PI) target += Math.PI * 2;
    this.yawTarget = target;
    if (y != null) this.pitchTarget = THREE.MathUtils.clamp(Math.atan2(y - this.player.pos.y, Math.hypot(dx, dz)), -0.9, 0.7);
  }
  faceToPoint(p) {
    this.faceTo(p.x, p.z, p.y);
  }
  // 지금 사진의 좌표(도)를 바라보기
  _lookDeg(yawDeg, pitchDeg, instant) {
    const n = this.nodes[this.nodeId];
    const d = localDir(yawDeg, pitchDeg).applyQuaternion(n.group.quaternion);
    const yaw = Math.atan2(-d.x, -d.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1));
    if (instant) {
      this.player.yaw = yaw;
      this.player.pitch = pitch;
      this.yawTarget = null;
      this.pitchTarget = null;
    } else {
      const p = this.player.pos;
      this.faceTo(p.x + d.x, p.z + d.z, p.y + d.y);
    }
  }
  // 직원 쪽 보기 (영상이면 가운데, 3D 캐릭터면 얼굴 높이)
  faceNpc(id) {
    const n = this.npcs[id];
    if (!n || n.node !== this.nodeId) return;
    const p = n.obj.getWorldPosition(new THREE.Vector3());
    if (n.obj.userData.headTop == null) p.y += 1.45;
    this.faceTo(p.x, p.z, p.y);
  }
  lookAtDeg(yawDeg, pitchDeg = 0) {
    this._lookDeg(yawDeg, pitchDeg, false);
  }

  // ── 2단계 힌트: 반짝이기 ─────────────────────────────
  // target: 누를 영역 mesh / 직원 obj / { node: '위치 id' } / {x, z}
  // 지금 위치에 없으면 그쪽으로 가는 이동 표시를 반짝여요. (돌아보기까지 여기서 해요 → true)
  highlight(target) {
    this.clearHighlight(true);
    this._hlTarget = target;
    let nodeId = null;
    let obj = null;
    if (target?.isObject3D) {
      obj = target;
      if (target.userData.kind === 'area') nodeId = Object.values(this.nodes).find((n) => n.areas.includes(target))?.id;
      else nodeId = Object.values(this.npcs).find((n) => n.obj === target || n.holder?.obj === target)?.node;
    } else if (target?.node) nodeId = target.node;
    else if (target && 'x' in target) nodeId = this._nearestNode(target.x, target.z).id;
    if (!nodeId) return true;
    if (nodeId !== this.nodeId) {
      const path = this._path(this.nodeId, nodeId);
      const arrow = path && this.nodes[this.nodeId].links.find((a) => a.userData.link.to === path[0]);
      if (arrow) {
        this._hl = { arrow };
        arrow.userData.draw('#ffb703');
        const p = arrow.getWorldPosition(new THREE.Vector3());
        this.faceTo(p.x, p.z, p.y + 0.6);
      }
      return true;
    }
    if (obj) {
      // 화살표(원뿔)를 위에 띄워요
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), new THREE.MeshBasicMaterial({ color: 0xffb703, depthTest: false }));
      cone.rotation.x = Math.PI;
      cone.renderOrder = 6;
      const b = new THREE.Box3().setFromObject(obj);
      const top = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y + 0.25, (b.min.z + b.max.z) / 2);
      cone.position.copy(top);
      this.scene.add(cone);
      this._hl = { cone, obj, base: top.y };
      const c = b.getCenter(new THREE.Vector3());
      this.faceTo(c.x, c.z, c.y);
    }
    return true;
  }
  // 화면 단순하게: 목표가 화면 어디쯤인지 (지금 위치에 없으면 그쪽으로 가는 이동 표시)
  goalPoint(target) {
    let nodeId = null;
    let obj = null;
    if (target?.isObject3D) {
      obj = target;
      if (target.userData.kind === 'area') nodeId = Object.values(this.nodes).find((n) => n.areas.includes(target))?.id;
      else nodeId = Object.values(this.npcs).find((n) => n.obj === target || n.holder?.obj === target)?.node;
    } else if (target?.node) nodeId = target.node;
    else if (target && 'x' in target) nodeId = this._nearestNode(target.x, target.z).id;
    if (!nodeId || this._walk) return null;
    if (nodeId !== this.nodeId) {
      const path = this._path(this.nodeId, nodeId);
      const arrow = path && this.nodes[this.nodeId].links.find((a) => a.userData.link.to === path[0]);
      return arrow ? { point: arrow.getWorldPosition(new THREE.Vector3()), radius: 0.9 } : null;
    }
    if (!obj) return null;
    const b = new THREE.Box3().setFromObject(obj);
    const size = b.getSize(new THREE.Vector3());
    return { point: b.getCenter(new THREE.Vector3()), radius: Math.max(size.x, size.y, size.z) * 0.6 };
  }
  clearHighlight(keepTarget) {
    if (!keepTarget) this._hlTarget = null;
    if (!this._hl) return;
    if (this._hl.arrow) this._hl.arrow.userData.draw('#ffffff');
    if (this._hl.cone) this.scene.remove(this._hl.cone);
    if (this._hl.obj?.userData.kind === 'area' && !this._hl.obj.userData.prop) {
      this._hl.obj.material.color.set('#ffffff');
      this._hl.obj.material.opacity = this._hl.obj.userData.baseOpacity;
    }
    this._hl = null;
  }

  // 누를 영역 찾기 (장면 설정에서 씀)
  area(id) {
    for (const n of Object.values(this.nodes)) {
      const a = n.areas.find((m) => m.userData.id === id);
      if (a) return a;
    }
    return null;
  }

  // ── 말풍선 위치 ───────────────────────────────────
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
    if (!n || !n.obj.visible || this._walk) return null;
    const p = new THREE.Vector3();
    n.obj.getWorldPosition(p);
    if (n.obj.userData.headTop != null) p.y += n.obj.userData.headTop;
    else p.y += 1.9;
    return p;
  }
  setSpeaking(id, on) {
    const n = this.npcs[id];
    if (!n) return;
    n.speaking = on;
    if (n.holder) {
      n.holder.speaking = on;
      this._setNpcTexture(n.holder);
    }
  }

  onFrame(fn) {
    this.frameHandlers.add(fn);
    return () => this.frameHandlers.delete(fn);
  }

  _loop() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;
    if (!this.root || !this.nodeId) return;
    if (this._walk) this._stepWalk();
    if (this.yawTarget != null) {
      const d = this.yawTarget - this.player.yaw;
      this.player.yaw += this.reduceMotion ? d : d * Math.min(1, dt * 6);
      if (Math.abs(d) < 0.002) this.yawTarget = null;
    }
    if (this.pitchTarget != null) {
      const d = this.pitchTarget - this.player.pitch;
      this.player.pitch += this.reduceMotion ? d : d * Math.min(1, dt * 5);
      if (Math.abs(d) < 0.002) this.pitchTarget = null;
    }
    const cam = this.camera;
    cam.position.copy(this.player.pos);
    cam.rotation.y = this.player.yaw;
    cam.rotation.x = this.player.pitch;

    // 3D 캐릭터(영상이 없을 때): 숨쉬기 + 말할 때 입 움직임
    for (const n of Object.values(this.npcs)) {
      const head = n.obj.userData.head;
      const mouth = n.obj.userData.mouth;
      if (head) head.position.y = 1.62 + Math.sin(this.time * 2) * 0.008 + (n.speaking ? Math.abs(Math.sin(this.time * 9)) * 0.02 : 0);
      if (mouth) mouth.scale.y = n.speaking ? 1 + Math.abs(Math.sin(this.time * 14)) * 3 : 1;
    }
    if (this._hl) {
      const s = Math.sin(this.time * 4);
      if (this._hl.cone) {
        this._hl.cone.position.y = this._hl.base + s * 0.06;
        this._hl.cone.rotation.y += dt * 2;
      }
      if (this._hl.arrow) this._hl.arrow.scale.setScalar(1 + 0.12 * (s + 1));
      if (this._hl.obj?.userData.kind === 'area' && !this._hl.obj.userData.prop) {
        this._hl.obj.material.color.set('#ffb703');
        this._hl.obj.material.opacity = 0.55 + 0.4 * (s + 1) / 2;
      }
    }
    for (const fn of this.frameHandlers) fn(dt, this.time);
    this.renderer.render(this.scene, cam);
  }

  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this._baseFov = w < h ? 85 : 70;
    this.camera.fov = this._baseFov;
    this.camera.updateProjectionMatrix();
  }
}

function hexToVec3(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

// 초록(또는 지정한 색) 배경을 투명하게 만드는 크로마키 재질 (영상 색을 그대로 화면에 그려요)
function chromaMaterial(map, keyColor, strength) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: map }, keyColor: { value: keyColor }, similarity: { value: strength }, smoothness: { value: 0.08 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform sampler2D map; uniform vec3 keyColor; uniform float similarity; uniform float smoothness; varying vec2 vUv;
      vec2 rgb2uv(vec3 c){ return vec2(c.r*-0.169 + c.g*-0.331 + c.b*0.5 + 0.5, c.r*0.5 + c.g*-0.419 + c.b*-0.081 + 0.5); }
      void main(){
        vec4 c = texture2D(map, vUv);
        float d = distance(rgb2uv(c.rgb), rgb2uv(keyColor));
        float a = smoothstep(similarity, similarity + smoothness, d);
        // 가장자리의 초록 기운 줄이기
        vec3 rgb = c.rgb;
        float g = max(0.0, rgb.g - max(rgb.r, rgb.b));
        rgb.g -= g * (1.0 - a) ;
        gl_FragColor = vec4(rgb, a * c.a);
      }`,
  });
}
