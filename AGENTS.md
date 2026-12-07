# Video Tools Project Instructions

For a request to make a video with `video-tools`, use the Phase 1 workflow in [ROADMAP.md](ROADMAP.md) and the references in [video-style.md](video-style.md).

Before opening the format menu for a new video project, run `& ./scripts/onboard.ps1` from this repo in PowerShell. It verifies the Windows toolchain and installs missing tools. Use `-CheckOnly` for availability checks without installation. If setup reports a failure, continue briefing and identify any tool that blocks the chosen workflow before editing.

## Video links

When the user shares a link to a specific video for a video task, download it with [yt-dlp](https://github.com/yt-dlp/yt-dlp) as part of ingest, even if they only paste the link. Start ingest during briefing so the actual clip can inform the plan. Download a whole playlist or channel only if the user asks for it.

Use the intent from the brief. For a style reference or a video to analyze, inspect the downloaded clip for relevant shots, timing, audio, or captions and use those observations in the brief. For raw footage or clips the user asks to include, inspect the file and carry its local path and candidate source ranges into the edit plan. If the user supplies a video link without specifying its role, treat it as a reference until they indicate it belongs in the edit.

Set `$url` to the supplied video URL and `$mediaDir` to an absolute path in the project's media folder. If a project folder has not been created, use a project subfolder under the repo's ignored `out/media/` directory. Keep references and raw footage in separate subfolders when both are present.

```powershell
py -3.11 -m yt_dlp --no-js-runtimes --js-runtimes node --no-playlist --windows-filenames --paths $mediaDir --print 'after_move:filepath' -- $url
```

Use the final path printed by `yt-dlp` and verify the downloaded file with `ffprobe` before using it. If the source cannot be downloaded, report the reason and ask for another link or a local copy.

## Video workflow

1. **Show what we can make.** Run `video-tools formats` or `node bin/video-tools.js formats` and present the formats relevant to the request. If the request is broad, show the full menu. If the user already picked a style, confirm how it applies to this project and mention nearby options briefly.
2. **Develop a shared brief.** Inspect available footage and references as needed. Discuss unresolved creative decisions one at a time, with a recommendation where useful. Agree on the audience, intended effect, platform, duration, tone, source footage, and deliverable where relevant. Use information the user already provided and keep the discussion proportional to the project.
3. **Present the plan before editing.** Show the concept, required hook, a timestamped storyboard or shot list, and the draft dialogue, voice-over, or on-screen copy as appropriate. For a Short, storyboard the visual or text hook in the first three seconds. For a long-form video, show the thumbnail concept with its main visual and any proposed copy. Include the proposed assets and ending where relevant. Revise the plan with the user until they confirm the brief and approve it. Keep this stage to analysis and planning while approval is pending.
4. **Build and review the approved edit.** Assemble the edit, share the preview, incorporate feedback, and deliver the requested output. Verify that the Short has its visual or text hook in the first three seconds of the export, or that the long-form thumbnail reads clearly and accurately sets up the video. Use the local editing and rendering workflow. Phase 2 web app work starts after the Phase 1 workflow is proven.

When a scene needs custom graphics, use the `$figcraft` skill for the scoped asset design. Keep the editable `.figcraft` source in the FigCraft works folder and place the exported scene assets in the video project. Follow the [FigCraft scene asset workflow](README.md#figcraft-scene-assets) and verify the result in the video preview.

Use the project-local [`design-poster` skill](.agents/skills/design-poster/SKILL.md) when a video needs a thumbnail, cover, promo graphic, or full-frame title card with a designed layout. Use the video's existing brief and choose dimensions for the intended placement. If the graphic will appear in the edit, bring it into the composition as a scene asset and review its legibility at playback size.

Use the project-local [`bang-motion` skill](.agents/skills/bang-motion/SKILL.md) for browser-based motion graphics — openers, product promos, SaaS UI tours, bumpers, kinetic typography, and explainers (continuous action, cartoon collage, visual journalism, white catalog, vintage sketch, or cartoon stage) delivered as a single `index.html`. Verify key frames with `.agents/skills/bang-motion/scripts/snap.mjs` and export to MP4 with `.agents/skills/bang-motion/scripts/export-frames.mjs` plus FFmpeg when the deliverable needs a video file or clip for a larger edit.
