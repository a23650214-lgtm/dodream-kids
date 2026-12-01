"""EP03 bright instrumental: music box + glockenspiel melody, bouncy oom-pah bass,
8th-note celesta chords, sleigh bells, star 'ding' SFX and the baby's own clip sounds.
usage: python3 music_bright.py <clips_dir> <out.wav>"""
import numpy as np, soundfile as sf, subprocess, sys
CLIPS, OUT = sys.argv[1], sys.argv[2]
FS = 44100; BPM = 104; BEAT = 60 / BPM; NB = 48; LN = 8 * BEAT; S = LN / 4.032
DUR = NB * BEAT + 1.6; N = int(DUR * FS)
mix = np.zeros(N)
rng = np.random.default_rng(7)

def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def add(sig, t0, g):
    i = int(t0 * FS)
    if i >= N: return
    j = min(N, i + len(sig)); mix[i:j] += sig[:j - i] * g
def env(dur, a=0.003, k=3.0):
    t = np.arange(int(dur * FS)) / FS
    return t, np.minimum(1, t / a) * np.exp(-t * k)
def mbox(f, dur=1.2):
    t, e = env(dur, k=3.0)
    return e * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4) + 0.1 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 10))
def glock(f, dur=1.0):
    t, e = env(dur, a=0.001, k=4.5)
    return e * (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 12) + 0.1 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 20))
def celesta(f, dur=0.45):
    t, e = env(dur, a=0.002, k=9)
    return e * (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 15))
def pluck_bass(f, dur=0.5):
    t, e = env(dur, a=0.004, k=7)
    return e * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 14) + 0.15 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 20))
def bells(dur=0.18):
    t = np.arange(int(dur * FS)) / FS
    nz = rng.standard_normal(len(t)); nz = np.diff(nz, prepend=0); nz = np.diff(nz, prepend=0)
    jing = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f in (5200, 6300, 7400, 8800)) * 0.25
    return (nz * 0.35 + jing) * np.exp(-t * 28) * np.minimum(1, t / 0.002)

# melody (C major), 7 notes per line, last held 2 beats
L1 = [72, 72, 79, 79, 81, 81, 79]; L2 = [77, 77, 76, 76, 74, 74, 72]; L3 = [79, 79, 77, 77, 76, 76, 74]
MEL = []
for L in [L1, L2, L3, L3, L1, L2]: MEL += [(n, 1) for n in L[:-1]] + [(L[-1], 2)]
b = 0
for n, l in MEL:
    add(mbox(mtof(n), 1.0 + 0.4 * l), b * BEAT, 0.26)
    add(glock(mtof(n + 12), 0.9), b * BEAT, 0.10)
    b += l
# harmony per beat
C1 = 'CCCCFFCC'; C2 = 'FFCCGGCC'; C3 = 'CCFFCCGG'
CH = C1 + C2 + C3 + C3 + C1 + C2
ROOT = {'C': 48, 'F': 53, 'G': 43}
TRI = {'C': [60, 64, 67], 'F': [60, 65, 69], 'G': [59, 62, 67]}
for i, c in enumerate(CH):
    t0 = i * BEAT
    r = ROOT[c]
    add(pluck_bass(mtof(r if i % 2 == 0 else r + 7)), t0, 0.30)          # oom-pah bass
    for k, m in enumerate(TRI[c]):                                         # off-beat chord stab
        add(celesta(mtof(m + 12)), t0 + BEAT / 2 + k * 0.006, 0.045)
    add(bells(), t0, 0.05); add(bells(), t0 + BEAT / 2, 0.09)              # sleigh bells on 8ths
# ending: bright C chord with rolled glock
END = NB * BEAT
for k, m in enumerate([72, 76, 79, 84, 88, 91, 96]): add(glock(mtof(m), 1.6), END + k * 0.06, 0.09)
add(pluck_bass(mtof(48), 1.2), END, 0.3)

# star SFX synced to clip events (clip time * S + clip offset)
def ding(t0, g=0.10):
    for f, a in [(2093, 1), (3136, .5), (4186, .3)]: add(mbox(f, 1.0), t0, g * a)
for t in [1.0, 2.0, 2.9, 3.4]: ding(t * S)
ding(LN + 2.0 * S)
for k, n in enumerate([84, 88, 91, 96, 100, 103, 108]): add(glock(mtof(n), 1.4), 4 * LN + 1.35 * S + k * 0.07, 0.09)
ding(5 * LN + 1.2 * S, 0.09)
for k in range(10): add(glock(3000 + k * 250, 0.6), 5 * LN + 2.0 * S + k * 0.05, 0.03)

mix /= np.abs(mix).max()
mix *= 0.6
# baby's own sounds from the clips (slowed like the video)
for c, a, bb, g in [(2, 2.3, 4.03, 1.0), (3, 3.3, 4.03, 1.0), (4, 2.1, 4.03, 0.9)]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{CLIPS}/clip{c}.mp4', '-vn', '-af', f'atempo={4.032 / LN:.5f}',
                          '-ac', '1', '-ar', str(FS), '-f', 'f64le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float64)
    seg = x[int(a * S * FS):min(len(x), int(bb * S * FS))].copy()
    seg = seg / (np.sqrt(np.mean(seg ** 2)) + 1e-9) * 0.08 * g
    fl = int(0.08 * FS); seg[:fl] *= np.linspace(0, 1, fl); seg[-fl:] *= np.linspace(1, 0, fl)
    add(seg, (c - 1) * LN + a * S, 1.0)
fade = np.ones(N); fl = int(1.0 * FS); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix = mix / np.abs(mix).max() * 0.89
sf.write(OUT, np.stack([mix, mix], 1).astype(np.float32), FS)
print('ok', DUR)
