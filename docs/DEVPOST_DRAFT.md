# Devpost submission draft: GymAmp

Status: draft. Fields marked TODO need the owner. Do not submit as is.

- **Project name**: GymAmp
- **Tagline**: A set-and-rest timer you play like a cassette deck.
- **Category**: Resurrection
- **Repo URL**: TODO (public GitHub repo not created yet)
- **Try it URL**: TODO (not deployed yet; `npm run build` produces a static `dist/`)
- **Demo video (YouTube)**: TODO (script in `docs/DEMO_SCRIPT.md`; not recorded)
- **License**: MIT (`LICENSE`, local only until pushed; verify GitHub shows it)

## Inspiration

Between sets at the gym, most of us juggle a phone timer, a notes app and our memory of which set we are on. Portable cassette players solved a similar problem decades ago with very little: a small display, a tape you can see moving, and a few big keys you can hit without looking. We wanted to bring that dead interface back for a modern, everyday job.

## What it does

GymAmp is a phone-first web app. You load a workout "tape" of exercises, each with sets, a rep target and rest time. Then you control the session like a deck:

- **Complete Set** is the biggest key, at the bottom where the thumb reaches. Each press logs one set and starts the rest countdown. A fast double tap still counts once.
- A monochrome **LCD** shows the exercise, set number and rest timer. A **cassette window** fills with tape as sets are completed.
- **Pause / Resume**, **Skip Rest** and **End Session** (with confirmation). After the last set the summary appears without another rest.
- The timer works from a deadline. After a tab switch or screen lock it catches up correctly, and an expired rest moves on by exactly one step.
- The menu, an unfinished session and the last 10 workouts are saved in the browser. After a reload you choose Resume or Discard. Damaged saved data shows a reset option instead of a blank page.
- English and Traditional Chinese, keyboard-operable controls, an optional rest-over beep.

It has no account, no server and no tracking.

## How we built it

- Vite + TypeScript with plain HTML/CSS. No UI framework, images, fonts or audio files. The cassette look is pure CSS and the beep uses Web Audio.
- A pure state machine (`idle → working → resting → paused → completed`). Time is passed in, so every rule is unit-tested with Vitest without real waiting.
- Built in **Kiro** with a written PRD and checkpoint plan (CP0–CP5). Each checkpoint ended with tests, a progress note and a verification log, so any session could resume where the last one stopped. Kiro wrote and ran headless-Chrome checks through a small DevTools Protocol helper, and took iOS Simulator screenshots. A steering file captures the project rules. Details: `docs/KIRO_USAGE.md`.

## Challenges we ran into

- **Time is harder than it looks.** A countdown that subtracts one each second drifts and breaks when the phone sleeps. We switched to deadlines and wrote tests for "away for 10 minutes" so an overdue rest never auto-completes sets.
- **Not losing a workout.** Reload recovery needed strict validation of saved data, a version field, and a rule never to overwrite a damaged record until the user resets it.
- **One-thumb layout.** All training keys had to fit in the first screen on a small phone. An automated layout check caught a CSS specificity bug that made the main key too small on short screens.
- **Changing direction mid-build.** The first visual style didn't fit the retro concept. Because logic and DOM were separate, the full redesign touched only HTML and CSS, and the existing browser checks showed nothing broke.

## Accomplishments that we're proud of

- 38 unit tests and 4 browser check suites (CP3 flow 16, CP4 storage and editing 41, accessibility and sound 26, phone layout 10), all passing.
- Text contrast is measured, not guessed: all main text is at least 4.5:1.
- An original retro interface that is still clear, with no borrowed brand art.

## What we learned

- Writing acceptance criteria before code made it easy to tell "done" from "seems done".
- Keeping the timer rules pure made a full visual rewrite low-risk.
- Real devices have quirks (autoplay rules, safe areas, browser toolbars) that only show up when you actually look at the screen.

## What's next

Not built yet: multiple saved programs, export of history, an installable offline app (PWA), and checks on more real phones.

## Why Resurrection

The portable cassette player is a dead consumer technology. GymAmp brings back its interaction model (a small display, a visible tape that shows progress, chunky physical keys you hit without looking) and applies it to a current problem: tracking sets and rest on a phone. It is an original design inspired by the category, not a copy of any product.

## TODO before submitting

- [ ] Verify the official rules and required fields (the rules page returned HTTP 403 to our tool).
- [ ] Public repo URL with the `.kiro/` folder.
- [x] License chosen (MIT) and added locally. [ ] Pushed to the public repo.
- [ ] Deployed test URL or build instructions for judges.
- [ ] Record and upload a demo video under 3 minutes.
- [ ] Screenshots for the gallery.
