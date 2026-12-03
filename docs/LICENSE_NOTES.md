# License notes

Status (2026-12-02): **MIT adopted locally.** `LICENSE` exists in the repo root with the standard MIT text and the line `Copyright (c) 2026 handsomepidian9527`. `package.json` has `"license": "MIT"`. Nothing has been committed or pushed yet, so the public repo does not carry this license until the owner syncs it.

## What MIT covers

MIT applies to the content of this repo that the copyright holder has the right to license:

- `src/`, `index.html`, `scripts/`, `submission/video/*.mjs` and `compose.swift`.
- The documentation in `README.md`, `docs/`, `.kiro/` and `submission/video/narration.txt` and `subtitles.srt`.

It does **not** relicense anything owned by others, see below.

## Copyright line

- Holder text: `handsomepidian9527`, chosen by the owner. It matches the GitHub account in the `origin` remote URL. No real name or email is used.
- Year: 2026 (the year the project was created and first worked on).

## Third-party software

Checked on 2026-12-02 from `package-lock.json` (3 direct packages, 83 packages in the lock file). All are **development tools**: they build and test the app and are not listed as runtime dependencies. They keep their own licenses; GymAmp's MIT license does not replace them.

| License | Packages |
|---|---|
| MIT | 46 (includes vite, vitest) |
| Apache-2.0 | 23 (includes typescript) |
| MPL-2.0 | 12 (lightningcss and its platform binaries, used by Vite to process CSS at build time) |
| ISC | 1 |
| BSD-3-Clause | 1 |

- Their license texts ship inside their own packages in `node_modules/` (not committed). Anyone who installs with `npm ci` gets them.
- MPL-2.0 (lightningcss) is file-level copyleft. It applies if its own files are modified and distributed. GymAmp does neither: it only runs the tool at build time. This is a plain reading, not legal advice.
- The built `dist/` contains GymAmp's code plus one small module-preload helper that Vite injects (Vite is MIT). If `dist/` is distributed on its own, that helper's origin is Vite; the MIT notice for Vite is in `node_modules/vite/LICENSE.md`. No other third-party code is bundled.

## Fonts, images, audio

- **Fonts**: none are shipped. The UI uses the system font stack (`-apple-system`, `SF Pro Text`, `Helvetica Neue`, Arial). Those fonts belong to the user's device and are not distributed with GymAmp.
- **Images**: none. The cassette, LCD, keys and ripple are drawn with CSS.
- **Audio**: none. The optional beep is generated at run time with the Web Audio API.

## Demo video (`submission/video/`)

- **Neither `.mp4` is tracked by Git**, and neither is part of the MIT-licensed repo content unless the owner decides to publish it under a license. The captions (`subtitles.srt`) and `narration.txt` are plain text and follow the repo's MIT license.
- `demo-subtitled.mp4`: picture only, with burned-in English captions and **no audio track**. It has no synthetic voice, no music and no stock footage, so it carries none of the audio-licensing question below. Prefer this file for anything public until the open item is settled. Its picture is a screen recording of GymAmp plus text cards.
- `demo.mp4`: same picture plus a voice-over made with the macOS built-in synthetic voice "Samantha" (`say`). The Apple terms on redistributing audio made with system voices were **not reviewed**, so this file is listed under the open items.
- Screen footage shows only GymAmp and demo data. The system font used on screen belongs to macOS and is not distributed as a file.

## Names

The UI is an original design with no Winamp, Sony or other brand names, logos, skins or artwork. "GymAmp" is the project's own name; no trademark search was done.

## Open items for the owner

1. Commit `LICENSE`, `package.json` and the docs, then push, so the public repo shows the license. (Not done by the agent.)
2. Check that GitHub shows "MIT License" on the repo page after the push.
3. Publish `demo-subtitled.mp4` (no audio) if you want to avoid the question. Before publishing `demo.mp4`, confirm Apple's terms for the synthetic voice, or re-voice it with your own voice.
4. If `handsomepidian9527` should become a real name or an organization later, change the line in `LICENSE`.
