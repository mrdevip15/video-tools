# Video Tools Roadmap

Make this repo capable of turning raw footage into polished, trend-informed videos with an AI-assisted editing workflow. The current focus is **Phase 1**. See the [video style guide](video-style.md) for the initial reference styles and asset sources.

## Phase 1 · Create videos directly from chat

Use chat to give the local agent an idea and raw footage. The agent shows available formats, develops the brief with the user, and presents the storyboard and draft dialogue or copy before editing. After approval, the agent builds a local preview, applies feedback, and exports the final video. Use a free local editing and rendering path by default.

1. **Ingest and analyze.** Inspect footage, detect usable dialogue or musical timing, and confirm local transcription with word-level timestamps. Reuse `video-tools audio` for beat and onset analysis where music drives the edit.
2. **Plan and agree on the edit.** Discuss open creative decisions until there is a shared brief. Show the concept, timestamped storyboard, and drafts for dialogue, voice-over, and on-screen copy where they apply. Get approval before assembling the edit. Record source ranges, timeline positions, captions, effects, and asset credits in an editable cut list.
3. **Build and preview.** Assemble the edit in Remotion or HyperFrames, with FFmpeg for media prep, standalone grading and audio work. Use the guide to support vertical Shorts and presenter-led science explainers, and build toward widescreen animated documentaries with original illustrated scenes.
4. **Review and deliver.** Verify the visual or text hook in the first three seconds for Shorts and the thumbnail hook for long-form video. Check pacing, caption accuracy, framing, color, audio clarity, and export playback. Deliver the MP4 alongside the editable project and any required credits.
5. **Reuse the workflow.** Build a small licensed asset library and run the same workflow on a second, different set of raw footage to verify that it can handle a new edit.

**Phase 1 exit criteria.** Produce and review an end-to-end Short directly from chat. Then use different raw footage to demonstrate that the workflow, edit structure, and asset library are reusable. Prioritize fixing any quality or repeatability gaps found in those two edits before starting Phase 2.

## Phase 2 · Create videos through a web app

After Phase 1 meets its exit criteria, build a web app that communicates with the **local agent via MCP**. The web app will let the user select footage, provide a brief, review the preview, request revisions, and export. The local agent will use the Phase 1 editing and rendering workflow to perform the work.

Define the MCP operations and app-to-local-agent connection once the Phase 1 workflow is proven. The expected operations cover preparing media, creating an edit, previewing, revising, and exporting, with job status and errors visible in the app.
