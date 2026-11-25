# Building the poster

These rules hold in any tool. The tool guides show the exact commands:

| Tool | Guide | Review exports |
|---|---|---|
| None given, or a code/HTML workflow | [tools/html.md](tools/html.md) | `scripts/render_html.py --art` |
| FigCraft | [tools/figcraft.md](tools/figcraft.md) | `scripts/figcraft_bridge.py snap --art` and `lint` |
| Another design app (Figma, Penpot, Canva, Illustrator, Affinity…) | Its own MCP server, plugin API or scripting docs. Map each step below to its commands, and check its docs before guessing a call | Its PNG export; a layer tree in the [layer-tree.md](layer-tree.md) shape if its API exposes one |

Keep the source editable in the tool, and export PNG (screen) or PDF (print) as the deliverable when the user needs a file.

## 1. Canvas

- If you were given a frame, artboard or file, build inside it and keep its size unless the brief says otherwise.
- Otherwise create one at the format's exact pixel size (formats.md), named `Poster · <subject> · <W×H>`, next to existing work without overlapping it.
- Give it the background fill and clip its contents, so bleed images and shapes are cut at the edge.

## 2. Fonts

- Check that every family and weight you planned is available before you use it. Most tools list installed fonts; on the web, load them (Google Fonts or local files) and wait until they have loaded before you measure or render.
- If a font is missing and can't be installed, choose another from the same row of the pairing table in craft.md. Don't let the tool silently substitute a fallback font.

## 3. Text

- Display lines hug their content; paragraphs get a fixed width and wrap. Break display lines by hand.
- Set display text with tight leading (85–100%) and slightly negative tracking. Trim the line box to the cap height where the tool supports it, so headlines align optically with margins and neighbours.
- **Measure, don't guess.** After placing text, read back its real width and height, and position the next element from the measured box.
- Use runs (spans) for a different weight or colour inside one text layer. Use tabular figures for schedules and prices.

## 4. Shapes and artwork

- Basic shapes for panels, tags, dots and rules; paths (SVG or vector) for anything drawn.
- Start custom paths at 0,0 so their position sets their top-left corner.
- Masks and arches: put the image inside a clipping container with the shape you need (for example an arch: a rounded top whose radius is half the width).
- Group each illustration in its own container named `Illustration · <what>` (or `Ilustrasi · …`, `Art · …`), with no fill. The lint and the renderers rely on that prefix.

## 5. Images

- Keep every image file in the project's assets folder, never in a tool's temporary or cache folder. Copy generated images there first (imagery.md).
- Place each image inside a clipping container that is the size of its slot, and size the image to **cover** it while keeping its aspect ratio: scale = max(slotW / imageW, slotH / imageH). Then shift it (x, y ≤ 0) so the subject sits where the plan wants it. Look at a render after every crop change.
- Tone images lightly (warmth, contrast, saturation in small steps) so they sit in the palette.
- **Scrim** for text over a photo: a layer above the image with a gradient of several stops, transparent where the image should show and strong where the text sits. Tint it with the poster's dark colour rather than pure black.

## 6. Effects

Use shadows sparingly: only on a physical object (a card, a ticket, a product cut-out) to give it depth or a contact shadow. Never on text.

## 7. Layers and ids

- Give every layer a meaningful name in the poster's language.
- Keep a short map of layer → id (or selector) so you can adjust layers later without guessing.
- Group related creation into one batch or transaction when the tool supports it.

## 8. Check

Each review pass needs four things from the tool (the guides produce them):

1. A render of the whole poster at about 1600 px on the long side, and one at 360 px.
2. Each artwork container rendered alone at 2× on a **transparent** background, plus its silhouette (`scripts/silhouette.py`).
3. The layer tree as JSON ([layer-tree.md](layer-tree.md)) for `scripts/poster_lint.py`.
4. For print, the final file at full size (PNG at the format's size, or PDF).

Look at the renders yourself (open the PNGs with your image viewer). If the tool is busy or drops a call, wait and retry; before retrying a call that **creates** something, check whether it already happened so you don't make duplicates.
