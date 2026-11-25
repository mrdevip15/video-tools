#!/usr/bin/env python3
"""Extract a temporally smoothed VP9 alpha foreground matte for behind-subject kinetic typography."""

import argparse
import subprocess
import sys
import cv2
import numpy as np


def build_segmenter():
    """Return (predict_mask_fn, frame_stride) using MediaPipe with rembg fallback."""
    try:
        import mediapipe as mp

        if hasattr(mp, "solutions") and hasattr(mp.solutions, "selfie_segmentation"):
            seg = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=1)

            def predict_mp(rgb: np.ndarray) -> np.ndarray:
                res = seg.process(rgb)
                return res.segmentation_mask.astype(np.float32)

            print("Using MediaPipe SelfieSegmentation(model_selection=1)")
            return predict_mp, 1
    except Exception as exc:
        print(f"MediaPipe legacy unavailable: {exc}", file=sys.stderr)

    from rembg import new_session, remove

    for model_name in ("u2net_human_seg", "silueta", "u2netp"):
        try:
            sess = new_session(model_name)

            def predict_rembg(rgb: np.ndarray, session=sess) -> np.ndarray:
                h, w = rgb.shape[:2]
                scale = 512.0 / w
                small = cv2.resize(rgb, (512, int(round(h * scale))), interpolation=cv2.INTER_AREA)
                out = remove(small, session=session, only_mask=True)
                mask = out.astype(np.float32) / 255.0
                return cv2.resize(mask, (w, h), interpolation=cv2.INTER_LINEAR)

            print(f"Using rembg session: {model_name}")
            return predict_rembg, 2
        except Exception as exc:
            print(f"rembg {model_name} failed: {exc}", file=sys.stderr)

    raise RuntimeError("No segmentation backend available (install mediapipe or rembg)")


def refine_alpha(mask: np.ndarray) -> np.ndarray:
    """Close small interior holes, drop stray background specks, and feather silhouette edges."""
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    closed = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
    binary = (closed > 0.38).astype(np.uint8)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    if num_labels > 1:
        largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        keep = (labels == largest).astype(np.float32)
        keep_dilated = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        closed = closed * keep_dilated
    soft = np.clip((closed - 0.32) / 0.40, 0.0, 1.0)
    feathered = cv2.GaussianBlur(soft, (5, 5), 0)
    return np.clip(feathered, 0.0, 1.0)


def save_test_composite(bgr: np.ndarray, alpha: np.ndarray, out_path: str) -> None:
    """Save a quick behind-subject text composite image to verify cutout edge quality."""
    h, w = bgr.shape[:2]
    bg = np.full((h, w, 3), (24, 26, 34), dtype=np.uint8)
    cv2.putText(bg, "DEPTH", (40, 420), cv2.FONT_HERSHEY_DUPLEX, 4.8, (255, 255, 255), 14, cv2.LINE_AA)
    cv2.putText(bg, "CHECK", (60, 580), cv2.FONT_HERSHEY_DUPLEX, 3.8, (120, 210, 255), 10, cv2.LINE_AA)
    a3 = alpha[:, :, None]
    comp = (bgr.astype(np.float32) * a3 + bg.astype(np.float32) * (1.0 - a3)).astype(np.uint8)
    cv2.imwrite(out_path, comp)
    print(f"Wrote test composite: {out_path}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Extract a VP9 alpha matte video (yuva420p) for behind-subject kinetic typography."
    )
    parser.add_argument("-i", "--input", required=True, help="Source video path")
    parser.add_argument("-o", "--output", required=True, help="Output VP9 alpha .webm path")
    parser.add_argument("--test-only", action="store_true", help="Only run segmentation on --test-img")
    parser.add_argument("--test-img", help="Image path for --test-only preview")
    parser.add_argument("--test-out", default="matte_check.png", help="Preview composite output path")
    args = parser.parse_args()

    predict_fn, stride = build_segmenter()

    if args.test_only:
        if not args.test_img:
            raise ValueError("--test-img is required with --test-only")
        bgr = cv2.imread(args.test_img)
        if bgr is None:
            raise RuntimeError(f"Cannot read test image: {args.test_img}")
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        alpha = refine_alpha(predict_fn(rgb))
        save_test_composite(bgr, alpha, args.test_out)
        return

    cap = cv2.VideoCapture(args.input)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {args.input}")

    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0

    frames_bgr = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frames_bgr.append(frame)
    cap.release()

    if not frames_bgr:
        raise RuntimeError(f"No frames decoded from: {args.input}")

    n = len(frames_bgr)
    print(f"Loaded {n} frames ({w}x{h} @ {fps}fps), segmenting with stride={stride}...")
    masks = [None] * n
    for i in range(0, n, stride):
        rgb = cv2.cvtColor(frames_bgr[i], cv2.COLOR_BGR2RGB)
        masks[i] = predict_fn(rgb)
        if i % 150 == 0:
            print(f"Segmented frame {i}/{n}")
    if masks[-1] is None:
        rgb = cv2.cvtColor(frames_bgr[-1], cv2.COLOR_BGR2RGB)
        masks[-1] = predict_fn(rgb)

    if stride > 1:
        for i in range(n):
            if masks[i] is None:
                prev_i = (i // stride) * stride
                next_i = min(prev_i + stride, n - 1)
                t = (i - prev_i) / max(1, next_i - prev_i)
                masks[i] = masks[prev_i] * (1.0 - t) + masks[next_i] * t

    cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-",
        "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0",
        "-b:v", "4M", "-deadline", "realtime", "-cpu-used", "5", "-an",
        args.output,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    ema = None
    for i in range(n):
        m = masks[i]
        ema = m if ema is None else (0.65 * m + 0.35 * ema)
        alpha = refine_alpha(ema)
        rgba = np.empty((h, w, 4), dtype=np.uint8)
        rgba[:, :, :3] = cv2.cvtColor(frames_bgr[i], cv2.COLOR_BGR2RGB)
        rgba[:, :, 3] = (alpha * 255.0).astype(np.uint8)
        proc.stdin.write(rgba.tobytes())

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"FFmpeg exited with code {rc}")
    print(f"Done! Wrote alpha matte video to {args.output}")


if __name__ == "__main__":
    main()
