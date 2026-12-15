"""소리 섞기: 내레이션 + 앱 목소리(직원·학생) + 배경음악 + 전환 효과음
- 내레이션이 나올 때 배경음악과 앱 목소리를 부드럽게 줄여요 (덕킹)
사용: python3 mix.py mix.json out.wav
"""
import json
import subprocess
import sys
import wave

import numpy as np

SR = 44100
plan = json.load(open(sys.argv[1]))
out = sys.argv[2]
total = plan['total']
N = int(SR * (total + 0.2))
rng = np.random.default_rng(3)


def load(path, ch=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<f4').astype(np.float64)
    return a.reshape(-1, ch) if ch > 1 else a


def place(buf, sig, t, gain=1.0, until=None):
    i = int(round(t * SR))
    if until is not None:
        n = max(0, int((until - t) * SR))
        if n < len(sig):
            sig = sig[:n].copy()
            f = min(len(sig), int(0.08 * SR))
            if f:
                sig[-f:] *= np.linspace(1, 0, f)
    if i < 0:
        sig = sig[-i:]
        i = 0
    n = min(len(sig), len(buf) - i)
    if n > 0:
        buf[i:i + n] += sig[:n] * gain


def db(x):
    return 10 ** (x / 20)


narr = np.zeros(N)
voice = np.zeros(N)
sfx = np.zeros(N)
speaking = np.zeros(N)
for n in plan['narr']:
    place(narr, load(n['file']), n['t'], db(0))
    a, b = int(n['speechStart'] * SR), int(n['speechEnd'] * SR)
    speaking[max(0, a):min(N, b)] = 1
for v in plan['voices']:
    place(voice, load(v['file']), v['t'], db(-2.5), until=v.get('until'))


def whoosh():
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    x = rng.normal(0, 1, n)
    # 소리 높이가 올라갔다 내려가는 바람 소리
    out = np.zeros(n)
    y1 = y2 = 0.0
    for i in range(n):
        f = 300 + 2600 * np.sin(np.pi * t[i] / t[-1]) ** 2
        w = 2 * np.pi * f / SR
        r = 0.97
        y = x[i] + 2 * r * np.cos(w) * y1 - r * r * y2
        y2, y1 = y1, y
        out[i] = y
    env = np.sin(np.pi * t / t[-1]) ** 2
    out = out * env
    return out / (np.max(np.abs(out)) + 1e-9) * 0.5, 0.27


def hit():
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    low = np.sin(2 * np.pi * (48 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 4)
    noise = rng.normal(0, 1, n)
    noise -= np.convolve(noise, np.ones(8) / 8, 'same')
    shimmer = noise * np.exp(-t * 3.5) * 0.25
    sw = np.zeros(int(0.35 * SR))
    swn = rng.normal(0, 1, len(sw))
    swn -= np.convolve(swn, np.ones(5) / 5, 'same')
    sw = swn * np.linspace(0, 1, len(sw)) ** 3 * 0.25
    sig = np.concatenate([sw, low * 0.8 + shimmer])
    return sig / (np.max(np.abs(sig)) + 1e-9) * 0.55, 0.35


W = whoosh()
H = hit()
for s in plan['sfx']:
    sig, pre = W if s['type'] == 'whoosh' else H
    place(sfx, sig, s['t'] - pre, db(-9 if s['type'] == 'whoosh' else -8))

# 덕킹 곡선: 말소리 구간을 부드럽게 (켜질 때 0.2초, 꺼질 때 0.6초)
def smooth(x, up, down):
    y = np.zeros_like(x)
    au = np.exp(-1 / (up * SR))
    ad = np.exp(-1 / (down * SR))
    s = 0.0
    # 앞을 미리 보고 내려가도록, 거꾸로 한 번 + 바로 한 번
    for direction in (-1, 1):
        rng_ = range(len(x) - 1, -1, -1) if direction < 0 else range(len(x))
        s = 0.0
        for i in rng_:
            v = max(x[i], y[i])
            a = au if v > s else ad
            s = a * s + (1 - a) * v
            y[i] = s
    return np.clip(y * 1.15, 0, 1)

# 빠르게 계산하려고 100Hz로 줄여서 곡선을 만들어요
step = SR // 100
sp_small = speaking[: len(speaking) // step * step].reshape(-1, step).max(1)
SR_SAVE = SR
SR = 100
duck_small = smooth(sp_small, 0.2, 0.6)
SR = SR_SAVE
duck = np.interp(np.arange(N), np.arange(len(duck_small)) * step + step / 2, duck_small)

# 배경음악
b = load(plan['bgm'], 2)
if len(b) < N:
    reps = int(np.ceil(N / len(b)))
    b = np.tile(b, (reps, 1))
b = b[:N]
fade = int(SR * 2.0)
b[-fade:] *= np.linspace(1, 0, fade)[:, None]
bgm_gain = db(-13) * (1 - duck * (1 - db(-11)))  # 말할 때 11dB 더 줄여요
voice_gain = 1 - duck * (1 - db(-12))

mono = narr * db(0) + voice * voice_gain + sfx
mix = np.stack([mono, mono], 1) + b * bgm_gain[:, None]
peak = np.max(np.abs(mix))
mix *= min(1.0, 0.95 / peak) if peak > 0 else 1
mix = mix[: int(SR * total)]
tmp = out + '.raw.wav'
with wave.open(tmp, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
# 방송용 음량 맞추기
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(SR), out], check=True)
print('mix', out, f'{total:.2f}s', 'narr', len(plan['narr']), 'voices', len(plan['voices']), 'sfx', len(plan['sfx']))
