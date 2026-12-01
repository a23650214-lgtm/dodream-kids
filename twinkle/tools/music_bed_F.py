import numpy as np, wave, sys
BPM=104;BEAT=60/BPM;NB=48;TAIL=1.4;DUR=NB*BEAT+TAIL;SR=44100
WORK=sys.argv[1]
# ---------- audio ----------
def mtof(m): return 440 * 2 ** ((m + 5 - 69) / 12)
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
    add(mbox(mtof(n), 1.2 + l * 0.4), b * BEAT, 0.13); b += l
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

fade = np.ones(N, np.float32); fl = int(1.0 * SR); fade[-fl:] = np.linspace(1, 0, fl)
mix = mix * fade
mix = mix / np.abs(mix).max() * 0.85
st = np.stack([mix, mix], 1)
wavp = f'{WORK}/music_bed_F.wav'
with wave.open(wavp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes())

