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
