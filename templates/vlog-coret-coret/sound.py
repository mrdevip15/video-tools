"""Make the original music and Foley for the Day 2 edit as separate WAV assets."""

import wave
from pathlib import Path

import numpy as np

RATE = 48000
DESTINATION = Path(__file__).resolve().parent / "public" / "audio"
RNG = np.random.default_rng(40218)


def clock(duration):
    return np.arange(round(duration * RATE)) / RATE


def tone(frequency, t):
    return np.sin(2 * np.pi * frequency * t)


def sweep(t, start, end):
    rate = (end - start) / t[-1]
    return np.sin(2 * np.pi * (start * t + 0.5 * rate * t**2))


def envelope(t, attack, decay):
    release = np.clip((t[-1] - t) / min(0.045, t[-1] / 2), 0, 1)
    return np.minimum(t / attack, 1) * np.exp(-t / decay) * release


def noise(t):
    white = RNG.normal(0, 1, len(t))
    return np.convolve(white, np.hanning(19) / 9, mode="same")


def frequency(note):
    return 440 * 2 ** ((note - 69) / 12)


def pluck(note, duration, decay):
    t = clock(duration)
    hz = frequency(note)
    body = tone(hz, t) + 0.22 * tone(hz * 2, t) + 0.09 * tone(hz * 3.015, t)
    return body * envelope(t, 0.012, decay)


def lay(track, time, signal, level, pan=0.0):
    start = round(time * RATE)
    signal = signal[: len(track) - start]
    stereo = np.sqrt((1 + np.array([-pan, pan])) / 2)
    track[start : start + len(signal)] += signal[:, None] * level * stereo


def save(name, signal):
    if signal.ndim == 1:
        signal = np.stack((signal, signal), axis=1)
    data = (np.clip(signal, -0.98, 0.98) * 32767).astype("<i2")
    with wave.open(str(DESTINATION / (name + ".wav")), "wb") as target:
        target.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        target.writeframes(data.tobytes())


def score(name, bpm, chords, night):
    beat = 60 / bpm
    duration = 4 * len(chords) * beat
    track = np.zeros((round(duration * RATE), 2), dtype=np.float32)
    for bar, chord in enumerate(chords):
        start = bar * 4 * beat
        root, *voicing = chord
        for offset, note, level in [(0, root, 0.22), (2.5, root + 7, 0.13)]:
            lay(track, start + offset * beat, pluck(note, 0.95, 0.27), level)
        for offset, level in [(0.5, 0.064), (2, 0.079), (3.25, 0.05)]:
            for i, note in enumerate(voicing):
                lay(track, start + offset * beat + i * 0.014, pluck(note, 1.13, 0.29), level, (i - 1) * 0.35)
        if bar % 4 in (1, 3):
            for i, note in enumerate([voicing[-1] + 12, voicing[-2] + 12, voicing[-1] + 12]):
                lay(track, start + (0.4 + i * 0.57) * beat, pluck(note, 0.6, 0.16), 0.065, 0.32)
        for offset in (0, 2):
            t = clock(0.18)
            lay(track, start + offset * beat, sweep(t, 93, 42) * envelope(t, 0.012, 0.05), 0.11)
        for offset in (1.45, 3.5):
            t = clock(0.12)
            lay(track, start + offset * beat, noise(t) * envelope(t, 0.006, 0.023), 0.13, -0.34)
        if not night:
            for offset in (1, 3):
                t = clock(0.087)
                tap = 0.45 * noise(t) + tone(687, t) * 0.12
                lay(track, start + offset * beat, tap * envelope(t, 0.003, 0.017), 0.17, 0.31)
    fades = min(round(0.25 * RATE), len(track) // 2)
    track[:fades] *= np.linspace(0, 1, fades)[:, None]
    track[-fades:] *= np.linspace(1, 0, fades)[:, None]
    save(name, track)


def effects():
    t = clock(0.37)
    save("squeak", 0.64 * envelope(t, 0.017, 0.12) * (sweep(t, 420, 1000) + 0.18 * sweep(t, 805, 1820)))
    t = clock(0.36)
    save("bonk", envelope(t, 0.003, 0.072) * (0.72 * sweep(t, 295, 107) + 0.15 * noise(t)))
    t = clock(0.54)
    save("ting", envelope(t, 0.007, 0.12) * (0.54 * tone(1258, t) + 0.22 * tone(1720, t)))
    t = clock(0.48)
    save("coin", envelope(t, 0.008, 0.12) * (0.56 * tone(980, t) + 0.31 * tone(1560, t) + 0.12 * tone(2240, t)))
    t = clock(0.21)
    save("pop", 0.77 * envelope(t, 0.005, 0.047) * sweep(t, 395, 150))
    t = clock(0.27)
    save("plop", 0.63 * envelope(t, 0.01, 0.06) * sweep(t, 463, 138))
    t = clock(0.16)
    save("tap", envelope(t, 0.005, 0.035) * (0.46 * tone(166, t) + 0.28 * noise(t)))
    t = clock(0.45)
    save("pencil", 0.75 * noise(t) * envelope(t, 0.041, 0.22) * (0.55 + 0.45 * tone(16, t)))
    t = clock(0.55)
    save("page", envelope(t, 0.037, 0.25) * (0.83 * noise(t) * (0.6 + 0.4 * sweep(t, 14, 44)) + 0.08 * sweep(t, 290, 140)))


DESTINATION.mkdir(parents=True, exist_ok=True)
day = [(45, 60, 64, 71), (50, 62, 65, 69), (43, 59, 62, 67), (48, 60, 64, 67)]
evening = [(48, 55, 59, 64), (45, 57, 60, 64), (41, 57, 60, 65), (43, 55, 59, 62)]
score("day", 103, day * 4, night=False)
score("evening", 88, evening * 4, night=True)
effects()
