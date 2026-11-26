#!/usr/bin/env python3
"""Export each data-layer group of the title card as a full-frame transparent PNG, in place,
so EffectCraft can animate the layers separately.

  py -3.11 templates/anime-vfx-vlog/title/export_layers.py templates/anime-vfx-vlog/title/poster.html -o out/anime-vfx-vlog/title
"""

import argparse
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright


REPO = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / ".agents" / "skills" / "design-poster" / "scripts"))
from render_html import launch  # noqa: E402  (the design-poster skill's Chromium launcher)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("html")
    ap.add_argument("-o", "--out-dir", required=True)
    a = ap.parse_args()
    out = pathlib.Path(a.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = launch(p)
        page = b.new_page(viewport={"width": 1920, "height": 1080})
        page.goto(pathlib.Path(a.html).resolve().as_uri())
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(300)
        names = page.evaluate("[...new Set([...document.querySelectorAll('[data-layer]')].map(e => e.dataset.layer))]")
        for name in names:
            page.evaluate("""(name) => {
              let st = document.getElementById('__only');
              if (!st) { st = document.createElement('style'); st.id = '__only'; document.head.appendChild(st); }
              st.textContent = `html, body, [data-poster] { background: transparent !important; }
                [data-layer]:not([data-layer="${name}"]) { visibility: hidden !important; }`;
            }""", name)
            page.query_selector("[data-poster]").screenshot(path=str(out / f"title_{name}.png"), omit_background=True)
            print(out / f"title_{name}.png")
        b.close()


if __name__ == "__main__":
    main()
