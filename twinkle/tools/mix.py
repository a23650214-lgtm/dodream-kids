import numpy as np, soundfile as sf, sys
VG = float(sys.argv[1]); MG = float(sys.argv[2])
FS = 44100; BEAT = 60 / 104; S = 8 * BEAT / 4.032; LN = 8 * BEAT
m, _ = sf.read('music_bed.wav'); m = m[:, 0]
v, _ = sf.read('vox_amy.wav')
N = max(len(m), len(v))
v = np.concatenate([v, np.zeros(N - len(v))])
v = v - np.convolve(v, np.ones(64) / 64, 'same') * 0.6
# presence boost (2-5 kHz) for consonants
hp = v - np.convolve(v, np.ones(9) / 9, 'same')
v = v + hp * 0.8
rng = np.random.default_rng(3); L = int(1.3 * FS)
ir = rng.standard_normal(L) * np.exp(-np.arange(L) / FS * 4.5); ir[:int(0.02 * FS)] = 0
ir = np.convolve(ir, np.ones(8) / 8, 'same'); ir /= np.abs(ir).sum() ** 0.5 * 8
wet = np.convolve(v, ir)[:N]
vv = v + wet * 0.7; vv /= np.abs(vv).max()
mm = np.concatenate([m, np.zeros(N - len(m))]); mm /= np.abs(mm).max()
mix = vv * VG + mm * MG

def mbox(f, dur=1.0):
    t = np.arange(int(dur * FS)) / FS; e = np.exp(-t * 3.2) * np.minimum(1, t / 0.003)
    return e * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 4))
def add(sig, t0, g):
    i = int(t0 * FS); j = min(N, i + len(sig)); mix[i:j] += sig[:j - i] * g
def ding(t0, g=0.10):
    for f, a in [(2093, 1), (3136, .5), (4186, .3)]: add(mbox(f), t0, g * a)
for t in [1.0, 2.0, 2.9, 3.4]: ding(t * S)
ding(LN + 2.0 * S)
for k, n in enumerate([84, 88, 91, 96, 100, 103, 108]): add(mbox(440 * 2 ** ((n - 69) / 12), 1.4), 4 * LN + 1.35 * S + k * 0.07, 0.08)
ding(5 * LN + 1.2 * S, 0.09)
for k in range(10): add(mbox(3000 + k * 250, 0.6), 5 * LN + 2.0 * S + k * 0.05, 0.03)
fade = np.ones(N); fl = int(1.0 * FS); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix = mix / np.abs(mix).max() * 0.89
sf.write('final_mix.wav', np.stack([mix, mix], 1).astype(np.float32), FS)
