# Imagery

## Generated images (preferred when you have an image tool)

Use the image generation tool you actually have: a built-in image tool, or an image-generation MCP server. Don't install one or call a paid API on your own, and don't use a command-line fallback unless the user asks. Without one, use `find_photo.py` or vectors.

### Workflow

1. **Size the slot first.** From your plan, note the area the image fills (px), the subject's position, and where text will sit over or beside it.
2. **Choose the generation size** closest to the slot's ratio, from the sizes your tool offers (typically about 1024×1536 portrait, 1536×1024 landscape, 1024×1024 square). For a 3:1 banner, generate landscape and crop, or generate a plate for just the image zone. If the tool has no size parameter, write the size and orientation in the prompt ("vertical 1024×1536 image"). Use its transparent-background option, if it has one, for cut-out objects.
3. **Write the prompt** with the imagegen schema. Always include these lines:
   ```text
   Use case: <photorealistic-natural | product-mockup | illustration-story | stylized-concept>
   Asset type: poster hero image, cropped to <W×H> inside a <format> poster; all text is set separately
   Subject: <exactly what, with the defining details from the brief>
   Style/medium: <e.g. editorial food photography, 50 mm, shallow depth of field | two-colour risograph print | paper-cut layers>
   Composition/framing: <angle, subject position>; calm, uncluttered area at <top/left/...> for the headline
   Lighting/mood: <e.g. warm late-morning window light, fresh, tropical>
   Color palette: <your poster palette hex values, or the hues to favour>
   Constraints: no text, no letters, no numbers, no logos, no watermark, no border or frame, no people unless asked
   Avoid: plastic CGI look, oversaturated HDR, cluttered background, extra objects not listed
   ```
4. **Look at every output** (view the image) and check it against the list below. Regenerate with one targeted change if anything fails. Two or three attempts are normal.
5. **Copy the chosen file** into the project's assets folder (for example `<project>/assets/<name>.png`). Never reference it from the tool's own output or cache folder, which can be cleaned up. The tool result usually gives the saved path; if it doesn't, take the newest image in the tool's output folder.
6. **Check the resolution.** Generated images come out at about 1–1.5k px on the long side. That is fine for screens. For print (A4, A3, roll-up, spanduk), don't scale the image above about 1.2× its pixel size in the frame, and state the effective resolution in the hand-off so the user knows to upscale or replace it before sending to the printer.
7. **Place and crop** it (build.md §5): put it inside a clipping container, cover the slot, and offset it to the subject. Render and look.

### Check before using

- The subject matches the brief exactly. "Es kopi pandan gula aren" should show green pandan, dark palm sugar and coffee, not a generic latte.
- Physics and anatomy are right: liquid layers, ice, condensation, reflections, hands and fingers, faces, food structure.
- There is no garbled text, fake labels, logos, watermarks or frames anywhere.
- It doesn't look AI-generic: no plastic sheen, over-smooth skin, or bokeh soup. Prefer natural texture and believable light.
- The calm area for text is where the plan needs it.
- The colours sit within the poster palette, or the palette can be tuned to the image.

### Transparent cut-outs

Ask the image tool for a transparent background (an object on its own, with soft natural edges) instead of cutting a photo out yourself. Check the edges at 100% for halos and jagged hair or leaves. A product floating on a flat colour needs a soft contact shadow (a separate blurred ellipse in FigCraft) so it doesn't look pasted on.
- Generated transparent PNGs often have a **speckled or halo fringe** (stray coloured pixels or noisy alpha along the edges). Inspect the edges in the 2× art export. If you see a fringe, regenerate it, or place the image on a background close to its own edge colour so the fringe disappears. Don't put a fringed cut-out on a contrasting flat field.

### Figures and scenes with people

When the concept needs people (a parent and child, runners, an audience), generate them as one illustration: "flat editorial illustration, two-tone, of a mother kneeling to measure her toddler against a height chart, measuring bar resting on the child's head, transparent background, no text". Check the anatomy and interactions in the result at full size (review.md, illustration audit), and regenerate with one targeted fix if a hand, limb or contact point is wrong.

### Illustration plates

For a painted or printed look that vectors can't reach, describe a medium and a limited palette: "two-colour risograph print in #D8452F and #1E2A4A on off-white paper, visible grain and slight misregistration", or "layered paper-cut, three tones of teal and sand, soft shadows". Use the same style line for every image on one poster.

### Honesty

A generated or stock photo of a dish, drink or product for a real business shows what the product is like, not the product itself. Add a small "Foto ilustrasi" line in the fine print. Never generate real people, identifiable faces presented as real staff or speakers, logos or brand marks.

## Food and drink photos (any source)

- **Appetite appeal first.** Show fresh ingredients, condensation on cold drinks, steam or sheen on hot food, a true product colour, and warm natural light. Reject murky, flat, grey or cold-looking shots.
- **Show the defining cue** of the product, such as the pandan layer, the palm sugar drizzle, the char on satay, or the chilli on sambal. Put the real ingredients (pandan leaves, a gula aren block, coffee beans) in the frame when it helps.
- **Make it big.** A food or drink hero takes at least 40% of the poster area. Crop tight. The glass or plate can bleed off an edge.
- **Use one angle:** 45° for drinks and bowls, top-down for spreads and plates, or a side close-up for layered drinks.
- **Keep the setting simple:** a table surface and one or two props, with a background tone that matches the poster palette.

## Licensed photos

Tracing or adapting a licensed photo, illustration or icon makes a derivative of it: credit it on the poster when its licence asks for attribution (CC BY, CC BY-SA, including free icon sets), for example "Ilustrasi diadaptasi dari foto <author> · CC BY-SA 4.0". Prefer public-domain or your own generated references when you trace.

`scripts/find_photo.py search "<query>"` lists Commons photos with free licences. Try several queries, view the candidates, and pick the strongest. Write the credit line exactly as printed when the licence requires it.
