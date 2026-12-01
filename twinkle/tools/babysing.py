"""Baby 'sings' Twinkle using the protagonist toddler's own voice from the clips (WORLD resynthesis)."""
import numpy as np, soundfile as sf, pyworld as pw, sys

OUT = sys.argv[1]
KEY = int(sys.argv[2]) if len(sys.argv) > 2 else 65   # F4
FS = 44100; FP = 5.0; BPM = 104; BEAT = 60 / BPM
rng = np.random.default_rng(7)

def analyze(path, a, b):
    x, fs = sf.read(path); x = x.astype(np.float64)
    f0, t = pw.harvest(x, fs, f0_floor=150, f0_ceil=900, frame_period=FP)
    sp = pw.cheaptrick(x, f0, t, fs); ap = pw.d4c(x, f0, t, fs)
    i0, i1 = int(a * 1000 / FP), int(b * 1000 / FP)
    return f0[i0:i1], sp[i0:i1], ap[i0:i1]

_, A_sp, A_ap = analyze('raw4.wav', 1.80, 2.30)      # "aah" (laugh vowel)
_, W_sp, W_ap = analyze('raw2.wav', 2.70, 3.20)      # "wow" vowel
_, On_sp, On_ap = analyze('raw2.wav', 2.50, 2.66)    # "w" glide onset
_, M_sp, M_ap = analyze('raw3.wav', 3.62, 3.86)      # "mm" hum
VOWEL_SP = np.concatenate([A_sp, W_sp]); VOWEL_AP = np.concatenate([A_ap, W_ap])

def walk(sp, ap, n):
    """slow random walk through a frame pool so the sustained sound isn't a frozen loop"""
    L = len(sp); pos = rng.uniform(0, L - 1); idx = []
    vel = rng.choice([-1, 1]) * 0.6
    for _ in range(n):
        idx.append(pos); pos += vel + rng.normal(0, 0.15)
        if pos < 0 or pos > L - 1: vel = -vel; pos = np.clip(pos, 0, L - 1)
    idx = np.array(idx); lo = np.floor(idx).astype(int); hi = np.minimum(lo + 1, L - 1); w = (idx - lo)[:, None]
    return np.exp(np.log(sp[lo] + 1e-12) * (1 - w) + np.log(sp[hi] + 1e-12) * w), ap[lo] * (1 - w) + ap[hi] * w

D = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9}
L1 = ['C', 'C', 'G', 'G', 'A', 'A', 'G']; L2 = ['F', 'F', 'E', 'E', 'D', 'D', 'C']; L3 = ['G', 'G', 'F', 'F', 'E', 'E', 'D']
MEL = [(L1, 'wa'), (L2, 'wa'), (L3, 'mm'), (L3, 'mm'), (L1, 'wa'), (L2, 'wa')]

def hz(deg): return 440 * 2 ** ((KEY + D[deg] - 69) / 12)

F0, SP, AP = [], [], []
def frames(sec): return int(round(sec * 1000 / FP))
prev_hz = None
for li, (line, kind) in enumerate(MEL):
    for ni, deg in enumerate(line):
        beats = 2 if ni == 6 else 1
        h = hz(deg); nf = frames(beats * BEAT)
        if kind == 'wa':
            on = len(On_sp); body = int(nf * (0.88 if beats == 1 else 0.8)) - on; gap = nf - on - body
            sp_b, ap_b = walk(VOWEL_SP, VOWEL_AP, body)
            sp_n = np.concatenate([On_sp, sp_b]); ap_n = np.concatenate([On_ap, ap_b])
            t = np.arange(on + body) * FP / 1000
            start = (prev_hz or h) if prev_hz else h * 0.9
            f = h * (start / h) ** np.exp(-t / 0.05)
        else:  # legato hum
            body = nf if ni < 6 else int(nf * 0.85); gap = nf - body
            sp_n, ap_n = walk(M_sp, M_ap, body)
            t = np.arange(body) * FP / 1000
            start = prev_hz or h
            f = h * (start / h) ** np.exp(-t / 0.035)
        vib = 1 + 0.016 * np.sin(2 * np.pi * 5.6 * t + rng.uniform(0, 6)) * np.clip((t - 0.22) / 0.2, 0, 1)
        jit = 1 + np.convolve(rng.normal(0, 0.004, len(t)), np.ones(6) / 6, 'same')
        f = f * vib * jit
        # amplitude shaping through the spectral envelope
        env = np.minimum(1, t / 0.025) * np.clip((t[-1] - t) / 0.07, 0.0, 1)
        if kind == 'mm' and ni < 6: env = np.minimum(1, t / 0.02) * np.clip((t[-1] - t) / 0.02 + 0.6, 0.6, 1)
        env = np.maximum(env, 1e-3)
        F0.append(f); SP.append(sp_n * (env[:, None] ** 2)); AP.append(ap_n)
        if gap > 0:
            F0.append(np.zeros(gap)); SP.append(np.full((gap, sp_n.shape[1]), 1e-12)); AP.append(np.ones((gap, sp_n.shape[1])))
        prev_hz = h if kind == 'mm' or beats == 1 else None
    if kind == 'wa': prev_hz = None

f0 = np.concatenate(F0); sp = np.ascontiguousarray(np.concatenate(SP)); ap = np.ascontiguousarray(np.clip(np.concatenate(AP), 0, 1) ** 2.2)
y = pw.synthesize(f0, sp, ap, FS, FP)
# warm it up a little: gentle de-noise of the aperiodic hiss, soft presence
y = y - np.convolve(y, np.ones(48) / 48, 'same') * 0.5
k = np.hanning(7); y = np.convolve(y, k / k.sum(), 'same')  # soft low-pass ~6k
y = y / np.abs(y).max() * 0.9
sf.write(OUT, y.astype(np.float32), FS)
print('ok', len(y) / FS)
