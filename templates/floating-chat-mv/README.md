# floating-chat-mv template

A Remotion template for the [`floating-chat-mv` style](../../video-style.md#floating-chat-mv). It produces a 9:16 cover teaser of about 38 s from one static performance take, with a relatable hook, the ex's chat bubbles and a glass phone floating around the singer's head (in front of and behind her, using a roto matte), a typed goodbye, a black cutaway, a 2×2 collage, a CTA, and a black end card.

The sample export is [`samples/floating-chat-mv/to-x-teaser.mp4`](../../samples/floating-chat-mv/to-x-teaser.mp4) ("To. X" cover by sua). It is a smaller CRF 23 review copy.

## What to edit

| File | Holds |
| --- | --- |
| `src/data/timeline.ts` | Source offset, every cue time, captions (`S()` small line, `M()` slammed word), floating chat text and positions (`z < 0` = behind the singer), phone status, typed message, behind-subject words, cutaway words, credits |
| `src/data/beats.ts` | Generated beat grid from `prep/gen-beats.mjs`; do not hand-edit |
| `src/lib/motion.ts` | Camera rig, per-shot punch-ins, whip/RGB/invert hits |
| `src/components/World.tsx` | Footage → behind layer → matte → front layer under one camera transform |

All on-screen copy must be original. Never put song lyrics or lyric translations on screen.

## Prep media

Run the prep from the repo root. In these commands, `T` = `templates/floating-chat-mv`, `OFF` = source start in seconds, and `DUR` = teaser length (`38.5`).

```bash
mkdir -p T/public T/analysis T/prep

# 1. Beats from the master audio, shifted to the teaser timeline
node bin/video-tools.js audio "<master audio>" -o T/analysis/beats-master.json
node T/prep/gen-beats.mjs T/analysis/beats-master.json T/src/data/beats.ts OFF DUR

# 2. Trim video + separate audio stream together
ffmpeg -i "<video>" -i "<audio>" -filter_complex "[0:v]setpts=PTS-STARTPTS,trim=start=OFF:end=OFF+DUR,setpts=PTS-STARTPTS[v];[1:a]asetpts=PTS-STARTPTS,atrim=start=OFF:end=OFF+DUR,asetpts=PTS-STARTPTS[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 12 -pix_fmt yuv420p -c:a aac -b:a 256k T/prep/wide-trim.mp4

# 3. Grade (values that worked for dim, warm bedroom footage)
node bin/video-tools.js grade T/prep/wide-trim.mp4 -o T/prep/wide-graded.mp4 --exposure 0.45 --contrast 1.1 --saturation 1.08 --gamma 1.05 --tint 0.02

# 4. 9:16 face crop (above any burned-in subtitles), collage source, audio
ffmpeg -i T/prep/wide-graded.mp4 -vf "crop=540:960:745:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.55:5:5:0" -c:v libx264 -crf 14 -pix_fmt yuv420p -c:a copy T/public/clip-main.mp4
ffmpeg -i T/prep/wide-graded.mp4 -an -vf "crop=1920:960:0:0" -c:v libx264 -crf 15 -pix_fmt yuv420p T/public/clip-wide.mp4
ffmpeg -i T/prep/wide-graded.mp4 -vn -c:a pcm_s16le T/public/song.wav

# 5. Roto matte: segment at half res (the script keeps all frames in RAM), merge alpha onto full res
ffmpeg -i T/public/clip-main.mp4 -an -vf scale=540:960:flags=area -c:v libx264 -crf 14 T/prep/matte-src.mp4
python src/extract-matte.py -i T/prep/matte-src.mp4 -o T/prep/matte-half.webm
ffmpeg -c:v libvpx-vp9 -i T/prep/matte-half.webm -i T/public/clip-main.mp4 -filter_complex "[0:v]alphaextract,scale=1080:1920:flags=bicubic[a];[1:v][a]alphamerge,format=yuva420p[v]" -map "[v]" -c:v libvpx-vp9 -pix_fmt yuva420p -auto-alt-ref 0 -b:v 8M -deadline good -cpu-used 4 -row-mt 1 -an T/public/clip-fg.webm
```

Adjust the crop `x` (`745`) so the face sits in the 9:16 frame. Re-check `PHONE`, `FLOAT_CHAT` and `BEHIND_TYPE` positions against the new framing; the top of the head should sit just under the behind-subject word.

## Preview, check, render

```bash
npx remotion studio T/src/index.ts --public-dir T/public
node T/prep/stills.mjs out/verify 0 165 420 520 650 692 735 1010 1100
npx remotion render T/src/index.ts FloatingChatMV out/floating-chat-mv.mp4 --public-dir T/public --codec=h264 --crf=17 --pixel-format=yuv420p --audio-bitrate=256k
```

`stills.mjs` reads `T/public` by default; set `PUBLIC_DIR` to use media prepared elsewhere. Fonts load from Google Fonts at render time, so rendering needs network access.

Before delivery, check that the hook reads in the first 3 s on mute, that no bubble is cut off by the frame edge, that the captions clear the face and the Reels UI (`y 175–1600`), and that the export has 1155 frames with audio.
