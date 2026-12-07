#!/usr/bin/env python3
"""Mix the Short's soundtrack: muffle the music under the black cutaway and add synthesized impact booms.

Reads public/song.wav (written by reframe.py) and the "mix" block in src/data/cutlist.json (OUTPUT seconds),
writes public/song-mix.wav. Booms are generated locally (sub sweep + short noise burst), no sample files.

Usage (repo root):  py -3.11 templates/sing-off-battle/prep/mix.py
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
mix = json.loads((ROOT / "src/data/cutlist.json").read_text(encoding="utf-8"))["mix"]
src = ROOT / "public/song.wav"
dst = ROOT / "public/song-mix.wav"

m0, m1 = mix["muffle"]
booms = mix["booms"]
gain = mix.get("boomGain", 0.7)

sub = f"{gain}*sin(2*PI*(42*t+110/5*(1-exp(-5*t))))*exp(-3.2*t)"
parts = [
    f"[0:a]atrim=0:{m0},asetpts=PTS-STARTPTS[a]",
    f"[0:a]atrim={m0}:{m1},asetpts=PTS-STARTPTS,lowpass=f=520,lowpass=f=520,volume=0.85[b]",
    f"[0:a]atrim={m1},asetpts=PTS-STARTPTS[c]",
    "[a][b][c]concat=n=3:v=0:a=1[music]",
    f"aevalsrc=exprs='{sub}|{sub}':d=1.5:s=48000[subw]",
    "anoisesrc=d=0.14:c=pink:a=0.55:r=48000,highpass=f=900,afade=t=out:st=0:d=0.14,aformat=channel_layouts=stereo[noise]",
    "[subw][noise]amix=inputs=2:normalize=0:duration=longest[boom]",
    f"[boom]asplit={len(booms)}" + "".join(f"[s{i}]" for i in range(len(booms))),
]
for i, t in enumerate(booms):
    ms = int(round(t * 1000))
    parts.append(f"[s{i}]adelay={ms}|{ms}[d{i}]")
parts.append("[music]" + "".join(f"[d{i}]" for i in range(len(booms))) +
             f"amix=inputs={len(booms) + 1}:normalize=0:duration=first,alimiter=limit=0.95:level=false[out]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-filter_complex", ";".join(parts), "-map", "[out]",
                "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(dst)], check=True)
print(f"wrote {dst}")
