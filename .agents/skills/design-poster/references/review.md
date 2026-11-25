# Review

Do at least two review passes. In each pass, look at both renders (full and 360 px thumbnail), run the lint, then go through this list. Fix things, then repeat.

## Checklist

**Read test (thumbnail, 360 px)**
- [ ] In one second I can say what this is about and what the hero is.
- [ ] The headline is readable at thumbnail size. With a squint, there is one dominant shape plus 2–3 quieter masses.
- [ ] The action or key fact (date, price, contact) is findable in three seconds.

**Composition (full view)**
- [ ] It follows one archetype and has a clear hero that takes ≥ 25% of the area.
- [ ] Margins are equal on all sides (or deliberately asymmetric), and nothing touches or nearly touches the edge by accident.
- [ ] Every element lines up with something: a column edge, a baseline or the centre line. No near-misses of 2–10 px.
- [ ] Clearance: every text block keeps at least about 3% of the short side (≥ 32 px at 1080) from shapes and images it doesn't sit on, and from the edge of any tag, card or panel it sits inside. Nothing almost touches; things either clearly overlap on purpose or clearly breathe.
- [ ] Exactly one hero and at most one second-level mass. With a squint, three equally loud blocks means demote one.
- [ ] Spacing has rhythm: gaps between groups are larger than gaps within groups.
- [ ] Empty space is intentional and balanced, with no leftover holes (an empty bottom-left corner, a lonely doodle).
- [ ] It isn't a stack of web-page bands, cards and buttons (the landing-page trap), or a ruled form with CAPS labels and a two-column details grid (the report trap).
- [ ] There's no dead band (empty horizontal strip) and the composition is balanced top to bottom. Story safe zones carry background, not emptiness.

**Distinctiveness**
- [ ] Swap test: changing the words would *not* turn this into a poster for something else; the image, colour and type belong to this subject.
- [ ] Blind description test (SKILL.md): written down, and it doesn't describe a template. "Dark background, big title, flat shape, list of details" scores Distinctiveness 3 at most, however clean the craft.
- [ ] It uses at most one of the house-style patterns in SKILL.md (mood palette, safe type pairing, report structure, stand-in hero).
- [ ] The deciding fact (price, date, offer, terms) is a second-level hero, readable at thumbnail size and not at body size.
- [ ] No column stacks more than four groups of details.
- [ ] The chosen concept is visible: someone could name it from the poster alone.

**Typography**
- [ ] It uses two families at most (plus a justified third), and the weights are deliberate.
- [ ] The hero is ≥ 3× the body size, and the levels are clearly distinct.
- [ ] Line breaks follow meaning. There are no orphans, and display leading is tight but doesn't collide.
- [ ] Display text is optically aligned to the margin.
- [ ] The spelling, diacritics, capitalisation and number formats are right (for Indonesian, PUEBI; see craft.md).

**Colour and image**
- [ ] The palette is restrained (3–5 colours) and the accent is used one or two times.
- [ ] All text passes contrast (the lint), and text on photos sits on a calm area or scrim.
- [ ] Photos are sharp, well cropped, on-subject, warm or cool as intended, and credited if the licence needs it.
- [ ] Illustrations and icons are consistent in style and look professional at thumbnail size.

**Content**
- [ ] Every must-have fact from the brief is present and correct. Nothing is invented and nothing is a placeholder.
- [ ] No fact is repeated, and no label states the obvious.
- [ ] There are no app/web UI elements (buttons, arrows in circles, chat bubbles, chevrons, menu icons).
- [ ] The tone fits the audience and the occasion.

**Build**
- [ ] Every layer has a meaningful name, artwork containers start with `Ilustrasi`/`Art`, and the text is live.
- [ ] The lint reports 0 errors, and each warning is fixed or justified.

## Illustration audit (mandatory for any drawn artwork)

Poster-scale renders hide drawing errors. Agents (and reviewers) approved figures with one arm, wedge "hands" and missing limbs because they only looked at the whole poster. For each artwork container, open its 2× render (transparent background) and its silhouette from `scripts/silhouette.py`, and do the following. The tool guides make both in one command.

1. **Describe it literally, part by part, before judging.** Write down what is actually drawn, not what was intended. For example: "Adult: head in profile, hair, one eye; neck? torso; arm 1 runs from the shoulder to …, ends in …; arm 2: not visible; legs: …; feet: 2 shoes." Do the same for every figure and prop.
2. **Check each item.** Any "no" is a defect.
   - [ ] Every figure has the right number of visible limbs for its pose, and hidden limbs are plausibly hidden behind something.
   - [ ] Limbs attach at joints (shoulder, hip, neck), and every hand or foot is a recognisable hand or foot, not a wedge, blob or stub.
   - [ ] Heads sit on necks, and torsos connect to hips and legs. Proportions are consistent between figures (a child is smaller in every part, not just shorter).
   - [ ] Overlaps follow depth: things behind are hidden behind, and nothing in the back is drawn on top.
   - [ ] Interactions are physically true: the measuring bar rests ON the head, a hand rests ON a shoulder, a cup sits ON the table, a cord goes THROUGH the eyelet.
   - [ ] Outlines are closed and join cleanly, with no stray stroke ends, gaps or slivers.
   - [ ] One outline weight (two at most: outline plus detail) and one consistent level of detail. The lint flags `stroke-weights`.
   - [ ] **Silhouette.** Open the `-silhouette.png` (the artwork as a small black shape) and write the first three things it could be, **from any category**, before you think about what it is meant to be: an animal, a face, food, a tool, a letter. If the intended object isn't the first answer, the silhouette is wrong. Fix the outline (proportions, the defining protrusions and openings), not the inner details.
   - [ ] **Identity.** Name the object's nearest look-alike, and write down 2–3 features that tell them apart. Take the look-alike from your silhouette answers, not just from the same product category. The drawing must show the object's features and none of the look-alike's. Examples:
     - swimming goggles: small oval lenses, a thin nose bridge and a wide elastic strap. Big lenses with short temple arms read as sunglasses.
     - blood-drop: a teardrop with a point at the top. A round blob reads as a ball.
   - [ ] At thumbnail size, a stranger would name what the picture shows in one word, and that word matches the brief.
3. **Fix or replace.** If a figure fails after one repair attempt, do not keep patching. Replace it with a generated illustration, simplify it to a pictogram-level figure, or remove the figure and show the objects instead. A plainer poster beats one with a broken figure.
4. **Report it.** Put the literal description and the audit result in the hand-off. Any defect left in caps "Colour and imagery" at 2/5, which means the poster does not ship.

## Rubric (score 1–5 each and be strict)

| Criterion | 5 = excellent | 3 = acceptable | 1 = poor |
|---|---|---|---|
| Impact | Stops the scroll; memorable idea | Clear but generic | Bland or confusing |
| Distinctiveness | Unmistakably *this* subject; passes the swap and blind description tests | Clean but generic: a dark or plain field, a big title, an abstract motif and a list | Template |
| Hierarchy | Instant read order, one hero | Readable after a moment | Competing elements |
| Composition | Purposeful grid, balanced tension | Tidy but static or template-like | Misaligned, cramped or holes |
| Typography | Expressive and refined setting | Correct but default | Clashing faces, bad breaks |
| Colour and imagery | Distinctive, harmonious, well cropped | Safe | Muddy, kitsch, low quality |
| Message and copy | Concise, complete, correct | Complete but wordy | Missing or invented facts |
| Craft | Pixel-clean; nothing to fix | Minor nits | Visible errors |

To ship, every criterion must be ≥ 4 and the lint must be clean. If any criterion is ≤ 3, name the fix and do it before handing off.

## Common failures and fixes

| Symptom | Fix |
|---|---|
| Looks like a landing page or app screen | Remove bands, cards and buttons. One background, one hero, one type block. Set the CTA as text |
| Hero is too small or everything is the same size | Double the hero. Shrink everything else one step. Cut the least important fact |
| Text over a photo is hard to read | Move the text to the calm part of the photo, crop differently, or add a tinted scrim or solid band |
| Empty corner or "hole" | Move a block into it, enlarge the hero to fill it, or rebalance with the photo crop. Don't add a doodle |
| Too many words | Rank the facts. Keep the message, the action and the must-haves. Drop adjectives and repeated labels |
| Generic stock look | Crop tighter. Pick a photo with one strong subject. Tint the background from the photo. Use a bolder type treatment |
| Weak or clip-art illustration | Replace it with a typographic or photographic hero, or simplify it to 3–5 confident shapes |
| Ruled sections with CAPS labels (lint `section-rules`) | Delete the rules and labels. Merge the details into one block with a size and weight hierarchy, then place it against the hero |
| Empty band (lint `dead-band`) or top-heavy | Enlarge the hero into it, extend the photo or pattern, or move the details down to anchor the bottom edge |
| Dark green + cream + lime again | Re-derive the palette from the subject (craft.md palette sources) and try a light background |
| Small chart bars look like an app dashboard | Redraw the data as one big waffle, stacked bar or pictogram row |
| Edges and alignment off | Snap the x of every text layer to the margin or column. Read back positions from the layer tree |
