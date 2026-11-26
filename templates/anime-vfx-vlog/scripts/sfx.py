#!/usr/bin/env python3
"""Original anime sound design for the VFX shots, rendered as one stereo stem per shot.

Every sound is synthesised here (no samples), so the stems are free to use and can be
regenerated. Cue times are in shot seconds and line up with the frames in the shot's JSX.

  py -3.11 templates/anime-vfx-vlog/scripts/sfx.py s01_powerup -o out/anime-vfx-vlog/sfx
"""

import argparse
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, istft, sosfilt, stft

RATE = 48000
rng = np.random.default_rng(2026)


# ---------- basics ----------
def clock(d):
    return np.arange(int(round(d * RATE))) / RATE


def white(n):
    return rng.standard_normal(n)


def brown(n):
    x = np.cumsum(white(n))
    x -= np.convolve(x, np.ones(4801) / 4801, mode="same")
    return x / (np.abs(x).max() + 1e-9)


def band(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=RATE, output="sos"), x)


def low(x, f, order=4):
    return sosfilt(butter(order, f, btype="low", fs=RATE, output="sos"), x)


def high(x, f, order=4):
    return sosfilt(butter(order, f, btype="high", fs=RATE, output="sos"), x)


def norm(x, peak=1.0):
    return x * (peak / (np.abs(x).max() + 1e-9))


def fade(x, a=0.004, r=0.02):
    n = len(x)
    e = np.ones(n)
    na, nr = max(1, int(a * RATE)), max(1, int(r * RATE))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return x * e


def sine_sweep(t, f):
    """Sine whose frequency follows the array f (Hz) sample by sample."""
    return np.sin(2 * np.pi * np.cumsum(f) / RATE)


def sweep_band(x, centres, width=0.5):
    """Band-pass x through a centre frequency that moves over time (array of Hz, any length)."""
    f, tt, z = stft(x, fs=RATE, nperseg=2048, noverlap=1536)
    c = np.interp(np.linspace(0, 1, len(tt)), np.linspace(0, 1, len(centres)), centres)
    logf = np.log2(np.maximum(f, 20))[:, None]
    mask = np.exp(-((logf - np.log2(c)[None, :]) ** 2) / (2 * width**2))
    _, y = istft(z * mask, fs=RATE, nperseg=2048, noverlap=1536)
    return y[: len(x)]


def reverb(x, seconds=1.8, mix=0.3, predelay=0.012, tone=6000):
    """Stereo algorithmic-ish reverb from decaying, decorrelated noise impulse responses."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    out = []
    for seed in (1, 2):
        g = np.random.default_rng(seed)
        ir = g.standard_normal(n) * np.exp(-t * 6.9 / seconds)
        ir = low(ir, tone, 2)
        ir = np.concatenate([np.zeros(int(predelay * RATE)), ir])
        wet = fftconvolve(x, ir)[: len(x) + n]
        out.append(norm(wet, 1.0))
    dry = np.concatenate([x, np.zeros(len(out[0]) - len(x))])
    peak = np.abs(x).max()
    return np.stack([dry * (1 - mix) + out[0] * mix * peak, dry * (1 - mix) + out[1] * mix * peak], axis=1)


def stereo(x, pan=0.0):
    if x.ndim == 2:
        return x
    left, right = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    return np.stack([x * left, x * right], axis=1)


# ---------- sound design ----------
def charge(d):
    """Power gathering: rising harmonic whine, swelling rumble, air, and a reverse suck into the hit."""
    t = clock(d)
    u = t / d
    f = 150 * (1 + 6.5 * u**2.2) * (1 + 0.035 * np.sin(2 * np.pi * (6 + 10 * u) * t))
    whine = sine_sweep(t, f) + 0.5 * sine_sweep(t, 2.01 * f) + 0.22 * sine_sweep(t, 3.02 * f)
    whine = np.tanh(1.6 * whine) * u**1.6
    rumble = low(brown(len(t)), 140) * (0.25 + 0.75 * u) * (1 + 0.5 * np.sin(2 * np.pi * (9 + 22 * u) * t))
    air = sweep_band(white(len(t)), [1500, 7000], 0.6) * u**2
    suck_len = min(int(0.42 * RATE), len(t))
    st = np.arange(suck_len) / RATE
    suck = sweep_band(white(suck_len), [300, 5000], 0.7) * np.exp(-st / 0.12)
    suck = suck[::-1]
    x = 0.42 * norm(whine) + 0.55 * norm(rumble) + 0.22 * norm(air)
    x[-suck_len:] += 0.6 * norm(suck)
    return fade(norm(x), 0.05, 0.004)


def crackle(d, density=26, seed=0):
    """Sparse electric crackle: short resonant ticks and buzzes."""
    g = np.random.default_rng(100 + seed)
    n = int(d * RATE)
    x = np.zeros(n)
    times = np.sort(g.uniform(0, d, int(d * density)))
    for s in times:
        i = int(s * RATE)
        k = int(g.uniform(0.004, 0.03) * RATE)
        burst = g.standard_normal(k) * np.exp(-np.arange(k) / (k / 4))
        x[i:i + k] += burst[: n - i] * g.uniform(0.3, 1)
    return norm(band(x, 1800, 11000, 2))


def zap(d=0.28, seed=0):
    """Electric arc: jittery buzz, gated, with crackle on top."""
    g = np.random.default_rng(200 + seed)
    t = clock(d)
    f = 110 + 60 * np.cumsum(g.standard_normal(len(t))) / np.sqrt(len(t)) * 8
    saw = 2 * ((np.cumsum(np.abs(f)) / RATE) % 1) - 1
    gate = (g.uniform(0, 1, int(d * 60) + 2) > 0.35).astype(float)
    gate = np.repeat(gate, int(RATE / 60) + 1)[: len(t)]
    gate = low(gate, 400, 2)
    buzz = band(saw, 700, 7000, 2) * gate
    x = 0.8 * norm(buzz) + 0.5 * crackle(d, 90, seed)
    return fade(norm(x) * np.exp(-t / (d * 0.6)), 0.002, 0.03)


def impact():
    """The burst: sub drop, punch, taiko body, crunch, metallic shing, big tail."""
    d = 2.2
    t = clock(d)
    sub = sine_sweep(t, 30 + 48 * np.exp(-t / 0.09)) * np.exp(-t / 0.75)
    body = np.sin(2 * np.pi * 96 * t) * np.exp(-t / 0.16) + 0.6 * np.sin(2 * np.pi * 61 * t) * np.exp(-t / 0.28)
    punch = low(white(len(t)), 5000) * np.exp(-t / 0.012)
    crunch = np.tanh(4 * band(white(len(t)), 350, 3200)) * np.exp(-t / 0.11)
    partials = [1870, 2715, 3980, 5230, 6890, 8710]
    shing = sum(np.sin(2 * np.pi * p * t + rng.uniform(0, 6)) * np.exp(-t / (0.5 + 0.12 * i)) / (1 + 0.35 * i)
                for i, p in enumerate(partials))
    shing *= 1 + 0.25 * np.sin(2 * np.pi * 7 * t)
    x = 1.0 * norm(sub) + 0.55 * norm(body) + 0.45 * norm(punch) + 0.35 * norm(crunch) + 0.16 * norm(shing)
    x = np.tanh(1.3 * norm(x)) / np.tanh(1.3)
    return reverb(fade(x, 0.0005, 0.2), seconds=2.4, mix=0.28, tone=4500)


def whoosh(d, f0, f1, width=0.55):
    t = clock(d)
    x = sweep_band(white(len(t)), np.geomspace(f0, f1, 64), width)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return fade(norm(x * e), 0.01, 0.05)


def flames(d, seed=0):
    """Sustained aura roar: low rumble and mid roar under slow random swells, with pops."""
    g = np.random.default_rng(300 + seed)
    t = clock(d)
    lfo = np.interp(t, np.linspace(0, d, int(d * 5) + 2), g.uniform(0.55, 1.0, int(d * 5) + 2))
    lfo = low(lfo, 8, 2)
    rumble = low(brown(len(t)), 220) * lfo
    roar = band(white(len(t)), 260, 1400) * (lfo ** 2)
    pops = np.zeros(len(t))
    for s in g.uniform(0, d, int(d * 14)):
        i = int(s * RATE)
        k = int(0.012 * RATE)
        pops[i:i + k] += np.sin(2 * np.pi * g.uniform(900, 2600) * np.arange(k) / RATE)[: len(t) - i] * np.exp(-np.arange(k) / 90)[: len(t) - i]
    x = 0.7 * norm(rumble) + 0.45 * norm(roar) + 0.18 * norm(pops)
    return norm(x)


def heartbeat():
    """Lub-dub: two low, soft thumps."""
    t = clock(0.5)
    def thump(at, f0, level):
        u = np.clip(t - at, 0, None)
        on = (t >= at).astype(float)
        return on * level * sine_sweep(u, f0 * (1 + 0.8 * np.exp(-u / 0.02))) * np.exp(-u / 0.09)
    x = thump(0.0, 52, 1.0) + thump(0.17, 46, 0.7)
    x += 0.15 * low(white(len(t)), 300) * np.exp(-t / 0.05)
    return fade(norm(np.tanh(1.5 * x)), 0.001, 0.05)


def time_slow(d=1.4):
    """Time slowing down: a falling, filtered tone with a woody whoosh."""
    t = clock(d)
    f = 420 * np.exp(-t / (d * 0.45)) + 45
    tone = sine_sweep(t, f) + 0.4 * sine_sweep(t, f * 1.5)
    air = sweep_band(white(len(t)), [2500, 300], 0.6)
    e = np.minimum(t / 0.04, 1) * np.exp(-t / (d * 0.5))
    return fade(norm((0.7 * norm(tone) + 0.5 * norm(air)) * e), 0.002, 0.1)


def drone(d, rise=1.0):
    """Tension bed: sub pulse plus detuned saws opening up."""
    t = clock(d)
    u = t / d
    saws = sum(2 * ((f * t) % 1) - 1 for f in (55.0, 55.4, 82.4, 110.7))
    cut = 200 + 1800 * u ** 2 * rise
    bed = sweep_band(saws, cut[:: max(1, len(cut) // 64)], 0.9)
    sub = np.sin(2 * np.pi * 41 * t) * (0.6 + 0.4 * u)
    return fade(norm(0.6 * norm(bed) * (0.3 + 0.7 * u) + 0.5 * sub), 0.2, 0.02)


def reverse_whoosh(d=0.6):
    return norm(whoosh(d, 6000, 400)[::-1] * np.linspace(0.2, 1, int(round(d * RATE))) ** 2)


def stamp():
    """Paper slap for a manga stamp or panel."""
    t = clock(0.25)
    x = band(white(len(t)), 900, 5000) * np.exp(-t / 0.02) + 0.6 * np.sin(2 * np.pi * 140 * t) * np.exp(-t / 0.04)
    return fade(norm(x), 0.0005, 0.03)


def sparkle(d=0.9, base=2600, seed=0):
    """Anime glint 'kiiin': bright bell partials with a shimmering tremolo."""
    g = np.random.default_rng(400 + seed)
    t = clock(d)
    ratios = [1, 1.51, 2.02, 2.74, 3.48, 4.21]
    x = sum(np.sin(2 * np.pi * base * r * t + g.uniform(0, 6)) * np.exp(-t / (0.35 / (1 + 0.3 * i))) / (1 + 0.4 * i)
            for i, r in enumerate(ratios))
    x *= 1 + 0.35 * np.sin(2 * np.pi * 23 * t)
    x += 0.3 * high(white(len(t)), 7000) * np.exp(-t / 0.05)
    return reverse_safe(reverb(fade(norm(x), 0.003, 0.1), seconds=1.2, mix=0.3, tone=9000))


def reverse_safe(x):
    return x


def twinkles(d, count=6, seed=0):
    g = np.random.default_rng(500 + seed)
    track = np.zeros((int(d * RATE), 2))
    for i in range(count):
        at = g.uniform(0, d - 0.3)
        lay(track, at, sparkle(0.35, g.uniform(3500, 6000), i)[:, 0], 0.18, g.uniform(-0.7, 0.7))
    return track


def blast(d=1.4):
    """Energy beam release: falling laser tone, roaring noise column and a sub kick."""
    t = clock(d)
    laser = sine_sweep(t, 2400 * np.exp(-t / 0.08) + 180) * np.exp(-t / 0.35)
    column = sweep_band(white(len(t)), [5000, 1200, 500], 0.8) * np.exp(-t / 0.5)
    sub = sine_sweep(t, 35 + 60 * np.exp(-t / 0.05)) * np.exp(-t / 0.5)
    x = 0.5 * norm(laser) + 0.7 * norm(column) + 0.9 * norm(sub)
    return reverb(fade(np.tanh(1.4 * norm(x)), 0.001, 0.2), seconds=1.6, mix=0.3)


# ---------- shots ----------
def lay(track, at, sig, gain, pan=0.0, fade_out=None):
    sig = stereo(sig, pan) * gain
    if fade_out:
        start, end = (int((v - at) * RATE) for v in fade_out)
        e = np.ones(len(sig))
        e[max(0, start):] = 0
        if end > start:
            seg = np.linspace(1, 0, end - start)
            e[max(0, start):max(0, start) + len(seg)] = seg[: len(e) - max(0, start)]
        sig = sig * e[:, None]
    i = int(round(at * RATE))
    sig = sig[: len(track) - i]
    track[i:i + len(sig)] += sig


def s01_powerup():
    fps, frames = 30, 192
    track = np.zeros((int(frames / fps * RATE), 2))
    charge_at, burst = 24 / fps, 48 / fps
    lay(track, charge_at, charge(burst - charge_at), 0.64)
    lay(track, 30 / fps, crackle(burst - 30 / fps, 30, 1), 0.16, -0.2)
    lay(track, burst, impact(), 0.92)
    lay(track, burst + 0.02, whoosh(0.75, 4200, 260), 0.34)
    lay(track, burst + 0.05, flames(4.6, 1), 0.3, fade_out=(burst + 3.3, burst + 4.55))
    for i, (at, pan) in enumerate([(1.92, -0.5), (2.55, 0.55), (3.2, -0.3), (3.95, 0.4), (4.6, -0.45)]):
        lay(track, at, zap(0.22 + 0.08 * (i % 2), i), 0.2, pan)
    return track


def s00_coldopen():
    d = 6.8
    track = np.zeros((int(d * RATE), 2))
    grip, freeze = 1.95, 5.3
    lay(track, grip - 0.05, time_slow(1.6), 0.42)
    lay(track, grip, drone(freeze - grip), 0.3)
    for at in (2.25, 3.05, 3.75, 4.35):
        lay(track, at - 0.02, heartbeat(), 0.62)
    lay(track, freeze - 0.6, reverse_whoosh(0.6), 0.45)
    lay(track, freeze, impact(), 0.85)
    lay(track, freeze + 0.1, stamp(), 0.5)
    lay(track, freeze + 0.23, stamp(), 0.42, 0.3)
    end = int((d - 0.12) * RATE)
    track[end:] *= np.linspace(1, 0, len(track) - end)[:, None]
    return track


def s03_glasses():
    d = 3.0
    track = np.zeros((int(d * RATE), 2))
    on, glint_at = 77 / 30, 78 / 30
    lay(track, on - 0.12, whoosh(0.35, 800, 5000), 0.32)
    lay(track, glint_at, sparkle(1.0, 2600), 0.5)
    lay(track, 81 / 30, sparkle(0.6, 3900, 1), 0.28, 0.4)
    lay(track, on, twinkles(d - on, 5, 1), 1.0)
    return track


def s04_finger():
    d = 86 / 30
    track = np.zeros((int(d * RATE), 2))
    aim, fire = 45 / 30, 72 / 30
    lay(track, aim, charge(fire - aim), 0.5, -0.4)
    lay(track, aim + 0.2, crackle(fire - aim - 0.2, 28, 4), 0.14, -0.5)
    lay(track, 50 / 30 - 0.05, whoosh(0.4, 600, 6000), 0.3, 0.6)
    lay(track, fire, blast(), 0.8)
    lay(track, fire, impact(), 0.55)
    end = int((d - 0.1) * RATE)
    track[end:] *= np.linspace(1, 0.4, len(track) - end)[:, None]
    return track


def s05_friend():
    cut = 66 / 30
    d = cut + 2.0
    track = np.zeros((int(d * RATE), 2))
    lay(track, 40 / 30, sparkle(0.8, 2200, 3), 0.42, -0.3)
    lay(track, 44 / 30, sparkle(0.6, 3300, 4), 0.32, 0.4)
    lay(track, 42 / 30, stamp(), 0.45)
    lay(track, cut - 0.25, whoosh(0.55, 300, 6000), 0.6)
    lay(track, cut, whoosh(0.9, 5000, 200), 0.35)
    return track


def taiko(level=1.0):
    """Big drum hit: pitched skin, low body and a slap."""
    t = clock(1.2)
    skin = sine_sweep(t, 70 + 70 * np.exp(-t / 0.03)) * np.exp(-t / 0.35)
    slap = band(white(len(t)), 300, 2500) * np.exp(-t / 0.015)
    return reverb(fade(norm(np.tanh(1.6 * (norm(skin) + 0.4 * norm(slap)))), 0.0005, 0.2), seconds=1.4, mix=0.22)


def s02_title():
    d = 3.0
    track = np.zeros((int(d * RATE), 2))
    lay(track, 0.0, whoosh(0.3, 400, 5000), 0.4)
    lay(track, 6 / 30, taiko(), 0.9)
    lay(track, 6 / 30, stamp(), 0.4)
    lay(track, 9 / 30, stamp(), 0.28, -0.4)
    lay(track, 11 / 30, stamp(), 0.28, 0.4)
    lay(track, 18 / 30, whoosh(0.5, 1200, 5000), 0.2, -0.3)
    lay(track, 56 / 30, sparkle(1.0, 3100, 7), 0.25, 0.3)
    return track


def shatter(d=1.2, seed=0):
    """Glass barrier breaking: a crack, a noise burst and a shower of bright pings."""
    g = np.random.default_rng(600 + seed)
    t = clock(d)
    x = high(white(len(t)), 2500) * np.exp(-t / 0.08)
    x += 0.8 * band(white(len(t)), 200, 1800) * np.exp(-t / 0.03)
    for _ in range(60):
        at = g.exponential(0.18)
        if at > d - 0.1:
            continue
        i = int(at * RATE)
        k = int(0.25 * RATE)
        tt = np.arange(k) / RATE
        ping = np.sin(2 * np.pi * g.uniform(2500, 9000) * tt) * np.exp(-tt / g.uniform(0.02, 0.09))
        x[i:i + k] += 0.25 * ping[: len(x) - i] * g.uniform(0.3, 1)
    return reverb(fade(norm(x), 0.0005, 0.1), seconds=1.5, mix=0.25, tone=9000)


def eerie(d):
    """Frozen-time bed: a low hollow drone with a thin tinnitus tone."""
    t = clock(d)
    hollow = sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate((55, 82.5, 110.3, 164.8)))
    hollow *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)
    ring = np.sin(2 * np.pi * 6200 * t) * 0.08
    return fade(norm(0.9 * norm(low(hollow, 600)) + ring), 0.05, 0.08)


def s07_barrier():
    d = 7.0
    stop, brk = 72 / 30, 5.4
    track = np.zeros((int(d * RATE), 2))
    lay(track, stop, sparkle(1.4, 1900, 11), 0.55)
    lay(track, stop, time_slow(1.0), 0.4)
    lay(track, stop + 0.05, eerie(brk - stop - 0.05), 0.32)
    lay(track, stop + 0.2, whoosh(0.8, 300, 3000), 0.3)
    lay(track, stop + 0.2, twinkles(1.0, 6, 3), 1.0)
    lay(track, stop + 1.0, taiko(), 0.85)
    lay(track, stop + 1.0, impact(), 0.45)
    lay(track, stop + 1.35, whoosh(0.4, 600, 6000), 0.3, 0.6)
    lay(track, brk - 0.5, reverse_whoosh(0.5), 0.4)
    lay(track, brk, shatter(1.3), 0.75)
    lay(track, brk, impact(), 0.5)
    return track


def sting(notes=(41, 48, 53, 56), d=1.6):
    """Boss sting: a low detuned saw chord stab that sags in pitch."""
    t = clock(d)
    sag = 1 - 0.03 * (1 - np.exp(-t / 0.4))
    x = np.zeros(len(t))
    for n in notes:
        f = 440 * 2 ** ((n - 69) / 12) * sag
        for det in (0.995, 1.0, 1.006):
            x += 2 * ((np.cumsum(f * det) / RATE) % 1) - 1
    x = low(x, 2200) * np.exp(-t / 0.55)
    return reverb(fade(np.tanh(1.2 * norm(x)), 0.003, 0.2), seconds=1.8, mix=0.3)


def gaan(d=2.0):
    """Shock 'ガーン': a low dissonant cluster that falls away."""
    t = clock(d)
    x = sum(np.sin(2 * np.pi * f * t * (1 - 0.06 * t)) * np.exp(-t / 0.9) for f in (73.4, 77.8, 110, 116.5, 155.6))
    x += 0.3 * low(white(len(t)), 900) * np.exp(-t / 0.05)
    return reverb(fade(norm(x), 0.001, 0.2), seconds=2.0, mix=0.3)


def pop():
    t = clock(0.18)
    x = sine_sweep(t, 300 + 900 * np.exp(-t / 0.02)) * np.exp(-t / 0.04)
    return fade(norm(x), 0.0005, 0.02)


def sad_horn(d=2.2):
    """Comedy 'wah-wah-wah-waaah' on a muted brass-like tone."""
    t = clock(d)
    notes = [(0.0, 0.45, 62), (0.5, 0.45, 61), (1.0, 0.45, 60), (1.5, 0.7, 59)]
    x = np.zeros(len(t))
    for at, dur, n in notes:
        i0, i1 = int(at * RATE), int(min(d, at + dur) * RATE)
        tt = t[: i1 - i0]
        f = 440 * 2 ** ((n - 69) / 12) * (1 + (0.02 * np.sin(2 * np.pi * 6 * tt) if n == 59 else 0)) * (1 - (0.06 * tt / dur if n == 59 else 0))
        saw = 2 * ((np.cumsum(f) / RATE) % 1) - 1
        env = np.minimum(tt / 0.04, 1) * np.clip((dur - tt) / 0.08, 0, 1)
        wah = 0.5 + 0.5 * np.sin(2 * np.pi * (1 / dur) * tt - np.pi / 2)
        x[i0:i1] += (low(saw, 600) * (1 - wah) + low(saw, 2200) * wah) * env
    return reverb(fade(norm(x), 0.01, 0.1), seconds=1.2, mix=0.2)


def rain_patter(d):
    g = np.random.default_rng(77)
    x = np.zeros(int(d * RATE))
    for at in g.uniform(0, d, int(d * 40)):
        i = int(at * RATE)
        k = int(0.01 * RATE)
        x[i:i + k] += g.standard_normal(k)[: len(x) - i] * np.exp(-np.arange(k) / 40)[: len(x) - i]
    return norm(band(x, 1500, 8000, 2))


def soul_rise(d=2.6):
    """Soul leaving: a breathy rising whoosh and a soft ethereal choir-like pad."""
    t = clock(d)
    air = sweep_band(white(len(t)), [300, 2500], 0.5) * np.sin(np.pi * t / d)
    f = 520 * (1 + 0.5 * t / d)
    pad = sum(np.sin(2 * np.pi * f * r * t) for r in (1, 1.5, 2.01)) * np.sin(np.pi * t / d) ** 2
    return reverb(fade(norm(0.6 * norm(air) + 0.5 * norm(pad)), 0.05, 0.2), seconds=2.0, mix=0.4)


def s12_sad():
    d, g = 4.6, 0.9
    track = np.zeros((int(d * RATE), 2))
    lay(track, g, gaan(1.4) * 0.6, 0.35)
    lay(track, g + 0.3, sad_horn(), 0.42)
    lay(track, g + 0.35, rain_patter(d - g - 0.4), 0.12, 0.2)
    return track


def s13_tired():
    d, out = 7.4, 4.2
    track = np.zeros((int(d * RATE), 2))
    lay(track, out, soul_rise(2.8), 0.45, 0.3)
    lay(track, out + 0.4, sparkle(1.2, 1700, 13), 0.15, 0.4)
    return track


def choir(d=2.5, root=60):
    """Heavenly 'aah' pad: stacked detuned partials with vowel-ish formant bands."""
    t = clock(d)
    x = np.zeros(len(t))
    for n in (root, root + 4, root + 7, root + 12):
        f = 440 * 2 ** ((n - 69) / 12)
        for det in (0.996, 1.0, 1.004):
            x += 2 * ((f * det * t) % 1) - 1
    x = band(x, 500, 1300, 2) + 0.5 * band(x, 2300, 3200, 2)
    env = np.minimum(t / 0.25, 1) * np.clip((d - t) / 0.6, 0, 1)
    return reverb(fade(norm(x * env), 0.05, 0.1), seconds=2.5, mix=0.45)


def s10_food():
    d, lit = 3.7, 0.25
    track = np.zeros((int(d * RATE), 2))
    lay(track, lit, choir(3.3), 0.36)
    lay(track, lit, sparkle(1.2, 2400, 21), 0.35)
    lay(track, lit + 0.15, twinkles(d - lit - 0.2, 6, 4), 1.0)
    return track


def s14_ending():
    d, freeze, shrink = 6.0, 3.0, 3.45
    track = np.zeros((int(d * RATE), 2))
    lay(track, freeze, stamp(), 0.5)
    lay(track, freeze, sparkle(0.8, 1500, 31), 0.25)
    lay(track, shrink, whoosh(0.55, 2500, 400), 0.3)
    for i, at in enumerate((shrink + 0.15, shrink + 0.3, shrink + 0.45, shrink + 0.6)):
        lay(track, at + 0.1, stamp(), 0.42, (-0.6, 0.0, 0.6, -0.4)[i])
    return track


def s15_endcard():
    d = 4.0
    track = np.zeros((int(d * RATE), 2))
    lay(track, 0.0, whoosh(1.2, 200, 1200), 0.2)
    lay(track, 0.35, taiko(), 0.8)
    lay(track, 0.35, stamp(), 0.4)
    lay(track, 0.75, sparkle(1.6, 1300, 41), 0.25)
    return track


def chime(notes=(76, 79, 83), gap=0.12):
    """Shop-door 'pinpon' or a happy little arpeggio of soft bell tones."""
    d = gap * len(notes) + 0.9
    t = clock(d)
    x = np.zeros(len(t))
    for i, n in enumerate(notes):
        f = 440 * 2 ** ((n - 69) / 12)
        i0 = int(i * gap * RATE)
        tt = t[: len(t) - i0]
        x[i0:] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2.01 * f * tt)) * np.exp(-tt / 0.35)
    return reverb(fade(norm(x), 0.002, 0.1), seconds=1.0, mix=0.25)


def coin():
    t = clock(0.5)
    x = (np.sin(2 * np.pi * 1975 * t) + np.sin(2 * np.pi * 2637 * t) * (t > 0.06)) * np.exp(-t / 0.12)
    return fade(norm(x), 0.001, 0.05)


def s08_panels():
    d = 3.2
    track = np.zeros((int(d * RATE), 2))
    for at, pan in ((0.0, -0.5), (0.4, 0.5), (0.8, 0.0)):
        lay(track, at, stamp(), 0.5, pan)
        lay(track, at, whoosh(0.25, 800, 5000), 0.22, pan)
    lay(track, 0.4 + 0.13, coin(), 0.3, 0.5)
    lay(track, 0.8 + 0.13, chime((76, 72)), 0.3)
    return track


def s09_headphones():
    d = 4.6
    track = np.zeros((int(d * RATE), 2))
    lay(track, 0.85, chime((72, 76, 79, 84), 0.1), 0.25)
    for i in range(9):
        at = 0.9 + i * 0.4
        if at < d - 0.4:
            lay(track, at, pop(), 0.16, (-0.5 if i % 2 == 0 else 0.5))
    return track


def s11a_boss():
    d, freeze, resume = 4.3, 0.5, 3.0
    track = np.zeros((int(d * RATE), 2))
    lay(track, freeze, impact(), 0.6)
    lay(track, freeze, sting(), 0.55)
    lay(track, freeze + 0.03, whoosh(0.35, 500, 6000), 0.3, 0.6)
    lay(track, freeze + 0.1, whoosh(0.35, 500, 6000), 0.3, -0.6)
    lay(track, freeze + 0.2, taiko(), 0.8)
    lay(track, freeze + 0.33, stamp(), 0.4)
    lay(track, freeze + 0.4, sparkle(0.5, 1500, 9), 0.2)
    lay(track, resume - 0.25, reverse_whoosh(0.25), 0.35)
    return track


def s11c_try():
    d, drop = 5.0, 3.5
    track = np.zeros((int(d * RATE), 2))
    lay(track, 0.3, crackle(drop - 0.3, 40, 9), 0.2)
    for i, (at, pan) in enumerate([(0.4, -0.4), (1.0, 0.3), (1.7, -0.2), (2.3, 0.5), (2.9, -0.5)]):
        lay(track, at, zap(0.3, 20 + i), 0.24, pan)
    lay(track, drop, gaan(), 0.7)
    lay(track, drop, stamp(), 0.35)
    return track


def s11d_again():
    d, fire = 4.2, 2.0
    track = np.zeros((int(d * RATE), 2))
    lay(track, fire - 0.3, reverse_whoosh(0.3), 0.35)
    lay(track, fire, taiko(), 0.85)
    lay(track, fire, flames(d - fire, 5), 0.38)
    lay(track, fire + 0.1, stamp(), 0.38)
    return track


def s11e_fail():
    d, slow, slip, hold_end = 7.5, 2.5, 5.44, 5.84
    track = np.zeros((int(d * RATE), 2))
    lay(track, slow - 0.05, time_slow(1.6), 0.38)
    lay(track, slow, drone(slip - slow), 0.28)
    for at in (3.0, 3.75, 4.4, 4.95):
        lay(track, at - 0.02, heartbeat(), 0.6)
    lay(track, slip - 0.45, reverse_whoosh(0.45), 0.4)
    lay(track, slip, impact(), 0.85)
    lay(track, slip, shatter(0.9, 2), 0.35)
    lay(track, hold_end, gaan(2.4), 0.65)
    lay(track, hold_end + 0.1, stamp(), 0.55)
    lay(track, hold_end + 0.22, taiko(), 0.6)
    return track


def s11f_final():
    d, at = 8.6, 4.0
    track = np.zeros((int(d * RATE), 2))
    lay(track, at, pop(), 0.5)
    lay(track, at + 0.4, sparkle(0.6, 2000, 12), 0.18, 0.5)
    return track


SHOTS = {"s08_panels": s08_panels, "s09_headphones": s09_headphones, "s10_food": s10_food, "s14_ending": s14_ending, "s15_endcard": s15_endcard, "s12_sad": s12_sad, "s13_tired": s13_tired, "s11a_boss": s11a_boss, "s11c_try": s11c_try, "s11d_again": s11d_again, "s11e_fail": s11e_fail, "s11f_final": s11f_final, "s07_barrier": s07_barrier, "s02_title": s02_title, "s05_friend": s05_friend, "s00_coldopen": s00_coldopen, "s01_powerup": s01_powerup, "s03_glasses": s03_glasses, "s04_finger": s04_finger}


def save(path, x):
    peak = np.abs(x).max()
    if peak > 0.97:
        x = x * (0.97 / peak)
    data = (x * 32767).astype("<i2")
    with wave.open(str(path), "wb") as out:
        out.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        out.writeframes(data.tobytes())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("shot", choices=sorted(SHOTS))
    parser.add_argument("-o", "--out-dir", required=True)
    args = parser.parse_args()
    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"{args.shot}_sfx.wav"
    save(path, SHOTS[args.shot]())
    print(path)


if __name__ == "__main__":
    main()
