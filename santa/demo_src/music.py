"""Synthesize a demo instrumental for "Santa's Coming Tonight!" and export lyric timing.

The lead line plays the vocal melody so the karaoke lyrics follow it.
Output: music.wav (44.1k stereo) + timing.json
"""
import json, sys
import numpy as np

SR = 44100
BPM = 120
BEAT = 60 / BPM          # 0.5 s
BAR = BEAT * 4           # 2 s
TOTAL = 41.0
rng = np.random.default_rng(7)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

# ---------------- song data ----------------
# (syllable, beats, midi)  midi None = rest ; "~" prefix = continues previous word
VERSE = [
    [("Snow",1,67),("~ball,",1,64),("snow",1,67),("~ball,",1,64),("throw,",1,69),("throw,",1,69),("throw!",2,67)],
    [("Slide,",1,65),("slide,",1,62),("slide",1,65),("in",.5,64),("the",.5,62),("snow!",2,60),(None,2,None)],
    [("Wave",1,64),("to",.5,65),("the",.5,67),("friends,",1.5,72),(None,.5,None),("it's",.5,69),("get",.5,69),("~ting",1,67),("late,",2,64)],
    [("San",1,67),("~ta's",1,69),("com",1,67),("~ing,",1,64),("we",1,62),("can't",1,64),("wait!",2,60)],
]
CHORUS = [
    [("Ho,",1,72),("ho,",1,67),("ho!",1,64),(None,1,None),("Who's",.5,67),("com",.5,67),("~ing",1,69),("to",.5,67),("~night?",1.5,72)],
    [("Ho,",1,72),("ho,",1,67),("ho!",1,64),(None,1,None),("Twin",.5,65),("~kle,",.5,65),("twin",.5,64),("~kle",.5,64),("light!",2,62)],
    [("Ring,",.5,64),("ring,",.5,64),("ring",.5,64),("the",.5,65),("bell,",1,67),("jin",.5,69),("~gle,",.5,69),("jin",.5,67),("~gle,",.5,64),("yay!",3,72)],
    [("San",.5,67),("~ta's",.5,69),("com",.5,67),("~ing",.5,64),("to",.5,62),("~night,",1.5,64),("hoo",1,71),("~ray!",3,72)],
]
# chords per bar: (root midi, quality)
C, F, G, Am = (48,"M"), (53,"M"), (55,"M"), (57,"m")
INTRO_CH = [C, G]
VERSE_CH = [C, C, F, C, Am, F, G, C]
CHORUS_CH = [C, Am, F, G, C, F, G, C]
OUTRO_CH = [F, C, C]
CHORDS = INTRO_CH + VERSE_CH + CHORUS_CH + OUTRO_CH
INTRO_BARS = 2
VERSE_T0 = INTRO_BARS * BAR                 # 4 s
CHORUS_T0 = VERSE_T0 + 8 * BAR              # 20 s
OUTRO_T0 = CHORUS_T0 + 8 * BAR              # 36 s

def chord_notes(ch):
    r, q = ch
    third = 4 if q == "M" else 3
    return [r, r + third, r + 7]

# ---------------- instruments ----------------
out = np.zeros((int(SR * (TOTAL + 2)), 2))

def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i < 0: sig = sig[-i:]; i = 0
    n = min(len(sig), len(out) - i)
    if n <= 0: return
    l = gain * np.sqrt((1 - pan) / 2); r = gain * np.sqrt((1 + pan) / 2)
    out[i:i+n, 0] += sig[:n] * l
    out[i:i+n, 1] += sig[:n] * r

def tt(dur): return np.arange(int(dur * SR)) / SR

def lead(m, dur):
    """flute/voice-ish lead with gentle vibrato"""
    d = max(dur - 0.03, 0.08)
    t = tt(d + 0.12)
    f = hz(m)
    vib = 1 + 0.004 * np.sin(2*np.pi*5.5*t) * np.clip((t-0.15)/0.2, 0, 1)
    ph = 2*np.pi*f*np.cumsum(vib)/SR
    s = np.sin(ph) + 0.28*np.sin(2*ph) + 0.12*np.sin(3*ph) + 0.05*np.sin(4*ph)
    env = np.clip(t/0.025, 0, 1) * np.where(t < d, 1.0, np.exp(-(t-d)/0.04))
    env *= 1 - 0.15*np.clip(t/d, 0, 1)
    return s * env

def glock(m, dur=1.2):
    t = tt(dur); f = hz(m)
    s = (np.sin(2*np.pi*f*t)*np.exp(-t*3.0) + 0.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*9)
         + 0.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*16))
    return s * np.clip(t/0.002, 0, 1)

def pluck(m, dur=0.6):
    t = tt(dur); f = hz(m); s = np.zeros_like(t)
    for n in range(1, 7):
        s += (1/n) * np.sin(2*np.pi*f*n*t) * np.exp(-t*(4 + 2.2*n))
    return s * np.clip(t/0.003, 0, 1)

def bass(m, dur=0.45):
    t = tt(dur); f = hz(m)
    s = np.sin(2*np.pi*f*t) + 0.3*np.sin(4*np.pi*f*t)
    return s * np.clip(t/0.005, 0, 1) * np.exp(-t*4)

def pad(ms, dur):
    t = tt(dur + 0.3); s = np.zeros_like(t)
    for m in ms:
        for det in (-0.12, 0.12):
            s += np.sin(2*np.pi*hz(m+det)*t)
    env = np.clip(t/0.25, 0, 1) * np.where(t < dur, 1, np.exp(-(t-dur)/0.15))
    return s * env / (2*len(ms))

def kick():
    t = tt(0.3)
    f = 45 + 80*np.exp(-t*30)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*14)

def clap():
    t = tt(0.25); n = rng.standard_normal(len(t))
    n = np.diff(n, prepend=0)
    env = np.exp(-t*28) + 0.5*np.exp(-np.maximum(t-0.012, 0)*30)*(t > 0.012)
    return n * env * 0.35

def jingle():
    t = tt(0.22); s = np.zeros_like(t)
    for _ in range(7):
        f = rng.uniform(3200, 8500); d = rng.uniform(0, 0.02)
        s += np.sin(2*np.pi*f*(t-d)) * np.exp(-np.maximum(t-d, 0)*rng.uniform(18, 30)) * (t > d)
    n = np.diff(rng.standard_normal(len(t)), prepend=0) * np.exp(-t*40) * 0.5
    return (s/7 + n) * 0.9

JINGLES = [jingle() for _ in range(6)]

# ---------------- arrange ----------------
lines_out = []

def sing(lines, t0, section):
    t = t0
    for li, line in enumerate(lines):
        line_t0 = t
        syl = []
        for (txt, beats, m) in line:
            dur = beats * BEAT
            if txt is not None:
                add(lead(m + 12, dur), t, 0.30, 0.0)
                add(glock(m + 24, 0.9), t, 0.07, 0.25)
                syl.append({"text": txt, "t0": round(t, 3), "t1": round(t + dur, 3)})
            t += dur
        lines_out.append({"section": section, "index": li, "t0": round(line_t0, 3),
                          "t1": round(t, 3), "syllables": syl})
    return t

sing(VERSE, VERSE_T0, "verse")
sing(CHORUS, CHORUS_T0, "chorus")

for bi, ch in enumerate(CHORDS):
    bt = bi * BAR
    notes = chord_notes(ch)
    in_chorus = CHORUS_T0 <= bt < OUTRO_T0
    last = bi == len(CHORDS) - 1
    # ukulele-ish strum on beats
    if not last:
        for b in range(4):
            vel = 0.16 if b in (0, 2) else 0.11
            for k, m in enumerate(notes + [notes[0] + 12]):
                add(pluck(m + 12), bt + b*BEAT + k*0.012, vel, -0.35)
    # pad
    add(pad([n + 12 for n in notes], BAR if not last else 2.6), bt, 0.10 if in_chorus else 0.06, 0.2)
    # bass
    if bi >= 1 and not last:
        add(bass(notes[0] - 12), bt, 0.45)
        add(bass(notes[0] - 12 + 7), bt + 2*BEAT, 0.35)
        if in_chorus: add(bass(notes[0] - 12), bt + 3.5*BEAT, 0.25)
    # drums
    if bi >= 1 and not last:
        add(kick(), bt, 0.55); add(kick(), bt + 2*BEAT, 0.45)
        if in_chorus:
            add(clap(), bt + BEAT, 0.5, 0.1); add(clap(), bt + 3*BEAT, 0.5, 0.1)
    # sleigh bells on eighths
    if not last:
        for e in range(8):
            g = (0.22 if e % 2 == 0 else 0.13) * (1.25 if in_chorus else 1.0)
            add(JINGLES[(bi*8+e) % len(JINGLES)], bt + e*BEAT/2, g, 0.45)

# intro glock arpeggios
arp = [72, 76, 79, 84, 79, 76, 72, 76,  71, 74, 79, 83, 79, 74, 71, 74]
for i, m in enumerate(arp):
    add(glock(m + 12, 1.0), i*BEAT/2, 0.16, 0.25)
# outro: glock glissando + final chord
for i, m in enumerate([72, 74, 76, 77, 79, 81, 83, 84, 88, 91, 96]):
    add(glock(m + 12, 1.5), OUTRO_T0 + 2*BAR - 1.0 + i*0.06, 0.12, -0.2 + i*0.04)
for k, m in enumerate([60, 64, 67, 72, 76]):
    add(glock(m + 12, 3.0), OUTRO_T0 + 2*BAR + k*0.02, 0.14)
    add(pluck(m + 12, 2.0), OUTRO_T0 + 2*BAR + k*0.02, 0.12, -0.3)
add(kick(), OUTRO_T0 + 2*BAR, 0.5)
add(JINGLES[0], OUTRO_T0 + 2*BAR, 0.35, 0.45)

# ---------------- reverb (FFT convolution) ----------------
ir_t = tt(1.2)
ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t*4.5)[:, None]
ir[:int(0.012*SR)] = 0
n = len(out) + len(ir)
nfft = 1 << (n - 1).bit_length()
wet = np.stack([np.fft.irfft(np.fft.rfft(out[:, c], nfft) * np.fft.rfft(ir[:, c], nfft), nfft)[:len(out)]
                for c in range(2)], axis=1)
wet /= np.max(np.abs(wet)) + 1e-9
mix = out / (np.max(np.abs(out)) + 1e-9) + 0.16 * wet

mix = mix[:int(TOTAL * SR)]
fade = int(0.6 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix = np.tanh(mix * 1.1)
mix = mix / np.max(np.abs(mix)) * 0.89

import wave
with wave.open(sys.argv[1] if len(sys.argv) > 1 else "music.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())

json.dump({"bpm": BPM, "beat": BEAT, "bar": BAR, "total": TOTAL,
           "verse_t0": VERSE_T0, "chorus_t0": CHORUS_T0, "outro_t0": OUTRO_T0,
           "lines": lines_out}, open("timing.json", "w"), indent=1)
print("ok", len(lines_out), "lines")
