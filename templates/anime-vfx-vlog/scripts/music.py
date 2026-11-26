#!/usr/bin/env python3
"""Original score for the anime VFX vlog, composed to the cut in timeline.json.

Writes two stems for FilmCraft:
  music.wav        the score, cues placed on the timeline, cut where time stops, ducked
                   under every subtitle line
  transitions.wav  whooshes on the whip, zoom and light-leak transitions

All instruments are synthesised here; melodies and progressions are original.
  py -3.11 templates/anime-vfx-vlog/scripts/music.py out/anime-vfx-vlog/timeline.json -o out/anime-vfx-vlog/score
"""

import argparse
import json
import sys
import wave
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sfx import RATE, band, clock, fade, high, low, norm, reverb, taiko, white, whoosh  # noqa: E402

rng = np.random.default_rng(314)


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def env(t, a, r, d):
    """Attack a, release r, note length d (seconds)."""
    return np.minimum(t / max(a, 1e-4), 1) * np.clip((d - t) / max(r, 1e-4), 0, 1)


def saw(f, t):
    return 2 * ((f * t) % 1) - 1


# ---------- instruments (mono, return arrays) ----------
def kick(level=1.0):
    t = clock(0.38)
    x = np.sin(2 * np.pi * np.cumsum(45 + 95 * np.exp(-t / 0.035)) / RATE) * np.exp(-t / 0.22)
    x += 0.25 * high(white(len(t)), 3000) * np.exp(-t / 0.004)
    return level * fade(x, 0.0005, 0.02)


def snare(level=1.0):
    t = clock(0.25)
    x = 0.7 * band(white(len(t)), 1500, 7000) * np.exp(-t / 0.09) + 0.6 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05)
    return level * fade(norm(x), 0.0005, 0.02)


def hat(open_=False, level=1.0):
    t = clock(0.3 if open_ else 0.06)
    return level * fade(high(white(len(t)), 7500) * np.exp(-t / (0.11 if open_ else 0.018)), 0.0005, 0.01)


def clap(level=1.0):
    t = clock(0.2)
    x = np.zeros(len(t))
    for d in (0.0, 0.011, 0.022):
        i = int(d * RATE)
        x[i:] += band(white(len(t) - i), 900, 4000) * np.exp(-np.arange(len(t) - i) / RATE / 0.02)
    return level * fade(norm(x), 0.0005, 0.02)


def crash(level=1.0):
    t = clock(1.8)
    return level * fade(high(white(len(t)), 5000) * np.exp(-t / 0.7), 0.001, 0.2)


def woodblock(level=1.0, f=900):
    t = clock(0.12)
    return level * fade(np.sin(2 * np.pi * f * t) * np.exp(-t / 0.025), 0.0005, 0.01)


def bass(n, d, bright=700, level=1.0):
    t = clock(d)
    f = hz(n)
    x = low(saw(f, t) + 0.3 * saw(f * 1.004, t), bright) + 0.7 * np.sin(2 * np.pi * f / 2 * t)
    return level * x * env(t, 0.004, 0.04, d)


def pad(notes, d, cutoff=1900, attack=0.25, level=1.0):
    t = clock(d)
    x = sum(saw(hz(n) * det, t) for n in notes for det in (0.994, 1.0, 1.006))
    return level * low(x, cutoff) * env(t, attack, 0.35, d) / (len(notes) * 3)


def ep(n, d, level=1.0):
    """FM electric piano."""
    t = clock(d)
    f = hz(n)
    idx = 2.2 * np.exp(-t / 0.35)
    x = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t)) + 0.15 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.2)
    return level * x * np.exp(-t / 1.4) * env(t, 0.003, 0.08, d)


def pluck(n, d, level=1.0, damp=1.0):
    t = clock(d)
    f = hz(n)
    x = sum(np.sin(2 * np.pi * k * f * t) * np.exp(-t * damp * (2.0 + 1.6 * k)) / k for k in range(1, 9))
    return level * x * env(t, 0.002, 0.03, d)


def piano(n, d, level=1.0):
    t = clock(d)
    f = hz(n)
    x = sum(np.sin(2 * np.pi * k * f * np.sqrt(1 + 0.0004 * k * k) * t) * np.exp(-t * (0.6 + 0.55 * k)) / (k ** 1.1) for k in range(1, 11))
    x += 0.05 * band(white(len(t)), 1000, 5000) * np.exp(-t / 0.01)
    return level * x * env(t, 0.002, 0.15, d)


def lead(n, d, level=1.0, cutoff=3200):
    t = clock(d)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.15) / 0.2, 0, 1)
    f = hz(n) * vib
    ph = np.cumsum(f) / RATE
    x = 0.6 * (2 * (ph % 1) - 1) + 0.4 * np.sign(np.sin(2 * np.pi * ph))
    return level * low(x, cutoff) * env(t, 0.01, 0.06, d)


def stab(notes, d=0.18, level=1.0, cutoff=2600):
    t = clock(d)
    x = sum(saw(hz(n) * det, t) for n in notes for det in (0.995, 1.005))
    return level * low(x, cutoff) * env(t, 0.003, 0.05, d) / len(notes)


def reed(n, d, level=1.0):
    """Bassoon-ish comic reed."""
    t = clock(d)
    f = hz(n)
    x = np.sign(np.sin(2 * np.pi * f * t)) * 0.6 + saw(f, t) * 0.4
    return level * band(x, 120, 1400, 2) * env(t, 0.03, 0.06, d)


# ---------- sequencing ----------
class Cue:
    def __init__(self, dur, bpm):
        self.n = int(round(dur * RATE))
        self.x = np.zeros((self.n, 2))
        self.beat = 60.0 / bpm

    def at(self, beats):
        return beats * self.beat

    def add(self, when, sig, gain=1.0, pan=0.0):
        i = int(round(when * RATE))
        if i >= self.n or i < 0:
            return
        sig = sig[: self.n - i] * gain
        if sig.ndim == 2:
            self.x[i:i + len(sig)] += sig
            return
        l, r = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
        self.x[i:i + len(sig), 0] += sig * l
        self.x[i:i + len(sig), 1] += sig * r

    def bars(self, beats_per_bar=4):
        return int(np.ceil(self.n / RATE / (self.beat * beats_per_bar))) + 1

    def wet(self, seconds=1.6, mix=0.22):
        out = np.zeros_like(self.x)
        for c in range(2):
            out[:, c] = reverb(self.x[:, c], seconds=seconds, mix=mix)[: self.n, c]
        self.x = out
        return self


ROYAL = [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 60, 64, 67]]  # Fmaj7 G7 Em7 Am7
OP_MELODY = [  # (beat, length, note) over 4 bars, an original motif
    (0, 1, 76), (1, 0.5, 74), (1.5, 0.5, 76), (2, 1, 79), (3, 0.5, 76), (3.5, 0.5, 74),
    (4, 1, 74), (5, 0.5, 72), (5.5, 0.5, 74), (6, 1, 79), (7, 0.5, 77), (7.5, 0.5, 76),
    (8, 1, 76), (9, 0.5, 71), (9.5, 0.5, 72), (10, 1, 74), (11, 0.5, 76), (11.5, 0.5, 79),
    (12, 1.5, 81), (13.5, 0.5, 79), (14, 1, 76), (15, 1, 72),
]


def cue_op(dur):
    c = Cue(dur, 150)
    c.add(0, taiko(), 1.0)
    c.add(0, crash(), 0.5)
    for bar in range(c.bars()):
        ch = ROYAL[bar % 4]
        t0 = c.at(bar * 4)
        if bar % 4 == 0 and bar:
            c.add(t0, crash(), 0.35)
        c.add(t0, pad(ch, c.at(4)), 0.55)
        for e in range(8):
            c.add(t0 + c.at(e * 0.5), bass(ch[0] - 12 + (12 if e % 2 else 0), c.at(0.45)), 0.5)
        for b in (0, 1.5, 2, 3.5 if bar % 2 else 2.75):
            c.add(t0 + c.at(b), kick(), 0.9)
        for b in (1, 3):
            c.add(t0 + c.at(b), snare(), 0.55)
        for e in range(8):
            c.add(t0 + c.at(e * 0.5 + 0.5 * (e % 1)), hat(open_=(e % 2 == 1 and e == 7)), 0.22, 0.3)
        if bar % 4 == 3:
            for s in range(4):
                c.add(t0 + c.at(3 + s * 0.25), snare(), 0.35 + 0.1 * s)
        if bar >= 1:
            for b, length, n in OP_MELODY:
                if (bar - 1) % 4 == int(b // 4):
                    c.add(t0 + c.at(b % 4), lead(n, c.at(length) * 0.95), 0.32, -0.1)
    return c.wet(1.4, 0.18).x


TRAVEL = [[58, 62, 65, 69], [57, 60, 64, 67], [55, 58, 62, 65], [60, 64, 67, 70]]  # Bbmaj7 Am7 Gm7 C7


def cue_travel(dur):
    c = Cue(dur, 104)
    melody = [(0.5, 0.5, 72), (1, 1, 74), (2.5, 0.5, 77), (3, 1, 76), (6, 0.5, 74), (6.5, 0.5, 72), (7, 1, 69)]
    for bar in range(c.bars()):
        ch = TRAVEL[bar % 4]
        t0 = c.at(bar * 4)
        for b in (1.5, 3.5):
            for n in ch:
                c.add(t0 + c.at(b), ep(n, c.at(0.9)), 0.16, 0.2)
        c.add(t0, ep(ch[0], c.at(1.4)), 0.12)
        for b, off in ((0, 0), (1.5, 12), (2, 7), (3, 0), (3.5, 12)):
            c.add(t0 + c.at(b), bass(ch[0] - 24 + off, c.at(0.4), bright=900), 0.48)
        for b in (0, 2.5):
            c.add(t0 + c.at(b), kick(), 0.65)
        for b in (1, 3):
            c.add(t0 + c.at(b), snare(), 0.32)
        for s in range(16):
            c.add(t0 + c.at(s * 0.25), hat(), 0.12 if s % 2 else 0.18, 0.4)
        if bar % 4 in (1, 3):
            for b, length, n in melody:
                if (bar % 2) == int(b // 4):
                    c.add(t0 + c.at(b % 4), pluck(n, c.at(length) + 0.3), 0.3, -0.25)
    return c.wet(1.6, 0.22).x


BATTLE = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]  # Dm Bb C A


def cue_battle(dur):
    c = Cue(dur, 168)
    hero = [(0, 1.5, 74), (1.5, 0.5, 76), (2, 1, 77), (3, 1, 81), (4, 2, 82), (6, 1, 81), (7, 1, 77),
            (8, 1.5, 79), (9.5, 0.5, 77), (10, 1, 76), (11, 1, 72), (12, 3, 73), (15, 1, 76)]
    for bar in range(c.bars()):
        ch = BATTLE[bar % 4]
        t0 = c.at(bar * 4)
        c.add(t0, stab([n + 12 for n in ch], 0.25), 0.4)
        c.add(t0, taiko(), 0.6)
        if bar % 2:
            c.add(t0 + c.at(2.5), taiko(), 0.45)
        for s in range(16):
            n = ch[0] - 12 + (12 if s % 4 == 2 else 0)
            c.add(t0 + c.at(s * 0.25), bass(n, c.at(0.22), bright=1200), 0.42)
        for b in (0, 1, 2, 3):
            c.add(t0 + c.at(b), kick(), 0.75)
        for b in (1, 3):
            c.add(t0 + c.at(b), snare(), 0.5)
        for b in (0.5, 1.5, 2.5, 3.5):
            c.add(t0 + c.at(b), stab([n + 24 for n in ch], 0.12, cutoff=4000), 0.22, 0.4)
        for s in range(8):
            c.add(t0 + c.at(s * 0.5), hat(), 0.16, -0.4)
        if bar >= 2:
            for b, length, n in hero:
                if (bar - 2) % 4 == int(b // 4):
                    c.add(t0 + c.at(b % 4), lead(n, c.at(length) * 0.95, cutoff=4200), 0.3)
        c.add(t0, pad([n + 12 for n in ch], c.at(4), cutoff=1500), 0.35)
    return c.wet(1.2, 0.16).x


def cue_deflated(dur):
    c = Cue(dur, 92)
    walk = [55, 54, 53, 52, 50, 49, 50, 43]
    tune = [(0, 0.5, 67), (0.5, 0.5, 70), (1, 1, 69), (2.5, 0.5, 65), (3, 1, 62)]
    for bar in range(c.bars()):
        t0 = c.at(bar * 4)
        for b in range(4):
            c.add(t0 + c.at(b), pluck(walk[(bar * 4 + b) % len(walk)] - 12, c.at(0.5), damp=2.5), 0.55)
            c.add(t0 + c.at(b + 0.5), woodblock(f=1100 if b % 2 else 800), 0.18, 0.3)
        if bar % 2 == 1:
            for b, length, n in tune:
                c.add(t0 + c.at(b), reed(n - 12, c.at(length) * 0.9), 0.32, -0.2)
    return c.wet(1.0, 0.15).x


SAD = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]  # Am F C G


def cue_sad(dur):
    c = Cue(dur, 68)
    for bar in range(c.bars()):
        ch = SAD[bar % 4]
        t0 = c.at(bar * 4)
        arp = [ch[0] - 12, ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
        for e, n in enumerate(arp):
            c.add(t0 + c.at(e * 0.5), piano(n, c.at(1.6)), 0.3, -0.15 + 0.05 * (e % 3))
        c.add(t0, pad([n + 12 for n in ch], c.at(4), cutoff=1200, attack=0.8), 0.25)
        if bar % 2 == 1:
            c.add(t0 + c.at(1), piano(ch[2] + 12, c.at(2.5)), 0.28)
    return c.wet(2.4, 0.32).x


NIGHT = [[63, 67, 70, 74], [60, 63, 67, 70], [65, 68, 72, 75], [58, 62, 65, 68]]  # Ebmaj7 Cm7 Fm7 Bb7


def cue_night(dur):
    c = Cue(dur, 80)
    swing = 0.08
    for bar in range(c.bars()):
        ch = NIGHT[bar % 4]
        t0 = c.at(bar * 4)
        for n in ch:
            c.add(t0, ep(n - 12, c.at(3.8)), 0.14)
            c.add(t0 + c.at(2.5 + swing), ep(n - 12, c.at(1.2)), 0.08)
        c.add(t0, bass(ch[0] - 24, c.at(1.5), bright=400), 0.45)
        c.add(t0 + c.at(2.5 + swing), bass(ch[0] - 24 + 7, c.at(1.0), bright=400), 0.35)
        for b in (0, 2.5 + swing):
            c.add(t0 + c.at(b), low(kick(), 900), 0.55)
        for b in (1, 3):
            c.add(t0 + c.at(b), low(snare(), 3000), 0.28)
        for e in range(8):
            c.add(t0 + c.at(e * 0.5 + (swing if e % 2 else 0)), low(hat(), 9000), 0.1, 0.3)
    x = c.wet(1.8, 0.25).x
    crackle = np.zeros(c.n)
    for at in rng.uniform(0, c.n / RATE, int(c.n / RATE * 18)):
        i = int(at * RATE)
        crackle[i:i + 30] += rng.standard_normal(30)[: c.n - i] * 0.6
    crackle = band(crackle, 1000, 9000, 2) * 0.05
    x[:, 0] += crackle
    x[:, 1] += crackle
    return x


BOOK = [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]]  # G Em C D


def cue_bookoff(dur):
    c = Cue(dur, 124)
    bells = [(0, 0.5, 79), (0.5, 0.5, 83), (1, 0.5, 86), (2, 1, 84), (3, 0.5, 83), (3.5, 0.5, 79)]
    for bar in range(c.bars()):
        ch = BOOK[bar % 4]
        t0 = c.at(bar * 4)
        for e in range(8):
            c.add(t0 + c.at(e * 0.5), pluck(ch[e % 3] + 12, c.at(0.45)), 0.22, -0.3 if e % 2 else 0.3)
        for b, off in ((0, 0), (1, 12), (1.5, 7), (2, 0), (3, 12), (3.5, 7)):
            c.add(t0 + c.at(b), bass(ch[0] - 24 + off, c.at(0.35), bright=1000), 0.42)
        for b in (0, 2):
            c.add(t0 + c.at(b), kick(), 0.6)
        for b in (1, 3):
            c.add(t0 + c.at(b), clap(), 0.32)
        for s in range(8):
            c.add(t0 + c.at(s * 0.5 + 0.25), hat(), 0.12, 0.4)
        if bar % 2 == 1:
            for b, length, n in bells:
                c.add(t0 + c.at(b), pluck(n, c.at(length) + 0.4, damp=0.6), 0.2, 0.15)
    return c.wet(1.3, 0.18).x


def cue_ending(dur):
    c = Cue(dur, 76)
    for bar in range(c.bars()):
        ch = ROYAL[bar % 4] if bar < 2 else [48, 52, 55, 59, 62]
        t0 = c.at(bar * 4)
        if t0 >= dur - 0.2:
            break
        c.add(t0, pad([n for n in ch], c.at(4) if bar < 2 else dur - t0, cutoff=1400, attack=0.6), 0.4)
        c.add(t0, piano(ch[0] - 12, c.at(3)), 0.35)
        for e, n in enumerate(ch[1:]):
            c.add(t0 + c.at(0.5 + e * 0.5), piano(n, c.at(2.5)), 0.22)
    for b, length, n in OP_MELODY[:6]:
        c.add(c.at(b * 2), piano(n, c.at(length * 2) + 0.6), 0.32, 0.1)
    return c.wet(2.6, 0.35).x


CUES = {"op": cue_op, "travel": cue_travel, "battle": cue_battle, "deflated": cue_deflated, "sad": cue_sad,
        "night": cue_night, "bookoff": cue_bookoff, "ending": cue_ending}
LEVEL = {"op": 0.95, "travel": 0.75, "battle": 0.95, "deflated": 0.7, "sad": 0.75, "night": 0.7, "bookoff": 0.75, "ending": 0.85}


def ramp(n, a, b):
    return np.linspace(a, b, max(n, 1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("timeline")
    ap.add_argument("-o", "--out-dir", required=True)
    ap.add_argument("--duck-db", type=float, default=-9.0)
    a = ap.parse_args()
    tl = json.loads(Path(a.timeline).read_text(encoding="utf-8"))
    total = tl["total"]
    n = int(round(total * RATE))
    mix = np.zeros((n, 2))
    for q in tl["cues"]:
        if q["name"] not in CUES:
            continue
        dur = q["end"] - q["start"] + 0.6
        x = CUES[q["name"]](dur)
        x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.12 * LEVEL[q["name"]]
        i0 = int(round(q["start"] * RATE))
        i1 = min(n, i0 + len(x))
        seg = x[: i1 - i0].copy()
        fi = int(0.01 * RATE)
        seg[:fi] *= ramp(fi, 0, 1)[:, None]
        tail = min(len(seg), int(0.6 * RATE))
        seg[-tail:] *= ramp(tail, 1, 0)[:, None]
        mix[i0:i1] += seg

    gain = np.ones(n)
    for s, e in tl["cuts"]:
        i0, i1 = int(s * RATE), int(e * RATE)
        gain[i0:i1] = 0
        k = int(0.02 * RATE)
        gain[max(0, i0 - k):i0] = np.minimum(gain[max(0, i0 - k):i0], ramp(i0 - max(0, i0 - k), 1, 0))
        k2 = int(0.25 * RATE)
        gain[i1:i1 + k2] = np.minimum(gain[i1:i1 + k2], ramp(len(gain[i1:i1 + k2]), 0, 1))
    duck = np.ones(n)
    dv = 10 ** (a.duck_db / 20)
    for cap in tl["captions"]:
        i0, i1 = int((cap["start"] - 0.12) * RATE), int((cap["end"] + 0.2) * RATE)
        duck[max(0, i0):i1] = dv
    k = int(0.15 * RATE)
    padded = np.pad(duck, (k, k), mode="edge")
    csum = np.cumsum(np.concatenate([[0.0], padded]))
    duck = ((csum[2 * k:] - csum[:-2 * k]) / (2 * k))[:n]
    mix *= (gain * duck)[:, None]
    end = int(1.2 * RATE)
    mix[-end:] *= ramp(end, 1, 0)[:, None]
    mix = np.tanh(mix * 1.1) / 1.1

    fx = np.zeros((n, 2))
    for tr in tl["transitions"]:
        if tr["effect"] in ("whip", "zoom_blur", "light_leak"):
            w = whoosh(0.45, 600, 6000) if tr["effect"] != "light_leak" else whoosh(0.9, 2000, 300)
            i0 = int((tr["at"] - 0.22) * RATE)
            seg = w[: n - i0]
            fx[i0:i0 + len(seg)] += np.stack([seg, seg], axis=1) * 0.35

    out = Path(a.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, x in (("music", mix), ("transitions", fx)):
        peak = np.abs(x).max()
        if peak > 0.95:
            x = x * (0.95 / peak)
        data = (x * 32767).astype("<i2")
        with wave.open(str(out / f"{name}.wav"), "wb") as w:
            w.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
            w.writeframes(data.tobytes())
        print(out / f"{name}.wav")


if __name__ == "__main__":
    main()
