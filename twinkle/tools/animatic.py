import numpy as np, subprocess, wave, math, random, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

IMG = sys.argv[1]; OUT = sys.argv[2]; WORK = os.path.dirname(OUT) or '.'
W, H, FPS = 1080, 1920, 30
BPM = 104; BEAT = 60 / BPM; NB = 48
TAIL = 1.4; DUR = NB * BEAT + TAIL
SR = 44100

def load(n): return np.asarray(Image.open(f'{IMG}/{n}.webp').convert('RGB'), np.float32)
s1, s1lit, s3end = load(6), load(7), load(8)
s2, s4, s5, s6 = load(5), load(3), load(2), load(1)
SH, SW = s1.shape[:2]
yy, xx = np.mgrid[0:SH, 0:SW].astype(np.float32)

def blob(cx, cy, r):
    return np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * r * r))[..., None]

# ---------- star events (beat, x, y) on scene1 composition ----------
STARS = [(1, 308, 542), (5, 243, 455), (12, 357, 797), (14, 93, 375),
         (16, 98, 793), (17.5, 208, 297), (19, 118, 222)]
MASKS = [np.clip(blob(x, y, 30) * 1.6, 0, 1) for _, x, y in STARS]
FLASH = [blob(x, y, 45) for _, x, y in STARS]
GOLD = np.array([255, 215, 140], np.float32)

def wide_lit(b):
    img = s1.copy()
    for (sb, x, y), m, f in zip(STARS, MASKS, FLASH):
        if b >= sb:
            k = min(1, (b - sb) / 0.35)
            img = img * (1 - m * k) + s1lit * (m * k)
            fl = max(0, 1 - (b - sb) / 1.2)
            img = img + f * GOLD * 0.9 * fl
    return img

def sparkles(img, b0, b, cx, cy, n, spread, seed):
    rnd = random.Random(seed)
    t = (b - b0) * BEAT
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)
    for _ in range(n):
        ang = rnd.uniform(0, 2 * math.pi); sp = rnd.uniform(0.3, 1) * spread
        life = rnd.uniform(0.8, 1.6)
        if t > life: continue
        px = cx + math.cos(ang) * sp * t; py = cy + math.sin(ang) * sp * t + 30 * t * t
        a = 1 - t / life; r = rnd.uniform(1.5, 3.5) * (0.6 + a)
        c = (255, int(230 + 25 * a), int(160 + 80 * a))
        d.ellipse([px - r, py - r, px + r, py + r], fill=c)
    return np.asarray(pil, np.float32)

# ---------- shots: (b_start, b_end, render(b)->src image, zoom0, zoom1, focus) ----------
def sh_wide(b):
    img = wide_lit(b)
    for (sb, x, y) in STARS:
        if 0 <= b - sb < 2.5: img = sparkles(img, sb, b, x, y, 14, 90, int(sb * 10))
    return img

def sh_close(b):
    img = s2.copy(); fb = 9
    if b >= fb:
        k = max(0, 1 - (b - fb) / 3)
        img = img + blob(270, 560, 70) * GOLD * (0.25 + 0.75 * k)
        if b - fb < 2.5: img = sparkles(img, fb, b, 270, 560, 18, 120, 9)
    return img

def sh_pout(b):
    return s3end

def sh_dad(b): return s4

TREE = None
def sh_top(b):
    img = s5.copy(); bb = 37
    if b >= bb:
        t = b - bb
        k = min(1, t / 0.6)
        tree = blob(200, 800, 260) * 0.55 + blob(380, 360, 120) * 0.9
        img = img * (1 + tree * 0.6 * k) + tree * GOLD * 0.45 * k
        fl = max(0, 1 - t / 1.0)
        img = img + blob(380, 360, 220) * np.array([255, 245, 220], np.float32) * 1.2 * fl
        img = sparkles(img, bb, b, 380, 360, 60, 260, 37)
    return img

def sh_end(b):
    img = s6.copy(); sx, sy = 683, 382
    pulse = 0.5 + 0.5 * math.sin((b - 40) * math.pi * 1.0)
    win = max(0, min(1, (b - 41) / 0.5)) * (1 - max(0, min(1, (b - 42.5) / 1.0)))
    img = img + blob(sx, sy, 22) * np.array([255, 250, 230], np.float32) * (0.5 * pulse + 1.6 * win)
    sb = 43.5
    if sb <= b < sb + 2.2:
        p = (b - sb) / 1.4
        pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBA')
        ov = Image.new('RGBA', pil.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        x0, y0, x1, y1 = 760, 190, 500, 520
        head = min(p, 1)
        fade = 1 - max(0, (b - sb - 1.4) / 0.8)
        for i in range(30):
            q = head - i * 0.012
            if q < 0: break
            x = x0 + (x1 - x0) * q; y = y0 + (y1 - y0) * q
            a = int(255 * (1 - i / 30) * fade); r = 3.2 * (1 - i / 34)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 225, a))
        img = np.asarray(Image.alpha_composite(pil, ov).convert('RGB'), np.float32)
    return img

SHOTS = [
    (0, 8, sh_wide, 1.00, 1.04, (330, 600)),
    (8, 12, sh_close, 1.00, 1.06, (300, 600)),
    (12, 20, sh_wide, 1.04, 1.08, (300, 560)),
    (20, 24, sh_pout, 1.02, 1.10, (330, 400)),
    (24, 32, sh_dad, 1.00, 1.06, (420, 700)),
    (32, 40, sh_top, 1.00, 1.07, (390, 500)),
    (40, NB + TAIL / BEAT, sh_end, 1.00, 1.08, (560, 450)),
]
XF = 0.35  # crossfade beats

def frame_src(sh, b):
    b0, b1, fn, z0, z1, (fx, fy) = sh
    p = (b - b0) / (b1 - b0); p = p * p * (3 - 2 * p)
    z = z0 + (z1 - z0) * p
    img = np.clip(fn(b), 0, 255).astype(np.uint8)
    cw = SW / z; ch = cw * H / W
    cx = SW / 2 + (fx - SW / 2) * (z - 1) * 4; cy = SH / 2 + (fy - SH / 2) * (z - 1) * 4
    cx = min(max(cx, cw / 2), SW - cw / 2); cy = min(max(cy, ch / 2), SH - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    return np.asarray(Image.fromarray(img).resize((W, H), Image.BILINEAR, box=box), np.float32)

LYR = ["Twinkle, twinkle, little star", "How I wonder what you are",
       "Up above the world so high", "Like a diamond in the sky",
       "Twinkle, twinkle, little star", "How I wonder what you are"]
F_L = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 62)
KR = [p for p in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/truetype/wqy/wqy-microhei.ttc'] if os.path.exists(p)]
F_T = ImageFont.truetype(KR[0], 34) if KR else ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', 34)

def overlay(arr, b):
    pil = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)
    d.rounded_rectangle([40, 70, 470, 130], 28, fill=(0, 0, 0))
    d.text((64, 80), "미리보기 · 이미지 애니메틱", font=F_T, fill=(255, 230, 150))
    li = int(b // 8)
    if 0 <= li < 6:
        txt = LYR[li]; tw = d.textlength(txt, font=F_L)
        x = (W - tw) / 2; y = 1430
        d.text((x, y), txt, font=F_L, fill=(255, 255, 255), stroke_width=7, stroke_fill=(40, 25, 10))
        # karaoke highlight by beat
        words = txt.split(' '); pos = 0
        seen = min(len(words), int((b % 8) / 8 * 7) + 1)
        part = ' '.join(words[:seen])
        d.text((x, y), part, font=F_L, fill=(255, 214, 102), stroke_width=7, stroke_fill=(40, 25, 10))
    return np.asarray(pil, np.float32)

# ---------- audio ----------
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
L1 = [72, 72, 79, 79, 81, 81, 79]; L2 = [77, 77, 76, 76, 74, 74, 72]; L3 = [79, 79, 77, 77, 76, 76, 74]
MEL = []
for L in [L1, L2, L3, L3, L1, L2]:
    MEL += [(n, 1) for n in L[:-1]] + [(L[-1], 2)]
C1 = ['C', 'C', 'C', 'C', 'F', 'F', 'C', 'C']; C2 = ['F', 'F', 'C', 'C', 'G', 'G', 'C', 'C']; C3 = ['C', 'C', 'F', 'F', 'C', 'C', 'G', 'G']
CH = {'C': [48, 55, 64], 'F': [53, 57, 65], 'G': [43, 59, 62]}
CHB = C1 + C2 + C3 + C3 + C1 + C2
N = int(DUR * SR); mix = np.zeros(N, np.float32)
t_all = np.arange(N) / SR

def add(sig, t0, gain):
    i = int(t0 * SR); j = min(N, i + len(sig)); mix[i:j] += sig[:j - i] * gain

def mbox(f, dur=1.6):
    t = np.arange(int(dur * SR)) / SR
    e = np.exp(-t * 3.2) * np.minimum(1, t / 0.003)
    return e * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4) + 0.12 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 9))

b = 0
for n, l in MEL:
    add(mbox(mtof(n), 1.2 + l * 0.4), b * BEAT, 0.28); b += l
for i, c in enumerate(CHB):
    if i % 2: continue
    t = np.arange(int(2 * BEAT * SR + 0.3 * SR)) / SR
    env = np.minimum(1, t / 0.08) * np.exp(-t * 1.1)
    for m in CH[c]:
        add(env * (np.sin(2 * np.pi * mtof(m) * t) + 0.2 * np.sin(2 * np.pi * 2 * mtof(m) * t)), i * BEAT, 0.07)
rng = np.random.default_rng(1)
for i in range(NB):  # sleigh-bell shaker on off-beats
    t = np.arange(int(0.12 * SR)) / SR
    nz = rng.standard_normal(len(t)); nz = np.diff(nz, prepend=0)
    add(nz * np.exp(-t * 40) * 0.5, (i + 0.5) * BEAT, 0.05)

def ding(t0, g=0.22):
    for f, a in [(2093, 1), (3136, 0.5), (4186, 0.3)]:
        add(mbox(f, 1.0), t0, g * a)
for sb, _, _ in STARS: ding(sb * BEAT)
ding(9 * BEAT, 0.18)
for k, m in enumerate([84, 88, 91, 96, 100, 103, 108]):  # top star burst
    add(mbox(mtof(m), 1.4), (37 + k * 0.12) * BEAT, 0.16)
ding(41 * BEAT, 0.2)
for k in range(10):  # shooting star shimmer
    add(mbox(3000 + k * 250, 0.6), (43.5 + k * 0.08) * BEAT, 0.05)
fade = np.ones(N, np.float32); fl = int(1.0 * SR); fade[-fl:] = np.linspace(1, 0, fl)
mix = mix * fade
mix = mix / np.abs(mix).max() * 0.85
st = np.stack([mix, mix], 1)
wavp = f'{WORK}/animatic.wav'
with wave.open(wavp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes())

# ---------- video ----------
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                      '-i', wavp, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k',
                      '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
NF = int(DUR * FPS)
for fi in range(NF):
    b = fi / FPS / BEAT
    idx = max(i for i, s in enumerate(SHOTS) if s[0] <= b)
    fr = frame_src(SHOTS[idx], b)
    if idx > 0 and b - SHOTS[idx][0] < XF:
        a = (b - SHOTS[idx][0]) / XF
        fr = frame_src(SHOTS[idx - 1], b) * (1 - a) + fr * a
    if b < 0.4: fr = fr * (b / 0.4)
    endf = DUR - 0.9
    if fi / FPS > endf: fr = fr * max(0, 1 - (fi / FPS - endf) / 0.9)
    fr = overlay(fr, b)
    p.stdin.write(np.clip(fr, 0, 255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait()
print('done', DUR)
