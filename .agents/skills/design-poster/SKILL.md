---
name: design-poster
description: Design posters and other single-page promotional graphics (social feed posts, stories, flyers, print posters, banners, event key visuals, greeting cards, announcements, infographic posters) that look art-directed, not templated. Use whenever the user asks to make, redesign or critique a poster or similar one-page graphic, in any design tool (Figma-like apps through their MCP or API) or as HTML/SVG rendered to PNG/PDF. Takes a brief through concept, layout, type, colour, imagery, build and a scripted self-review.
---

# Design Poster

Goal: a poster a senior designer would sign off on. It carries **one idea**, reads in **three seconds** at thumbnail size, and every detail is deliberate. A clean but generic layout counts as a failure.

Resolve paths below relative to this skill's folder. Scripts need Python 3 and Pillow; the HTML renderer also needs Playwright and a Chromium.

**Where to build.** Use the design tool the user works in, or the one they name. With no tool given, build the poster as an HTML/SVG page and render it with `scripts/render_html.py`. [references/build.md](references/build.md) lists the tool guides.

## Workflow

Do every step in order. Write the outputs of steps 1–3 down (in your reply or notes) before drawing anything.

1. **Brief.** Write out the brief card from [references/brief.md](references/brief.md): purpose, audience, viewing context, the one message, the action, the must-have facts, format, language and tone. Use only facts you were given. Never invent dates, prices, phone numbers, addresses, names, statistics or claims. If a needed fact is missing, ask when you can. Otherwise leave it out and report it. Do not print a placeholder.
2. **Concept.** Write three *different* directions, one line each: the big idea, the hero element and the mood. Use at least two different archetypes, and make at least one of them image-led (photo, illustration or object). Exactly one hero: a typographic statement, a photograph, an illustration, a number, or a symbol/pattern. See the archetypes in [references/craft.md](references/craft.md#composition-archetypes).
   - Write the **blind description** (see "Avoid the house style") for each direction, and pick the one whose description is most specific to this subject while still passing the three-second read. Agents reliably pick their safest direction and then rate it 4/5; don't. If you pick a type-only or information-led direction over an image-led one, write down why it is more specific, not just cleaner.
   - Type as the image has to transform the words in a way only this subject explains. A tilt, curve or big size alone is styling, not an idea.
   - **Swap test:** if you could reuse the layout for a different event just by changing the words, the concept is too generic.
   - The idea must still show in the finished poster. Someone who sees the poster should be able to name the concept.
3. **Plan.** Choose the archetype, then sketch the zones with proportions (for example "top 62%: photo bleed; bottom 38%: name + price + address on cream"). Choose the grid and margins from [references/formats.md](references/formats.md).
   - Fix the type pairing and the type scale (sizes in px).
   - Choose a palette of three to five hex colours, each with its role. **Name where the palette comes from** (the photo, the dish, the material, the place, the season, the brand), and check it against the house-style list below.
   - Plan how the details sit **inside the composition** (see "Information without sections" in craft.md). Don't stack bands.
   - Check the contrast of each text/background pair you plan to use.
   - **Choose the image source** for the hero or supporting image (see "Image sources" below), and write the image prompt or search query into the plan.
4. **Build** following [references/build.md](references/build.md) and the guide for your tool: fonts first, then background, hero, secondary text and details.
5. **Review.** Repeat this loop at least twice, and until it is clean:
   - Render the poster at full size (longest side about 1600 px) and as a thumbnail (longest side 360 px), and look at both.
   - If the poster has any drawn or generated artwork, render each artwork container at 2× on a transparent background, make its silhouette with `scripts/silhouette.py`, and do the **illustration audit** ([references/review.md](references/review.md)) on both. Poster-scale renders hide drawing errors.
   - Export the layer tree ([references/layer-tree.md](references/layer-tree.md)) and run `python3 scripts/poster_lint.py <tree.json> [--min-text N]`. Fix every ERROR. Fix every WARN or justify it in one line.
   - The tool guides do the rendering, art export and tree export in one command (`render_html.py --art`, `figcraft_bridge.py snap --art`). If your tool can't export a layer tree, say so in the hand-off and check the lint's items by eye.
   - Walk the checklist in [references/review.md](references/review.md) and score the rubric honestly, including **distinctiveness** (the swap test and the house-style list). Any item below 4/5 means more work. Fix the weakest thing first, even if that means rebuilding the layout. A rebuilt poster beats a polished template.
6. **Hand off.** Say where the poster is (the file and frame, or the exported PNG/PDF). Give the concept in one line, the blind description, the fonts and palette, image credits and sources, the final lint result and rubric scores, and any facts that are missing or assumed.

## Non-negotiables

A poster that breaks any of these is rejected, however polished it looks.

- **No placeholders**: no `[...]`, lorem ipsum, `08xx`, TBD, "your name", "address here" or sample text, unless the user asked for a template.
- **No app/web UI on a static poster**: no buttons styled as tappable, no arrow-in-circle, chevrons, hamburger or menu icons, chat-bubble buttons, cursors, toggles, browser or app chrome, or "click here". State the action as text (for example "Daftar via WhatsApp 0812-3456-7890"). A small, correct brand glyph beside a contact is fine. A QR code is fine in print when you have the URL.
- **One dominant hero** that fills at least about 25% of the poster and still reads at thumbnail size. Use no more than three text levels plus fine print.
- **The whole canvas is composed**: no dead band (a strip more than about 12% of the height with nothing in it) unless it is deliberate breathing room around the hero. Safe zones (stories) must stay free of text, but the background, image or pattern still runs through them.
- **Every illustration or icon is either a real visual element or absent.** Draw it big and well enough to carry meaning at thumbnail size, or leave it out.
- **No malformed figures.** People, animals, hands and faces drawn by plotting vector paths almost always come out wrong: missing or extra limbs, hands that are wedges, bodies that don't connect, props floating in front of or behind the wrong thing. Choose one of three routes:
  - generate the figure with an image generation tool (a flat or printed illustration style, transparent background), or use a photo;
  - stylise it to pictogram level: geometric heads and bodies like signage or ISO pictograms, with no attempt at realistic anatomy;
  - leave figures out and show objects instead (a scale, a book, a ruler).

  The same goes for **objects with a well-known silhouette** (helmets, vehicles, bottles, instruments, tools): a hand-plotted outline with the wrong proportions reads as something else. Generate them as a transparent cut-out, or trace from a generated or photo reference placed under the vectors, and check the silhouette.

  Any figure or object drawn in vectors must pass the illustration audit in [references/review.md](references/review.md). The lint flags it as `figure-vectors`.
- **No more than two type families**, plus an optional third (mono or utility) when it has a clear job. No Office novelty fonts (see craft.md).
- **Legible**: every text layer is at or above the format's minimum size (formats.md), and contrast meets WCAG AA (4.5:1 for body, 3:1 for large display text). Text over a photo sits on a calm area or a scrim.
- **Clean geometry**: one margin all round, at least the format's minimum. Everything is aligned to the grid. No text is clipped or accidentally overlapping, and nothing sits off-centre by a few px.
- **Every fact appears once.** Don't repeat the headline in an eyebrow, and don't add labels that state the obvious.
- **Correct language**: write in the brief's language and follow its spelling and number conventions (for Indonesian, PUEBI/EYD: Idulfitri, silakan, Rp25.000, Sabtu, 6 Maret 2027; see craft.md).
- **Honest imagery**: use photographic images for food, places, products and **materials or crafts** (textiles, wood, ceramics, weaving), either generated or licensed. A vector imitation of a textile or a dish looks like clip-art next to the real thing. Don't fake a photo with crude vectors. Don't present stock or generated people as real staff or speakers, and don't depict real people or brands in generated images. When a generated or stock photo stands in for a real business's actual product, add a small "Image for illustration" line in the poster's language ("Foto ilustrasi"). Credit licensed photos on the poster when the licence needs it.
- **No text inside bitmaps.** Every word on the poster is live text (a text layer, or HTML/SVG text). Generated images must contain no lettering, logos or watermarks.
- **Editable**: use live text and shapes, and give every layer a meaningful name in the poster's language (`data-name` in HTML). Never deliver a flattened screenshot as the source. Name artwork containers starting with `Illustration` / `Ilustrasi` / `Art` so the lint treats their inner labels as artwork and the renderers export them for the audit.

## Avoid the house style

Left alone, agents converge on one default look, and banning one default only moves it: dark green became cream paper, then dark plum. So judge the pattern, not a list of colours. Use **at most one** of these per poster, and only with a stated reason (the lint flags the structural ones):

- **A mood palette**: a background chosen because it "feels premium" or "feels crafted" (near-black tinted fields, cream paper, deep green or teal with a pale accent) instead of taken from the subject. If you use one, name what in the subject it comes from.
- **The safe type pairing**: the same editorial serif plus neutral grotesque on every poster. Choose type for this subject.
- **Report structure**: a header row with a hairline, rules cutting the poster into sections, CAPS labels over blocks, details in tidy columns or one long stacked list, or the split layout (headline top-left, art on the right half, details down the left).
- **A stand-in hero**: an abstract or stock motif standing for the subject (a swoosh for a river, rings, a symbol, an enlarged stock icon), or a small icon beside the headline as decoration. It needs the concept explained and reads as template decoration. The hero should show the real subject, turn real facts into a picture, or make the type itself the image, in a way that belongs to this subject.

**Blind description test.** Before you build, and again at review, describe the poster in one sentence **without naming its subject**: "dark background, big title, a flat shape, details listed underneath". If that sentence could describe a template, the design is generic: change the hero or the structure, not the details. A distinctive poster's blind description is specific: "a dawn photo of the riverfront with the route drawn across the water as one orange line".

**Before you build, look at your plan's background and layout.** If they match an item above, write one sentence on why this subject needs it. Otherwise pick from the alternatives: a saturated full-bleed colour field, a full-bleed image with type on it, a centred composition, type as the image, a band or diagonal split, or the image breaking the frame.

Choose the palette, type and structure from *this* subject. Gig posters can be loud and rough; a clinic greeting is quiet; a sale shouts; a notice board must be plain but big.

## Image sources

Choose deliberately; the image often *is* the hero. In order of preference:

1. **Assets the user supplied**: photos, logos and product shots.
2. **Generated images.** First check whether an image generation tool is actually among your tools (for example a built-in image tool, or an image-generation MCP server). Don't assume it's there, and don't install or call a paid API on your own. State in the hand-off whether you had one. When you do, use it for:
   - photographic heroes (food and drink, places, objects, atmospheric scenes). **When the concept is photo-led, generate the photo; don't settle for a mediocre stock shot.** Generated food and product photography is usually far better than free stock;
   - painterly, risograph, paper-cut or textured illustration plates;
   - background textures;
   - transparent cut-out objects.
   It is usually far better than hand-built vectors for anything photographic or richly textured. See [references/imagery.md](references/imagery.md) for prompts, sizes and the checklist.
3. **Licensed photos** from `scripts/find_photo.py` (Wikimedia Commons). Use them when you need a real documentary photo of a real place or thing, or when you have no generation tool.
4. **Vector illustration** built in the design tool (shapes, paths, SVG). Use it for flat, geometric or graphic styles, icons, pictograms, charts and anything that must stay editable.

You can combine them: for example a generated photo hero with vector pictograms and live type. Whatever the source, the image must be strong enough to be the hero: sharp, on-subject, appetising or atmospheric, and matched to the palette.

## Working in a shared document

Other people or agents may be editing the same file at the same time.

- Work only inside the frame, page or file you were given or created. Never move, edit or delete anything else.
- Address layers by explicit ids or selectors. Never rely on the current selection or page.
- **Never use undo or redo** in a shared document: they can revert someone else's work. Fix things by editing or deleting your own layers.
- Don't switch pages, and don't save unless the user asked you to or you own the file.

## Files

- [references/brief.md](references/brief.md): the brief card and how to fill gaps.
- [references/craft.md](references/craft.md): composition archetypes, typography, colour, imagery, copy.
- [references/formats.md](references/formats.md): sizes, margins, safe zones and minimum text size per format.
- [references/build.md](references/build.md): building in any tool (canvas, fonts, text, images, scrims, artwork), and the tool guides:
  - [references/tools/html.md](references/tools/html.md): HTML/SVG posters, the default when no tool is given.
  - [references/tools/figcraft.md](references/tools/figcraft.md): FigCraft.
- [references/layer-tree.md](references/layer-tree.md): the layer-tree JSON the lint reads, for exporting from other tools.
- [references/review.md](references/review.md): review checklist, illustration audit, scoring rubric and common failure fixes.
- [references/imagery.md](references/imagery.md): generating, choosing, cutting out and placing images; food photo rules.
- `scripts/poster_lint.py <tree.json>`: automated checks for overflow, size, contrast, placeholders, overlaps, fonts, dead bands and artwork.
- `scripts/silhouette.py <art.png>...`: turn transparent artwork renders into small black silhouettes for the identity check.
- `scripts/render_html.py poster.html --out <prefix> [--art] [--pdf]`: render an HTML/SVG poster to PNGs, artwork renders, silhouettes, a layer tree and a PDF.
- `scripts/dom_tree.js`: the layer-tree exporter `render_html.py` uses; usable from any browser automation.
- `scripts/figcraft_bridge.py tree|lint|snap <frame-id>`: the same exports for a FigCraft frame.
- `scripts/find_photo.py`: search and download freely licensed photos from Wikimedia Commons, with credit lines.
