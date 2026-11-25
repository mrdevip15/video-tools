# HTML/SVG posters

Use this when the user names no design tool, or works in code. The source is one self-contained HTML file; the deliverables are the PNG (and PDF for print) that `scripts/render_html.py` writes.

## File layout

Put the poster in a project folder (`<project>/poster.html`, images in `<project>/assets/`), and reference assets by relative path.

```html
<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;700&display=block" rel="stylesheet">
<style>
  html, body { margin: 0; background: #777; }
  [data-poster] { position: relative; width: 1080px; height: 1350px; overflow: hidden;
                  background: #1E3FA8; font-family: Inter, sans-serif; }
  [data-poster] > * { position: absolute; margin: 0; }
</style>
</head>
<body>
<div data-poster data-name="Poster · Helm · 1080×1350">
  <img data-name="Foto helm" src="assets/helm.png" style="left:0; top:0; width:1080px; height:820px; object-fit:cover; object-position:60% 40%">
  <div data-name="Scrim" style="left:0; top:520px; width:1080px; height:300px; background:linear-gradient(#0B1A4D00, #0B1A4DE6)"></div>
  <h1 data-name="Judul" style="left:72px; top:880px; font:400 160px/0.9 Anton; color:#FFD23F">Helm<br>dulu.</h1>
  <svg data-name="Ilustrasi · marka jalan" style="left:700px; top:900px" width="300" height="300" viewBox="0 0 300 300">…</svg>
</div>
</body>
</html>
```

- **One fixed-size poster element** marked `data-poster`, sized in px to the format, with `overflow: hidden` so bleeds are clipped. Body margin 0.
- **Position with absolute px** (or a CSS grid with px tracks). Avoid responsive units (vw, %, clamp) so the render matches the plan.
- **Name layers with `data-name`.** Artwork containers start with `Ilustrasi`/`Illustration`/`Art`. Put each illustration in one container (an `<svg>` or a `<div>` holding several SVGs and images).
- **Stack in DOM order**: later elements paint on top. Avoid `z-index`, so the layer tree's paint order matches what you see.
- **Fonts**: load from Google Fonts with `display=block`, or with `@font-face` from local files. The renderer waits for `document.fonts.ready`. Check the render for fallback fonts; a missing family usually means a typo in the family name or weight.
- **Text**: real HTML text only. Use `<br>` for display line breaks, `font-feature-settings: "tnum"` for figures, and `letter-spacing` in em. Line-height 0.85–1 for display.
- **Images**: `<img>` with `object-fit: cover` and `object-position` for the crop, or a clipping `<div>` with the image inside it. Generated cut-outs are PNGs with transparency.
- **Vectors**: inline `<svg>` with a `viewBox`. Draw shapes with paths; give each part a `data-name` when it matters for review.
- **Scrims and gradients**: `linear-gradient(...)` backgrounds with several stops, as in build.md.
- Don't use `filter: drop-shadow` or `text-shadow` on text. Don't use CSS animation; the poster is static.

## Render and check

```bash
python3 scripts/render_html.py <project>/poster.html --out <project>/review/poster --art
python3 scripts/poster_lint.py <project>/review/poster-tree.json
```

`render_html.py` writes `poster.png` (exact size), `poster-full.png` (1600 px), `poster-thumb.png` (360 px), `poster-tree.json`, and with `--art` a 2× transparent render and silhouette of each artwork container. Open the PNGs with your image viewer to review them. Add `--pdf` for print to get a PDF at the poster's size, with live text.

It needs Playwright for Python and a Chromium: Playwright's own (`playwright install chromium`), or an installed Chrome/Chromium on PATH or in `CHROME_PATH`. Without Python, any headless browser can do the same job: screenshot the `[data-poster]` element, and evaluate `scripts/dom_tree.js` with the selector to get the layer tree.
