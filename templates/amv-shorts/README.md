# AMV Shorts

Three 1080 × 1920 compositions at 30 fps. Each uses a different section of sua’s To. X cover, the vocal and backing track from the performance, and original graphics. The source frame numbers below match the beat data from the synced copy of the performance.

| Composition | Hook on the first frame | Source frames | Run time |
| --- | --- | ---: | ---: |
| `LastLight` | “Lampu terakhir.” over the singer in warm light | 3605–4253 | 21.63 s |
| `CutTheSignal` | “Putus pola.” in an angled red band | 3066–3678 | 20.43 s |
| `UnsentLetter` | “Surat tak terkirim.” on torn paper and a photo emerging from an envelope | 1823–2527 | 23.50 s |

## Reference breakdown

| Reference | Sampled visual cue | Applied in |
| --- | --- | --- |
| [Stay](https://www.youtube.com/watch?v=B_Pd4EvwpQY), supplied 146 s version | Around 0:19 the warm flare fills a close detail, then a darker close-up follows. Around 0:58 a wider shot puts the person and props in the same space. | Last Light trades warm practical light for cool shadow. Unsent Letter cuts between portrait and detail. |
| [Still Here](https://www.youtube.com/watch?v=5ROPhdB-A-U) | Around 1:56 and 2:16, warm orange/red and saturated blue mark separate bursts of energy. | Last Light uses light as a recurring motif. Cut the Signal makes accent color part of the rhythm. |
| *Pump It*, Babyartmusicpickle | Around 0:45 the edit isolates a hand and its prop. Around 1:35 an object close-up briefly takes over. | Cut the Signal punches into the microphone, hand and face instead of holding one portrait framing. |
| *かくれんぼ*, performed by 白玖ウタノ | Around 1:31 and 1:57 the framing pulls between microphone detail and a centered performance view. | Unsent Letter alternates close and wide moving photographs. |

## Prepare and render

Run from the repository root. Pass a 16:9 performance with an audio track, or pass a second path containing synchronized audio. The prep script crops the bottom of the To. X source to remove burned-in captions and keeps the full source width for reframing.

```powershell
node templates/amv-shorts/prepare.mjs 'D:/WORK/testvideo/source/to-x-source.mp4'
npx --no-install remotion studio templates/amv-shorts/src/index.tsx --public-dir templates/amv-shorts/public
npx --no-install remotion render templates/amv-shorts/src/index.tsx LastLight out/last-light.mp4 --public-dir templates/amv-shorts/public --codec h264 --crf 19
```

Pass `CutTheSignal` or `UnsentLetter` as the composition ID for the other styles. In `timeline.mjs`, the starts and cuts are inclusive, and the ends exclusive. For another take or song, use the new source’s beat data and set the cut frames and crop focus points before rendering. The three files under `src/` named for the styles hold the framing, opening copy and ending motion. In the rendered clips, check the opening on mute and check the last phrase through the transition to the credits.

Alegreya Sans Black and Amatic SC Bold are bundled with their SIL Open Font Licenses in `fonts/`. Last Light uses system Georgia with a serif fallback.
