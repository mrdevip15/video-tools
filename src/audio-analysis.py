"""Analyze a local audio stream for beat-synced cuts in a video timeline."""

import argparse
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile


SAMPLE_RATE = 22050
HOP_LENGTH = 256
STEP_SECONDS = HOP_LENGTH / SAMPLE_RATE


def decode_audio(source):
    try:
        decoded = subprocess.run(
            [
                "ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error",
                "-i", str(source), "-map", "0:a:0", "-ac", "1", "-ar",
                str(SAMPLE_RATE), "-f", "f32le", "pipe:1",
            ],
            capture_output=True,
            check=True,
        )
    except FileNotFoundError as error:
        raise ValueError("FFmpeg was not found on PATH.") from error
    except subprocess.CalledProcessError as error:
        detail = error.stderr.decode("utf-8", errors="replace").strip()
        raise ValueError(f"FFmpeg could not decode the first audio stream: {detail}") from error
    if not decoded.stdout:
        raise ValueError("The first audio stream contains no samples.")
    return decoded.stdout


def analyze(source, fps, cut_every, bpm_hint):
    import librosa
    import numpy as np

    samples = np.frombuffer(decode_audio(source), dtype="<f4")
    duration = len(samples) / SAMPLE_RATE
    signal = np.pad(samples, (0, 2048 - len(samples))) if len(samples) < 2048 else samples
    envelope = librosa.onset.onset_strength(y=signal, sr=SAMPLE_RATE, hop_length=HOP_LENGTH)
    options = {"onset_envelope": envelope, "sr": SAMPLE_RATE, "hop_length": HOP_LENGTH}
    onset_frames = librosa.onset.onset_detect(**options)
    tempo, beat_frames = librosa.beat.beat_track(**options, bpm=bpm_hint, trim=False)

    onset_frames = onset_frames[onset_frames * STEP_SECONDS < duration]
    beat_frames = beat_frames[beat_frames * STEP_SECONDS < duration]
    # A tempo tracker also proposes a grid for irregular transients. Require at
    # least three detected attacks near that grid before using it for cuts.
    tolerance = round(0.075 / STEP_SECONDS)
    if len(onset_frames) and len(beat_frames):
        beat_frames = beat_frames[
            (beat_frames >= onset_frames[0] - tolerance)
            & (beat_frames <= onset_frames[-1] + tolerance)
        ]
        right = np.searchsorted(onset_frames, beat_frames)
        left_distance = np.abs(beat_frames - onset_frames[np.maximum(0, right - 1)])
        right_distance = np.abs(beat_frames - onset_frames[np.minimum(right, len(onset_frames) - 1)])
        supported = np.count_nonzero(np.minimum(left_distance, right_distance) <= tolerance)
        if supported < max(3, math.ceil(len(beat_frames) * 0.55)):
            beat_frames = beat_frames[:0]
    else:
        beat_frames = beat_frames[:0]

    peak = float(np.max(envelope)) or 1.0

    def marker(frame):
        seconds = int(frame) * STEP_SECONDS
        strength = float(np.max(envelope[max(0, int(frame) - 2):int(frame) + 3])) / peak
        return {
            "timeSeconds": round(seconds, 6),
            "frame": math.floor(seconds * fps + 0.5),
            "strength": round(strength, 4),
        }

    beats = [marker(frame) for frame in beat_frames]
    onsets = [marker(frame) for frame in onset_frames]
    if beats:
        cut_source = "beat"
        candidates = beats[::cut_every]
    else:
        cut_source = "onset" if onsets else None
        candidates = onsets

    cuts = []
    final_frame = math.ceil(duration * fps)
    for event in candidates:
        if not 0 < event["frame"] < final_frame:
            continue
        if cuts and (event["frame"] == cuts[-1]["frame"] or (
            cut_source == "onset" and event["timeSeconds"] - cuts[-1]["timeSeconds"] < 0.35
        )):
            continue
        cuts.append(event)

    return {
        "schemaVersion": 1,
        "source": source.name,
        "durationSeconds": round(duration, 6),
        "durationFrames": final_frame,
        "fps": fps,
        "bpm": round(float(np.asarray(tempo).item()), 2) if beats else None,
        "cutSource": cut_source,
        "beats": beats,
        "onsets": onsets,
        "cuts": cuts,
    }


def write_json(output, source, analysis):
    payload = json.dumps(analysis, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    if output is None:
        print(payload, end="")
        return
    if output.resolve() == source or (output.exists() and output.samefile(source)):
        raise ValueError("The output path must be different from the input file.")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as temporary:
        pending = Path(temporary.name)
    try:
        pending.write_text(payload, encoding="utf-8")
        os.replace(pending, output)
    finally:
        pending.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, prog="video-tools audio")
    parser.add_argument("input", type=Path, help="local audio or video file readable by FFmpeg")
    parser.add_argument("-o", "--output", type=Path, help="write JSON to a file (default: stdout)")
    parser.add_argument("--fps", type=float, default=30, help="video timeline FPS (default: 30)")
    parser.add_argument("--cut-every", type=int, default=4, help="suggest a cut every N beats (default: 4)")
    parser.add_argument("--bpm", type=float, help="use a known BPM when tracking the beat grid")
    args = parser.parse_args()
    if not math.isfinite(args.fps) or not 0 < args.fps <= 1000 or args.cut_every < 1:
        parser.error("--fps must be between 0 (exclusive) and 1000, and --cut-every must be at least 1")
    if args.bpm is not None and not 20 <= args.bpm <= 400:
        parser.error("--bpm must be between 20 and 400")

    source = args.input.resolve()
    if not source.is_file():
        parser.error(f"input is not a local file: {args.input}")
    try:
        write_json(args.output, source, analyze(source, args.fps, args.cut_every, args.bpm))
    except (ImportError, OSError, ValueError) as error:
        print(f"Audio analysis failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
