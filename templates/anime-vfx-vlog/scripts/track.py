#!/usr/bin/env python3
"""Measure a subject matte per frame: bounding box, centroid and chest point, as JSON.

Effect layers use it to follow the subject (aura centre, lightning anchors, shockwave origin).

  py -3.11 templates/anime-vfx-vlog/scripts/track.py matte.mp4 -o track.json
"""

import argparse
import json

import cv2
import numpy as np


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("matte")
    parser.add_argument("-o", "--output", required=True)
    parser.add_argument("--smooth", type=int, default=5, help="moving-average window in frames")
    args = parser.parse_args()

    cap = cv2.VideoCapture(args.matte)
    rows = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        alpha = frame[:, :, 0].astype(np.float32) / 255.0
        ys, xs = np.nonzero(alpha > 0.5)
        if len(xs) < 50:
            rows.append(rows[-1] if rows else [960, 540, 0, 0, 1920, 1080, 960, 540])
            continue
        x0, x1 = np.percentile(xs, [1, 99])
        y0, y1 = np.percentile(ys, [0.5, 99.5])
        cx, cy = xs.mean(), ys.mean()
        chest_y = y0 + 0.33 * (y1 - y0)
        band = np.abs(ys - chest_y) < 40
        chest_x = xs[band].mean() if band.any() else cx
        rows.append([cx, cy, x0, y0, x1, y1, chest_x, chest_y])

    data = np.array(rows, dtype=np.float64)
    k = max(1, args.smooth)
    if k > 1 and len(data) > k:
        pad = np.pad(data, ((k // 2, k - 1 - k // 2), (0, 0)), mode="edge")
        kernel = np.ones(k) / k
        data = np.stack([np.convolve(pad[:, c], kernel, mode="valid") for c in range(data.shape[1])], axis=1)

    keys = ["cx", "cy", "x0", "y0", "x1", "y1", "chestX", "chestY"]
    out = {key: [round(float(v), 1) for v in data[:, i]] for i, key in enumerate(keys)}
    out["frames"] = len(data)
    with open(args.output, "w", encoding="utf-8") as handle:
        json.dump(out, handle)
    print(f"{len(data)} frames -> {args.output}")


if __name__ == "__main__":
    main()
