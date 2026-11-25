# Video Tools Project Instructions

For a request to make a video with `video-tools`, use the Phase 1 workflow in [ROADMAP.md](ROADMAP.md) and the references in [video-style.md](video-style.md).

When the user provides a YouTube link for download, prefer `yt-dlp` (`py -3.11 -m yt_dlp` on this Windows setup). Download the single linked video with `--no-playlist` unless the user requests the playlist.

1. **Show what we can make.** Run `video-tools formats` or `node bin/video-tools.js formats` and present the formats relevant to the request. If the request is broad, show the full menu. If the user already picked a style, confirm how it applies to this project and mention nearby options briefly.
2. **Develop a shared brief.** Inspect available footage and references as needed. Discuss unresolved creative decisions one at a time, with a recommendation where useful. Agree on the audience, intended effect, platform, duration, tone, source footage, and deliverable where relevant. Use information the user already provided and keep the discussion proportional to the project.
3. **Present the plan before editing.** Show the concept, required hook, a timestamped storyboard or shot list, and the draft dialogue, voice-over, or on-screen copy as appropriate. For a Short, storyboard the visual or text hook in the first three seconds. For a long-form video, show the thumbnail concept with its main visual and any proposed copy. Include the proposed assets and ending where relevant. Revise the plan with the user until they confirm the brief and approve it. Keep this stage to analysis and planning while approval is pending.
4. **Build and review the approved edit.** Assemble the edit, share the preview, incorporate feedback, and deliver the requested output. Verify that the Short has its visual or text hook in the first three seconds of the export, or that the long-form thumbnail reads clearly and accurately sets up the video. Use the local editing and rendering workflow. Phase 2 web app work starts after the Phase 1 workflow is proven.

When a scene needs custom graphics, use the `$figcraft` skill for the scoped asset design. Keep the editable `.figcraft` source in the FigCraft works folder and place the exported scene assets in the video project. Follow the [FigCraft scene asset workflow](README.md#figcraft-scene-assets) and verify the result in the video preview.

Use the project-local [`design-poster` skill](.agents/skills/design-poster/SKILL.md) when a video needs a thumbnail, cover, promo graphic, or full-frame title card with a designed layout. Use the video's existing brief and choose dimensions for the intended placement. If the graphic will appear in the edit, bring it into the composition as a scene asset and review its legibility at playback size.
