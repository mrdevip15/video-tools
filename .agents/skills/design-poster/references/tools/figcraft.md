# FigCraft

Commands for the steps in [../build.md](../build.md) when the poster is built in FigCraft through its MCP server. If the app isn't connected, follow the `figcraft` skill (if you have it) or the FigCraft docs to start it.

Coordinates are page px with y pointing down. `x`/`y` in `create_node` and `set_properties` are **relative to the parent frame**. Use `list_commands` with a filter before using a command not shown here; never guess params.

## 0. Target frame

- If you were given a frame id, build inside it and keep its size. Check it with `get_node {id, depth: 1}`.
- Otherwise, find free space on the current page with `inspect_document {depth: 1, outline: true}` and the frames' `absoluteBounds`. Create a frame 200 px to the right of the right-most frame, named `Poster · <subject> · <W×H>`.
- Set it up with `set_properties {ids: [frame], props: {fill: "<background>", clip: true}}`.

## 1. Fonts

```
run_command text.fonts {family: "Fraunces"}            → its styles (check the exact fontStyle names)
run_command font.download {family: "Anton"}            → state: downloading | installed; call again until installed
run_command font.downloads {}                          → whether downloading is allowed
```

## 2. Text

```json
{"command": "node.create", "params": {"type": "text", "parent": FRAME, "name": "Judul",
  "text": "Sate\nayam", "x": 72, "y": 180,
  "props": {"fontFamily": "Fraunces", "fontStyle": "Black", "fontSize": 200,
            "lineHeight": "88%", "letterSpacing": "-3%", "fill": "#A63122",
            "leadingTrim": "capHeight"}}}
```
- Text with no `width` hugs its content. With `width`, it wraps at that width and grows in height.
- To fill a box exactly: set the width, then run `text.fit {ids, maxLines}` (it shrinks the font to fit).
- Runs: `text.style {id, start, end, fontStyle?, textFills?: ["#hex"], fontSize?}`.
- Other useful props: `textAlign`, `textCase: "upper"`, `features: {"tnum": true}`, `paragraphSpacing`, `opacity`.
- Read back `width` and `height` from the result or `get_node` before placing the next element.

## 3. Shapes and vectors

- `node.create {type: "rectangle"|"ellipse"|"polygon"|"star"|"line", parent, x, y, width, height, props: {fill, cornerRadius, stroke, strokeWeight}}`
- Vectors: `node.create {type: "vector", parent, x, y, path: "M0 0 C 40 -30 80 -30 120 0", props: {stroke: "#hex", strokeWeight: 6, strokeCap: "round", fill: "none"}}`.
- Arches and masks: a frame with `clip: true` and `cornerRadius: [r, r, 0, 0]`, with the image inside it.
- Illustrations: a frame named `Ilustrasi · <what>` (no fill, `clip: false`) holding the parts.

## 4. Images

```json
{"command": "node.create", "as": "crop", "params": {"type": "frame", "parent": FRAME, "name": "Foto · nasi goreng",
  "x": 0, "y": 0, "width": 1080, "height": 820, "props": {"clip": true, "fill": "#2A1A10"}}},
{"command": "image.place", "params": {"path": "<absolute path to assets/nasi-goreng.jpg>",
  "parent": {"$ref": "crop"}, "x": -140, "y": -60, "width": 1360, "height": 907, "mode": "fill", "name": "Foto nasi goreng"}}
```
- `image.place` takes a path **as the app sees it**. If the app runs on a different OS from your shell (for example a Windows app driven from a Linux shell), convert the path to the app's form first.
- Tone: `image.adjust {ids: [img], preset: "warm"|"muted"|"vivid"|..., filters: {exposure, contrast, saturation, temperature, shadows}}` (-1..1, small values such as 0.05–0.2).
- Scrim: `{"fills": [{"type": "linearGradient", "stops": [{"position": 0, "color": "#14100C00"}, {"position": 0.45, "color": "#14100C99"}, {"position": 1, "color": "#14100CF2"}], "from": [0.5, 0], "to": [0.5, 1]}]}`.
- Effects: `effects: [{"type": "dropShadow", "color": "#00000033", "offset": [0, 12], "radius": 32}]`.

## 5. Batching

- Use `batch` for related creation (one undo step). Name steps with `"as"` and refer to them with `{"$ref": name}`.
- Use `onError: "continue"` when experimenting, then check which steps failed.

## 6. Check

```
screenshot {ids: [FRAME], maxSize: 1600}     full view
screenshot {ids: [FRAME], maxSize: 360}      thumbnail
python3 scripts/figcraft_bridge.py snap FRAME --out <works folder>/review/<name> --art
python3 scripts/figcraft_bridge.py lint FRAME [--min-text N] [--document ID]
```
- `snap` exports the full and thumbnail PNGs, each artwork container at 2× and its silhouette. FigCraft may only write inside its works folder, so put `--out` there.
- `lint` exports the layer tree and runs `poster_lint.py` on it; `tree FRAME --out tree.json` saves the tree alone.
- The bridge finds the CLI from `--cli`, `$FIGCRAFT_CLI` or `figcraft-cli` on PATH, retries busy calls, and converts output paths for the app's OS.

**Busy app.** When several agents share the app, control calls sometimes fail with a reset connection. Wait a few seconds and retry. Before retrying a *creating* call, check with `get_node` whether it already happened. If the bridge can't connect at all, call `get_node {id: FRAME, depth: 40}` through MCP yourself, save the JSON and run `poster_lint.py` on it.
