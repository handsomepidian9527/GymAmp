# GymAmp

A set-and-rest timer for the gym, operated like a portable cassette player.

You load a workout like a tape, press the big **Complete Set** key after each set, and the deck counts down your rest. When rest ends it tells you what comes next. At the end you get a short summary.

GymAmp runs in the browser on your phone. It has no account, no backend and no tracking. Everything stays in your browser's local storage.

> Status: v0.1, built for the Kiroween 2026 hackathon (Resurrection category). Not deployed yet; see [Known limitations](#known-limitations).

## Who it is for

People who train with a fixed plan (sets, a rep target, rest times) and want one-thumb control between sets, without a fitness app that asks for an account.

## Features (what v0.1 actually does)

- **Player deck**: a monochrome LCD shows the exercise, set number, state and rest countdown. A cassette window fills with tape as sets are completed.
- **Training flow**: Start → Complete Set → rest → next set or next exercise → summary. Pause/Resume, Skip Rest, and End Session (with confirmation, not counted as completed).
- **Track list editor**: add, edit, delete and reorder exercises (1–12 exercises; 1–10 sets; target text up to 60 characters; 5–600 s rest). Invalid input is shown as an error and never silently corrected. The menu is locked during a session. "Restore demo" brings back the 3 demo exercises.
- **Saved locally**: the menu, an unfinished session and the last 10 completed sessions are saved in `localStorage` (versioned format). After a reload you choose **Resume** or **Discard**; nothing starts on its own.
- **Robust timing**: the countdown is computed from a deadline (`deadline - Date.now()`), so switching tabs or locking the screen does not drift the timer. A rest that ran out while you were away moves you to the next set once; it never marks sets as done.
- **Damaged data handling**: corrupt or incompatible saved data does not break the page. GymAmp starts with the demo menu, keeps the old record untouched, and offers **Reset saved data**. If the browser refuses to save, a warning says so and the session keeps working.
- **Optional rest-over beep** (off by default) and a text alert that always appears.
- **English and Traditional Chinese** (繁體中文) toggle.

## Live app

<https://handsomepidian9527.github.io/GymAmp/>

Deployed with GitHub Pages from `main` by `.github/workflows/pages.yml` (it runs `npm ci`, `npm test` and `npm run build`, then publishes `dist/`). To run it yourself, see below.

## Run it locally

Requires Node.js 20 or newer (developed with Node 26.14.0) and npm.

```sh
npm ci            # install exact locked versions
npm run dev       # dev server at http://localhost:5173
```

To open it on a phone on the same Wi-Fi: `npm run dev -- --host`, then visit the printed Network URL.
This LAN setup has not been tested yet; all checks so far used `localhost`.

### Build and preview

```sh
npm run build     # type-check + production build into dist/
npm run preview   # serve dist/ at http://localhost:4173
```

`dist/` is a static site (one HTML file, one JS file, one CSS file) and can be hosted on any static host.

### Tests

```sh
npm test          # unit tests (Vitest): state machine, validation, storage
npm run preview   # in another terminal
npm run test:e2e  # browser checks in headless Google Chrome (macOS path)
```

The browser checks drive Chrome through the DevTools protocol with a tiny helper (`scripts/cdp.mjs`), so there is no extra test dependency. They expect Google Chrome at `/Applications/Google Chrome.app`.

## How to use

1. Check the **Workout playlist** below the deck. Use **Add**, **Edit**, the ↑ / ↓ arrows and **Delete** to build your plan.
2. Press **Start**. The LCD shows the first exercise and set.
3. Do the set, then press **Complete Set** (the big orange key at the bottom, reachable with your thumb).
4. Rest counts down. Use **Pause** if you get interrupted, or **Skip Rest** to continue early.
5. When rest ends, the text alert says what is next. After the last set of the last exercise there is no rest; the summary appears in **Session log**.
6. **End Session** stops early. You are asked to confirm, and the session is not saved as completed.

Keyboard: every control is a real button. Tab to move, Enter or Space to press, Escape to close the confirmation dialog. When a key you just pressed becomes unavailable, focus moves to the next sensible key (for example Complete Set → Skip Rest).

## Technical choices

| Choice | Why |
|---|---|
| Vite + TypeScript, no framework | Small app, small bundle (about 23 kB JS, 9 kB gzipped), fewer moving parts. |
| Pure state machine (`src/logic.ts`) | All timing rules are testable without a browser; time is passed in as a number. |
| Deadline-based countdown | Correct after tab switches and screen locks; the interval only repaints. |
| Save on actions, not on ticks | No `localStorage` write every second (checked in the e2e test). |
| Versioned storage with shape validation | Old or broken data cannot crash the page. |
| Web Audio beep, no audio files | No assets to license; fails silently to a text alert. |
| CSS-only cassette look | Original design; no images, fonts or brand assets. |

Project layout:

```
src/logic.ts      state machine (idle, working, resting, paused, completed)
src/menu.ts       input validation and list helpers
src/storage.ts    versioned localStorage load/save
src/sound.ts      optional beep
src/i18n.ts       English and Traditional Chinese strings
src/main.ts       DOM wiring
scripts/          headless Chrome checks
docs/             PRD, checkpoints, progress, verification, submission drafts
.kiro/steering/   project rules for Kiro sessions
```

## Known limitations

- **Not a background timer.** If the browser is closed, or the phone sleeps and suspends the page, there is no alarm. When you come back the timer catches up from the deadline.
- The beep needs a tap on the page first (browser autoplay rules), and is quiet on phones in silent mode. The text alert always appears.
- Data lives in one browser on one device. Clearing site data deletes it. No sync, no export.
- The elapsed time in the summary is wall-clock time from Start to finish, including pauses and time away.
- One menu at a time; no multiple saved programs.
- The automated browser checks ran in headless Chrome on macOS. iOS Safari was checked by screenshots in the iOS Simulator only; full touch use on a real phone has not been verified yet (see `docs/VERIFICATION.md`).
- No PWA / offline install.

## License

GymAmp is released under the [MIT License](LICENSE). Copyright (c) 2026 handsomepidian9527.

Third-party development tools (Vite, TypeScript, Vitest and their dependencies) keep their own licenses. The app ships no third-party fonts, images or audio. Details: [`docs/LICENSE_NOTES.md`](docs/LICENSE_NOTES.md).

## Built with Kiro

How Kiro was used is documented honestly in [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md).
