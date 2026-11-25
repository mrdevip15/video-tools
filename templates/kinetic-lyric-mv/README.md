# kinetic-lyric-mv template

A Remotion template for the [`kinetic-lyric-mv` style](../../video-style.md#kinetic-lyric-mv). It turns a static vocal or performance take into an After Effects-style 9:16 kinetic typography MV (~48 s): behind-subject architectural display text occluded by a roto matte, a unified beat-driven virtual camera rig, deep-glow word-synced lyrics with attached translations, bokeh/light-leak atmosphere, and full-screen climax cutaways.

The sample export is [`samples/kinetic-lyric-mv/to-x-mv-short.mp4`](../../samples/kinetic-lyric-mv/to-x-mv-short.mp4) ("To. X" cover by 수아 sua). It is a smaller CRF 23 review copy.

## What to edit

| File | Holds |
| --- | --- |
| `src/data/lyrics.ts` | Word-level timestamps, Romanization + translation, `bgWord` behind-subject display type, `fgLayout` anchors, and `POST_CHORUS_HITS` |
| `src/data/beats.ts` | Generated beat markers, `BPM`, `CLIP_START`, and `DURATION_FRAMES` from `prep/gen-beats.mjs`; do not hand-edit |
| `src/components/CameraRig.ts` | Handheld float, opening zoom-slam, 4-beat bar framing/Dutch tilt, beat-punch recoil, whip/rack blur, and RGB split spikes |
| `src/components/BehindSubjectType.tsx` | Depth-layered giant text rendered between the background clip and foreground matte |
| `src/components/KineticLyrics.tsx` | Deep-glow word animators, attached translations, and full-screen climax/post-chorus cutaways |

## Prep media

Run the prep from the repo root. In these commands, `T` = `templates/kinetic-lyric-mv`, `OFF` = source start in seconds (`11.12`), and `DUR` = highlight duration (`48.433`).

```bash
mkdir -p T/public T/analysis

# 1. Beats from the source audio, shifted to the highlight timeline
node bin/video-tools.js audio "<source video>" -o T/analysis/beats-master.json
node T/prep/gen-beats.mjs T/analysis/beats-master.json T/src/data/beats.ts OFF DUR

# 2. Trim, crop out burned-in bottom subtitles (1280x950 from 1920x1080), and grade
ffmpeg -y -ss OFF -t DUR -i "<source video>" -vf "crop=1280:950:400:0,eq=contrast=1.10:brightness=-0.02:saturation=0.92:gamma=0.95,colorbalance=rs=-0.03:gs=0.00:bs=0.05:rh=0.03:gh=0.01:bh=-0.02,fps=30" -af "afade=t=in:st=0:d=0.15,afade=t=out:st=47.5:d=0.93" -c:v libx264 -preset fast -crf 17 -g 15 -keyint_min 15 -pix_fmt yuv420p -c:a aac -b:a 192k T/public/clip-graded.mp4

# 3. Extract foreground VP9 alpha matte (yuva420p) for behind-subject text
python src/extract-matte.py -i T/public/clip-graded.mp4 -o T/public/clip-fg.webm
```

## Preview, check, render

```bash
npx remotion studio T/src/index.ts --public-dir T/public
node T/prep/stills.mjs out/verify-kinetic 24 82 462 695 955 1138 1175 1270
npx remotion render T/src/index.ts ToXMV out/kinetic-lyric-mv.mp4 --public-dir T/public --codec=h264 --crf=17 --pixel-format=yuv420p
```

`stills.mjs` reads `T/public` by default; set `PUBLIC_DIR` to use media prepared elsewhere. Fonts (`Black Han Sans`, `Montserrat`, `Noto Sans KR`, `Song Myung`) load from Google Fonts at render time, so rendering needs network access.

Before delivery, verify that zero HUD chrome appears, behind-subject text peeks cleanly around the subject's hair/shoulders without matte artifacts, and all foreground lyrics sit inside mobile safe zones (`y 190–1540`).
