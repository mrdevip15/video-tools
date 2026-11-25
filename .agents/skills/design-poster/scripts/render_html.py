#!/usr/bin/env python3
"""Render an HTML/SVG poster for review and export.

Usage:
  python3 render_html.py poster.html --out <prefix> [--selector "[data-poster]"] [--art] [--pdf]

Writes:
  <prefix>.png          the poster at its exact pixel size (the deliverable)
  <prefix>-full.png     review view, longest side 1600
  <prefix>-thumb.png    thumbnail, longest side 360
  <prefix>-tree.json    layer tree for poster_lint.py
  with --art: <prefix>-art-<n>.png at 2x on a transparent background for every
              artwork container (data-name starting with Ilustrasi / Illustration /
              Art / Mockup ...) plus a -silhouette.png of each
  with --pdf: <prefix>.pdf at the poster's size (vector text, for print)

Needs Playwright for Python (pip install playwright) and Pillow, plus a
Chromium: Playwright's own (playwright install chromium), or an installed
Chrome/Chromium (found on PATH or via CHROME_PATH). The script waits for web fonts to load
before rendering.
"""

import argparse
import json
import os
import pathlib
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from poster_lint import ART_RE  # noqa: E402

ISOLATE = """(sel) => {
  const el = document.querySelector(sel);
  const st = document.createElement('style');
  st.id = '__isolate';
  st.textContent = 'html, body { background: transparent !important; } ' +
    '* { visibility: hidden !important; } ' +
    '[data-iso-target], [data-iso-target] * { visibility: visible !important; }';
  el.setAttribute('data-iso-target', '');
  document.head.appendChild(st);
}"""
RESTORE = """(sel) => {
  document.querySelector(sel).removeAttribute('data-iso-target');
  const st = document.getElementById('__isolate'); if (st) st.remove();
}"""


def resized(src, dest, longest):
    from PIL import Image
    im = Image.open(src)
    scale = min(1.0, longest / max(im.size))
    im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))),
              Image.LANCZOS).save(dest)
    return dest


def launch(p):
    """Playwright's Chromium, else an installed Chrome/Chromium."""
    import shutil
    tries = [{}, {"channel": "chrome"}]
    for exe in (os.environ.get("CHROME_PATH"), shutil.which("google-chrome"),
                shutil.which("chromium"), shutil.which("chromium-browser")):
        if exe:
            tries.append({"executable_path": exe})
    for kw in tries:
        try:
            return p.chromium.launch(**kw)
        except Exception:  # noqa: BLE001
            continue
    return None


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("html")
    ap.add_argument("--out", required=True, help="output path prefix, without extension")
    ap.add_argument("--selector", default="[data-poster]")
    ap.add_argument("--art", action="store_true")
    ap.add_argument("--pdf", action="store_true")
    ap.add_argument("--wait", type=int, default=300, help="extra ms after fonts load")
    a = ap.parse_args()
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("needs Playwright: pip install playwright && playwright install chromium",
              file=sys.stderr)
        return 2
    os.makedirs(os.path.dirname(os.path.abspath(a.out)) or ".", exist_ok=True)
    url = pathlib.Path(a.html).resolve().as_uri()
    dom_tree = open(os.path.join(HERE, "dom_tree.js"), encoding="utf-8").read()
    done = {}
    with sync_playwright() as p:
        browser = launch(p)
        if browser is None:
            print("no Chromium found: run `playwright install chromium`, install "
                  "Google Chrome, or set CHROME_PATH", file=sys.stderr)
            return 2
        page = browser.new_page(viewport={"width": 4000, "height": 4000})
        page.goto(url, wait_until="networkidle")
        page.evaluate("document.fonts.ready.then(() => true)")
        page.wait_for_timeout(a.wait)
        poster = page.query_selector(a.selector)
        if not poster:
            print(f"no element matches {a.selector!r}", file=sys.stderr)
            return 2
        box = poster.bounding_box()
        poster.screenshot(path=f"{a.out}.png")
        done["poster"] = f"{a.out}.png"
        done["full"] = resized(f"{a.out}.png", f"{a.out}-full.png", 1600)
        done["thumb"] = resized(f"{a.out}.png", f"{a.out}-thumb.png", 360)
        tree = page.evaluate(dom_tree, a.selector)
        with open(f"{a.out}-tree.json", "w", encoding="utf-8") as f:
            json.dump(tree, f, ensure_ascii=False)
        done["tree"] = f"{a.out}-tree.json"

        if a.art:
            from silhouette import silhouette
            names = page.evaluate(
                "(sel) => [...document.querySelectorAll(sel + ' [data-name]')]"
                ".map((e, i) => { e.setAttribute('data-art-idx', i); return e.dataset.name; })",
                a.selector)
            art_idx = []
            for i, name in enumerate(names):
                if not ART_RE.search(name or ""):
                    continue
                # skip artwork nested inside other artwork
                if any(ART_RE.search(names[j] or "") and page.evaluate(
                        f"() => document.querySelector('[data-art-idx=\"{j}\"]')"
                        f".contains(document.querySelector('[data-art-idx=\"{i}\"]'))")
                       for j in art_idx):
                    continue
                art_idx.append(i)
            if art_idx:
                hi = browser.new_page(viewport={"width": 4000, "height": 4000},
                                      device_scale_factor=2)
                hi.goto(url, wait_until="networkidle")
                hi.evaluate("document.fonts.ready.then(() => true)")
                hi.wait_for_timeout(a.wait)
                hi.evaluate(
                    "(sel) => [...document.querySelectorAll(sel + ' [data-name]')]"
                    ".forEach((e, i) => e.setAttribute('data-art-idx', i))", a.selector)
                for n, i in enumerate(art_idx, 1):
                    sel = f'[data-art-idx="{i}"]'
                    hi.evaluate(ISOLATE, sel)
                    out = f"{a.out}-art-{n}.png"
                    hi.query_selector(sel).screenshot(path=out, omit_background=True)
                    hi.evaluate(RESTORE, sel)
                    done[f"art {n} {names[i]}"] = out
                    sil = silhouette(out)
                    if sil:
                        done[f"silhouette {n}"] = sil
        if a.pdf:
            page.emulate_media(media="print")
            page.pdf(path=f"{a.out}.pdf", width=f"{box['width']}px",
                     height=f"{box['height']}px", print_background=True,
                     page_ranges="1")
            done["pdf"] = f"{a.out}.pdf"
        browser.close()
    print(json.dumps(done, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
