# How Kiro was used

This records what actually happened while building GymAmp v0.1. Nothing here is reconstructed after the fact. Where something was done by a person, it says so.

## Tools

- **Kiro IDE**, agent chat. All code, tests and docs in this repo came out of Kiro agent sessions on 2026-12-02. The model setting was "Auto" for most of the work and Claude Opus 5.5 later in the session; both were selected inside Kiro.
- **The owner (a person)** wrote the PRD, set the checkpoint rules (one checkpoint at a time, stop on repeated failure, report passed / failed / not run), chose the visual direction, and reviewed screenshots.
- **Local tools the Kiro agent ran**: Node.js 26.14.0 (the agent downloaded the official macOS arm64 tarball into `~/.local/node` after verifying its SHA-256 checksum), npm, Vite, Vitest, headless Google Chrome, and `xcrun simctl` to open the app in an iOS Simulator named "kiro" and take screenshots.
- No other AI coding tools were used on this repo. No MCP servers or agent hooks were used.

## Spec-driven work without `.kiro/specs`

The owner wrote the spec as `docs/PRD.md` and drove Kiro through numbered checkpoints instead of the Kiro specs feature. So this repo has no `.kiro/specs/` folder, and none was added afterwards to look complete.

| File | Role |
|---|---|
| `docs/PRD.md` | Requirements (menu limits, states, timing rules, storage rules) |
| `docs/CHECKPOINTS.md` | CP0–CP5 scope and acceptance criteria |
| `docs/PROGRESS.md` | Short handoff note, updated after each recoverable step so a new session can resume |
| `docs/VERIFICATION.md` | What was tested, how, and what was not |
| `.kiro/steering/gymamp.md` | Added in CP5 from conventions that had become stable, so later Kiro sessions follow them |

## What Kiro did per checkpoint

- **CP0**: checked the empty workspace, saved the PRD and created the handoff docs. It found that Node was missing and stopped instead of working around it.
- **CP1**: Vite + TypeScript skeleton and a static page with three sections. Controls that were not built yet were disabled. Checked with `npm run build` and a Simulator screenshot.
- **CP2**: `src/logic.ts`, a pure state machine where time is a parameter, plus 17 Vitest tests. The tests cover the rules in the PRD, for example "rapid double tap adds one set", "an overdue rest advances only once" and "the last set skips rest".
- **CP3**: wired the logic to the page. Countdown from a deadline, a single interval, recalculation on `visibilitychange`, and a confirm dialog for End Session. `scripts/cdp.mjs` is a small dependency-free Chrome DevTools Protocol driver that Kiro wrote for browser checks. It fakes `Date.now()` to test a 10-minute absence without waiting.
- **Redesign (inserted between CP3 and CP4)**: the owner rejected the first look (iOS-style glass). Kiro rebuilt the layout as an original cassette player for one-handed phone use. Only `index.html` and `style.css` changed, plus one line passing progress to CSS. The CP3 browser checks were rerun afterwards to show behaviour had not changed.
- **CP4**: menu editor with strict validation, versioned storage, Resume/Discard after reload, and damaged-data and save-failure handling (21 more unit tests, 41 browser checks).
- **CP5**: contrast, touch-size and keyboard checks (26), the optional beep, README, license review, and these submission drafts.

## Problems Kiro found and fixed, with evidence

1. **Small-screen key size** (`scripts/layout-mobile.mjs`): on a 375×560 viewport, Complete Set was no bigger than the other keys. Cause: inside the short-screen media query, `.key` came after `.key-main` with equal specificity. Fixed with `.key.key-main`. The check then passed 10/10.
2. **Preview server hanging**: `vite preview` stopped responding between runs. `ps` showed state `T` (stopped): Vite's "press h" prompt reads stdin, so the background job was suspended. Fixed by starting it with `< /dev/null`. This was recorded in steering so the next session doesn't repeat it.
3. **TypeScript TS2590** ("union type too complex") from a generic element helper used for `<input>`. Kiro replaced those two calls with plain `createElement` instead of loosening types.
4. **LCD label contrast**: a computed contrast check found the small SET / REST labels below 4.5:1. The colour was darkened and they now measure 5.03:1.
5. **Test harness, not app**: keyboard checks first failed because CDP `keyDown` events need `text: '\r'` to activate a button. Kiro fixed the harness and left the app unchanged, and noted it rather than calling it an app bug.
6. **Honest test wording**: Kiro deleted a check that always passed (`check('...timer cleared', true)`) and rewrote an assertion that didn't test what its name said.

## What a person still has to do

See `docs/SUBMISSION_CHECKLIST.md`. Kiro did not create a remote repo, push, deploy, record or upload video, or submit to Devpost.
