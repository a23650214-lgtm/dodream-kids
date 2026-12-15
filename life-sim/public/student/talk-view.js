// 대화 화면: 계산대(약국은 약사 앞)에 도착하면 직원 사진이 화면 가득 나와요.
// - 사진은 얼굴 위치(focus)를 기준으로 맞춰요. 세로 화면(휴대폰)에서도 얼굴이 잘리지 않아요.
// - 가만히 있을 때: 아주 천천히 커졌다 작아지는 '숨쉬기' 효과 / 말할 때: 살짝 더 확대
//   (감각 설정 '움직임 줄이기'가 켜져 있으면 효과를 모두 꺼요 → #play.calm)
// - 같은 이름의 영상(…_idle.mp4, …_talk.mp4)이 있으면 사진 대신 영상을 틀어요.

const FADE_MS = 600;

async function exists(url) {
  if (!url) return false;
  try {
    const r = await fetch(url, { method: 'HEAD' });
    return r.ok && !/text\/html/.test(r.headers.get('content-type') || '');
  } catch {
    return false;
  }
}

export class TalkView {
  constructor(play) {
    this.play = play;
    const el = document.createElement('div');
    el.id = 'talkView';
    el.className = 'talk-view hidden';
    el.innerHTML = `<div class="tv-bg"></div><div class="tv-frame"><div class="tv-zoom"><div class="tv-breath">
      <img class="tv-img" alt="" draggable="false" />
      <video class="tv-vid idle" muted loop playsinline preload="auto"></video>
      <video class="tv-vid talk" muted loop playsinline preload="auto"></video>
    </div></div></div>`;
    // 3D 화면 바로 위, 다른 버튼들보다는 아래에 둬요
    play.querySelector('#pano').after(el);
    this.el = el;
    this.img = el.querySelector('.tv-img');
    this.vIdle = el.querySelector('.tv-vid.idle');
    this.vTalk = el.querySelector('.tv-vid.talk');
    this.people = {}; // npcId → { person, ready }
    this.npcId = null;
    this.active = false;
    this.speaking = false;
    this.geo = null;
    addEventListener('resize', () => this.active && this.layout());
  }

  // 장면을 열 때: 직원 id마다 사진(과 영상)을 정해 둬요
  setPeople(map) {
    this.exit({ instant: true });
    this.people = {};
    for (const [npcId, person] of Object.entries(map || {})) {
      const entry = { person, video: null, size: null };
      entry.ready = (async () => {
        const img = new Image();
        img.src = person.photo;
        await img.decode().catch(() => {});
        entry.size = { w: img.naturalWidth || 1184, h: img.naturalHeight || 756 };
        const [okI, okT] = await Promise.all([exists(person.video?.idle), exists(person.video?.talk)]);
        if (okI || okT) entry.video = { idle: okI ? person.video.idle : person.video.talk, talk: okT ? person.video.talk : person.video.idle };
      })();
      this.people[npcId] = entry;
    }
  }
  has(npcId) {
    return Boolean(this.people[npcId]);
  }

  async enter(npcId) {
    const entry = this.people[npcId];
    if (!entry) return false;
    if (this.active && this.npcId === npcId) return 'already';
    await entry.ready;
    this.npcId = npcId;
    this.entry = entry;
    const p = entry.person;
    this.img.src = p.photo;
    this.el.querySelector('.tv-bg').style.backgroundImage = `url("${p.photo}")`;
    const useVid = Boolean(entry.video);
    this.el.classList.toggle('has-video', useVid);
    if (useVid) {
      if (this.vIdle.getAttribute('src') !== entry.video.idle) this.vIdle.src = entry.video.idle;
      if (this.vTalk.getAttribute('src') !== entry.video.talk) this.vTalk.src = entry.video.talk;
      this.vIdle.play().catch(() => {});
      this.vTalk.play().catch(() => {});
    }
    this.active = true;
    this.play.classList.add('talking');
    this.el.classList.remove('hidden');
    this.layout();
    void this.el.offsetWidth;
    this.el.classList.add('on');
    this.setSpeaking(this.speaking);
    clearTimeout(this._hideT);
    return true;
  }

  exit({ instant } = {}) {
    if (!this.active && !instant) return;
    this.active = false;
    this.play.classList.remove('talking');
    this.el.classList.remove('on', 'speaking');
    clearTimeout(this._hideT);
    const hide = () => {
      if (this.active) return;
      this.el.classList.add('hidden');
      this.vIdle.pause();
      this.vTalk.pause();
    };
    if (instant || this.play.classList.contains('calm')) hide();
    else this._hideT = setTimeout(hide, FADE_MS);
  }

  setSpeaking(on) {
    this.speaking = on;
    this.el.classList.toggle('speaking', on && this.active);
  }

  // 얼굴이 잘 보이게 사진 위치와 크기를 정해요
  layout() {
    const e = this.entry;
    if (!e?.size) return;
    const p = e.person;
    const W = this.play.clientWidth;
    const H = this.play.clientHeight;
    const { w: iw, h: ih } = e.size;
    const portrait = W < H;
    // 가로 화면: 꽉 채우는 크기보다 조금 크게 (숨쉬기 효과로 가장자리가 보이지 않게)
    // 세로 화면: 얼굴이 너무 크지 않게 화면 높이의 3/4 정도로 (남는 곳은 흐린 사진이 채워요)
    const s = portrait ? Math.max((W * 1.9) / iw, (H * 0.74) / ih) : Math.max(W / iw, H / ih) * 1.06;
    const fw = iw * s;
    const fh = ih * s;
    const fx = p.focus.x * fw;
    const fy = p.focus.y * fh;
    const faceR = ((p.faceH ?? 0.2) * fh) / 2;
    const bar = this.play.querySelector('#taskBar')?.getBoundingClientRect();
    let barBottom = bar ? bar.bottom - this.play.getBoundingClientRect().top : 130;
    // 휴대폰: 할 일 칸 아래 버튼 줄까지 피해요
    const corner = this.play.querySelector('.corner')?.getBoundingClientRect();
    if (W <= 520 && corner) barBottom = Math.max(barBottom, corner.bottom - this.play.getBoundingClientRect().top);
    // 얼굴은 가로 가운데(가로 화면은 원래 구도에 가깝게), 세로는 할 일 칸 바로 아래
    const targetX = portrait ? W * 0.5 : Math.min(W * 0.62, Math.max(W * 0.38, fx));
    const targetY = Math.max(barBottom + faceR * 1.25, H * 0.3);
    let left = targetX - fx;
    let top = targetY - fy;
    left = Math.min(0, Math.max(W - fw, left));
    if (!portrait) top = Math.max(H - fh, top); // 가로 화면은 아래를 꼭 채워요 (빈 곳은 흐린 사진이 채워요)
    const frame = this.el.querySelector('.tv-frame');
    frame.style.width = `${fw}px`;
    frame.style.height = `${fh}px`;
    frame.style.left = `${left}px`;
    frame.style.top = `${top}px`;
    const origin = `${fx}px ${fy}px`;
    this.el.querySelector('.tv-zoom').style.transformOrigin = origin;
    this.el.querySelector('.tv-breath').style.transformOrigin = origin;
    this.geo = { faceX: left + fx, faceY: top + fy, faceR, W, H, barBottom };
  }

  // 말풍선 자리: 얼굴 옆(넓은 쪽) → 자리가 없으면 얼굴 아래
  bubbleSpot(bw, bh) {
    const g = this.geo;
    if (!g) return null;
    const gap = g.faceR * 1.15 + 16;
    // 큰 화면: 왼쪽 버튼 줄(쉬기·소리 줄이기)을 가리지 않게 그 오른쪽부터 써요
    const corner = this.play.querySelector('.corner')?.getBoundingClientRect();
    const leftLimit = g.W > 520 && corner ? corner.right - this.play.getBoundingClientRect().left + 12 : 8;
    const roomR = g.W - (g.faceX + gap);
    const roomL = g.faceX - gap - leftLimit;
    const minTop = g.barBottom + 10;
    // 얼굴 옆 자리가 260px 이상이면 옆에 (말풍선 폭을 자리에 맞춰 줄여요)
    if (Math.max(roomR, roomL) >= 260) {
      const right = roomR >= roomL;
      const maxW = Math.min(440, Math.floor((right ? roomR : roomL) - 8));
      const w = Math.min(bw, maxW);
      const x = right ? g.faceX + gap : g.faceX - gap - w;
      const y = Math.max(minTop, g.faceY - g.faceR * 0.9);
      return { x: Math.max(leftLimit, Math.min(g.W - w - 8, x)), y, side: right ? 'right' : 'left', maxW };
    }
    const y = Math.max(minTop, g.faceY + g.faceR * 1.25);
    return { x: Math.max(leftLimit, Math.min(g.W - bw - 8, g.faceX - bw / 2)), y, side: 'below' };
  }
}

// 장면 설정의 people에서 이번에 나올 사람을 골라요
// ctx: { level, personality, override } — override는 주소의 ?clerk=busy 같은 값(시연·점검용)
export function pickPerson(role, ctx = {}) {
  if (!role?.variants) return null;
  const v = role.variants;
  if (ctx.override && v[ctx.override]) return { id: ctx.override, ...v[ctx.override] };
  for (const [id, p] of Object.entries(v)) {
    const w = p.when;
    if (!w) continue;
    const lvOk = !w.levels || w.levels.includes(ctx.level);
    const peOk = !w.personality || w.personality === ctx.personality;
    if (lvOk && peOk) return { id, ...p };
  }
  const d = role.default && v[role.default] ? role.default : Object.keys(v)[0];
  return { id: d, ...v[d] };
}
