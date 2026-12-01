"""Make a sung vocal track: piper TTS per syllable -> WORLD re-pitch/stretch onto the melody."""
import numpy as np, pyworld as pw, soundfile as sf, sys, math
from piper import PiperVoice
from piper.config import SynthesisConfig

VOICE = sys.argv[1]; OUT = sys.argv[2]
KEY = int(sys.argv[3]) if len(sys.argv) > 3 else 60  # MIDI of "C" (do)
BPM = 104; BEAT = 60 / BPM; FS = 44100; FP = 5.0

v = PiperVoice.load(VOICE)
VSR = v.config.sample_rate
import os
cfg = SynthesisConfig(length_scale=1.6, noise_scale=float(os.environ.get("NS","0.0")), noise_w_scale=0.0, speaker_id=int(os.environ["SPK"]) if os.environ.get("SPK") else None)

def syl_audio(ph):
    toks = []; i = 0
    while i < len(ph):
        if ph[i:i + 2] in ('aɪ', 'aʊ', 'ɔɪ', 'eɪ', 'oʊ') and ph[i:i + 2] in v.config.phoneme_id_map: toks.append(ph[i:i + 2]); i += 2
        else: toks.append(ph[i]); i += 1
    ids = v.phonemes_to_ids(toks)
    a = v.phoneme_ids_to_audio(ids, cfg)
    a = np.asarray(a, np.float64)
    if a.dtype.kind == 'i': a = a / 32768
    # resample to FS
    n = int(len(a) * FS / VSR)
    a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a)
    # trim silence
    e = np.abs(a) > 0.01 * np.abs(a).max()
    i0, i1 = np.argmax(e), len(e) - np.argmax(e[::-1])
    return a[max(0, i0 - 200):i1 + 200]

# phoneme strings per sung syllable (espeak IPA), note degree (0=do), beats
D = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9}
LINES = [
    [("twˈɪŋ", 'C', 1), ("kəl", 'C', 1), ("twˈɪŋ", 'G', 1), ("kəl", 'G', 1), ("lˈɪ", 'A', 1), ("təl", 'A', 1), ("stˈɑːɹ", 'G', 2)],
    [("hˈaʊ", 'F', 1), ("ˈaɪ", 'F', 1), ("wˈʌn", 'E', 1), ("dɚ", 'E', 1), ("wˈʌt", 'D', 1), ("jˈuː", 'D', 1), ("ˈɑːɹ", 'C', 2)],
    [("ˈʌp", 'G', 1), ("ə", 'G', 1), ("bˈʌv", 'F', 1), ("ðə", 'F', 1), ("wˈɜːld", 'E', 1), ("sˈoʊ", 'E', 1), ("hˈaɪ", 'D', 2)],
    [("lˈaɪk", "G", 1), ("ɐ", "G", 1), ("dˈaɪə", 'F', 1), ("mənd", 'F', 1), ("ˈɪn", 'E', 1), ("ðə", 'E', 1), ("skˈaɪ", 'D', 2)],
]
SONG = LINES[0] + LINES[1] + LINES[2] + LINES[3] + LINES[0] + LINES[1]
cache = {}

def sing(x, hz, dur_s, prev_hz, diph=False):
    x = np.ascontiguousarray(x)
    f0, t = pw.harvest(x, FS, f0_floor=90, f0_ceil=700, frame_period=FP)
    sp = pw.cheaptrick(x, f0, t, FS); ap = pw.d4c(x, f0, t, FS)
    vo = np.nonzero(f0 > 0)[0]
    if len(vo) == 0: return x, 0
    v0, v1 = vo[0], vo[-1] + 1
    pre = np.arange(0, v0); post = np.arange(v1, min(len(f0), v1 + 16))
    core = np.arange(v0, v1)
    ntot = int(dur_s * 1000 / FP)
    ncore = max(len(core), ntot - len(pre) - len(post))
    # piecewise map: keep first/last 25% of core natural, stretch the middle
    L = len(core)
    fa, fb = (0.2, 0.42) if diph else (0.3, 0.75)
    a = max(1, int(L * fa)); b = max(a + 1, int(L * fb))
    tail = L - b
    mid_n = max(1, ncore - a - tail)
    idx = np.concatenate([np.arange(a), np.linspace(a, b - 1, mid_n), np.arange(b, L)])
    idx = np.clip(np.round(idx).astype(int), 0, L - 1)
    cidx = core[idx]
    order = np.concatenate([pre, cidx, post]).astype(int)
    f0n = f0[order].copy(); spn = sp[order]; apn = ap[order]
    n = len(order); np0 = len(pre)
    tt = np.arange(n - np0) * FP / 1000
    target = np.full(n - np0, hz)
    if prev_hz:  # short scoop from previous note
        g = np.exp(-tt / 0.045)
        target = hz * (prev_hz / hz) ** (g * 0.6)
    vib = 1 + 0.012 * np.sin(2 * np.pi * 5.3 * tt) * np.clip((tt - 0.35) / 0.3, 0, 1)
    seg = target * vib
    vmask = f0n[np0:] > 0
    vmask[: len(cidx)] = True  # keep core voiced
    f0n[np0:] = np.where(vmask, seg, 0)
    alpha = float(os.environ.get('FORMANT', '1.0'))
    if alpha != 1.0:  # vocal-tract shortening: move formants up (child-like)
        K = spn.shape[1]; src = np.arange(K) / alpha
        lsp = np.log(spn + 1e-12)
        spn = np.exp(np.stack([np.interp(src, np.arange(K), r) for r in lsp]))
        apn = np.stack([np.interp(src, np.arange(K), r) for r in apn])
    y = pw.synthesize(f0n, np.ascontiguousarray(spn), np.ascontiguousarray(apn), FS, FP)
    # fade out tail
    fl = min(len(y), int(0.04 * FS)); y[-fl:] *= np.linspace(1, 0, fl)
    return y, np0 * FP / 1000

TOTAL = 48 * BEAT + 1.5
out = np.zeros(int(TOTAL * FS) + FS)
b = 0; prev = None
for ph, deg, beats in SONG:
    midi = KEY + D[deg]; hz = 440 * 2 ** ((midi - 69) / 12)
    if ph not in cache: cache[ph] = syl_audio(ph)
    dur = beats * BEAT * (0.93 if beats == 1 else 0.85)
    y, pre_s = sing(cache[ph], hz, dur, prev, any(d in ph for d in ('aɪ', 'aʊ', 'oʊ', 'eɪ')))
    st = int((b * BEAT - pre_s) * FS) + int(0.0 * FS)
    st = max(0, st)
    out[st:st + len(y)] += y
    prev = hz if beats == 1 else None
    b += beats
out = out[: int(TOTAL * FS)]
out = out / np.abs(out).max() * 0.9
sf.write(OUT, out.astype(np.float32), FS)
print('ok', OUT)
