// Single source of truth for the narration. Each line becomes one TTS clip and one subtitle cue.
export const intro = [
  "Between sets, I juggle a timer, a notes app, and my memory of which set I'm on.",
  "GymAmp is a set and rest timer you play like a portable cassette deck.",
];
export const live = [
  ['lcd', "A small L C D shows the exercise, set, and rest time, and the cassette window fills as you train."],
  ['edit-open', "Your workout is a track list. For this demo, I'm shortening the rests."],
  ['edit-bad', "Bad input is flagged, never silently corrected."],
  ['edit-fix', "Now I fix it, and the change is saved on this device."],
  ['start', "Back at the deck, I press Start."],
  ['complete', "After the set, I press the big Complete Set key. A fast double tap still counts once."],
  ['pause', "Rest counts down from a deadline, not a running tally. I can pause if I'm interrupted, then resume."],
  ['restover', "When rest ends, the screen says what's next."],
  ['skip', "Second set done. This time, I skip the rest."],
  ['reload', "Reload in the middle of a rest, and the session waits for me. Nothing restarts on its own."],
  ['finish', "The last set goes straight to the summary, with no extra rest."],
  ['log', "The summary and the last ten workouts are saved in the browser. There is no account and no server."],
];
export const outro = [
  "I built GymAmp in Kiro, from a written spec, one checkpoint at a time.",
  "Kiro wrote the state machine, thirty-eight unit tests, and ninety-three browser checks it ran itself. All of them pass.",
  "A retro interface, back to work.",
];
// Subtitle text differs from speech only where spelling out helps the voice ("L C D").
export const subtitleFix = { 'A small L C D': 'A small LCD' };
