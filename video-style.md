# Video Style Guide

Use this guide for original, high-quality, trend-informed short videos made from raw footage. Choose the techniques that fit the footage, pacing, and audience for each edit.

## Reference Shorts

| Reference | Techniques to adapt |
| --- | --- |
| [Recent Visual Editing Trends](https://www.youtube.com/shorts/SmsNAtaLR9I) | Oversized titles, layered graphics, and floating icons around a talking-head shot. |
| [How to Edit Short Form Content Video in Premiere Pro](https://www.youtube.com/shorts/LyAoEo4NnDc) | Before-and-after split screen, concise word captions, and a timeline insert that shows the edit. |
| [How did I edit that video?](https://www.youtube.com/shorts/IPoRazAglE4) | A comment-reply card that establishes the premise and a readable facial reaction that carries the beat. |
| [Bisa Seberapa Tua Pohon Sebenarnya?](https://www.youtube.com/shorts/F7Jty1BgM0Q) | Vertical science explainer with a presenter, literal B-roll, high-contrast single-word captions, and a numerical reveal. |
| [Dinasti Keluarga Ini Bikin Orang-orang Kecanduan Massal](https://www.youtube.com/watch?v=872QubW-Gro) | Widescreen animated explainer with original character scenes, depth from foreground and background layers, and brief on-screen definitions. |
| [Stay -「AMV」- Anime MV](https://www.youtube.com/watch?v=B_Pd4EvwpQY) | Behind-subject depth typography, glowing geometric sans-serifs, blur-dissolves, bokeh particles, and light-leak transitions. |
| Memoris – Asisten AI Pribadi di WA (Instagram reel, `memorisdotid`) | Rapid two-part problem-hook captions, a reveal on the beat, chat bubbles floating out of a phone with light streaks, whip-blur cuts, a CTA, and a logo end card. |

These cues come from sampled frames. Use original or licensed footage, graphics, and audio for production.

### Presenter-led science Short

In the tree-age reference, lightning appears with a one-word caption at about 0:04, a blurred mirror transition returns to the presenter around 0:17, and the presenter explains the mechanism around 0:34. Around 0:53, aerial footage supports a large numerical reveal. By 1:11 the video is back on the presenter. The reference runs about 78 seconds in 9:16.

For an original edit, write a curiosity question, explain the mechanism in plain language, and build to a verifiable example or scale comparison. Record the presenter and plan B-roll against specific lines. Use a diagram when the explanation needs one. Check what each number measures before putting it on screen.

### Animated documentary explainer

In the sampled opening of the roughly 4:21 reference, a street scene with simplified characters puts the viewer inside the story around 0:10. Around 0:52, an illustrated landscape with foreground depth pairs with a concise on-screen term and definition. The video uses a 16:9 frame.

For an original production, research the claims, write the narration, and storyboard a short animatic first. Make a small set of original characters, locations, and props. Build scenes with separate foreground, subject, and background layers. Use camera moves and typography to guide attention, and add diagrams or timelines where the story needs them. Plan narration, music, and sound effect cues as separate tracks. Remotion or HyperFrames can assemble the scenes and render the finished edit locally.

### 2d-motion-doodle

A narrated educational Short made from real photographs, hand-drawn 2D characters, and animated ink annotations. Default to a 9:16 Reels canvas at 1080 × 1920 and 30 fps. Start around 60 seconds and adjust the length to the pacing of the story.

- **Tell the story from one point of view.** Put the topic and visual hook in the first three seconds. Set up who is involved and what happened, show the process or evidence that leads to the outcome, then give the viewer a concrete takeaway. Storyboard the steps and write the narration before animating.
- **Build the scene in layers.** Use real, licensed photographs for locations and objects. Combine them with original ink-drawn characters, paper cards, and hand-drawn lines or diagrams. Label illustrative photos and sketches when they could be mistaken for the real location or evidence. Save the photographer, link, and license with the project.
- **Keep the characters grounded.** Use consistent proportions and align feet with the ground plane. When two full-body figures share a scene, use their actual relative scale and position in the shot. Separate head and arm motion from the body for small gestures. Frame full-body figures with room above the head and below the shoes.
- **Style the type for a phone.** Use warm paper and dark ink with one muted accent. Use a large editorial serif title, a clear sans-serif wordmark, and handwritten type for short annotations. Center bold white captions on black cards. Start at 62 px on the 1080 px canvas, allow up to two lines, and keep cards clear of faces and interface controls.
- **Synchronize movement and sound.** Animate the photograph with a measured camera move where the scene benefits from it. Reveal titles, pencil paths, moveable document cards, and other overlays with sound cues for their entrances. Match captions and significant visual beats to the recorded narration. Use separate voice and effects tracks so the delivery can be reviewed in isolation. Use a natural speaking level on key terms.
- **Review in Remotion Studio before export.** Share a playable storyboard or edit so framing, narration, and sound effects can be reviewed. Check the opening on mute, complete frame visibility at the ends of text animations, caption legibility at phone size, and audio balance before exporting an MP4.

Reference implementation: Navins Case Highlight, `Sengketa Tanah Warisan`. The Remotion project is in `sengketa-tanah-v2/video/case-highlight/reels-kolase/remotion` (commit `e8b1221`).

### Vlog Coret-Coret

A widescreen travel vlog built from the group's own dialogue and an incident that can carry a running joke. Let the destination and the people establish the day. Preview the funniest physical moment early, return to it with enough context to understand the stakes, then let the reaction land.

- Use hand-drawn marks to point out one detail at a time. Pair the marks with a short written aside when it adds a joke. Pick accent colors from the footage and keep labels away from faces.
- Give each effect a cue in the footage. Start with the original reaction, then use a small squeak, pop, or impact to accent a movement or a pause. Pull the music down under speech and leave the strongest exchange dry.
- Keep place names and subtitles visually distinct. Use the actual moment as the thumbnail's main image, and confirm the joke reads with the opening muted.

The [Day 2 Japan project](templates/vlog-coret-coret/README.md) uses paper labels, illustrated stickers, original music and sound effects, and an arcade claw machine as the running joke.

[Compressed Day 2 Japan sample](samples/vlog-coret-coret/day-2-jepang-vlog-coret-coret-compressed.mp4) in 720p (4:24, 88 MB).

### anime-vfx-vlog

A widescreen travel vlog cut like an anime episode, with 2D anime effects composited onto the footage. Open on the day's biggest moment frozen into a manga panel, then a power-up, an episode title card and location cards. Turn the running joke into a boss fight, give the low point a comic gloom beat, and close on a recap manga page and a "to be continued" card.

- **Hang every effect on a real cue in the footage.** Look for a gesture or a line that already has the shape of a move: arms flung wide become a power-up, a finger gun becomes an energy blast, pushing up glasses becomes a lens glint, "Shibuya" at the crossing stops time. Time the hit to the frame the motion starts. When the speaker says the line a beat late (a "Bang!" after the thrust), move the audio onto the hit.
- **Build hits the anime way.** Charge with a cold rim light, a dimming room and gathering lines. Hit with one white frame, then two to four alternating ink and inverted-ink impact frames, then colour returns with a shockwave, sparks and a decaying camera shake. Shade auras and flames in hard colour bands and animate them on twos (12 fps). Freeze important moments into posterised screentone panels.
- **Letter it like manga.** Use katakana or kanji sound effects (ドンッ!!, ガーン!!, キラッ) with a thick outline, a slam-in and jitter, and an Indonesian aside where a joke needs it. Name each move with a technique banner (必殺・指鉄砲!! / JURUS PISTOL JARI). Keep banners and lettering out of the bottom subtitle zone.
- **Keep it original.** Write new technique names and draw new sigils, auras and props. Do not use logos, characters, voices or music from existing anime.
- **Subtitle like a fansub.** Use white Segoe UI Bold with a dark outline, centred at the bottom at about 52 px on a 1080p frame. Use hand-checked lines; check machine transcripts against the audio.
- **Score to the cut.** Let the cold open play on sound design alone and bring the music in on the power-up. Give each act its own cue (opening drive, travel groove, battle, comic deflation, sad piano, night lo-fi, ending callback). Cut the music dead when time stops or the attempt fails, and duck it under every subtitle.
- **Make the thumbnail a face-off.** Put the subject's best effect frame against the running joke across a diagonal VS slash, with a short question as the copy. Render the frames clean, with no baked lettering.

The [Day 2 Japan project](templates/anime-vfx-vlog/README.md) builds each effect as an EffectCraft composition from a JSX script and assembles, subtitles, grades and mixes the edit in FilmCraft. The score and sound effects are synthesised locally, and one command rebuilds the whole video.

[Compressed Day 2 Japan sample](samples/anime-vfx-vlog/day-2-anime-vfx-vlog-compressed.mp4) in 1080p (3:06) · [thumbnail](samples/anime-vfx-vlog/day-2-anime-vfx-vlog-thumbnail.png).

### kinetic-lyric-mv

An After Effects / viral MV-grade **9:16** (`1080 × 1920`, `30 fps`) kinetic typography music video built from live vocal or performance footage, depth-layered behind-subject display type, a unified beat-reactive virtual camera rig, and hard full-screen typographic cutaways.

- **Audio sync & prep.** Select a ~45–60s highlight arc (e.g., Verse/Pre-Chorus → full Chorus → Post-Chorus) aligned to `video-tools audio` beat markers and word-level vocal timestamps (`faster_whisper` with `vad_filter=False` so singing is not stripped). Crop out any hard-burned source subtitles during FFmpeg prep and grade toward clean cool shadows with warm skin tones.
- **Zero HUD or fake UI chrome.** Never overlay progress bars, REC dots, BPM/timecode counters, outer frame borders, section-number badges (`CHORUS · 01`), or fake glassmorphic message/letter cards over the performance.
- **Roto-brush depth layering (text behind subject).** Isolate the performer into a VP9 alpha matte video (`yuva420p`, `-auto-alt-ref 0`) using `src/extract-matte.py` (MediaPipe `SelfieSegmentation(model_selection=1)`, largest-connected-component cleanup, `0.65/0.35` temporal EMA smoothing, and soft edge feathering). Composite `<OffthreadVideo transparent muted />` in Remotion over massive `200–340px` wide-tracked display type (`Black Han Sans`, `Montserrat 900`) positioned so both edges peek cleanly behind the subject's hair and shoulders.
- **Unified virtual camera rig.** Drive the background footage, behind-subject typography, and foreground cutout from a single camera transform: subtle handheld float, opening zoom-slam, alternating 4-beat bar framing/Dutch tilt, beat-punch scale and damped shake recoil, whip/rack-focus blur, and restrained RGB chromatic split strictly on heavy drops.
- **Foreground kinetic choreography.** Use clean modern MV typography (`Montserrat`, `Noto Sans KR`, `Black Han Sans`, `Song Myung`) in luminous white `#FFFFFF` with multi-layer deep glow (`0 0 18px` white + `0 0 44px` cool ice halo), tracking-snap + blur-in entries, word-level elastic overshoot, and blur-dissolve exits. Rotate asymmetric placements inside phone safe zones (`y: 190..1540`) and keep Romanization + translations attached directly beneath each active kinetic block instead of a static bottom karaoke bar.
- **Hard full-screen cutaways & atmosphere.** Cut away completely from footage on climax punchlines (3-frame off-white invert flash → pitch-black 3D perspective slams, literal blackout for lights-out moments, and rhythmic post-chorus flash cuts). Glue footage and typography together with drifting bokeh dust orbs, beat-synced anamorphic light leaks (`screen`), and fine film grain (`opacity ~0.045`).

Reference implementation: [`templates/kinetic-lyric-mv`](templates/kinetic-lyric-mv/README.md) and reusable matte script [`src/extract-matte.py`](src/extract-matte.py). Edit `src/data/lyrics.ts` for synced lyrics, behind-subject words, and layout choreography. Sample export: [`samples/kinetic-lyric-mv/to-x-mv-short.mp4`](samples/kinetic-lyric-mv/to-x-mv-short.mp4) ("To. X" cover by 수아 sua, source 0:11.12–0:59.55).

### floating-chat-mv

A **9:16** (`1080 × 1920`, `30 fps`) teaser of roughly 38 s for a song cover or performance. It turns a single static take into a short story: a relatable hook, the "ex" texting as chat bubbles and a glass phone floating around the singer's head, a typed goodbye, and a hard black-screen punchline. The structure follows the Memoris promo reel (problem hook → reveal → demo → CTA). The look comes from [kinetic-lyric-mv](#kinetic-lyric-mv), except that the floating chat UI is the story here, so the no-message-card rule does not apply.

- **Beat-locked structure.** Every cut lands on a bar or beat from `video-tools audio`:
  1. Hook (0–5.5 s): three relatable two-part questions that work on mute.
  2. Chorus-hit reveal: 2-frame negative flash, zoom-slam, RGB split, and the giant title glowing behind the singer.
  3. Floating chat: the phone appears and bubbles spawn from it with light streaks.
  4. The goodbye is typed in a floating glass message bar and sent into the phone. The phone status changes and the bubbles burst into bokeh.
  5. Hard black cutaway with two 3D word slams.
  6. Back on footage with a giant word behind the singer.
  7. Lip-synced 2×2 crop collage on the post-chorus, a CTA, and a black end card with the credit.
- **Floating chat with real depth.** Build the roto matte with `src/extract-matte.py`. Run it on a 540 × 960 copy, because the script holds every frame in RAM, then `alphamerge` the alpha back onto the full-resolution clip. Bubbles with `z < 0` render between the footage and the matte, so they start tucked behind the hair, blurred and dimmer, and drift out. Bubbles with `z > 0` render in front. Tilt the glass phone (`rotateY ≈ −24°`) beside the face. Keep each bubble to two lines (`max-width ≈ 300px`, `width: max-content`), off the centre of the face, and inside the frame after camera zoom and tilt.
- **Kinetic glow typography.** Set Montserrat in luminous white with a deep ice glow and a soft dark under-shadow for bright footage. Pair small wide-tracked sub lines (`56px`, `0.34em`) with big slammed main words (`≤225px`) that use an elastic overshoot, a glow flare on impact, a blur-in, and a blur-dissolve exit. Do not use the purple/blue gradient sticker captions from the Memoris reel; they were rejected in review as not epic.
- **Camera and atmosphere.** Drive the footage, behind type, matte, and chat from one camera rig: handheld float, zoom-slams, a ±1.3° Dutch tilt that alternates per bar, and a beat punch. Add a giant outline "X" turning slowly behind the singer, a teal/warm `soft-light` wash, a vignette, bokeh dust, anamorphic light leaks on bar downbeats, and `overlay` grain.
- **Copy and credits.** Write original lines in the audience's language. Never display song lyrics or lyric translations. Credit the cover artist and the original song on the end card.
- **Prep.** Trim the video and the separate audio stream, then crop out burned-in subtitles in the 9:16 crop. Grade with `video-tools grade`. For dim, warm bedroom footage, `--exposure 0.45 --contrast 1.1 --saturation 1.08 --gamma 1.05 --tint 0.02` worked well.

Reference implementation: [`templates/floating-chat-mv`](templates/floating-chat-mv/README.md). Edit `src/data/timeline.ts` for timings, copy, and bubble positions. Sample export: [`samples/floating-chat-mv/to-x-teaser.mp4`](samples/floating-chat-mv/to-x-teaser.mp4) ("To. X" cover by sua, source 1:25.0–2:03.5).

### Cut the Signal

A percussive performance Short. Introduce the edit with an angled block of type, leave room for the vocal phrase, then cut between face, hand and microphone crops on successive attacks. Alternate full frames with diagonal splits and let the final wide crop hold. The To. X edit uses red and mint accents, Alegreya Sans Black, and the hook “Putus pola.” It pairs the close-up matches in Babyartmusicpickle’s *Pump It* with the contrasting red and blue visual accents from [Still Here](https://www.youtube.com/watch?v=5ROPhdB-A-U). [Sample](samples/amv-shorts/cut-the-signal.mp4)

### Unsent Letter

A performance Short designed like a letter laid on a desk. Give the matte-paper composition depth with photographs that still move, alternate wide and portrait framings on vocal phrases, and resolve the opening action by sealing the envelope. The To. X edit uses Amatic SC Bold for the handwritten hook. It draws on the shift from wide stage to microphone close-ups in 白玖ウタノ’s cover of *かくれんぼ*, and the use of intimate detail shots in [Stay](https://www.youtube.com/watch?v=B_Pd4EvwpQY). [Sample](samples/amv-shorts/unsent-letter.mp4)

Both styles share the [AMV Shorts project](templates/amv-shorts/README.md). The reference videos inform the edit, and each exported shot comes from the To. X performance or original graphics.

## Editorial choices

- **Required hook.** For Shorts, show a visual or text hook within the first three seconds. Check that it works with the sound muted. For long-form videos, build the hook into the thumbnail with a clear focal point and optional text. Check it at feed size and make sure it represents what the video delivers.
- **Structure.** Organize the edit around setup, escalation, and payoff.
- **Food scenes.** Hold the first clear shot long enough to see the dish and its texture. Give the preparation, lift or pour, first bite, and reaction their own time on screen. Keep the best eating sound or exchange intact. When the cut needs to be shorter, trim travel and setup first.
- **Dialogue and captions.** Use short, word-timed phrases. Emphasize key words, verify names and language, and keep captions clear of faces and platform controls.
- **Punch-ins and overlays.** Use zooms, freeze frames, masks, split screens, and screen inserts when they clarify a point or land a joke. Keep the main subject readable in a vertical crop.
- **Comedy.** Keep the pause that sets up the joke. Place the reaction insert or sound accent at the payoff. Useful cues include `double take`, `awkward stare`, `cartoon bonk`, `record scratch`, `crickets`, and `sad trombone`.
- **Music videos.** Start from detected beat and onset markers. Review them against the music, then choose cuts and motion accents that fit the phrasing.
- **Color and mix.** Match exposure and color between shots. Keep dialogue intelligible, duck music under speech, and balance sound effects against the voice.
- **Delivery.** Start with 9:16 at 1080 × 1920 for Shorts. Review framing, captions, and audio in the exported MP4 at phone size.

## Reusable assets

Aim for a starter library of 10 reaction clips and 20 sound effects. Tag entries by editorial purpose, such as `surprise`, `awkward pause`, `reveal`, or `impact`. Record each asset's source URL, creator, license, and attribution requirements. Save selected files locally for repeatable renders.

- **Reaction clips and B-roll.** [Mixkit funny stock video](https://mixkit.co/free-stock-video/funny/) · [Pexels video license](https://www.pexels.com/license/)
- **Comedy sounds.** [Mixkit cartoon sound effects](https://mixkit.co/free-sound-effects/cartoon/) · [Freesound license guide](https://freesound.org/help/faq/#licenses) · [Openverse](https://openverse.org/)
- **Music beds.** [Mixkit stock music](https://mixkit.co/free-stock-music/) · [YouTube Audio Library](https://support.google.com/youtube/answer/3376882)
