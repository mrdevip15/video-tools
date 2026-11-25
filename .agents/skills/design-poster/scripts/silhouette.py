#!/usr/bin/env python3
"""Turn artwork PNGs into small black silhouettes for the identity check.

Usage:
  python3 silhouette.py <art.png> [<art2.png> ...] [--size 160]
      → writes <art>-silhouette.png next to each input and prints the paths

The input must have a transparent background (render the artwork on its own,
without the poster background). The output is the artwork's shape in black on
white at about thumbnail size, with no colour, no inner detail and no headline
to help. Name the first three things it could be before you think about what
it is meant to be (references/review.md, illustration audit).

Needs Pillow (pip install pillow).
"""

import argparse
import json
import sys


def silhouette(path, size=160):
    """Write <path>-silhouette.png; return its path, or None if impossible."""
    try:
        from PIL import Image
    except ImportError:
        print("silhouette.py needs Pillow: pip install pillow", file=sys.stderr)
        return None
    try:
        im = Image.open(path).convert("RGBA")
    except OSError as e:
        print(f"{path}: {e}", file=sys.stderr)
        return None
    alpha = im.getchannel("A")
    if alpha.getextrema()[0] == 255:
        print(f"{path}: no transparent pixels; render the artwork without its "
              "background", file=sys.stderr)
        return None
    # scale the cut-off to the artwork's own opacity, so faint or
    # low-opacity artwork (soft rings, 30% ripples) still gives a shape
    peak = alpha.getextrema()[1]
    cut = max(8, int(peak * 0.38))
    mask = alpha.point(lambda v: 255 if v > cut else 0)
    box = mask.getbbox()
    if not box:
        return None
    mask = mask.crop(box)
    scale = size / max(mask.size)
    mask = mask.resize((max(1, int(mask.width * scale)),
                        max(1, int(mask.height * scale))))
    out = Image.new("L", (mask.width + 24, mask.height + 24), 255)
    out.paste(0, (12, 12), mask)
    dest = (path[:-4] if path.lower().endswith(".png") else path) + "-silhouette.png"
    out.save(dest)
    return dest


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("images", nargs="+")
    ap.add_argument("--size", type=int, default=160)
    a = ap.parse_args()
    done = {p: silhouette(p, a.size) for p in a.images}
    print(json.dumps(done, indent=2))
    return 0 if all(done.values()) else 1


if __name__ == "__main__":
    sys.exit(main())
