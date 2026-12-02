---
inclusion: always
---

# GymAmp project steering

Written during CP5 (2026-12-02) from conventions already used in this repo, so future Kiro sessions follow them.

## Product
- Phone-first web app: a set and rest timer operated like an original portable cassette player.
- Spec: `docs/PRD.md`. Stage status: `docs/CHECKPOINTS.md`. Handoff: `docs/PROGRESS.md`. Test evidence: `docs/VERIFICATION.md`.
- No backend, accounts, model APIs or remote services. English is the default UI; Traditional Chinese is an optional toggle.
- Do not copy Winamp or any other brand's artwork, logos or assets.

## Stack
- Vite + TypeScript + plain HTML/CSS. No React, state libraries or UI kits.
- Dependencies are pinned exactly (`--save-exact`); commit `package-lock.json`.
- Node lives in `~/.local/node` on the dev machine: run `export PATH=$HOME/.local/node/bin:$PATH` first.

## Code layout
- `src/logic.ts`: pure state machine. Time is always passed in. No DOM, storage or audio here.
- `src/menu.ts`: validation and list helpers. Never silently correct user input.
- `src/storage.ts`: versioned localStorage (`version: 1`). Must never throw; it reports problems instead.
- `src/main.ts`: DOM wiring only. Saves on actions and state changes, never every tick.
- `src/i18n.ts`: every string. The zh-Hant table must define every key.

## Verification
- Unit: `npm test`. Build: `npm run build`.
- Browser: `npm run preview` in one terminal (start it with stdin from /dev/null when backgrounded, or it gets suspended), then `npm run test:e2e`.
- Report results as passed, failed or not run. Do not claim manual checks that were not done.
