# VERIFICATION

Final run on 2026-12-02 (macOS arm64, Node 26.14.0, Google Chrome headless, iOS Simulator "kiro" iOS 27.2).

## Passed

| Check | Command / file | Result |
|---|---|---|
| Type-check + build | `npm run build` | Pass |
| State machine | `src/logic.test.ts` | 17/17 |
| Validation, storage, restore, history | `src/storage.test.ts` | 21/21 |
| Training flow in browser | `scripts/e2e-cp3.mjs` | 16/16 |
| Menu editing, lock, persistence, restore working/resting/paused, expired rest, discard, corrupt data, incompatible version, save failure, no writes during rest, zh-Hant | `scripts/e2e-cp4.mjs` | 41/41 |
| Contrast (computed, main text ≥ 4.5:1), disabled keys distinct, buttons ≥ 40 px, keyboard Enter/Escape flow, focus moves, sound toggle | `scripts/e2e-a11y.mjs` | 26/26 |
| Phone layout 402×740 and 375×560: training keys in first screen, no horizontal scroll, Complete Set largest, page scrolls | `scripts/layout-mobile.mjs` | 10/10 |
| iOS Safari render | Simulator screenshot | All training keys visible above the Safari toolbar; safe-area top respected |
| Secrets scan | grep for key/secret/password patterns | No matches in project files |

The checks from earlier rounds (CP0–CP3) are included in the suites above and were rerun in this final run.

## Fixed during verification
- 375×560: Complete Set was the same height as the other keys (CSS specificity). Fixed.
- LCD small labels measured below 4.5:1. Darkened to 5.03:1.

## Simulated, not real
- Time away and overdue rests are simulated by shifting `Date.now()`. No real 2-minute wait was done.
- "Beep played" means `beep()` reported success in headless Chrome. **Nobody listened for the sound.**
- Browser checks used headless Chrome. Safari was only viewed in screenshots, with no taps.

## Manual checks for the owner (real phone)
1. `npm run preview -- --host < /dev/null`, then open the Network URL in iPhone Safari.
2. Set exercise 1 to 2 sets / 5 s rest. Start, press Complete Set, and let the rest finish with the screen on: the text "Rest over" appears.
3. Turn Sound on, then repeat: you hear two short beeps (check with silent mode off).
4. During a 60 s rest, lock the phone for about 30 s and unlock: the countdown shows the correct remaining time.
5. During rest, pull to reload: Resume/Discard appears. Resume keeps the same countdown.
6. Pause during rest, reload, Resume: it is still paused with the same remaining time.
7. Hold the phone in one hand: Complete Set can be reached with the thumb, and the keys are not hidden by the Safari toolbar.
8. Finish a whole workout: the summary and the recent list show it, and it is still there after a reload.
9. Toggle 中文 and check that the labels read naturally.

## Demo video (submission/video/)
Checked on 2026-12-02 after the final render:
- `demo.mp4`: 80.25 s (limit 150 s), 720×1280, one H.264 video track and one AAC audio track; decoded and sampled at several timestamps with AVFoundation.
- Subtitle sync: speech onset in the muxed audio matched each of the 17 `subtitles.srt` start times within the 20 ms measurement step.
- On-camera actions were asserted during recording (13/13): invalid sets flagged, edit saved, Start, double tap counted once, pause and resume, rest ending by itself with the text alert, Skip Rest, reload showing Resume/Discard, last set going straight to the summary, "4 of 4" summary.
- Not checked: playback in QuickTime/YouTube by a person, audio quality by ear, real phone footage.

### Product bug found while making the video
In the Session log on a phone, the long "Elapsed (wall clock…)" label took the whole row and the values wrapped one character per line. Fixed in `src/style.css` (`.summary dl` columns). `npm run build`, `e2e-cp3` 16/16 and `layout-mobile` 10/10 passed after the fix, and the new recording shows the summary correctly. Earlier tests only read the text, so they could not catch it.

## Silent subtitled version (`demo-subtitled.mp4`)
Checked on 2026-12-02 with AVFoundation and `submission/video/capcheck.swift`:
- 80.25 s (limit 180 s), 720×1280, 1 video track, **0 audio tracks**. The original `demo.mp4` is unchanged (7.47 MB, same timestamp).
- Captions: all 17 cues were sampled at 3 times each (start+0.3 s, middle, end-0.1 s). The text was present every time, and the text box stayed at least 38 px from the left and right edges and 41 px from the top and bottom of the caption band. Nothing is clipped. The longest cues wrap to 3 lines and still fit.
- Sync: caption timing comes from the same cue times as `subtitles.srt`. Presence at the start and end samples above confirms the captions appear and disappear within each cue window.
- Looked at by eye: the 3-line captions at 39.7 s and 73.4 s are readable (white on a near-black band, 33 px bold).
- Not checked: playback in QuickTime or YouTube by a person. There was no separate beep track in the recording, so none was kept.

## Publishing (2026-12-03)
- Pushed to `origin/main` without force: `aca36a7` (license, docs, video scripts) and `73de239` (Pages workflow, `vite.config.ts` with `base: './'`).
- GitHub API: repo is public; license detected as MIT; `LICENSE` raw URL 200; `.kiro/steering/gymamp.md` present; `submission/video/demo.mp4` raw URL 404 (not in Git).
- GitHub Actions run `47041270568` on `73de239`: attempt 1 failed at `configure-pages` (Pages not enabled yet). After the owner enabled Pages (Source: GitHub Actions) and re-ran it, **attempt 2 succeeded** (install, 38 unit tests, build, deploy).
- Sub-path check before going live: `dist/` served under `/GymAmp/` locally passed `e2e-cp3` 16/16.

### Live site: https://handsomepidian9527.github.io/GymAmp/
Checked 2026-12-03:
- Page returns 200. Title is "GymAmp – Set & Rest Player". `assets/*.js` and `assets/*.css` return 200 with the right content types.
- `scripts/e2e-cp3.mjs` against the live URL: **16/16 passed** (loads, Start, Complete Set once even with 5 rapid clicks, enters rest, pause/resume, skip rest, end confirm, full run to summary).
- `scripts/e2e-cp4.mjs` against the live URL: **41/41 passed** (menu edit and validation, saving to localStorage on the https origin, reload recovery, damaged data, save failure, language).
- iOS Simulator Safari opened the live URL: the deck and keys render correctly.
- Not checked: a real phone, or other browsers.
