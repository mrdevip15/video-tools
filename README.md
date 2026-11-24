# Video Tools Pipeline

A programmatic video generation pipeline supporting **Three.js (3D)**, **Canvas 2D**, **SVG**, **Anime.js**, and headless **Blender Runner**.

## Tech Stack Overview

| Category | Tool | Global Availability | Status |
| :--- | :--- | :--- | :--- |
| **3D Rendering** | **Three.js** | `npm i -g three`, local `node_modules` | Ready |
| **2D Graphics** | **Canvas 2D** (`@napi-rs/canvas`) | `npm i -g @napi-rs/canvas`, local | Ready |
| **Vector Motion** | **SVG** (`@resvg/resvg-js`) | `npm i -g @resvg/resvg-js`, local | Ready |
| **Animation Engine** | **Anime.js** (`animejs`) | `npm i -g animejs`, local | Ready |
| **Video authoring** | **Remotion**, **HyperFrames** | Project-local via `npx` | Installed with `npm install` |
| **Cloud video editing and generation** | **InVideo CLI** | `video-tools invideo` | Account sign-in required for service commands |
| **Beat analysis** | **librosa**, FFmpeg | `video-tools audio` | Python environment setup below |
| **3D Automation** | **Blender Runner** | `blender-runner` (CLI & Module) | Ready |
| **Runtime & Host** | **Python** (3.11.9), **Node.js** (v22), **FFmpeg** (v8.0), **Chrome**, **Blender** (v5.3.0) | Global system PATH & shims | Ready |

---

## Global CLI Commands

Run from any directory or terminal:

```bash
# Check status of all tools and engines
video-tools info

# Render the BRITS Indonesia UTBK 2D Story Animation (with ElevenLabs narration)
npm run video:brits

# Blender headless runner commands
blender-runner check
blender-runner run <script.py> [--blend <file.blend>] [-- <script-args...>]
blender-runner render <file.blend> --start 1 --end 60 --out //out/frame_####

# Run verified rendering examples
video-tools run-example cube     # Renders 3D wireframe cube to out/three_cube.mp4
video-tools run-example star     # Renders 2D star animation to out/canvas_star.mp4
video-tools run-example bezier   # Renders SVG bezier motion to out/svg_bezier.mp4
video-tools run-example anime    # Renders Anime.js timeline motion to out/anime_motion.mp4
```

## Audio analysis for music videos

From `D:\WORK\video-tools`, install the Node dependencies and set up the Python environment once:

```powershell
npm install
py -3.11 -m venv .venv-audio
& ./.venv-audio/Scripts/python.exe -m pip install -r requirements-audio.txt
```

With FFmpeg on `PATH`, run the CLI from any folder. It reads the first audio stream from a local file, including MP3, WAV, FLAC, M4A, and MP4.

```powershell
video-tools audio "D:\Music\my song.mp3" --fps 30 --cut-every 4 -o beats.json
video-tools audio "D:\Music\my song.mp3" --bpm 120 --fps 30
```

Use `cuts[].frame` to place Remotion sequences and `cuts[].timeSeconds` to place HyperFrames clips. Use `beats` for rhythmic accents and `onsets` for individual attacks. Each marker includes a relative `strength` from 0 to 1. `--cut-every 4` starts from the first detected beat. The tool does not estimate downbeats or musical bars. If the detected attacks do not support a beat grid, `bpm` is `null` and the tool suggests cuts at spaced onsets. With no onsets, it returns an empty `cuts` array. Output goes to stdout when `-o` is omitted.

From the tools directory, check the local render CLIs with `npx --no-install remotion versions` and `npx --no-install hyperframes doctor`.

## InVideo CLI

InVideo provides a browser-editable timeline for trimming and arranging clips, color grading, mixing audio, and exporting video. It can also generate assets through your InVideo account. The `video-tools` command forwards arguments to the installed CLI.

```powershell
video-tools invideo version
video-tools invideo --help
video-tools invideo auth login
```

Sign-in opens your browser. Asset uploads send files to InVideo, and model generation may consume account credits. [InVideo CLI documentation](https://github.com/invideoio/cli)

---

## Directory Structure

```
D:\WORK\video-tools\
├── bin\
│   ├── video-tools.js      # Global CLI entrypoint
│   └── blender-runner.js   # Global Blender headless runner CLI
├── src\
│   ├── index.js            # Unified export
│   ├── blender-runner.js   # Blender process spawner and runner
│   ├── canvas-runner.js    # Canvas 2D frame renderer to FFmpeg MP4
│   ├── svg-runner.js       # Resvg vector frame renderer to FFmpeg MP4
│   ├── three-runner.js     # Headless Chromium WebGL renderer for Three.js
│   └── anime-runner.js     # Anime.js timeline evaluator
├── examples\
│   ├── three-cube.js       # 3D wireframe tesseract cube (matching slide)
│   ├── canvas-star.js      # 2D star animation (matching slide)
│   ├── svg-bezier.js       # SVG bezier curve with control lines (matching slide)
│   ├── anime-box.js        # Anime.js staggered motion graphics
│   └── blender-sample.py   # Headless Blender Python script
├── out\                    # Generated MP4 video files
├── package.json
└── README.md
```

---

## Quick Example Usage in Code

### Canvas 2D to MP4:
```javascript
const { renderCanvasToVideo } = require('video-tools');

await renderCanvasToVideo({
  width: 1280,
  height: 720,
  fps: 30,
  duration: 3,
  outputPath: 'out/my_video.mp4',
  renderFrame: (ctx, { progress, width, height }) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    // Draw your 2D graphics...
  }
});
```

### Headless Blender Python Script:
```javascript
const { runBlenderScript } = require('video-tools');

await runBlenderScript({
  scriptPath: 'examples/blender-sample.py'
});
```
