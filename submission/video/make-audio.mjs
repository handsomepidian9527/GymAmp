// Free local TTS (macOS `say`, voice Samantha). Writes work/audio/*.wav and work/durations.json.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { intro, live, outro } from './narration.mjs';
const dir = new URL('./work/audio/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
const items = [
  ...intro.map((text, i) => ({ id: `intro-${i}`, text })),
  ...live.map(([id, text]) => ({ id: `live-${id}`, text })),
  ...outro.map((text, i) => ({ id: `outro-${i}`, text })),
];
const durations = {};
for (const it of items) {
  const aiff = `${dir}${it.id}.aiff`, wav = `${dir}${it.id}.wav`;
  execFileSync('say', ['-v', 'Samantha', '-r', '175', '-o', aiff, it.text]);
  execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', aiff, wav]);
  const info = execFileSync('afinfo', [wav]).toString();
  durations[it.id] = Number(/estimated duration: ([\d.]+)/.exec(info)[1]);
}
writeFileSync(new URL('./work/durations.json', import.meta.url), JSON.stringify(durations, null, 1));
const total = Object.values(durations).reduce((a, b) => a + b, 0);
console.log(`${items.length} clips, speech total ${total.toFixed(1)} s`);
