"""Create an original, royalty-free ambient placeholder for public/music/perfect.mp3.

This is NOT the Ed Sheeran song. Replace public/music/perfect.mp3 with a
legally owned copy of "Perfect" by Ed Sheeran.
"""
from __future__ import annotations

import math
import random
import shutil
import subprocess
import sys
import wave
from array import array
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TMP = Path(__file__).resolve().parent / "_placeholder_music.wav"
OUT = ROOT / "public" / "music" / "perfect.mp3"
OUT.parent.mkdir(parents=True, exist_ok=True)

SR = 44100
DUR = 38.0
N = int(SR * DUR)
TAU = 2 * math.pi
LEFT = array("d", [0.0]) * N
RIGHT = array("d", [0.0]) * N


def freq(note: str) -> float:
    names = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3, "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}
    name, octave = note[:-1], int(note[-1])
    return 440.0 * (2 ** ((names[name] + (octave - 4) * 12) / 12))


def add_pad(start: float, dur: float, notes: list[str], gain: float = 0.08) -> None:
    i0, i1 = int(start * SR), min(N, int((start + dur) * SR))
    if i0 >= N:
        return
    for k, note in enumerate(notes):
        f = freq(note) * (1 + (k - 1) * 0.0025)
        pan = 0.5 + 0.28 * math.sin(k * 1.7 + start)
        gl, gr = gain * (1 - pan * 0.55), gain * (0.45 + pan * 0.55)
        ph0 = 0.3 * k
        for idx in range(i0, i1):
            tt = (idx - i0) / SR
            env = math.sin(min(tt / 1.6, 1.0) * math.pi / 2) ** 2 * math.sin(min((dur - tt) / 1.8, 1.0) * math.pi / 2) ** 2
            phase = TAU * f * tt + 0.0012 * math.sin(TAU * 0.17 * tt + k)
            tone = math.sin(phase) + 0.32 * math.sin(2 * phase + ph0) + 0.12 * math.sin(3 * phase + ph0) + 0.22 * math.sin(phase * 0.5)
            voice = tone * env
            LEFT[idx] += voice * gl
            RIGHT[idx] += voice * gr


def add_bell(start: float, note: str, gain: float = 0.085, dur: float = 3.8) -> None:
    i0, i1 = int(start * SR), min(N, int((start + dur) * SR))
    if i0 >= N:
        return
    f = freq(note)
    pan = 0.42 + 0.18 * math.sin(start * 0.7)
    gl, gr = gain * (1 - pan * 0.6), gain * (0.4 + pan * 0.6)
    for idx in range(i0, i1):
        tt = (idx - i0) / SR
        env = math.exp(-tt * 1.35) * min(tt / 0.012, 1.0)
        tone = (
            math.sin(TAU * f * tt)
            + 0.35 * math.sin(TAU * f * 2.01 * tt) * math.exp(-tt * 1.8)
            + 0.12 * math.sin(TAU * f * 3.02 * tt) * math.exp(-tt * 3.0)
        )
        voice = tone * env
        LEFT[idx] += voice * gl
        RIGHT[idx] += voice * gr


def add_bass(start: float, dur: float, note: str, gain: float = 0.09) -> None:
    i0, i1 = int(start * SR), min(N, int((start + dur) * SR))
    f = freq(note)
    for idx in range(i0, i1):
        tt = (idx - i0) / SR
        env = math.sin(min(tt / 1.2, 1.0) * math.pi / 2) ** 2 * math.sin(min((dur - tt) / 1.6, 1.0) * math.pi / 2) ** 2
        bass = math.sin(TAU * f * tt) * gain * env
        LEFT[idx] += bass
        RIGHT[idx] += bass


# A gentle, original progression in D major: Dmaj9 - Bm9 - Gmaj7 - A6sus
chords = [
    (0.0, 9.6, ["D3", "A3", "C#4", "E4", "F#4"]),
    (8.8, 9.6, ["B2", "F#3", "A3", "C#4", "D4"]),
    (17.6, 9.6, ["G2", "D3", "F#3", "B3", "D4"]),
    (26.4, 11.4, ["A2", "E3", "G3", "B3", "C#4"]),
]
for start, dur, notes in chords:
    add_pad(start, dur, notes, gain=0.07)

melody = [
    (1.0, "F#5"), (2.7, "A5"), (4.3, "E5"), (5.9, "D5"), (7.4, "C#5"),
    (9.6, "D5"), (11.2, "F#5"), (12.9, "A5"), (14.6, "B5"), (16.2, "A5"),
    (18.4, "G5"), (20.0, "B5"), (21.7, "A5"), (23.4, "F#5"), (25.0, "D5"),
    (27.2, "E5"), (28.9, "A5"), (30.6, "C#6"), (32.3, "B5"), (33.9, "A5"), (35.4, "F#5"),
]
random.seed(11)
for when, note in melody:
    add_bell(when, note, gain=0.07 + 0.02 * random.random())

for start, dur, note in [(0.0, 9.4, "D2"), (8.8, 9.4, "B1"), (17.6, 9.4, "G1"), (26.4, 11.4, "A1")]:
    add_bass(start, dur, note, gain=0.085)

# Airy stereo shimmer from a smoothed noise bed.
random.seed(7)
noise = [random.uniform(-1, 1) for _ in range(N)]
kernel = 301
running = 0.0
hann = [0.5 - 0.5 * math.cos(TAU * i / (kernel - 1)) for i in range(kernel)]
hann_sum = sum(hann)
smoothed = array("d", [0.0]) * N
for i in range(kernel, N):
    running += noise[i] * hann[0]
    smoothed[i] = 0.0
# Simple box + window smoothing done with a rolling sum of Hann terms is costly; use a moving average twice.
box = 140
acc = 0.0
for i in range(N):
    acc += noise[i]
    if i >= box:
        acc -= noise[i - box]
    smoothed[i] = acc / box
acc = 0.0
air = array("d", [0.0]) * N
for i in range(N):
    acc += smoothed[i]
    if i >= box:
        acc -= smoothed[i - box]
    air[i] = (acc / box) * 0.16 * (0.55 + 0.45 * math.sin(TAU * 0.06 * i / SR))
shift = 221
for i in range(N):
    LEFT[i] += air[i]
    RIGHT[i] += air[(i - shift) % N]

# Fade in/out and gentle limiting.
peak = 1e-9
for i in range(N):
    tt = i / SR
    fade = min(tt / 2.0, 1.0) * min((DUR - tt) / 3.0, 1.0)
    LEFT[i] *= fade
    RIGHT[i] *= fade
    peak = max(peak, abs(LEFT[i]), abs(RIGHT[i]))
scale = 0.72 / peak
pcm = array("h")
for i in range(N):
    pcm.append(int(max(-1.0, min(1.0, LEFT[i] * scale)) * 32767))
    pcm.append(int(max(-1.0, min(1.0, RIGHT[i] * scale)) * 32767))

with wave.open(str(TMP), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())

ffmpeg = shutil.which("ffmpeg")
if not ffmpeg:
    print(f"ffmpeg was not found. The WAV is ready at {TMP}; encode it to {OUT} manually.")
    sys.exit(0)
subprocess.run(
    [ffmpeg, "-y", "-loglevel", "error", "-i", str(TMP), "-codec:a", "libmp3lame", "-b:a", "160k", str(OUT)],
    check=True,
)
TMP.unlink(missing_ok=True)
print("wrote", OUT.relative_to(ROOT), f"({OUT.stat().st_size / 1024:.0f} KB)")
