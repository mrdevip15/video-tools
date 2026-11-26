#!/usr/bin/env python3
"""Transcribe the source footage with word timestamps (faster-whisper, local model).

  py -3.11 templates/anime-vfx-vlog/scripts/transcribe.py source.mp4 -o transcript.json --language id
"""

import argparse
import json

from faster_whisper import WhisperModel


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("-o", "--output", required=True)
    parser.add_argument("--model", default="small")
    parser.add_argument("--language", default="id")
    parser.add_argument("--device", default="cpu", help="cpu or cuda (cuda needs cuBLAS 12 on PATH)")
    args = parser.parse_args()

    compute = "float16" if args.device == "cuda" else "int8"
    model = WhisperModel(args.model, device=args.device, compute_type=compute, cpu_threads=8)
    segments, info = model.transcribe(
        args.source, language=args.language, word_timestamps=True, vad_filter=True,
        beam_size=5, condition_on_previous_text=False,
    )
    out = []
    for s in segments:
        out.append({
            "start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip(),
            "words": [{"start": round(w.start, 2), "end": round(w.end, 2), "word": w.word} for w in (s.words or [])],
        })
        print(f"{s.start:8.2f} {s.end:8.2f} {s.text.strip()}", flush=True)
    with open(args.output, "w", encoding="utf-8") as handle:
        json.dump({"language": info.language, "segments": out}, handle, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
