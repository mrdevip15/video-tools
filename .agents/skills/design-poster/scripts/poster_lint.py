#!/usr/bin/env python3
"""Lint a poster from its layer tree (any design tool).

Usage:
  python3 poster_lint.py <tree.json | -> [--min-text PX] [--json]

The input is the poster's layer tree as JSON: the format is described in
references/layer-tree.md. Tool adapters write it for you:
  scripts/render_html.py   (HTML/SVG posters, writes <out>-tree.json)
  scripts/figcraft_bridge.py tree <frame-id>   (FigCraft)
Any other tool works if you export its frame in the same shape.

It checks the poster for problems a reviewer would reject:

  ERROR  text outside the poster, text below the minimum size, low contrast,
         placeholder copy
  WARN   overlapping text boxes, text crowding the edge, too many font
         families, weak hero, very dense copy, unnamed layers, long hairline
         rules cutting the poster into sections, empty horizontal bands, text
         colliding with or almost touching a compact shape (tag holes, dots,
         badges, panels), figure parts drawn as vectors (forces the
         illustration audit), mixed outline weights in artwork, long single
         columns of detail text
  INFO   facts to look at yourself (text over images, fonts used, word count)

Text inside a layer whose name (or an ancestor's name) STARTS with Art,
Artwork, Illustration, Ilustrasi, Mockup, Decor, Dekor, Motif, Pattern or Pola
is treated as part of the picture (labels on a drawn form or screen) and skips
the size and contrast checks.

Exit code: 0 = no errors, 1 = errors found, 2 = could not run.
"""

import argparse
import json
import math
import re
import sys

FIELDS = [
    "name", "type", "visible", "opacity", "absoluteBounds", "fills",
    "characters", "fontFamily", "fontSize", "fontStyle", "textStyleRanges",
    "clip", "rotation", "isMask", "strokes", "strokeWeight",
]

# layer names that say "this is a body part / figure" (Indonesian + English)
FIGURE_RE = re.compile(
    r"\b(wajah|muka|kepala|rambut|mata|hidung|mulut|senyum|telinga|leher|lengan|"
    r"tangan|jari|kaki|badan|tubuh|bahu|pinggang|lutut|"
    r"face|head|hair|eyes?|nose|mouth|smile|ears?|neck|arms?|hands?|fingers?|"
    r"legs?|feet|foot|body|torso|shoulders?|knees?|person|people|orang|figure|"
    r"anak|balita|ibu|ayah|pengasuh|bidan|pelari|runner|ferryman)\b",
    re.I,
)

PLACEHOLDER_RE = re.compile(
    r"(\[[^\]]{1,40}\]|lorem|ipsum|\bTBD\b|\bTBA\b|xxx|08xx|\bXX\b|"
    r"placeholder|your (text|name|logo)|nama (anda|kamu)|nomor admin|"
    r"alamat (restoran|toko|anda)|insert |dummy|sample text|contoh teks)",
    re.I,
)
GENERIC_NAME_RE = re.compile(
    r"^(Rectangle|Frame|Text|Ellipse|Group|Vector|Line|Polygon|Star|Image)( \d+)?$"
)
ART_RE = re.compile(
    r"^(art|artwork|ilustrasi|illustration|mockup|decor|dekor|motif|pattern|pola)\b",
    re.I,
)
FINE_PRINT_RE = re.compile(
    r"(kredit|credit|legal|fine ?print|catatan kaki|footnote|sumber|source|"
    r"syarat|s&k|disclaimer|copyright|lisensi|license)",
    re.I,
)


# ---------------------------------------------------------------- colour
def parse_hex(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    a = int(h[6:8], 16) / 255 if len(h) >= 8 else 1.0
    return (r, g, b, a)


def blend(top, bottom, alpha):
    return tuple(top[i] * alpha + bottom[i] * (1 - alpha) for i in range(3))


def luminance(rgb):
    def ch(c):
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def to_hex(rgb):
    return "#" + "".join(f"{round(c * 255):02X}" for c in rgb)


def paint_summary(fills):
    """Return ('solid', rgb, alpha) | ('image', None, a) | ('gradient', rgb, a) | None."""
    if not fills:
        return None
    top = None
    for p in fills:  # last visible paint is on top
        if p.get("visible", True) is False:
            continue
        top = p
    if top is None:
        return None
    t = top.get("type")
    op = top.get("opacity", 1.0)
    if t == "solid":
        r, g, b, a = parse_hex(top["color"])
        return ("solid", (r, g, b), a * op)
    if t == "image":
        return ("image", None, op)
    if "radient" in str(t):
        stops = top.get("stops") or []
        cols = []
        for s in stops:
            c = s.get("color") if isinstance(s, dict) else s
            if isinstance(c, str):
                cols.append(parse_hex(c))
        if cols:
            avg = tuple(sum(c[i] for c in cols) / len(cols) for i in range(3))
            alpha = sum(c[3] for c in cols) / len(cols)
            return ("gradient", avg, alpha * op)
    return None


# ---------------------------------------------------------------- geometry
def box(n):
    b = n.get("absoluteBounds") or {}
    return (b.get("x", 0), b.get("y", 0), b.get("width", 0), b.get("height", 0))


def contains_point(b, x, y):
    return b[0] <= x <= b[0] + b[2] and b[1] <= y <= b[1] + b[3]


def intersect(a, b):
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2 = min(a[0] + a[2], b[0] + b[2])
    y2 = min(a[1] + a[3], b[1] + b[3])
    if x2 <= x1 or y2 <= y1:
        return 0.0
    return (x2 - x1) * (y2 - y1)


# ---------------------------------------------------------------- lint
def bg_area_for(fb):
    return fb[2] * fb[3] * 0.6


def clip_box(b, clip):
    if clip is None:
        return b
    x1, y1 = max(b[0], clip[0]), max(b[1], clip[1])
    x2 = min(b[0] + b[2], clip[0] + clip[2])
    y2 = min(b[1] + b[3], clip[1] + clip[3])
    return (x1, y1, max(0.0, x2 - x1), max(0.0, y2 - y1))


def flatten(node, out, parent_visible=True, parent_opacity=1.0, ancestors=(),
            clip=None):
    vis = parent_visible and node.get("visible", True) is not False
    op = parent_opacity * node.get("opacity", 1.0)
    node["_vis"] = vis
    node["_op"] = op
    node["_anc"] = ancestors
    # visible area: own bounds cut by every clipping ancestor
    node["_vbox"] = clip_box(box(node), clip)
    out.append(node)
    child_clip = clip
    if node.get("clip"):
        child_clip = clip_box(box(node), clip)
    for c in node.get("children") or []:
        flatten(c, out, vis, op, ancestors + (node.get("name") or "",), child_clip)


def font_sizes(n):
    sizes = []
    for r in n.get("textStyleRanges") or []:
        if isinstance(r, dict) and r.get("fontSize"):
            sizes.append(r["fontSize"])
    if n.get("fontSize") and not isinstance(n["fontSize"], str):
        sizes.append(n["fontSize"])
    return sizes or [0]


def families(n):
    fams = set()
    if isinstance(n.get("fontFamily"), str):
        fams.add(n["fontFamily"])
    for r in n.get("textStyleRanges") or []:
        if isinstance(r, dict) and r.get("fontFamily"):
            fams.add(r["fontFamily"])
    return fams


def backdrop(nodes, idx, x, y, text_area):
    """Colour under point (x, y) below nodes[idx] in paint order."""
    layers = []
    for j in range(idx - 1, -1, -1):
        n = nodes[j]
        if not n["_vis"] or n.get("type") == "TEXT" or n.get("isMask"):
            continue
        b = n["_vbox"]
        if not contains_point(b, x, y) or b[2] * b[3] < text_area * 1.2:
            continue
        p = paint_summary(n.get("fills"))
        if p is None:
            continue
        kind, rgb, a = p
        a *= n["_op"]
        if kind == "image":
            return ("image", None, n.get("name"))
        layers.append((rgb, a, n.get("name")))
        if a >= 0.999:
            break
    colour = (1.0, 1.0, 1.0)  # canvas fallback
    name = "page"
    for rgb, a, nm in reversed(layers):
        colour = blend(rgb, colour, a)
        name = nm
    return ("solid", colour, name)


def lint(root, min_text=None):
    nodes = []
    flatten(root, nodes)
    fb = box(root)
    short = min(fb[2], fb[3]) or 1
    long_ = max(fb[2], fb[3])
    min_err = min_text if min_text else round(short * 0.02, 1)
    min_warn = round(min_err * 1.3, 1)
    margin = short * 0.04
    large_px = short * 0.045

    issues = []

    def add(level, code, node, msg):
        issues.append({"level": level, "code": code,
                       "id": node.get("id") if node else None,
                       "name": node.get("name") if node else None,
                       "msg": msg})

    texts = [(i, n) for i, n in enumerate(nodes)
             if n.get("type") == "TEXT" and n["_vis"] and n["_op"] > 0.05]
    copy_texts = [(i, n) for i, n in texts
                  if not any(ART_RE.search(a) for a in n["_anc"][1:])
                  and not ART_RE.search(n.get("name") or "")]
    fams = {}
    words = 0
    max_size = 0
    for i, n in texts:
        chars = (n.get("characters") or "").strip()
        b = box(n)
        sizes = font_sizes(n)
        size = min(s for s in sizes if s) if any(sizes) else 0
        max_size = max(max_size, max(sizes))
        for f in families(n):
            fams.setdefault(f, 0)
            fams[f] += 1
        words += len(chars.split())
        fine = bool(FINE_PRINT_RE.search(n.get("name") or ""))
        # text drawn as part of an illustration (labels on a mock form, a
        # screen, a pattern) is artwork, not copy: only its placement counts
        art = any(ART_RE.search(a) for a in n["_anc"][1:]) or bool(
            ART_RE.search(n.get("name") or ""))

        if not chars:
            add("WARN", "empty-text", n, "empty text layer")
            continue
        # outside the poster
        if (b[0] < fb[0] - 1 or b[1] < fb[1] - 1 or
                b[0] + b[2] > fb[0] + fb[2] + 1 or
                b[1] + b[3] > fb[1] + fb[3] + 1):
            add("ERROR", "text-outside", n,
                f"text box {tuple(round(v) for v in b)} leaves the poster")
        else:
            gap = min(b[0] - fb[0], b[1] - fb[1],
                      fb[0] + fb[2] - b[0] - b[2], fb[1] + fb[3] - b[1] - b[3])
            if gap < margin:
                add("WARN", "edge-crowding", n,
                    f"text is {gap:.0f}px from the poster edge (margin {margin:.0f}px)")
        if art:
            add("INFO", "art-text", n,
                f"text inside artwork ({size:g}px): not checked for size/contrast")
            continue
        # size
        floor = min_err * (0.8 if fine else 1.0)
        if size and size < floor:
            add("ERROR", "text-too-small", n,
                f"{size:g}px < minimum {floor:g}px for this format")
        elif size and size < min_warn and not fine:
            add("WARN", "text-small", n,
                f"{size:g}px is small for this format (aim >= {min_warn:g}px)")
        # placeholder
        m = PLACEHOLDER_RE.search(chars)
        if m:
            add("ERROR", "placeholder", n, f"placeholder copy: {m.group(0)!r}")
        # contrast
        p = paint_summary(n.get("fills"))
        if p and p[0] in ("solid", "gradient"):
            cx, cy = b[0] + b[2] / 2, b[1] + b[3] / 2
            kind, bg, bgname = backdrop(nodes, i, cx, cy, b[2] * b[3])
            if kind == "image":
                add("INFO", "text-on-image", n,
                    f"text sits on image '{bgname}': check legibility in the render")
            else:
                fg = blend(p[1], bg, p[2] * n["_op"])
                ratio = contrast(fg, bg)
                need = 3.0 if max(sizes) >= large_px else 4.5
                if ratio < need:
                    add("ERROR", "low-contrast", n,
                        f"contrast {ratio:.2f}:1 ({to_hex(fg)} on {to_hex(bg)} "
                        f"'{bgname}') < {need}:1")
        if GENERIC_NAME_RE.match(n.get("name") or ""):
            add("WARN", "unnamed-layer", n, "generic layer name")

    # overlapping text boxes (line boxes include leading, so tight display
    # type can overlap without the glyphs touching: look at the render)
    for a in range(len(copy_texts)):
        for c in range(a + 1, len(copy_texts)):
            na, nc = copy_texts[a][1], copy_texts[c][1]
            ba, bc = box(na), box(nc)
            inter = intersect(ba, bc)
            smaller = min(ba[2] * ba[3], bc[2] * bc[3]) or 1
            if inter / smaller > 0.15:
                add("WARN", "text-overlap", na,
                    f"text box overlaps '{nc.get('name')}' ({inter / smaller:.0%} of the "
                    "smaller box): confirm the glyphs don't collide")

    # other layers
    for n in nodes[1:]:
        if n.get("type") == "TEXT":
            continue
        if GENERIC_NAME_RE.match(n.get("name") or ""):
            add("WARN", "unnamed-layer", n, "generic layer name")

    # figurative vector art: agents draw anatomy badly and renders at
    # poster scale hide it, so force the zoomed illustration audit
    art_groups = {}
    for n in nodes[1:]:
        if n.get("type") == "TEXT" or not n["_vis"]:
            continue
        anc = [a for a in n["_anc"][1:] if ART_RE.search(a)]
        group = anc[0] if anc else None
        if FIGURE_RE.search(n.get("name") or "") and n.get("type") in (
                "VECTOR", "ELLIPSE", "RECTANGLE", "POLYGON", "STAR", "BOOLEAN_OPERATION"):
            has_image = any(p.get("type") == "image" for p in (n.get("fills") or []))
            if not has_image:
                art_groups.setdefault(group or "(no artwork frame)", []).append(n.get("name"))
    for g, parts in art_groups.items():
        if len(parts) < 3:
            continue  # one stray word (e.g. "buku ibu dan anak") isn't a figure
        add("WARN", "figure-vectors", None,
            f"'{g}' draws figure parts as vectors ({', '.join(parts[:6])}"
            f"{'…' if len(parts) > 6 else ''}): run the illustration audit "
            "(2x artwork render + silhouette, references/review.md) and write the part-by-part "
            "description in the hand-off; prefer a generated illustration or a "
            "pictogram-level figure")

    # stroke weights inside each artwork container should be consistent
    weights = {}
    for n in nodes[1:]:
        if n.get("type") == "TEXT" or not n["_vis"]:
            continue
        anc = [a for a in n["_anc"][1:] if ART_RE.search(a)]
        if not anc:
            continue
        strokes = [p for p in (n.get("strokes") or []) if p.get("visible", True) is not False]
        w = n.get("strokeWeight")
        if strokes and isinstance(w, (int, float)) and w > 0:
            weights.setdefault(anc[0], set()).add(round(w * 2) / 2)
    for g, ws in weights.items():
        if len(ws) > 2:
            add("WARN", "stroke-weights", None,
                f"'{g}' mixes {len(ws)} outline weights ({', '.join(f'{w:g}' for w in sorted(ws))}): "
                "an illustration should use one outline weight (two at most: outline + detail)")

    # one long left-aligned column of many small text blocks (report trap
    # turned sideways): group copy by left edge
    cols = {}
    for i, t in copy_texts:
        b = box(t)
        if max(font_sizes(t)) >= max_size * 0.6:
            continue  # display lines are not "details"
        key = round((b[0] - fb[0]) / 6)
        cols.setdefault(key, []).append(b)
    for key, bs in cols.items():
        if len(bs) < 8:
            continue
        top = min(b[1] for b in bs)
        bottom = max(b[1] + b[3] for b in bs)
        if bottom - top > fb[3] * 0.4:
            add("WARN", "long-column", None,
                f"{len(bs)} detail text blocks stacked in one column at x≈{key * 6:.0f} "
                f"over {(bottom - top) / fb[3]:.0%} of the height: merge facts, size the "
                "deciding fact up, or spread groups across the layout (a list such as a "
                "menu or line-up may be justified)")

    # whole-poster checks
    if len(fams) > 3:
        add("WARN", "too-many-fonts", None,
            f"{len(fams)} font families: {', '.join(sorted(fams))} (use 2, at most 3)")
    if texts and max_size < short * 0.07:
        add("WARN", "weak-hero", None,
            f"largest text is {max_size:g}px (< 7% of the short side, {short * 0.07:.0f}px); "
            "fine only if an image is the hero")
    area_k = fb[2] * fb[3] / 1_000_000
    dense = 60 * max(area_k / 1.46, 0.6)
    if words > dense:
        add("WARN", "dense-copy", None,
            f"{words} words; a poster this size reads best under ~{dense:.0f}")

    # text partly covered by / crossing a shape that isn't its backdrop
    leaves = [n for n in nodes[1:]
              if n["_vis"] and n.get("type") != "TEXT" and not n.get("children")
              and n["_op"] > 0.05]
    for i, t in copy_texts:
        tb = box(t)
        t_area = (tb[2] * tb[3]) or 1
        hits = []
        near = []
        for n in leaves:
            nb = n["_vbox"]
            # only compact geometric shapes have honest bounding boxes;
            # vectors and big fields are judged from the render instead
            if n.get("type") not in ("RECTANGLE", "ELLIPSE", "POLYGON", "STAR"):
                continue
            if nb[2] * nb[3] >= fb[2] * fb[3] * 0.08:
                continue
            inter = intersect(tb, nb)
            if inter <= 0:
                gx = max(nb[0] - (tb[0] + tb[2]), tb[0] - (nb[0] + nb[2]), 0)
                gy = max(nb[1] - (tb[1] + tb[3]), tb[1] - (nb[1] + nb[3]), 0)
                gap = math.hypot(gx, gy)
                if 0 <= gap < short * 0.015 and min(nb[2], nb[3]) > 4:
                    near.append((gap, n))
                continue
            contains = (nb[0] <= tb[0] + 1 and nb[1] <= tb[1] + 1 and
                        nb[0] + nb[2] >= tb[0] + tb[2] - 1 and
                        nb[1] + nb[3] >= tb[1] + tb[3] - 1)
            if contains:
                continue  # a panel/tag/band the text sits on
            # thin rules (underlines) and tiny dots don't count
            if min(nb[2], nb[3]) <= 4:
                continue
            if inter / t_area >= 0.03:
                hits.append((inter / t_area, n))
        if near and not hits:
            near.sort(key=lambda h: h[0])
            add("WARN", "tight-clearance", t,
                f"text is only {near[0][0]:.0f}px from '{near[0][1].get('name')}': "
                f"give it >= {short * 0.03:.0f}px or overlap it on purpose")
        if hits:
            hits.sort(key=lambda h: -h[0])
            names = ", ".join(f"'{h[1].get('name')}' ({h[0]:.0%})" for h in hits[:3])
            add("WARN", "text-collision", t,
                f"text box partly overlaps {names}: make it clearly sit on the shape or "
                "clear it by >= 3% of the short side")

    # hairline rules used to cut the poster into sections (the "report" look)
    rules = []
    for n in nodes[1:]:
        if not n["_vis"] or n.get("type") == "TEXT":
            continue
        b = n["_vbox"]
        thin = min(b[2], b[3])
        long_side = max(b[2], b[3])
        horizontal = b[2] >= b[3]
        span = fb[2] if horizontal else fb[3]
        if 0 < thin <= 4 and long_side >= 0.4 * span and n.get("type") in (
                "RECTANGLE", "LINE", "VECTOR", "FRAME"):
            rules.append(n)
    if len(rules) >= 2:
        add("WARN", "section-rules", None,
            f"{len(rules)} long hairline rules split the poster into sections "
            f"({', '.join(repr(r.get('name')) for r in rules[:4])}): this reads as a "
            "report or form; group by space and scale instead, keep at most one rule")

    # dead bands: horizontal strips with no content at all
    bg_area = fb[2] * fb[3] * 0.6
    spans = []
    for n in nodes[1:]:
        if not n["_vis"] or n["_op"] < 0.05:
            continue
        b = n["_vbox"]
        if b[2] <= 0 or b[3] <= 0:
            continue
        has_image = any(p.get("type") == "image" and p.get("visible", True) is not False
                        for p in (n.get("fills") or []))
        if b[2] * b[3] >= bg_area and not has_image:
            continue  # flat backgrounds and panels don't count; photos do
        if n.get("children"):
            continue  # judge containers by their contents
        spans.append((b[1] - fb[1], b[1] - fb[1] + b[3]))
    if spans:
        spans.sort()
        gaps = [(0.0, spans[0][0])]
        reach = spans[0][1]
        for s0, s1 in spans[1:]:
            if s0 > reach:
                gaps.append((reach, s0))
            reach = max(reach, s1)
        gaps.append((reach, fb[3]))
        for g0, g1 in gaps:
            edge = g0 <= 0 or g1 >= fb[3]
            # edge gaps include the margin, which is expected
            limit = fb[3] * (0.16 if edge else 0.12)
            if g1 - g0 > limit:
                add("WARN", "dead-band", None,
                    f"nothing between y={g0:.0f} and y={g1:.0f} ({(g1 - g0) / fb[3]:.0%} of "
                    "the height): use the space (enlarge the hero, extend the image or "
                    "pattern, rebalance) unless it is deliberate breathing room around the hero")

    info = {
        "frame": {"id": root.get("id"), "name": root.get("name"),
                  "size": [fb[2], fb[3]]},
        "fonts": fams, "words": words, "text_layers": len(texts),
        "largest_text_px": max_size, "min_text_px": min_err,
    }
    return info, issues


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("tree", help="layer tree JSON file, or - for stdin")
    ap.add_argument("--min-text", type=float,
                    help="smallest allowed text px (default 2%% of the short side)")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    try:
        if a.tree == "-":
            root = json.load(sys.stdin)
        else:
            with open(a.tree, encoding="utf-8") as f:
                root = json.load(f)
    except (OSError, ValueError) as e:
        print(f"could not read the layer tree: {e}", file=sys.stderr)
        return 2
    if isinstance(root, dict) and "root" in root and "absoluteBounds" not in root:
        root = root["root"]
    return report(root, a)


def report(root, a):
    info, issues = lint(root, a.min_text)
    if a.json:
        print(json.dumps({"info": info, "issues": issues}, indent=2, default=list))
    else:
        f = info["frame"]
        print(f"Poster {f['id']} '{f['name']}' {f['size'][0]:g}x{f['size'][1]:g}")
        print(f"  fonts: {', '.join(f'{k} ({v})' for k, v in info['fonts'].items()) or '-'}")
        print(f"  words: {info['words']}  text layers: {info['text_layers']}  "
              f"largest: {info['largest_text_px']:g}px  min allowed: {info['min_text_px']:g}px")
        order = {"ERROR": 0, "WARN": 1, "INFO": 2}
        art = [i for i in issues if i["code"] == "art-text"]
        shown = [i for i in issues if i["code"] != "art-text"]
        for it in sorted(shown, key=lambda x: order[x["level"]]):
            where = f"#{it['id']} '{it['name']}' " if it["id"] is not None else ""
            print(f"  {it['level']:5} {it['code']:15} {where}{it['msg']}")
        if art:
            print(f"  INFO  art-text        {len(art)} text layer(s) inside artwork "
                  "skipped the size/contrast checks")
        e = sum(1 for i in issues if i["level"] == "ERROR")
        w = sum(1 for i in issues if i["level"] == "WARN")
        print(f"  => {e} error(s), {w} warning(s)")
    return 1 if any(i["level"] == "ERROR" for i in issues) else 0


if __name__ == "__main__":
    sys.exit(main())
