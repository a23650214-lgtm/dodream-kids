"""Jingle Bells (public domain, J. Pierpont 1857) — DoDream party lyrics.

Builds two tracks from the same arrangement:
  guide_melody.wav  : bright backing + clear lead playing the vocal melody (for Suno "cover"/reference)
  instrumental.wav  : same backing, no lead (karaoke / final mix)
and timing.json with the start/end time of every sung syllable (for subtitles + video edit).

usage: python3 make_music.py OUT_DIR
"""
import json, sys, wave, os
import numpy as np

OUT = sys.argv[1] if len(sys.argv) > 1 else "."
SR = 44100
BPM = 128
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(11)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

# ---------------- melody (key of C) ----------------
G4, A4, B4, C5, D5, E5, F5, G5 = 67, 69, 71, 72, 74, 76, 77, 79

# rhythm/pitch templates; lyrics are poured into them syllable by syllable
CH_A = [(1,E5),(1,E5),(2,E5),(1,E5),(1,E5),(2,E5),(1,E5),(1,G5),(1.5,C5),(.5,D5),(4,E5)]                     # 11 notes
CH_B = [(1,F5),(1,F5),(1.5,F5),(.5,F5),(1,F5),(1,E5),(1,E5),(.5,E5),(.5,E5),(1,E5),(1,D5),(1,D5),(1,E5),(2,D5),(2,G5)]  # 15
CH_C = [(1,F5),(1,F5),(1.5,F5),(.5,F5),(1,F5),(1,E5),(1,E5),(.5,E5),(.5,E5),(1,G5),(1,G5),(1,F5),(1,D5),(4,C5)]          # 14
VS_A = [(1,G4),(1,E5),(1,D5),(1,C5),(3,G4),(.5,G4),(.5,G4),(1,G4),(1,E5),(1,D5),(1,C5),(4,A4)]               # 12
VS_B = [(1,A4),(1,F5),(1,E5),(1,D5),(4,B4),(1,G5),(1,G5),(1,F5),(1,D5),(4,E5)]                                # 10
VS_D = [(1,A4),(1,F5),(1,E5),(1,D5),(1,G5),(1,G5),(1,G5),(1,G5),(1,A4+12),(1,G5),(1,F5),(1,D5),(2,C5),(2,G4)] # 14

def line(template, text):
    syl = text.split()
    assert len(syl) == len(template), (text, len(syl), len(template))
    return [(s.replace("_", " "), b, m) for s, (b, m) in zip(syl, template)]

# "~" = continues the previous word (for karaoke word grouping)
CHORUS_1 = [
    line(CH_A, "Jin ~gle bells, jin ~gle bells, clap your hands, clap, clap!"),
    line(CH_B, "Oh what fun it is to sing and dance on Christ ~mas Day, hoo ~ray!"),
    line(CH_A, "Jin ~gle bells, jin ~gle bells, stomp your feet, stomp, stomp!"),
    line(CH_C, "Oh what fun it is to spin a ~round and round and round, WHEE!"),
]
VERSE_1 = [
    line(VS_A, "Twin ~kle on the tree, see the lights so big and bright,"),
    line(VS_B, "Pres ~ents un ~der ~neath, wait ~ing for to ~night!"),
    line(VS_A, "San ~ta's on his way, with his rein ~deer in the sky,"),
    line(VS_D, "Ev ~ery ~bo ~dy come and join our Christ ~mas par ~ty, hoo ~ray!"),
]
VERSE_2 = [
    line(VS_A, "Lis ~ten, can you hear? Jin ~gle, jin ~gle in the sky!"),
    line(VS_B, "Rein ~deer on the roof, San ~ta's say ~ing hi!"),
    line(VS_A, "Cook ~ies on a plate, and a cup of milk to share,"),
    line(VS_D, "Ho, ho, ho, he laughs! Ho, ho, ho, he waves good ~bye, bye ~bye!"),
]
CHORUS_2 = [
    line(CH_A, "Jin ~gle bells, jin ~gle bells, hug your friends, hug, hug!"),
    line(CH_B, "Oh what fun it is to be with friends on Christ ~mas Day, hoo ~ray!"),
    line(CH_A, "Jin ~gle bells, jin ~gle bells, Mer ~ry Christ ~mas, yay!"),
    line(CH_C, "Oh what fun it is to sing to ~geth ~er, Mer ~ry Christ ~mas!"),
]

C, D7, F, G, G7 = (48,"M"), (50,"7"), (53,"M"), (55,"M"), (55,"7")
CH_CHORDS = [C, C, C, C, F, C, D7, G, C, C, C, C, F, C, G7, C]
VS_CHORDS = [C, C, C, F, F, G, G7, C, C, C, C, F, F, C, G7, C]

SECTIONS = [  # name, bars, chords, lines
    ("intro", 4, [C, F, G, G7], None),
    ("chorus1", 16, CH_CHORDS, CHORUS_1),
    ("verse1", 16, VS_CHORDS, VERSE_1),
    ("chorus1b", 16, CH_CHORDS, CHORUS_1),
    ("verse2", 16, VS_CHORDS, VERSE_2),
    ("chorus2", 16, CH_CHORDS, CHORUS_2),
    ("outro", 3, [F, G7, C], None),
]
TOTAL_BARS = sum(s[1] for s in SECTIONS)
TOTAL = TOTAL_BARS * BAR + 1.5

def chord_notes(ch):
    r, q = ch
    return {"M": [r, r+4, r+7], "m": [r, r+3, r+7], "7": [r, r+4, r+7, r+10]}[q]

# ---------------- instruments ----------------
N = int(SR * (TOTAL + 2))
bus = {k: np.zeros((N, 2)) for k in ("lead", "band")}

def add(name, sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR); n = min(len(sig), N - i)
    if n <= 0: return
    bus[name][i:i+n, 0] += sig[:n] * gain * np.sqrt((1 - pan) / 2)
    bus[name][i:i+n, 1] += sig[:n] * gain * np.sqrt((1 + pan) / 2)

def tt(d): return np.arange(int(d * SR)) / SR

def lead(m, dur):
    d = max(dur - 0.04, 0.08); t = tt(d + 0.1); f = hz(m)
    vib = 1 + 0.004*np.sin(2*np.pi*5.8*t)*np.clip((t-0.12)/0.2, 0, 1)
    ph = 2*np.pi*f*np.cumsum(vib)/SR
    s = np.sin(ph) + 0.35*np.sin(2*ph) + 0.18*np.sin(3*ph) + 0.08*np.sin(4*ph)
    env = np.clip(t/0.018, 0, 1) * np.where(t < d, 1, np.exp(-(t-d)/0.035)) * (1 - 0.12*np.clip(t/d, 0, 1))
    return s * env

def glock(m, dur=1.0):
    t = tt(dur); f = hz(m)
    return (np.sin(2*np.pi*f*t)*np.exp(-t*3.2) + 0.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*9)
            + 0.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*16)) * np.clip(t/0.002, 0, 1)

def piano(m, dur=0.5):
    t = tt(dur); f = hz(m); s = np.zeros_like(t)
    for n in range(1, 8): s += (0.9**n/n) * np.sin(2*np.pi*f*n*t*(1+0.0004*n)) * np.exp(-t*(3+1.8*n))
    return s * np.clip(t/0.003, 0, 1)

def brass(m, dur=0.22):
    t = tt(dur + 0.08); f = hz(m); s = np.zeros_like(t)
    bright = np.clip(t/0.03, 0, 1) * np.exp(-t*6)
    for n in range(1, 12): s += np.sin(2*np.pi*f*n*t) / n * np.clip(bright*3 - n*0.18, 0, 1)
    env = np.clip(t/0.015, 0, 1) * np.where(t < dur, 1, np.exp(-(t-dur)/0.03))
    return s * env

def bass(m, dur=0.3):
    t = tt(dur); f = hz(m)
    return (np.sin(2*np.pi*f*t) + 0.35*np.sin(4*np.pi*f*t) + 0.1*np.sin(6*np.pi*f*t)) * np.clip(t/0.004, 0, 1) * np.exp(-t*5)

def kick():
    t = tt(0.28); f = 48 + 90*np.exp(-t*32)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*13)

def clap():
    t = tt(0.22); n = np.diff(rng.standard_normal(len(t)), prepend=0)
    return n * (np.exp(-t*30) + 0.6*np.exp(-np.maximum(t-0.01, 0)*26)*(t > 0.01) + 0.4*np.exp(-np.maximum(t-0.022, 0)*22)*(t > 0.022)) * 0.32

def shaker():
    t = tt(0.07); n = np.diff(np.diff(rng.standard_normal(len(t)), prepend=0), prepend=0)
    return n * np.exp(-t*60) * 0.12

def jingle():
    t = tt(0.25); s = np.zeros_like(t)
    for _ in range(8):
        f = rng.uniform(3500, 9000); d = rng.uniform(0, 0.025)
        s += np.sin(2*np.pi*f*(t-d)) * np.exp(-np.maximum(t-d, 0)*rng.uniform(16, 28)) * (t > d)
    return (s/8 + np.diff(rng.standard_normal(len(t)), prepend=0)*np.exp(-t*40)*0.4)

JING = [jingle() for _ in range(8)]
SHAK = [shaker() for _ in range(4)]
KICK, CLAP = kick(), clap()

# ---------------- arrange ----------------
timing = {"bpm": BPM, "beat": BEAT, "bar": BAR, "total": TOTAL, "sections": [], "lines": []}
t_bar = 0.0
bar_index = 0
for name, nbars, chords, lines in SECTIONS:
    sec_t0 = t_bar
    is_chorus = name.startswith("chorus")
    energy = {"intro": 0.6, "verse1": 0.75, "verse2": 0.75, "outro": 1.0}.get(name, 1.0)
    timing["sections"].append({"name": name, "t0": round(sec_t0, 3), "t1": round(sec_t0 + nbars*BAR, 3)})
    # vocal melody
    if lines:
        t = sec_t0
        for li, ln in enumerate(lines):
            lt0 = t; syl = []
            for (txt, beats, m) in ln:
                d = beats * BEAT
                add("lead", lead(m, d), t, 0.32)
                if is_chorus: add("band", glock(m + 12, 0.8), t, 0.06, 0.3)
                syl.append({"text": txt, "t0": round(t, 3), "t1": round(t + d, 3)})
                t += d
            timing["lines"].append({"section": name, "index": li, "t0": round(lt0, 3), "t1": round(t, 3), "syllables": syl})
    # band
    for b in range(nbars):
        bt = sec_t0 + b * BAR
        ch = chords[b % len(chords)]
        notes = chord_notes(ch)
        final = name == "outro" and b == nbars - 1
        if final:
            for k, m in enumerate([60, 64, 67, 72, 76, 79]):
                add("band", piano(m, 2.5), bt + k*0.015, 0.16, -0.2)
                add("band", glock(m + 12, 2.5), bt + k*0.02, 0.09, 0.3)
            add("band", brass(60, 0.6), bt, 0.10); add("band", brass(67, 0.6), bt, 0.08); add("band", brass(72, 0.6), bt, 0.08)
            add("band", KICK, bt, 0.6); add("band", CLAP, bt, 0.5); add("band", JING[0], bt, 0.4, 0.5)
            continue
        # oom-pah piano: bass note on 1 & 3, chord on 2 & 4 (+ off-beat stabs in chorus)
        for beat in range(4):
            if beat % 2 == 0:
                root = notes[0] - 12 + (7 if beat == 2 else 0)
                add("band", bass(root, 0.35), bt + beat*BEAT, 0.55 * energy)
            else:
                for k, m in enumerate(notes[:3]):
                    add("band", piano(m + 12, 0.35), bt + beat*BEAT + k*0.006, 0.12, -0.3)
        if is_chorus or name == "outro":
            for off in (1.5, 3.5):
                for m in notes[:3]: add("band", brass(m + 12, 0.16), bt + off*BEAT, 0.045, 0.15)
        # drums
        if name != "intro" or b >= 2:
            add("band", KICK, bt, 0.6); add("band", KICK, bt + 2*BEAT, 0.5)
            if is_chorus: add("band", KICK, bt + 2.5*BEAT, 0.3)
            add("band", CLAP, bt + BEAT, 0.5 * energy, 0.1); add("band", CLAP, bt + 3*BEAT, 0.5 * energy, 0.1)
        for e in range(8):
            add("band", SHAK[e % 4], bt + e*BEAT/2, 1.0 if e % 2 else 0.6, -0.4)
        # sleigh bells: quarters always, eighths in chorus
        for e in range(8):
            if e % 2 == 0 or is_chorus:
                add("band", JING[(bar_index*8 + e) % 8], bt + e*BEAT/2, (0.24 if e % 2 == 0 else 0.13) * energy, 0.45)
        bar_index += 1
    # intro hook on glock: "jingle bells, jingle bells" motif
    if name == "intro":
        for i, (b, m) in enumerate([(0, 76), (1, 76), (2, 76), (4, 76), (5, 76), (6, 76), (8, 76), (9, 79), (10, 72), (11.5, 74), (12, 76)]):
            add("band", glock(m + 12, 1.0), sec_t0 + b*BEAT, 0.20, 0.2)
        for i, m in enumerate([72, 74, 76, 77, 79, 81, 83, 84]):
            add("band", glock(m + 12, 0.8), sec_t0 + 3*BAR + 2*BEAT + i*BEAT/4, 0.12, -0.2 + i*0.05)
    t_bar += nbars * BAR

# ---------------- mix ----------------
def reverb(x):
    ir_t = tt(1.0)
    ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t*5)[:, None]; ir[:int(0.01*SR)] = 0
    nfft = 1 << (len(x) + len(ir) - 1).bit_length()
    w = np.stack([np.fft.irfft(np.fft.rfft(x[:, c], nfft) * np.fft.rfft(ir[:, c], nfft), nfft)[:len(x)] for c in range(2)], 1)
    return w / (np.max(np.abs(w)) + 1e-9)

def master(x, path):
    x = x / (np.max(np.abs(x)) + 1e-9)
    x = x + 0.12 * reverb(x)
    x = x[:int(TOTAL * SR)]
    fade = int(0.8 * SR); x[-fade:] *= np.linspace(1, 0, fade)[:, None]
    # loudness-match: scale RMS to a fixed target, soft-clip only the peaks
    x = x * (0.14 / (np.sqrt(np.mean(x**2)) + 1e-9))
    x = np.where(np.abs(x) < 0.8, x, np.sign(x) * (0.8 + 0.2*np.tanh((np.abs(x) - 0.8) / 0.2)))
    x = np.clip(x, -0.95, 0.95) * 0.85
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())

band_peak = np.max(np.abs(bus["band"]))
master(bus["band"] + bus["lead"] * (band_peak / (np.max(np.abs(bus["lead"])) + 1e-9)) * 0.30, os.path.join(OUT, "guide_melody.wav"))
master(bus["band"], os.path.join(OUT, "instrumental.wav"))
json.dump(timing, open(os.path.join(OUT, "src", "timing.json"), "w"), indent=1)
print(f"ok: {TOTAL:.1f}s, {len(timing['lines'])} lines")
