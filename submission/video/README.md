# Demo video (draft, not uploaded)

Two versions of the same cut:
- `demo.mp4`: with the synthetic voice-over.
- `demo-subtitled.mp4`: **no audio track**; same picture and captions. Use this one when the voice should not be used (see the license note below).

| File | What it is |
|---|---|
| `demo.mp4` | 720×1280 portrait, H.264 + AAC, 80.25 s. **Not tracked by Git** (see `.gitignore`); regenerate with the steps below. |
| `demo-subtitled.mp4` | Same 720×1280 H.264 video and burned-in captions as `demo.mp4`, 80.25 s, **no audio track at all** (the app's beep was never recorded, so there is nothing to keep). Not tracked by Git. |
| `narration.txt` | Final English narration. |
| `subtitles.srt` | English subtitles, 17 cues. The same cues are burned into `demo.mp4`. |
| `narration.mjs` | Narration source (one line = one voice clip = one subtitle cue). |
| `make-audio.mjs`, `record.mjs`, `assemble.mjs`, `compose.swift` | The pipeline. |

## How it was made (all local, free, no accounts)
- **Footage**: `record.mjs` drives headless Google Chrome at a phone viewport (402×740 CSS px, 2× scale) with real mouse events against `npm run preview`, and records the DevTools screencast. A white ripple shows each tap. Nothing is mocked or edited in.
- **Setup that is not on camera**: before recording, a shorter demo menu is placed in `localStorage` (Bench Press 1 set / 10 s rest, Seated Row 1 set / 5 s rest). Barbell Squat keeps the demo values and is edited on camera to 2 sets / 12 s rest.
- **Voice** (only in `demo.mp4`): macOS `say`, voice Samantha, rate 175. This is a synthetic voice. `demo-subtitled.mp4` does not contain it.
- **Video**: `compose.swift` (AVFoundation) draws the intro and outro cards, frames and captions. No music, no stock footage, no external assets.
- The test counts on the outro card (38 unit tests, 93 browser checks) are read from a real run just before assembling. `assemble.mjs` stops if they do not match the narration.

## Rebuild
```sh
export PATH=$HOME/.local/node/bin:$PATH
npm run build && npm run preview -- --port 4173 < /dev/null &   # leave running
node submission/video/make-audio.mjs
node submission/video/record.mjs        # needs Google Chrome at /Applications
# write submission/video/work/tests.txt first (output of `npm test` and `npm run test:e2e`)
node submission/video/assemble.mjs
swiftc -O submission/video/compose.swift -o submission/video/work/compose
submission/video/work/compose submission/video/work/timeline.json submission/video/work/narration.m4a submission/video/demo.mp4
```

## Silent subtitled version
`demo-subtitled.mp4` is `work/video-only.mp4`, the picture track `compose.swift` renders before it adds the narration, copied as is. Nothing was re-recorded or re-cut.

```sh
cp submission/video/work/video-only.mp4 submission/video/demo-subtitled.mp4
swiftc -O submission/video/capcheck.swift -o submission/video/work/capcheck
submission/video/work/capcheck submission/video/demo-subtitled.mp4 submission/video/subtitles.srt
```

## Limits to know
- Footage is headless Chrome, not a physical phone.
- The rest-over beep and the sound toggle are **not** shown or heard in the video. The "rest ends" scene shows the on-screen text alert.
- The voice-over says Kiro wrote the state machine, tests and browser checks. That matches `docs/KIRO_USAGE.md`.
- Not uploaded anywhere. The owner decides whether to use, re-voice or re-record it.
