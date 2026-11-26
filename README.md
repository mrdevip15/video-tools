# Video Tools Pipeline

A programmatic video generation pipeline supporting **Three.js (3D)**, **Canvas 2D**, **SVG**, **Anime.js**, and headless **Blender Runner**.

See the [video style guide](video-style.md) for short-form editing references and the [roadmap](ROADMAP.md) for the raw-footage workflow and future web app.

Run `video-tools formats` to see what we can make. In Codex chat, use `$video-tools` with your video idea or footage. The agent develops the brief with you and presents a storyboard and draft dialogue or copy for approval before editing.

## Windows onboarding

Run this from the repo in PowerShell to check the toolchain, install missing tools, and verify them again.

```powershell
& ./scripts/onboard.ps1
```

Use `& ./scripts/onboard.ps1 -CheckOnly` for a report without installs. A nonzero exit code means the report lists tools that still need attention.

Onboarding uses WinGet for Node.js, Python 3.11, FFmpeg and FFprobe, and Blender. It sets up the project's npm dependencies, Python audio environment, media packages such as `yt-dlp`, and the browsers used by Playwright, Remotion, HyperFrames, and the poster renderer. It installs FigCraft, EffectCraft, and FilmCraft from the publisher's Windows releases after verifying the published SHA-256 checksum. Windows may require administrator approval for system installers. Transcription and background-removal models download on first use.

For a narrated 2D educational Short that combines photographs, hand-drawn figures, and animated annotations, ask for the [`2d-motion-doodle` style](video-style.md#2d-motion-doodle).

For a travel vlog with handwritten doodles, live dialogue, and timed comedy sounds, ask for the [Vlog Coret-Coret style](video-style.md#vlog-coret-coret). Use the [Remotion template](templates/vlog-coret-coret/README.md) and watch the [compressed Day 2 Japan sample](samples/vlog-coret-coret/day-2-jepang-vlog-coret-coret-compressed.mp4).

For a travel vlog cut like an anime episode, with power-ups, energy blasts, a time-stop barrier, manga impact frames and lettering, a boss fight and an original score, ask for the [`anime-vfx-vlog` style](video-style.md#anime-vfx-vlog). The [project](templates/anime-vfx-vlog/README.md) builds each effect in EffectCraft and assembles the edit in FilmCraft. Watch the [compressed Day 2 Japan sample](samples/anime-vfx-vlog/day-2-anime-vfx-vlog-compressed.mp4).

For a beat-synced kinetic lyric MV with behind-subject roto-depth typography, a unified camera rig, deep glow, and hard typographic cutaways, ask for the [`kinetic-lyric-mv` style](video-style.md#kinetic-lyric-mv). A reusable Remotion template is in [`templates/kinetic-lyric-mv`](templates/kinetic-lyric-mv/README.md) with a sample export at [`samples/kinetic-lyric-mv/to-x-mv-short.mp4`](samples/kinetic-lyric-mv/to-x-mv-short.mp4).

For a song-cover teaser where the ex's chat bubbles and a glass phone float around the singer's head, ask for the [`floating-chat-mv` style](video-style.md#floating-chat-mv). A reusable Remotion template is in [`templates/floating-chat-mv`](templates/floating-chat-mv/README.md).

[Cut the Signal](video-style.md#cut-the-signal) cuts on percussion with graphic split frames. [Unsent Letter](video-style.md#unsent-letter) uses a moving paper collage. The two AMV-inspired Shorts share a [Remotion template](templates/amv-shorts/README.md) with the cut list and local render commands.

## Studio

Run `npm install` and `npm run studio`, then open [Craft Studio](http://127.0.0.1:4174/). The first startup downloads three pinned editor distributions and verifies their SHA-256 hashes. Subsequent starts use the local copies. Setup uses curl and tar. Media preparation and composition encoding use FFmpeg.

One scene opens in three editable workspaces. FilmCraft owns the cut and sound tracks, EffectCraft owns the composition, and FigCraft owns the design layers. The local web entry points in `studio/craft/` extend the upstream WebAssembly apps. Each uses its original Rust editor and native document format. The package cache includes the upstream notices and third-party font licenses.

- Choose a scene in the header. **Multi-view** shows all three canvases. Selecting one editor gives its controls the full window.
- In FigCraft, select the layer or frame to send, then choose **Kirim artwork ke EffectCraft**. The exported artwork becomes a layer in the active composition. Its editable design stays in FigCraft.
- **Kirim komposisi ke FilmCraft** renders the active composition frame by frame into an MP4. It replaces selected video clips, or the single video clip on V1. With multiple unselected V1 clips, it inserts a new video track at the playhead. Audio stays on its own tracks.
- **Galeri aset** opens on SFX. **Global** is the app's curated public catalog. **Project** is a local library shared across scenes in a selected series. **Private** holds personal imports in this local Studio installation. Choose **+ Project** to create a series library. **Impor aset** adds a file to the selected category in Project or Private. Scene-specific titles, location labels and final mixes stay out of the reusable catalog.
- Click a sound to audition it, or choose VFX, Musik, VO or Ambience. VFX previews show overlays and PNGs on a transparency grid. Studio caches extracted animations and short sounds locally in `out/craft-components/` on first use.
- Use **Masuk** and **Keluar** to record library preferences. Choose an agent, add a note and click **Kirim referensi**. MCP clients can read examples and notes through `get_agent_references`. Supply the relevant ID from `list_library_projects` when reading Project assets or references.
- In **Mode otomatis**, pick a theme to build a new FilmCraft cue with separate effect and audio clips. Local matching uses Global and the selected Project. Enable **Sertakan aset Private** to include private assets. The optional **Codex CLI** planner gets public Global catalog metadata only and falls back to Global matching locally if the CLI fails. Set `STUDIO_CODEX_BIN` to select a CLI executable. MCP clients can supply component IDs through `create_theme_scene` with `planner: "agent"`. Building a draft requires the native FilmCraft CLI.
- **Analisis audio & beat** displays a waveform, tempo, onsets, loudness and cut markers for the selected sound. Send the markers to the native FilmCraft sequence. The [library rough-cut editor](http://127.0.0.1:4174/library) provides scene previews and independent MP4 exports.
- FilmCraft folds its native commands into **Menu** when its pane becomes narrow. **Menu ringkas** also enables the compact toolbar in a wide pane.
- When a media download stalls or the server returns a temporary error, Studio retries once. The scene picker remains available during loading. **Buka dengan media offline** preserves unavailable clips on the timeline. After the file is available again, click **Pulihkan media**. For a file moved to a different location, use **File → Link Media** in FilmCraft.
- **Simpan scene** and Ctrl+S save local working copies. The editor also saves on scene changes and after successful agent edits. The project directory defaults to `out/craft-studio/`. Use `VIDEO_STUDIO_DATA` and `VIDEO_STUDIO_PORT` to override it. Browser proxies for large MOV footage and WAV stems preserve the source files.

### Work with multiple AI agents

Connect an MCP client to `http://127.0.0.1:4174/mcp` with Streamable HTTP, or run `node <absolute path to video-tools>/studio/server.mjs --stdio` while the server is running. Open the combined editor in the browser you want the agents to control.

1. Use `craft_roster` for the callsigns and their suggested roles. Call `craft_sessions`. Give each agent the **same session ID** to work in one open scene. The **Agen** panel displays that ID.
2. Call `craft_command` with an agent name, editor, action and short label. Use `commands` with an optional command-name filter to discover native commands. Use `inspect` to read live state and its editor revision. Use `focus` with normalized pointer coordinates to show where an agent is looking.
3. Use `execute` and explicit clip or layer IDs for changes. Separate editors have independent command queues. The same editor applies commands in arrival order. For an edit based on a previous read, pass `expectedRevision`. A mismatch returns a conflict before running the edit. Inspect again and re-evaluate the change.
4. Open **Agen** to watch the command results, or enable **Ikuti workspace agen** to follow an agent across canvases. The cursors visualize focus. The native editor executes the commands directly.

For example, two clients can call `markers.add` on FilmCraft and `clip.audioGain` on that same timeline, each under its own agent name. Existing `get_project`, `add_clip` and `render_project` tools continue operating on the library rough cut. Use `craft_command` for the native scene shown in the main workspace.

Upstream editors are [FilmCraft](https://github.com/storytold/filmcraft), [EffectCraft](https://github.com/storytold/effectcraft), and [FigCraft](https://github.com/storytold/figcraft).

## FigCraft scene assets

Use `$figcraft` when a scene calls for a designed title card, lower third, illustrated prop, or collage layer. Size the frame for the intended composition and name each layer that needs its own motion. Save the editable `.figcraft` file in the FigCraft works folder and record its filename, page, and exported frame names in the cut list.

Export flat vector artwork as SVG. For artwork with raster effects, export PNG at the size it appears in the final frame. Use a transparent frame background for overlays. Export layers individually when they need separate timing or motion.

From the repo root, a Remotion template can export a frame into its existing `public` directory structure. Set the design path, page, frame, and template to match the project.

```powershell
$figcraftCli = 'C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe'
$design = Join-Path $env:USERPROFILE 'Documents\FigCraft\scene-assets.figcraft'
$assets = 'templates/floating-chat-mv/public/assets'
New-Item -ItemType Directory -Path $assets -Force | Out-Null
& $figcraftCli export $design --page 'Scene assets' --node 'Title card' `
  --out (Join-Path $assets 'title-card.png')
```

In Remotion, use `<Img src={staticFile('assets/title-card.png')} />` with `Img` and `staticFile` imported from `remotion`. Point `--public-dir` at the template's `public` folder. In HyperFrames, put the export under the composition's `assets/` directory and reference it with a relative path such as `./assets/title-card.png`. Set the position, timing, and motion in the composition. Check the render over the actual footage for transparency, safe margins, and legibility.

## Poster design for video

Use the bundled [`design-poster` skill](.agents/skills/design-poster/SKILL.md) for thumbnails, covers, promo graphics, and title cards that fill the frame. Set the canvas dimensions from the destination, then check the design at full size and at thumbnail size. Use FigCraft for editable layout when requested, or the skill's HTML/SVG workflow. For graphics inside the edit, import the export using the [scene asset workflow](#figcraft-scene-assets) and set its timing in the composition.

The skill includes a layout lint for exported layer trees. The lint runs with Python 3. The HTML renderer uses Python Playwright, Chromium or Chrome, and Pillow.

## Tech Stack Overview

| Category | Tool | Global Availability | Status |
| :--- | :--- | :--- | :--- |
| **3D Rendering** | **Three.js** | `npm i -g three`, local `node_modules` | Ready |
| **2D Graphics** | **Canvas 2D** (`@napi-rs/canvas`) | `npm i -g @napi-rs/canvas`, local | Ready |
| **Vector Motion** | **SVG** (`@resvg/resvg-js`) | `npm i -g @resvg/resvg-js`, local | Ready |
| **Animation Engine** | **Anime.js** (`animejs`) | `npm i -g animejs`, local | Ready |
| **Video authoring** | **Remotion**, **HyperFrames** | Project-local via `npx` | Installed with `npm install` |
| **Beat analysis** | **librosa**, FFmpeg | `video-tools audio` | Python environment setup below |
| **3D Automation** | **Blender Runner** | `blender-runner` (CLI & Module) | Ready |
| **Runtime & Host** | **Python** (3.11.9), **Node.js** (v22), **FFmpeg** (v8.0), **Chrome**, **Blender** (v5.3.0) | Global system PATH & shims | Ready |

---

## Global CLI Commands

Run from any directory or terminal:

```bash
# Check status of graphics engines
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

The [onboarding script](#windows-onboarding) prepares the audio environment. To set it up manually from `D:\WORK\video-tools`, run:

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

## Color grading

For editable per-clip grades in Remotion, apply `colorCorrection()`, `curves()`, or `lut()` to the `effects` prop of `<Video>` from `@remotion/media`. The grade stays in the composition and can be adjusted before export. [Remotion color correction](https://www.remotion.dev/docs/color-correction)

To grade a standalone SDR clip locally with FFmpeg, run the command from any folder:

```powershell
video-tools grade "D:\Footage\clip.mov" -o "D:\Footage\clip-graded.mp4" --exposure=0.25 --contrast 1.08 --saturation 0.9 --warmth 0.08
video-tools grade "D:\Footage\clip.mov" -o "D:\Footage\clip-lut.mp4" --lut "D:\LUTs\Look.cube"
```

The command accepts exposure in stops, contrast, saturation, gamma, warmth, tint, and a 3D `.cube` LUT. The LUT runs after the adjustments and should match the source color space. The command writes a separate H.264 MP4 with AAC audio and refuses an existing output path. HDR footage requires a separate color-managed workflow. Run `video-tools grade --help` for argument ranges.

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
