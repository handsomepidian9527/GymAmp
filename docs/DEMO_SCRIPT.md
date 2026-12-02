# Demo video script (target 2:40, hard limit under 3:00)

Status: script only. Nothing recorded or uploaded.

Setup before recording: phone (or iOS Simulator) in portrait, saved data cleared, and the demo menu edited so the first exercise has **5 s rest** and 2 sets, so rests finish on camera. Turn Sound on once before recording so the beep is unlocked.

| Time | Screen / action | Voice-over |
|---|---|---|
| 0:00–0:15 | Gym bench, phone in hand. Cut to GymAmp idle screen. | "Between sets, I'm juggling a timer, a notes app, and trying to remember which set I'm on. GymAmp fixes that with an interface from the past." |
| 0:15–0:30 | Slow pan over the deck: LCD, cassette window, keys. | "It's a set-and-rest timer you play like a portable cassette deck: a small LCD, a tape that shows progress, and big physical keys. It's for anyone training from a fixed plan who wants one-thumb control and no account." |
| 0:30–0:50 | Scroll to the playlist. Tap Add, type `0` in Sets, Save → red error. Fix it to `2`, Save. Move it up with ↑. | "Your workout is the track list. Bad input is flagged, never silently fixed." |
| 0:50–1:20 | Scroll up. Tap Start. Tap **Complete Set** twice quickly. Countdown starts; the tape fills a little. | "Start, do your set, hit the big key. A double tap still counts once. The rest countdown runs from a deadline, so it stays right even if the screen locks." |
| 1:20–1:35 | Tap Pause, wait, then Resume. Tap Skip Rest. | "Pause if someone interrupts you, or skip rest when you're ready." |
| 1:35–1:55 | Let a 5 s rest run out; the beep plays and the "Rest over. Go: …" text appears. | "When rest ends you get a beep, plus a text cue that works even if sound is blocked." |
| 1:55–2:10 | Pull to reload mid-rest. The Resume/Discard panel appears. Tap Resume. | "Reload or close the tab, and your session waits for you. It never restarts on its own." |
| 2:10–2:25 | Fast-forward (cut) to the final set, Complete Set → summary in Session log. Toggle 中文 briefly. | "The last set goes straight to a summary: times, sets per exercise, and the last ten workouts, saved on your device. English or Traditional Chinese." |
| 2:25–2:40 | Screen recording: `docs/PRD.md`, `docs/CHECKPOINTS.md`, a terminal showing `npm test` and `npm run test:e2e` all passing, and `.kiro/steering/gymamp.md`. | "I built it in Kiro from a written spec, one checkpoint at a time. Kiro wrote the state machine, the tests, and browser checks it ran itself, and each step left a handoff note. GymAmp: a dead interface, back to work." |

Notes:
- Only show features that exist (see README "Features").
- Say "under three minutes" in the upload description. TODO: YouTube link.
