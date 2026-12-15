"""임시 배경음악을 직접 합성해요 (외부 음원 없음 → 저작권 걱정 없음).
흐름: 피아노(희망) → 현악(넓어짐) → 큰 북(웅장) → 마무리(큰 화음 + 여운)

사용: python3 bgm.py out.wav 총길이(초) bpm 현악시작 북시작 마무리시작
"""
import sys
import wave

import numpy as np

SR = 44100
out, total, bpm, t_str, t_drum, t_end = sys.argv[1], *map(float, sys.argv[2:7])
beat = 60.0 / bpm
N = int(SR * (total + 1.0))
L = np.zeros(N)
R = np.zeros(N)
rng = np.random.default_rng(7)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i >= N or i + len(sig) <= 0:
        return
    if i < 0:
        sig = sig[-i:]
        i = 0
    sig = sig[: N - i] * gain
    L[i : i + len(sig)] += sig * np.sqrt(0.5 * (1 - pan))
    R[i : i + len(sig)] += sig * np.sqrt(0.5 * (1 + pan))


def env_adsr(n, a, d, s, r_):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r_ * SR)
    na = max(1, min(na, n))
    e[:na] = np.linspace(0, 1, na)
    if nd > 0 and na + nd < n:
        e[na : na + nd] = np.linspace(1, s, nd)
    if nr > 0:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def piano(m, dur, vel=1.0):
    f = midi(m)
    n = int(SR * (dur + 1.8))
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for k, a in enumerate([1.0, 0.45, 0.22, 0.12, 0.06, 0.03], start=1):
        detune = 1 + 0.0004 * k * k
        sig += a * np.sin(2 * np.pi * f * k * detune * t) * np.exp(-t * (1.2 + 0.9 * k) * (f / 400) ** 0.3)
    hammer = np.exp(-t * 60) * rng.normal(0, 0.02, n)
    e = np.minimum(1, t / 0.004)
    off = np.clip(1 - (t - dur) / 0.6, 0, 1)
    return (sig + hammer) * e * off * 0.22 * vel


def strings(m, dur, vel=1.0):
    f = midi(m)
    n = int(SR * (dur + 1.2))
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for dt in (-0.006, -0.002, 0.002, 0.006):
        ph = 2 * np.pi * f * (1 + dt) * t + 0.3 * np.sin(2 * np.pi * 5.2 * t + dt * 900)
        for k in range(1, 9):
            sig += np.sin(k * ph) / k * (0.75 ** k)
    e = env_adsr(n, 0.9, 0.3, 0.85, 1.2)
    return sig * e * 0.045 * vel


def kick(vel=1.0):
    n = int(SR * 0.55)
    t = np.arange(n) / SR
    f = 42 + 90 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 6.5) * 0.9 * vel


def taiko(vel=1.0):
    n = int(SR * 1.3)
    t = np.arange(n) / SR
    f = 58 + 40 * np.exp(-t * 14)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 3.2)
    skin = rng.normal(0, 1, n) * np.exp(-t * 35) * 0.35
    return (body + skin) * 0.8 * vel


def snare(vel=1.0):
    n = int(SR * 0.35)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    noise = np.convolve(noise, [1, -0.6], 'same')
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25)
    return (noise * np.exp(-t * 16) * 0.35 + tone * 0.4) * vel * 0.7


def cymbal(dur=2.5, vel=1.0, swell=False):
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    noise = noise - np.convolve(noise, np.ones(6) / 6, 'same')  # 높은 소리만
    e = (t / dur) ** 2.2 if swell else np.exp(-t * 1.6)
    return noise * e * 0.12 * vel


# 화음 진행 (D장조): D - A/C# - Bm - G | D - A - G - A
D = 62
PROG = [
    [50, 57, 62, 66, 69],  # D
    [49, 57, 61, 64, 69],  # A/C#
    [47, 54, 59, 62, 66],  # Bm
    [43, 55, 59, 62, 67],  # G
    [50, 57, 62, 66, 69],  # D
    [45, 57, 61, 64, 69],  # A
    [43, 55, 59, 62, 67],  # G
    [45, 57, 61, 64, 68],  # A(sus 느낌)
]
bar = beat * 4
nbars = int(np.ceil(t_end / bar))
for b in range(nbars):
    t0 = b * bar
    ch = PROG[b % len(PROG)]
    grow = min(1.0, t0 / max(1.0, t_drum))
    # 피아노: 8분음 아르페지오 (처음엔 조용히)
    pat = [ch[0], ch[2], ch[3], ch[4], ch[3] + 12 if t0 > t_str else ch[3], ch[4], ch[3], ch[2]]
    for i, m in enumerate(pat):
        vel = (0.55 + 0.35 * grow) * (1.0 if i % 2 == 0 else 0.8)
        add(piano(m, beat * 0.9, vel), t0 + i * beat / 2, pan=-0.25 + 0.1 * (i % 3), gain=1.0)
    add(piano(ch[0] - 12, bar, 0.7 + 0.3 * grow), t0, pan=-0.1)
    # 현악: 화음 길게
    if t0 + bar > t_str:
        sv = min(1.0, (t0 + bar - t_str) / (bar * 2))
        for m in ch[1:]:
            add(strings(m, bar * 0.98, sv * (1.25 if t0 >= t_drum else 0.9)), max(t0, t_str - 0.5), pan=0.3 if m % 2 else -0.3)
        add(strings(ch[0] - 12, bar * 0.98, sv * 0.9), max(t0, t_str - 0.5))
    # 북: 웅장하게
    if t0 >= t_drum:
        for k in range(4):
            add(kick(0.9), t0 + k * beat)
        add(snare(0.8), t0 + beat, pan=0.1)
        add(snare(0.9), t0 + 3 * beat, pan=0.1)
        add(taiko(0.8), t0, pan=-0.2)
        add(taiko(0.6), t0 + 2.5 * beat, pan=0.2)
        if b % 4 == 3:  # 4마디마다 북 채우기
            for k in range(4):
                add(taiko(0.5 + 0.12 * k), t0 + 3 * beat + k * beat / 4, pan=-0.3 + 0.2 * k)
        if b % 4 == 0:
            add(cymbal(2.5, 0.9), t0)
    # 북 들어오기 직전: 심벌 부풀리기
    if t0 < t_drum <= t0 + bar:
        add(cymbal(bar, 1.2, swell=True), t_drum - bar)

# 마무리: 큰 화음 한 번 + 여운
for m in [38, 50, 57, 62, 66, 69, 74]:
    add(piano(m, 6.0, 1.0), t_end)
    add(strings(m, max(6.0, total - t_end - 1.0), 1.5), t_end)
add(taiko(1.3), t_end)
add(kick(1.0), t_end)
add(cymbal(5.0, 1.4), t_end)
add(cymbal(beat * 4, 1.1, swell=True), t_end - beat * 4)

# 간단한 잔향 (지수 감쇠 잡음과 합성곱)
ir_n = int(SR * 2.2)
ir_t = np.arange(ir_n) / SR
for ch_ in (L, R):
    ir = rng.normal(0, 1, ir_n) * np.exp(-ir_t * 3.0)
    ir[0] = 0
    ir /= np.sqrt(np.sum(ir**2))
    # FFT 합성곱
    m = len(ch_) + ir_n
    nfft = 1 << int(np.ceil(np.log2(m)))
    wet = np.fft.irfft(np.fft.rfft(ch_, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(ch_)]
    ch_ += wet * 0.28

# 끝 페이드 · 음량 맞추기
mix = np.stack([L, R], 1)[: int(SR * total)]
# 부드러운 압축: 조용한 피아노 부분과 큰 북 부분의 차이를 줄여요 (구간 음량 차이 약 절반)
win = SR // 2
pw = np.convolve((mix**2).mean(1), np.ones(win) / win, 'same')
pw = np.convolve(pw, np.ones(win * 2) / (win * 2), 'same')
rms = np.sqrt(pw) + 1e-4
gain = (np.max(rms) / rms) ** 0.45
gain = np.minimum(gain, 4.0)
mix *= gain[:, None]
fade = int(SR * 2.5)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.89
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('bgm', out, total, 's')
