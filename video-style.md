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

### kinetic-lyric-mv

An After Effects / viral MV-grade **9:16** (`1080 × 1920`, `30 fps`) kinetic typography music video built from live vocal or performance footage, depth-layered behind-subject display type, a unified beat-reactive virtual camera rig, and hard full-screen typographic cutaways.

- **Audio sync & prep.** Select a ~45–60s highlight arc (e.g., Verse/Pre-Chorus → full Chorus → Post-Chorus) aligned to `video-tools audio` beat markers and word-level vocal timestamps (`faster_whisper` with `vad_filter=False` so singing is not stripped). Crop out any hard-burned source subtitles during FFmpeg prep and grade toward clean cool shadows with warm skin tones.
- **Zero HUD or fake UI chrome.** Never overlay progress bars, REC dots, BPM/timecode counters, outer frame borders, section-number badges (`CHORUS · 01`), or fake glassmorphic message/letter cards over the performance.
- **Roto-brush depth layering (text behind subject).** Isolate the performer into a VP9 alpha matte video (`yuva420p`, `-auto-alt-ref 0`) using `src/extract-matte.py` (MediaPipe `SelfieSegmentation(model_selection=1)`, largest-connected-component cleanup, `0.65/0.35` temporal EMA smoothing, and soft edge feathering). Composite `<OffthreadVideo transparent muted />` in Remotion over massive `200–340px` wide-tracked display type (`Black Han Sans`, `Montserrat 900`) positioned so both edges peek cleanly behind the subject's hair and shoulders.
- **Unified virtual camera rig.** Drive the background footage, behind-subject typography, and foreground cutout from a single camera transform: subtle handheld float, opening zoom-slam, alternating 4-beat bar framing/Dutch tilt, beat-punch scale and damped shake recoil, whip/rack-focus blur, and restrained RGB chromatic split strictly on heavy drops.
- **Foreground kinetic choreography.** Use clean modern MV typography (`Montserrat`, `Noto Sans KR`, `Black Han Sans`, `Song Myung`) in luminous white `#FFFFFF` with multi-layer deep glow (`0 0 18px` white + `0 0 44px` cool ice halo), tracking-snap + blur-in entries, word-level elastic overshoot, and blur-dissolve exits. Rotate asymmetric placements inside phone safe zones (`y: 190..1540`) and keep Romanization + translations attached directly beneath each active kinetic block instead of a static bottom karaoke bar.
- **Hard full-screen cutaways & atmosphere.** Cut away completely from footage on climax punchlines (3-frame off-white invert flash → pitch-black 3D perspective slams, literal blackout for lights-out moments, and rhythmic post-chorus flash cuts). Glue footage and typography together with drifting bokeh dust orbs, beat-synced anamorphic light leaks (`screen`), and fine film grain (`opacity ~0.045`).

Reference implementation: `D:/WORK/testvideo/mv-project` (`To. X` cover by 수아 sua) and reusable matte script `src/extract-matte.py`.

## Editorial choices

- **Required hook.** For Shorts, show a visual or text hook within the first three seconds. Check that it works with the sound muted. For long-form videos, build the hook into the thumbnail with a clear focal point and optional text. Check it at feed size and make sure it represents what the video delivers.
- **Structure.** Organize the edit around setup, escalation, and payoff.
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
