#!/usr/bin/env python3
"""Write a grayscale subject matte video for a clip, for use as a luma track matte.

Runs offline with rembg's isnet-general-use model (no download), keeps the largest
subject, smooths the matte over time and scales it to the plate size.

  py -3.11 templates/anime-vfx-vlog/scripts/matte.py -i clip_720.mp4 -o matte.mp4 --size 1920x1080
"""

import argparse
import subprocess

import cv2
import numpy as np
from rembg import new_session, remove


def keep_largest(mask: np.ndarray) -> np.ndarray:
    binary = (mask > 0.35).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    if count <= 1:
        return mask
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    keep = (labels == largest).astype(np.float32)
    keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    return mask * keep


def fill_bottom(mask: np.ndarray, start: float) -> np.ndarray:
    """Make the body solid from `start` (fraction of height) to the bottom edge.

    Dark trousers at the bottom of frame often drop out of the matte. Take the run of
    subject pixels at the reference row that contains the subject's centre and fill it down.
    """
    h, w = mask.shape
    y = int(h * start)
    row = mask[y] > 0.5
    xs = np.nonzero(mask > 0.5)[1]
    if not row.any() or len(xs) == 0:
        return mask
    centre = int(np.median(xs))
    if not row[centre]:
        hits = np.nonzero(row)[0]
        centre = int(hits[np.argmin(np.abs(hits - centre))])
    left = centre
    while left > 0 and row[left - 1]:
        left -= 1
    right = centre
    while right < w - 1 and row[right + 1]:
        right += 1
    out = mask.copy()
    out[y:, left:right + 1] = np.maximum(out[y:, left:right + 1], 1.0)
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("-i", "--input", required=True)
    parser.add_argument("-o", "--output", required=True)
    parser.add_argument("--size", default="1920x1080", help="output WxH")
    parser.add_argument("--model", default="isnet-general-use")
    parser.add_argument("--smooth", type=float, default=0.3, help="weight of the previous frame (0 = none)")
    parser.add_argument("--fill-bottom", type=float, default=0.0,
                        help="fill the subject solid below this height fraction (e.g. 0.8) when the body leaves the bottom of frame")
    parser.add_argument("--preview", help="optional PNG contact of the matte over grey")
    args = parser.parse_args()

    out_w, out_h = (int(v) for v in args.size.split("x"))
    session = new_session(args.model, providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    cap = cv2.VideoCapture(args.input)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0

    encoder = subprocess.Popen(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{out_w}x{out_h}", "-r", f"{fps}", "-i", "-",
            "-c:v", "libx264", "-crf", "8", "-preset", "fast", "-g", "1", "-pix_fmt", "yuv420p",
            args.output,
        ],
        stdin=subprocess.PIPE,
    )

    previous = None
    previews = []
    index = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mask = remove(rgb, session=session, only_mask=True).astype(np.float32) / 255.0
        mask = keep_largest(mask)
        if args.fill_bottom > 0:
            mask = fill_bottom(mask, args.fill_bottom)
        if previous is not None and args.smooth > 0:
            mask = (1.0 - args.smooth) * mask + args.smooth * previous
        previous = mask
        alpha = cv2.resize(mask, (out_w, out_h), interpolation=cv2.INTER_CUBIC)
        alpha = cv2.GaussianBlur(np.clip(alpha, 0, 1), (3, 3), 0)
        encoder.stdin.write((alpha * 255).astype(np.uint8).tobytes())
        if args.preview and index % 24 == 0:
            small = cv2.resize(frame, (320, 180))
            a = cv2.resize(mask, (320, 180))[:, :, None]
            grey = np.full_like(small, 90)
            previews.append((small * a + grey * (1 - a)).astype(np.uint8))
        index += 1

    encoder.stdin.close()
    if encoder.wait() != 0:
        raise SystemExit("ffmpeg failed")
    if args.preview and previews:
        while len(previews) % 4:
            previews.append(np.zeros_like(previews[0]))
        rows = [np.hstack(previews[i:i + 4]) for i in range(0, len(previews), 4)]
        cv2.imwrite(args.preview, np.vstack(rows))
    print(f"{index} frames -> {args.output}")


if __name__ == "__main__":
    main()
