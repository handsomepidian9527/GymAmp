// Builds the final timeline, narration.txt, subtitles.srt and the mixed narration audio.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { intro, outro } from './narration.mjs';

const here = new URL('./', import.meta.url).pathname;
const work = `${here}work/`;
const dur = JSON.parse(readFileSync(`${work}durations.json`));
const rec = JSON.parse(readFileSync(`${work}recording.json`));
const tests = readFileSync(`${work}tests.txt`, 'utf8');
const unit = /Tests\s+(\d+) passed/.exec(tests)[1];
const e2e = [...tests.matchAll(/(\d+)\/(\d+) passed/g)].map((m) => Number(m[1]));
const e2eTotal = e2e.reduce((a, b) => a + b, 0);
const GAP = 0.25, LEAD = 0.5, TAIL = 0.8;
const fix = (s) => s.replace('L C D', 'LCD');

// Narration lines have to match the numbers the card prints from the real run.
if (!outro[1].includes('thirty-eight') || unit !== '38') throw new Error('unit test count in narration does not match the run');
if (!outro[1].includes('ninety-three') || e2eTotal !== 93) throw new Error(`browser check count in narration does not match the run (${e2eTotal})`);

function place(lines, prefix, start) {
  let t = start + LEAD; const out = [];
  lines.forEach((text, i) => { const id = `${prefix}-${i}`; out.push({ id, start: t, end: t + dur[id], text }); t += dur[id] + GAP; });
  return { cues: out, end: t - GAP + TAIL };
}
const a = place(intro, 'intro', 0);
const Ti = a.end;
const liveCues = rec.cues.map((c) => ({ id: c.id, start: c.start + Ti, end: c.end + Ti, text: c.text }));
const Tl = rec.duration;
const o = place(outro, 'outro', Ti + Tl);
const total = o.end;
const cues = [...a.cues, ...liveCues, ...o.cues].map((c) => ({ ...c, text: fix(c.text) }));
cues.forEach((c, i) => { if (i && cues[i - 1].end > c.start + 1e-6) throw new Error(`cues overlap at ${c.id}`); });

// narration.txt
const para = (arr) => arr.map((c) => c.text).join(' ');
writeFileSync(`${here}narration.txt`, [
  'GymAmp demo narration (English, final). Synthetic voice: macOS "Samantha" via `say`, rate 175.', '',
  '[Intro]', para(a.cues), '', '[Live demo]', para(liveCues.map((c) => ({ ...c, text: fix(c.text) }))), '', '[Outro]', para(o.cues), '',
].join('\n'));

// subtitles.srt
const ts = (s) => { const ms = Math.round(s * 1000); const p = (n, w = 2) => String(n).padStart(w, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
const wrap = (text) => { const words = text.split(' '); const lines = ['']; for (const w of words) { const l = lines[lines.length - 1]; if ((l + ' ' + w).trim().length > 42) lines.push(w); else lines[lines.length - 1] = (l + ' ' + w).trim(); } return lines.join('\n'); };
writeFileSync(`${here}subtitles.srt`, cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${wrap(c.text)}\n`).join('\n'));

// timeline for the Swift compositor
const timeline = {
  w: 720, h: 1280, fps: 20, total,
  cues: cues.map(({ start, end, text }) => ({ start, end, text })),
  segments: [
    { kind: 'card', start: 0, end: Ti, title: 'GymAmp', subtitle: 'A set-and-rest timer you play like a cassette deck', lines: [], mono: false },
    { kind: 'live', start: Ti, end: Ti + Tl, frames: rec.frames },
    { kind: 'card', start: Ti + Tl, end: total, title: 'Built with Kiro', subtitle: 'Results of the final run',
      lines: ['$ npm test', `  Tests  ${unit} passed (${unit})`, '', '$ npm run test:e2e', `  ${e2eTotal} browser checks passed`, `  (${e2e.join(' + ')})`, '', 'Spec: docs/PRD.md', 'Log:  docs/KIRO_USAGE.md'], mono: true },
  ],
};
writeFileSync(`${work}timeline.json`, JSON.stringify(timeline));

// Mix narration clips into one 22.05 kHz mono WAV, then AAC.
const py = `
import wave, array, json, sys
tl = json.load(open(sys.argv[1])); cues = json.load(open(sys.argv[2])); rate = 22050
buf = array.array('h', [0]) * int((tl['total'] + 0.5) * rate)
for c in cues:
    w = wave.open(sys.argv[3] + '/' + c['id'] + '.wav'); assert w.getframerate() == rate and w.getnchannels() == 1
    s = array.array('h'); s.frombytes(w.readframes(w.getnframes()))
    o = int(c['start'] * rate)
    for i, v in enumerate(s): buf[o + i] = max(-32768, min(32767, buf[o + i] + v))
out = wave.open(sys.argv[4], 'wb'); out.setnchannels(1); out.setsampwidth(2); out.setframerate(rate); out.writeframes(buf.tobytes())
`;
writeFileSync(`${work}mix.py`, py);
writeFileSync(`${work}cues-with-ids.json`, JSON.stringify(cues));
execFileSync('python3', [`${work}mix.py`, `${work}timeline.json`, `${work}cues-with-ids.json`, `${work}audio`, `${work}narration.wav`]);
execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', `${work}narration.wav`, `${work}narration.m4a`]);
console.log(`intro ${Ti.toFixed(1)} s, live ${Tl.toFixed(1)} s, outro ${(total - Ti - Tl).toFixed(1)} s, total ${total.toFixed(1)} s, ${cues.length} cues`);
