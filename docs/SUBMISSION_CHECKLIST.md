# Submission checklist (Kiroween 2026)

**The official rules were not verified.** `https://kiroween.devpost.com/rules` and the overview page returned HTTP 403 to the agent's fetch tool on 2026-12-02. The requirement list below combines search-result snippets with the owner's brief, and each source is marked. The owner must read the official rules and correct this list.

Sources seen in search results (paraphrased):
- [S1] kiroween.devpost.com: only new projects; build during the submission period, Oct 30 – Dec 4, 2026.
- [S2] kiro.dev/events: submit by Dec 4 at 2:00 PM PT.
- [S3] kiroween-2025.devpost.com (last year, may differ): a working app that uses Kiro; categories include Resurrection.
- [S4] dev.to "Decoding Kiroween" (third party): demo video under three minutes.
- [B] The owner's brief: public repo with `.kiro/`, open-source license, testable version, YouTube video, Devpost submission.

Today's date in this environment is 2026-12-02, so the deadline [S2] is about 2 days away.

## Status

| Item | Source | Status | Evidence / next step |
|---|---|---|---|
| Working app | S3 | **Done (local)** | `npm run build` passes; `npm test` 38/38; `npm run test:e2e` all suites pass (`docs/VERIFICATION.md`) |
| New project built in the period | S1 | **Done, owner to confirm** | Workspace was empty on 2026-12-02 (CP0 in `docs/VERIFICATION.md`); the first git commit was made by the owner afterwards |
| Uses Kiro, documented | S3, B | **Done** | `docs/KIRO_USAGE.md`, `.kiro/steering/gymamp.md` |
| `.kiro/` folder in repo | B | **Done locally** | `.kiro/steering/gymamp.md`; not in `.gitignore`. No specs or hooks, which is accurate |
| Category fit | S3 | **Done (draft)** | Resurrection rationale in `docs/DEVPOST_DRAFT.md` |
| **Public GitHub repo** | B | **Done (verified 2026-12-03)** | https://github.com/handsomepidian9527/GymAmp : API reports `visibility: public`; `.kiro/steering/gymamp.md` is on `main`; video files are not in the repo (raw URL returns 404) |
| **Open-source license** | B | **Done (verified 2026-12-03)** | `LICENSE` is on `main`; GitHub's API detects `MIT` ("MIT License"); `Copyright (c) 2026 handsomepidian9527` |
| **Testable version** | B | **Done (verified 2026-12-03)** | https://handsomepidian9527.github.io/GymAmp/ : GitHub Actions run succeeded on attempt 2 (`npm ci`, tests, build, deploy); page and both assets return 200; browser suites pass against the live URL (see `docs/VERIFICATION.md`); opens in iOS Simulator Safari |
| **Demo video, < 3 min** | S4, B | **Video file made (80 s); upload is to do (owner)** | `submission/video/demo.mp4` (synthetic voice) and `demo-subtitled.mp4` (silent, captions burned in), both not in Git; `narration.txt`, `subtitles.srt`; headless-Chrome footage. Voice terms not reviewed, so prefer the silent file. Not uploaded to YouTube |
| **Devpost submission** | B | **To do (owner)** | Text ready: `docs/DEVPOST_DRAFT.md`. Not submitted |
| English description | B | **Done (draft)** | README.md, DEVPOST_DRAFT.md |
| No secrets or private data | PRD | **Done** | No API keys or env files; demo data only. Re-check before pushing |
| Real-device test | PRD | **Not verified** | Only the iOS Simulator and headless Chrome so far. See the manual list in `docs/VERIFICATION.md` |
| Official rule details (judging, eligibility, required fields) | — | **Not verified** | Read the rules page yourself |
