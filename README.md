<div align="center">

# 🎬 Video Tools

**Code-first, agentic video production pipeline for Shorts, Anime VFX Vlogs, Kinetic MVs, and Science Explainers — rendered 100% locally.**

[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Remotion](https://img.shields.io/badge/Remotion-4.x-0B84F3?logo=react&logoColor=white)](https://www.remotion.dev/)
[![ElevenLabs](https://img.shields.io/badge/ElevenLabs-v4%20%7C%20SFX%20v3%20%7C%20Music%20v2.5-000000)](https://elevenlabs.io/)
[![FFmpeg](https://img.shields.io/badge/FFmpeg-8.0-007808?logo=ffmpeg&logoColor=white)](https://ffmpeg.org/)
[![Blender](https://img.shields.io/badge/Blender-Headless-E87D0D?logo=blender&logoColor=white)](https://www.blender.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](package.json)

<br />

<img src="samples/anime-vfx-vlog/day-2-anime-vfx-vlog-thumbnail.png" alt="Anime VFX Vlog Sample Thumbnail" width="760" />

<br />

[What You Can Make](#-what-you-can-make) •
[Quick Start](#-quick-start-windows) •
[ElevenLabs Audio](#-elevenlabs-voice-sfx--music) •
[CLI & Engines](#-cli-commands) •
[Creative Skills](#-creative-skills--scene-assets) •
[Architecture](#-project-structure)

</div>

---

## ✨ Why Video Tools?

Most AI video tools lock you into opaque cloud timelines or generic templates that look like slideshows. **Video Tools** turns your local machine into a programmable studio where every cut, caption, matte, beat marker, sound effect, and shader is version-controlled code:

- **15+ Production Formats** — from beat-synced Kinetic Lyric MVs and Anime VFX Vlogs to presenter-led Science Shorts and 2D Motion Doodles.
- **Brief → Storyboard → Render Workflow** — inspect footage, lock the hook in the first 3 seconds, review key frames, then render deterministic H.264 MP4s locally.
- **Studio Audio Built In** — ElevenLabs **TTS (`eleven_v4`)**, **Sound Effects (`eleven_text_to_sound_v3`)**, **Music (`music_v2_5`)**, `faster-whisper` word-level caption sync, and `librosa` beat detection.
- **Multi-Engine Graphics** — combine **Remotion**, **HyperFrames**, **Three.js**, **Canvas 2D**, **SVG**, **Anime.js**, **Headless Blender**, **Bang Motion**, **FigCraft**, **EffectCraft**, and **FilmCraft** in one repo.

---

## 🎞️ What You Can Make

Run `video-tools formats` (or `node bin/video-tools.js formats`) to browse the full menu. See the [Video Style Guide](video-style.md) for detailed editorial craft and [ROADMAP.md](ROADMAP.md) for the Phase 1 → Phase 2 plan.

| Format | Visual Style & Techniques | Template | Sample Export |
| :--- | :--- | :--- | :--- |
| **Anime VFX Vlog** | Travel vlog cut like an anime episode: power-ups, barriers, manga impact frames, original score | [`templates/anime-vfx-vlog`](templates/anime-vfx-vlog/README.md) | [720p/1080p MP4](samples/anime-vfx-vlog/day-2-anime-vfx-vlog-compressed.mp4) |
| **Vlog Coret-Coret** | Travel vlog with handwritten doodles, paper labels, live dialogue & timed comedy SFX | [`templates/vlog-coret-coret`](templates/vlog-coret-coret/README.md) | [720p MP4](samples/vlog-coret-coret/day-2-jepang-vlog-coret-coret-compressed.mp4) |
| **Kinetic Lyric MV** | 9:16 roto-depth behind-subject typography, beat camera rig, deep glow & hard cutaways | [`templates/kinetic-lyric-mv`](templates/kinetic-lyric-mv/README.md) | [Short MP4](samples/kinetic-lyric-mv/to-x-mv-short.mp4) |
| **Floating Chat MV** | Cover teaser with relatable hook, 3D floating glass phone & chat bubbles around the singer | [`templates/floating-chat-mv`](templates/floating-chat-mv/README.md) | [Teaser MP4](samples/floating-chat-mv/to-x-teaser.mp4) |
| **Cut the Signal / Unsent Letter** | Percussive diagonal split-frame AMV & moving matte-paper desk collage | [`templates/amv-shorts`](templates/amv-shorts/README.md) | [Cut](samples/amv-shorts/cut-the-signal.mp4) · [Letter](samples/amv-shorts/unsent-letter.mp4) |
| **Sing-Off Battle** | Split-screen vocal battle Short with dynamic reframing, kinetic callouts & beat transitions | [`templates/sing-off-battle`](templates/sing-off-battle/README.md) | — |
| **Science Short & 2D Motion Doodle** | High-contrast synced word captions, animated UI mockups, numerical reveals & voice-over | [Style Guide](video-style.md#presenter-led-science-short) | — |
| **Animated Documentary & Tutorials** | Multi-layer 2D scenes, timelines, diagrams, screen recordings & structured narration | [Style Guide](video-style.md#animated-documentary-explainer) | — |

---

## ⚡ Quick Start (Windows)

### 1. One-command toolchain onboarding

Verifies and installs Node.js 22+, Python 3.11, FFmpeg/FFprobe, Blender, Remotion, HyperFrames, Playwright Chromium, `yt-dlp`, `faster-whisper`, `rembg`, audio analysis packages, and ArtCraft tools (FigCraft, EffectCraft, FilmCraft):

```powershell
# Full install + verification
& ./scripts/onboard.ps1

# Check availability only (no installs)
& ./scripts/onboard.ps1 -CheckOnly
```

### 2. Explore formats & render your first sample

```powershell
# List all supported video formats
node bin/video-tools.js formats

# Check engine status
video-tools info

# Run built-in programmatic render examples
video-tools run-example cube     # Three.js 3D wireframe cube -> out/three_cube.mp4
video-tools run-example star     # Canvas 2D motion -> out/canvas_star.mp4
video-tools run-example bezier   # SVG bezier animation -> out/svg_bezier.mp4
video-tools run-example anime    # Anime.js timeline -> out/anime_motion.mp4
```

---

## 🎙️ ElevenLabs Voice, SFX & Music

Generate studio-grade narration, bespoke sound effects, and instrumental background music directly from Node.js via `@elevenlabs/elevenlabs-js`.

### Setup API key (stored safely in `.env.local`, gitignored)

```powershell
npx -y @elevenlabs/cli@latest onboard init
```

### Included Modules

| Module | Model | Purpose |
| :--- | :--- | :--- |
| [`src/elevenlabs-tts.mjs`](src/elevenlabs-tts.mjs) | `eleven_v4` | Natural multilingual VO with request stitching (`previousText`/`nextText`) & auto `.env.local` loader |
| [`src/elevenlabs-sfx.mjs`](src/elevenlabs-sfx.mjs) | `eleven_text_to_sound_v3` | Prompt-driven SFX (`durationSeconds`, `promptInfluence`, `loop`) |
| [`src/generate-video-audio.mjs`](src/generate-video-audio.mjs) | `eleven_v4` + `sfx_v3` + `music_v2_5` | End-to-end VO, 9 scene SFX cues, and instrumental BGM generator |

```powershell
# Generate cached VO, SFX, and instrumental BGM for the UTBK Science Short
npm run audio:utbk

# Render the BRITS Indonesia 2D Story Animation with ElevenLabs VO
npm run video:brits
```

---

## 🛠️ CLI Commands

### Beat & Onset Analysis (`librosa` + FFmpeg)

```powershell
video-tools audio "D:\Music\track.mp3" --fps 30 --cut-every 4 -o beats.json
video-tools audio "D:\Music\track.mp3" --bpm 120 --fps 30
```

Outputs `beats`, `onsets`, and `cuts[]` with frame and second timestamps ready for Remotion `<Sequence>` or HyperFrames clips.

### Local SDR Color Grading (FFmpeg + `.cube` LUTs)

```powershell
video-tools grade "D:\Footage\clip.mov" -o "D:\Footage\clip-graded.mp4" `
  --exposure=0.25 --contrast 1.08 --saturation 0.9 --warmth 0.08

video-tools grade "D:\Footage\clip.mov" -o "D:\Footage\clip-lut.mp4" `
  --lut "D:\LUTs\Look.cube"
```

### Headless Blender Automation

```powershell
blender-runner check
blender-runner run examples/blender-sample.py
blender-runner render scene.blend --start 1 --end 60 --out //out/frame_####
```

---

## 🎨 Creative Skills & Scene Assets

<details>
<summary><strong>Browser Motion Graphics (Bang Motion)</strong> — GSAP/Three.js promos, openers & 6 explainer styles</summary>

Use the bundled [`bang-motion` skill](.agents/skills/bang-motion/SKILL.md) (upstream: [bangtutorial/bang-motion](https://github.com/bangtutorial/bang-motion)) to build single-file `index.html` motion graphics, verify key frames, and export deterministic MP4s via Playwright Chromium + FFmpeg:

```powershell
# Capture key-second verification frames
$env:URL="file:///D:/WORK/video-tools/out/my-opener/index.html?clean=1"
node .agents/skills/bang-motion/scripts/snap.mjs out/my-opener/shots 1 4 8 12

# Export deterministic PNG sequence and encode MP4
node .agents/skills/bang-motion/scripts/export-frames.mjs
ffmpeg -framerate 60 -i frames/f%05d.png -c:v libx264 -pix_fmt yuv420p -crf 16 out/my-opener.mp4
```

</details>

<details>
<summary><strong>Poster & Thumbnail Design (Design Poster)</strong> — art-directed thumbnails, covers & title cards</summary>

Use the bundled [`design-poster` skill](.agents/skills/design-poster/SKILL.md) for thumbnails, social covers, promo graphics, and full-frame title cards with automated Python layout linting and Playwright/Pillow rendering.

</details>

<details>
<summary><strong>FigCraft Scene Assets</strong> — custom vector/raster overlays for Remotion & HyperFrames</summary>

Export transparent layers directly into a template's `public/assets/` folder and render them with `<Img src={staticFile('assets/title-card.png')} />`:

```powershell
$figcraftCli = 'C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe'
$design = Join-Path $env:USERPROFILE 'Documents\FigCraft\scene-assets.figcraft'
$assets = 'templates/floating-chat-mv/public/assets'
New-Item -ItemType Directory -Path $assets -Force | Out-Null
& $figcraftCli export $design --page 'Scene assets' --node 'Title card' `
  --out (Join-Path $assets 'title-card.png')
```

</details>

<details>
<summary><strong>Programmatic Code Examples</strong> — Canvas 2D & Headless Blender in JavaScript</summary>

```javascript
const { renderCanvasToVideo, runBlenderScript } = require('video-tools');

await renderCanvasToVideo({
  width: 1280,
  height: 720,
  fps: 30,
  duration: 3,
  outputPath: 'out/my_video.mp4',
  renderFrame: (ctx, { progress, width, height }) => {
    ctx.fillStyle = '#090D18';
    ctx.fillRect(0, 0, width, height);
    // Draw your 2D graphics...
  },
});

await runBlenderScript({
  scriptPath: 'examples/blender-sample.py',
});
```

</details>

---

## 🧩 Tech Stack

| Category | Stack |
| :--- | :--- |
| **Video Composition** | Remotion 4 (`@remotion/cli`), HyperFrames, FilmCraft |
| **Motion & 3D Graphics** | Three.js, Canvas 2D (`@napi-rs/canvas`), SVG (`@resvg/resvg-js`), Anime.js, Blender (headless), EffectCraft, FigCraft |
| **Voice, SFX & Music** | ElevenLabs (`eleven_v4`, `eleven_text_to_sound_v3`, `music_v2_5`) |
| **Audio & Vision AI** | `faster-whisper` (word timestamps), `librosa` (beat/onset analysis), `rembg` / MediaPipe (roto matte), OpenCV |
| **Media & Encoding** | FFmpeg 8.0 / FFprobe, `yt-dlp`, Playwright Chromium |

---

## 📁 Project Structure

```text
video-tools/
├── bin/
│   ├── video-tools.js             # Main CLI (formats, info, audio, grade, run-example)
│   └── blender-runner.js          # Headless Blender CLI
├── src/
│   ├── elevenlabs-tts.mjs         # ElevenLabs TTS (eleven_v4) + .env.local auto-loader
│   ├── elevenlabs-sfx.mjs         # ElevenLabs Sound Effects (eleven_text_to_sound_v3)
│   ├── generate-video-audio.mjs   # End-to-end VO, SFX & Music (music_v2_5) pipeline
│   ├── extract-matte.py           # Roto-brush alpha matte extractor for behind-subject type
│   ├── audio-analysis.py          # Beat & onset detector (librosa)
│   ├── video-grade.js             # Local FFmpeg SDR color grader + LUT support
│   ├── three-runner.js            # Headless WebGL Three.js renderer
│   ├── canvas-runner.js           # Canvas 2D -> FFmpeg MP4 renderer
│   ├── svg-runner.js              # Resvg vector -> FFmpeg MP4 renderer
│   ├── anime-runner.js            # Anime.js timeline evaluator
│   └── blender-runner.js          # Blender process spawner
├── templates/                     # Reusable Remotion & EffectCraft/FilmCraft templates
├── samples/                       # Compressed reference MP4s & thumbnails
├── scripts/onboard.ps1            # One-command Windows toolchain setup & verifier
├── examples/                      # Minimal Three.js, Canvas, SVG, Anime.js & Blender demos
├── video-style.md                 # Editorial craft & style guide
└── ROADMAP.md                     # Production workflow & Phase 2 web app roadmap
```

---

<div align="center">

If this pipeline saves you hours of timeline editing, consider giving it a ⭐ on GitHub!

</div>
