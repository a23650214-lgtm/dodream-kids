"""Speech-to-singing: synthesize each lyric line as connected speech, align syllables, then
time-warp + re-pitch the continuous speech onto the melody (legato), with child formant shift."""
import numpy as np, soundfile as sf, pyworld as pw, os, sys, json
from piper import PiperVoice
from piper.config import SynthesisConfig

OUT = sys.argv[1]; KEY = int(os.environ.get('KEY', '65')); ALPHA = float(os.environ.get('FORMANT', '1.25'))
SPK = int(os.environ.get('SPK', '396')); LS = float(os.environ.get('LS', '1.15'))
FS = 44100; FP = 5.0; BEAT = 60 / 104
v = PiperVoice.load('voices/en_US-libritts_r-medium.onnx')

CHUNKS = {
    'L1': ([(os.environ.get('TW', 'Tuinkle'), 2), (os.environ.get('TW', 'Tuinkle'), 2), ("little", 2), ("star", 1)], 'CCGGAAG'),
    'L2': ([("How", 1), ("I", 1), ("wonder", 2), ("what", 1), ("you", 1), ("are", 1)], 'FFEEDDC'),
    'L3': ([("Up", 1), ("above", 2, (0.12, 0.5)), ("the world", 2), ("so high", 2)], 'GGFFEED'),
    'L4': ([("Like a", 2), ("diamond", 2), ("in the", 2), ("sky", 1)], 'GGFFEED'),
}
LINES = CHUNKS
ORDER = ['L1', 'L2', 'L3', 'L4', 'L1', 'L2']
D = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9}

def tts(text):
    a = np.concatenate([c.audio_float_array for c in v.synthesize(text, SynthesisConfig(speaker_id=SPK, length_scale=LS, noise_scale=0.0, noise_w_scale=0.0))]).astype(np.float64)
    sr = v.config.sample_rate
    n = int(len(a) * FS / sr); a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a)
    W = int(0.01 * FS); nw = len(a) // W
    env = np.array([np.sqrt(np.mean(a[i * W:(i + 1) * W] ** 2)) for i in range(nw)])
    on = env > 0.006 * env.max()
    i0 = next((i for i in range(nw - 4) if on[i:i + 5].all()), 0)
    i1 = nw - next((i for i in range(nw - 4) if on[::-1][i:i + 5].all()), 0)
    return a[max(0, i0 * W - int(0.03 * FS)): min(len(a), i1 * W + int(0.03 * FS))]

def analyze_line(key):
    chunks, notes = CHUNKS[key]
    parts = []
    for ch in chunks:
        text, ns = ch[0], ch[1]; win = ch[2] if len(ch) > 2 else None
        x = tts(text)
        f0, t = pw.harvest(x, FS, f0_floor=70, f0_ceil=500, frame_period=FP)
        sp = pw.cheaptrick(x, f0, t, FS); ap = pw.d4c(x, f0, t, FS)
        en = np.convolve(np.log(sp.sum(1) + 1e-12), np.ones(5) / 5, 'same')
        nf = len(f0)
        cuts = [0]
        for k in range(1, ns):
            c = int(nf * k / ns); w = int(nf / ns * 0.35)
            lo, hi = max(cuts[-1] + 4, c - w), min(nf - 4, c + w)
            if win: lo, hi = int(nf * win[0]), int(nf * win[1])
            cuts.append(lo + int(np.argmin(en[lo:hi])) if hi > lo else c)
        cuts.append(nf)
        for a, b in zip(cuts[:-1], cuts[1:]):
            if a == 0:
                loud = np.nonzero(en[a:b] > en.max() - 12.5)[0]
                a = a + (loud[0] if len(loud) else 0)
            per = (f0[a:b] > 0) & (ap[a:b, 5:120].mean(1) < 0.45)
            vo = np.nonzero(per)[0]
            vs = a + (vo[0] if len(vo) else 0)
            parts.append(dict(f0=f0, sp=sp, ap=ap, a=a, vs=vs, e=b))
    assert len(parts) == 7, (key, len(parts))
    return dict(parts=parts, notes=notes)

CACHE = {k: analyze_line(k) for k in LINES}

total_beats = 48; tail = 1.5
NT = int((total_beats * BEAT + tail) * 1000 / FP)
K = CACHE['L1']['parts'][0]['sp'].shape[1]
SP = np.full((NT, K), 1e-12); AP = np.ones((NT, K)); F0 = np.zeros(NT)
fr = lambda s: int(round(s * 1000 / FP))

beat = 0
for li, key in enumerate(ORDER):
    Lc = CACHE[key]; sy = Lc['parts']; notes = Lc['notes']
    # target schedule: note i starts at beat; vowel onset on the beat, consonant lead before it
    starts = []; b = beat
    for i in range(7):
        starts.append(b); b += 2 if i == 6 else 1
    line_end_beat = beat + 8
    for i, P in enumerate(sy):
        a, vs, e = P['a'], P['vs'], P['e']; L = P
        lead = vs - a                                   # consonant frames (keep natural speed, cap 90ms)
        lead_t = min(lead, fr(0.09))
        t_on = fr(starts[i] * BEAT)
        nxt_lead = 0
        if i < 6:
            na, nvs = sy[i + 1]['a'], sy[i + 1]['vs']; nxt_lead = min(nvs - na, fr(0.09))
            t_end = fr(starts[i + 1] * BEAT) - nxt_lead
        else:
            t_end = fr((starts[i] + 1.75) * BEAT)
        # consonant part
        if lead > 0:
            src = np.linspace(a, vs - 1, lead_t) if lead_t > 0 else []
            for k_, s in enumerate(src):
                tt = t_on - lead_t + k_
                if 0 <= tt < NT:
                    s = int(round(s)); SP[tt] = L['sp'][s]; AP[tt] = L['ap'][s]; F0[tt] = 0 if (L['f0'][s] == 0 or L['ap'][s, 5:120].mean() > 0.45) else -1
        # vowel/body part stretched: keep first 35% + last 25% natural-ish, stretch middle
        # trim trailing silence; separate unvoiced coda (keep natural, max 60ms)
        enP = np.log(L['sp'].sum(1) + 1e-12); emax = enP[vs:e].max() if e > vs else enP.max()
        ee = e
        while ee > vs + 2 and enP[ee - 1] < emax - 9.0: ee -= 1
        vv = np.nonzero(L['f0'][vs:ee] > 0)[0]
        lastv = vs + (vv[-1] + 1 if len(vv) else ee - vs)
        coda = np.arange(lastv, min(ee, lastv + 12))
        body = np.arange(vs, lastv); n_t = max(1, t_end - t_on - len(coda))
        Lb = len(body)
        if Lb == 0: continue
        a1 = max(1, int(Lb * 0.35)); b1 = max(a1 + 1, int(Lb * 0.75))
        tailn = Lb - b1; midn = max(1, n_t - a1 - tailn)
        if midn < 1 or a1 + tailn > n_t:
            idx = np.linspace(0, Lb - 1, n_t)
        else:
            idx = np.concatenate([np.arange(a1), np.linspace(a1, b1 - 1, midn), np.arange(b1, Lb)])
        idx = np.clip(np.round(idx).astype(int), 0, Lb - 1)[:n_t]
        src = body[idx]
        nb = len(src)
        src = np.concatenate([src, coda]).astype(int)
        voiced_any = L['f0'][src] > 0
        voiced_any[:nb] = True   # sustain: no unvoiced holes inside the sung vowel
        apfix = np.minimum(L['ap'][src], 0.35) if True else None
        # coda: if body ends unvoiced (e.g. 'k','t','d'), keep those unvoiced frames at the end
        for k_, s in enumerate(src):
            tt = t_on + k_
            if tt >= NT: break
            SP[tt] = L['sp'][s]; AP[tt] = apfix[k_] if k_ < nb else L['ap'][s]; F0[tt] = -1 if voiced_any[k_] else 0
        # fill F0 targets for this note
        h = 440 * 2 ** ((KEY + D[notes[i]] - 69) / 12)
        seg = np.arange(t_on, min(NT, t_on + len(src)))
        F0[seg] = np.where(F0[seg] != 0, h, 0)
        # also give voiced consonant lead the note pitch
        cl = np.arange(max(0, t_on - lead_t), t_on)
        F0[cl] = np.where(F0[cl] != 0, h, 0)
    beat = line_end_beat

# smooth pitch: legato glides + vibrato on long notes
f0 = F0.copy(); voiced = f0 > 0
lf = np.where(voiced, np.log(np.maximum(f0, 1)), 0)
# glide: exponential smoothing over voiced runs (~35ms)
out = lf.copy(); prev = None
for i in range(len(lf)):
    if voiced[i]:
        prev = lf[i] if prev is None else prev + (lf[i] - prev) * (1 - np.exp(-FP / 35))
        out[i] = prev
    else:
        prev = prev  # keep last pitch through short unvoiced gaps for a natural scoop
f0s = np.where(voiced, np.exp(out), 0)
t = np.arange(len(f0s)) * FP / 1000
vib = 1 + 0.014 * np.sin(2 * np.pi * 5.4 * t)
# vibrato only after a note has been held 250ms
held = np.zeros(len(f0s)); c = 0
for i in range(len(f0s)):
    c = c + 1 if voiced[i] and (i == 0 or abs(F0[i] - F0[i - 1]) < 1) else 0
    held[i] = c * FP / 1000
f0s = f0s * np.where(held > 0.25, vib, 1)
# level out quiet sung frames (syllabic l, schwa) so notes connect
ef = np.log(SP.sum(1) + 1e-12)
vmask = f0s > 0
if vmask.any():
    tgt = np.percentile(ef[vmask], 75)
    g = np.where(vmask, np.clip((tgt - ef) * 0.8, 0, np.log(10 ** (18 / 10))), 0)
    g = np.convolve(g, np.ones(7) / 7, 'same')
    SP = SP * np.exp(g)[:, None]
# formant shift (child)
if ALPHA != 1.0:
    src = np.arange(K) / ALPHA
    SP = np.exp(np.stack([np.interp(src, np.arange(K), r) for r in np.log(SP + 1e-12)]))
    AP = np.stack([np.interp(src, np.arange(K), r) for r in AP])
y = pw.synthesize(np.ascontiguousarray(f0s), np.ascontiguousarray(SP), np.ascontiguousarray(np.clip(AP, 0, 1)), FS, FP)
y = y / np.abs(y).max() * 0.9
sf.write(OUT, y.astype(np.float32), FS)
json.dump({k: [[int(p['a']), int(p['vs']), int(p['e'])] for p in CACHE[k]['parts']] for k in CACHE}, open(OUT + '.sylls.json', 'w'))
print('ok')
