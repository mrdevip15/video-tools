#!/usr/bin/env python3
"""Reframe the 16:9 sing-off into a 9:16 clip whose camera follows the singer who is singing.

Reads src/data/cutlist.json (source ranges, shot cuts, per-singer face tracks, focus modes, songs) and writes:
  prep/clip-reframed.mp4            1080x1920, 30 fps, no audio (teaser freeze + main range), ungraded
  public/song.wav                   teaser audio + main audio + faded tail under the end card
  src/data/reframe-events.json      focus segments, whips, cuts and song changes in OUTPUT seconds

Usage (repo root):
  py -3.11 templates/sing-off-battle/prep/reframe.py "<source video>"

Focus modes: I / R = 9:16 window on that singer, mid = window between them (wide shots),
split = stacked halves (I on top, R below). A focus change inside a shot becomes an eased
whip-pan with horizontal motion blur; a change on a shot cut is a hard cut.
"""
import argparse
import bisect
import json
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CUT = json.loads((ROOT / "src/data/cutlist.json").read_text(encoding="utf-8"))
FPS = CUT["fps"]
OW, OH = CUT["width"], CUT["height"]
WHIP_PRE, WHIP_POST = 3, 5  # frames before / after the focus change


def probe_size(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
        "-of", "csv=p=0", path,
    ], text=True).strip()
    w, h = out.split(",")[:2]
    return int(w), int(h)


def decode(path, start, n, w, h):
    """Yield n BGR frames starting at source time `start`."""
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{start:.3f}", "-i", path, "-frames:v", str(n),
           "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=w * h * 3)
    size = w * h * 3
    last = None
    for _ in range(n):
        buf = proc.stdout.read(size)
        if len(buf) < size:
            break
        last = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        yield last
    proc.stdout.close()
    proc.wait()


def ease(p):
    p = min(1.0, max(0.0, p))
    return 4 * p ** 3 if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("source")
    ap.add_argument("--crf", default="14")
    args = ap.parse_args()

    SW, SH = probe_size(args.source)
    tz, mn = CUT["teaser"], CUT["main"]
    teaser_f = round(tz["dur"] * FPS)
    main_f = round((mn["end"] - mn["src"]) * FPS)
    total_f = teaser_f + main_f
    out0 = tz["dur"]  # output time where the main range starts

    def to_out(src):
        return round(out0 + (src - mn["src"]), 3)

    shots = CUT["shots"]
    focus = CUT["focus"]
    focus_t = [f["from"] for f in focus]

    def shot_id(t):
        return bisect.bisect_right(shots, t)

    def mode_at(t):
        i = bisect.bisect_right(focus_t, t) - 1
        return focus[max(0, i)]["mode"]

    # Smoothed face tracks for every main frame (moving average inside each shot).
    src_times = np.array([mn["src"] + k / FPS for k in range(main_f)])
    sids = np.array([shot_id(t) for t in src_times])

    def track(name):
        pts = np.array(CUT["tracks"][name], dtype=float)
        raw = np.interp(src_times, pts[:, 0], pts[:, 1])
        sm = raw.copy()
        half = 6
        for k in range(main_f):
            lo, hi = max(0, k - half), min(main_f, k + half + 1)
            sel = sids[lo:hi] == sids[k]
            sm[k] = raw[lo:hi][sel].mean()
        return sm

    xI, xR = track("I"), track("R")

    def single_x(mode, k):
        if mode == "I":
            return xI[k]
        if mode == "R":
            return xR[k]
        return 0.5 * (xI[k] + xR[k])

    # Whip windows: focus changes inside a shot between single-window modes.
    whips = []
    for a, b in zip(focus, focus[1:]):
        tc = b["from"]
        near_cut = min(abs(tc - s) for s in shots) < 1.5 / FPS
        if near_cut or "split" in (a["mode"], b["mode"]):
            continue
        kc = round((tc - mn["src"]) * FPS)
        whips.append({"k0": kc - WHIP_PRE, "k1": kc + WHIP_POST, "from": a["mode"], "to": b["mode"], "kc": kc})

    ch = SH - round(CUT["labelCropTop"] * SH)
    y0 = SH - ch
    cw = ch * OW / OH

    def window_x(k):
        """Centre x (0..1) of the 9:16 window for main frame k, or None in split mode."""
        t = src_times[k]
        for w in whips:
            if w["k0"] <= k < w["k1"]:
                p = (k - w["k0"]) / (w["k1"] - w["k0"])
                return (1 - ease(p)) * single_x(w["from"], k) + ease(p) * single_x(w["to"], k)
        m = mode_at(t)
        if m == "split":
            return None
        return single_x(m, k)

    def crop_single(img, cx):
        s = OW / cw
        x0 = min(max(cx * SW - cw / 2, 0), SW - cw)
        M = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
        return cv2.warpAffine(img, M, (OW, OH), flags=cv2.INTER_LINEAR)

    split_keys = sorted((float(k), v) for k, v in CUT["split"].items() if not k.startswith("_"))

    def crop_split(img, k):
        t = src_times[k]
        rw = [v for s, v in split_keys if s <= t + 1e-6][-1]
        rh = rw * (OH / 2) / OW
        halves = []
        for cx in (xI[k], xR[k]):
            x0 = int(round(min(max(cx * SW - rw / 2, 0), SW - rw)))
            region = img[y0:int(y0 + rh), x0:int(x0 + rw)]
            halves.append(cv2.resize(region, (OW, OH // 2), interpolation=cv2.INTER_AREA))
        return np.vstack(halves)

    def motion_blur(frame, dx):
        n = int(min(150, abs(dx) * 1.15))
        if n < 3:
            return frame
        kern = np.zeros((1, n), np.float32)
        kern[0, :] = 1.0 / n
        return cv2.filter2D(frame, -1, kern)

    pub = ROOT / "public"
    pub.mkdir(exist_ok=True)
    enc = subprocess.Popen([
        "ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{OW}x{OH}", "-r", str(FPS),
        "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", args.crf, "-pix_fmt", "yuv420p", "-g", "30",
        "-movflags", "+faststart", str(ROOT / "prep" / "clip-reframed.mp4"),
    ], stdin=subprocess.PIPE)

    # Teaser: a few frames of motion, then freeze on the last one.
    motion_n = max(1, round(tz["motion"] * FPS))
    teaser_frames = list(decode(args.source, tz["src"], motion_n, SW, SH))
    tpts = np.array(CUT["tracks"]["I"], dtype=float)
    for f in range(teaser_f):
        img = teaser_frames[min(f, len(teaser_frames) - 1)]
        cx = float(np.interp(tz["src"] + min(f, motion_n - 1) / FPS, tpts[:, 0], tpts[:, 1]))
        enc.stdin.write(crop_single(img, cx).tobytes())

    prev_x = None
    written = 0
    for k, img in enumerate(decode(args.source, mn["src"], main_f, SW, SH)):
        cx = window_x(k)
        if cx is None:
            frame = crop_split(img, k)
            prev_x = None
        else:
            frame = crop_single(img, cx)
            in_whip = any(w["k0"] <= k < w["k1"] for w in whips)
            if in_whip and prev_x is not None:
                frame = motion_blur(frame, (cx - prev_x) * SW * OW / cw)
            prev_x = cx
        enc.stdin.write(frame.tobytes())
        written += 1
        if k % 150 == 0:
            print(f"frame {k}/{main_f}", flush=True)
    while written < main_f:  # pad if the decoder came up short
        enc.stdin.write(frame.tobytes())
        written += 1
    enc.stdin.close()
    enc.wait()

    # Audio: teaser hit, then the main range running on under the end card with a fade.
    tail = CUT["tail"]["dur"]
    a_end = mn["end"] + tail
    filt = (
        f"[0:a]atrim={tz['audioSrc']}:{tz['audioSrc'] + tz['dur']},asetpts=PTS-STARTPTS,"
        f"afade=t=out:st={tz['dur'] - 0.012}:d=0.012[a0];"
        f"[0:a]atrim={mn['src']}:{a_end},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,"
        f"afade=t=out:st={a_end - mn['src'] - tail + 0.25}:d={tail - 0.25}[a1];"
        "[a0][a1]concat=n=2:v=0:a=1[a]"
    )
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", args.source, "-filter_complex", filt, "-map", "[a]",
                    "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(pub / "song.wav")], check=True)

    # Events for the Remotion layer (output seconds).
    segs = [{"from": 0.0, "to": out0, "mode": "I", "kind": "teaser"}]
    for i, f in enumerate(focus):
        a = to_out(max(f["from"], mn["src"]))
        b = to_out(focus[i + 1]["from"]) if i + 1 < len(focus) else round(total_f / FPS, 3)
        segs.append({"from": a, "to": b, "mode": f["mode"]})
    events = {
        "_comment": "Generated by prep/reframe.py from cutlist.json. Do not hand-edit.",
        "fps": FPS,
        "videoFrames": total_f,
        "mainStartOut": out0,
        "mainSrc": mn["src"],
        "segments": segs,
        "whips": [{"at": round(out0 + w["kc"] / FPS, 3), "from": w["from"], "to": w["to"]} for w in whips],
        "cuts": [to_out(s) for s in shots if mn["src"] < s < mn["end"]],
        "songs": [{"at": to_out(s["from"]), "title": s["title"], "artist": s["artist"]} for s in CUT["songs"]],
    }
    (ROOT / "src/data/reframe-events.json").write_text(json.dumps(events, indent=1), encoding="utf-8")
    print(f"done: {total_f} frames, {len(whips)} whips")


if __name__ == "__main__":
    main()
