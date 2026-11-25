# Layer tree format

`scripts/poster_lint.py` reads the poster as one JSON object: the poster frame, with its layers nested in `children`. `render_html.py` (HTML/SVG) and `figcraft_bridge.py tree` (FigCraft) write it for you. For another tool, export its frame in this shape. Figma-style node JSON already fits it once `absoluteBounds` and hex colours are filled in.

```json
{
  "id": 1, "name": "Poster · Sate · 1080×1350", "type": "FRAME",
  "absoluteBounds": {"x": 0, "y": 0, "width": 1080, "height": 1350},
  "fills": [{"type": "solid", "color": "#1E3FA8"}], "clip": true,
  "children": [
    {"id": 2, "name": "Foto sate", "type": "RECTANGLE",
     "absoluteBounds": {"x": 0, "y": 0, "width": 1080, "height": 820},
     "fills": [{"type": "image"}]},
    {"id": 3, "name": "Judul", "type": "TEXT", "characters": "Sate\nayam",
     "absoluteBounds": {"x": 72, "y": 880, "width": 610, "height": 300},
     "fontFamily": "Anton", "fontSize": 160,
     "fills": [{"type": "solid", "color": "#FFD23F"}]}
  ]
}
```

| Key | Required | Meaning |
|---|---|---|
| `id` | yes | Any unique id, used in messages |
| `name` | yes | The layer name. Prefixes `Illustration`/`Ilustrasi`/`Art`/`Mockup`/`Decor`/`Motif`/`Pattern` mark artwork |
| `type` | yes | `FRAME`, `GROUP`, `TEXT`, `RECTANGLE`, `ELLIPSE`, `POLYGON`, `STAR`, `LINE`, `VECTOR`, `BOOLEAN_OPERATION` |
| `absoluteBounds` | yes | `{x, y, width, height}` in poster px, all in one coordinate space (the poster's own or the page's) |
| `children` | for containers | Child layers in paint order: first is at the back, last is on top |
| `fills` | for contrast | Paints in paint order (last on top): `{"type": "solid", "color": "#RRGGBB[AA]"}`, `{"type": "image"}`, or `{"type": "linearGradient", "stops": [{"color": "#RRGGBBAA"}, …]}`. An optional `opacity` and `"visible": false` are honoured |
| `characters` | text | The text content |
| `fontSize`, `fontFamily` | text | The base size (px) and family |
| `textStyleRanges` | optional | `[{fontSize, fontFamily}, …]` for runs that differ from the base |
| `visible`, `opacity` | optional | Hidden layers and opacity are inherited by children |
| `clip` | optional | `true` when the container clips its children (photos in a crop frame) |
| `isMask` | optional | Mask layers are ignored for contrast |
| `strokes`, `strokeWeight` | optional | Outline paints and width; used for the artwork stroke-weight check |

Without `fills` on text, the contrast check is skipped. Default names such as `Rectangle 12` or `Text` are reported as unnamed, so export the real layer names.
