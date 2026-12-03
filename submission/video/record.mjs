// Records a real run of the app in headless Chrome (phone viewport) using the DevTools screencast.
// Nothing is mocked: every tap is a real mouse event on the built app served at URL.
// The only setup is preloading a shorter demo menu into localStorage before recording starts.
import { mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/cdp.mjs';
import { live } from './narration.mjs';

const APP = process.env.URL ?? 'http://localhost:4173/';
const work = new URL('./work/', import.meta.url).pathname;
const framesDir = `${work}frames/`;
rmSync(framesDir, { recursive: true, force: true });
mkdirSync(framesDir, { recursive: true });
const dur = JSON.parse(readFileSync(`${work}durations.json`));

const b = await launch(9338);
await b.send('Emulation.setDeviceMetricsOverride', { width: 402, height: 740, deviceScaleFactor: 2, mobile: true });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true });

// Touch ripple so viewers can see where each tap lands. Runs only in the recording browser.
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = '@keyframes rip{from{transform:translate(-50%,-50%) scale(.3);opacity:.9}to{transform:translate(-50%,-50%) scale(1.6);opacity:0}}.rip{position:fixed;width:56px;height:56px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.35);pointer-events:none;z-index:99999;animation:rip .5s ease-out forwards}';
    document.head.append(st);
    document.addEventListener('pointerdown', (e) => { const d = document.createElement('div'); d.className = 'rip'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.append(d); setTimeout(() => d.remove(), 600); }, true);
  });` });

// Setup (not recorded): demo menu with short rests. The first exercise keeps demo values; it is edited on camera.
await b.goto(APP);
await b.ev(`localStorage.setItem('gymamp', JSON.stringify({ version: 1, menuName: 'Demo Full Body', session: null, history: [], sound: false, lang: 'en',
  menu: [
    { id: 'd1', name: 'Barbell Squat', sets: 4, target: '6–8 reps', restSeconds: 120 },
    { id: 'd2', name: 'Bench Press', sets: 1, target: '8–10 reps', restSeconds: 10 },
    { id: 'd3', name: 'Seated Row', sets: 1, target: '10–12 reps', restSeconds: 5 },
  ] }))`);
await b.goto(APP);
await sleep(500);

// Screencast
let n = 0; const frames = []; let firstTs = null;
const startScreencast = () => b.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 804, maxHeight: 1480, everyNthFrame: 1 });
b.on('Page.screencastFrame', (p) => {
  const ts = p.metadata.timestamp;
  if (firstTs === null) firstTs = ts;
  const file = `${framesDir}${String(n++).padStart(5, '0')}.jpg`;
  writeFileSync(file, Buffer.from(p.data, 'base64'));
  frames.push({ file, t: ts - firstTs });
  b.send('Page.screencastFrameAck', { sessionId: p.sessionId });
});
await startScreencast();
for (let i = 0; i < 40 && firstTs === null; i++) await sleep(100);
if (firstTs === null) throw new Error('no screencast frames arrived');
const t0 = firstTs; // recording time 0 = first frame
const now = () => Date.now() / 1000 - t0;

// ----- helpers: all input is real mouse events -----
const center = (sel) => b.ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
const press = async (x, y) => {
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(60);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
};
const tap = async (sel) => { const { x, y } = await center(sel); await sleep(250); await press(x, y); await sleep(250); };
const doubleTap = async (sel) => { const { x, y } = await center(sel); await sleep(250); await press(x, y); await sleep(70); await press(x, y); await sleep(250); };
const typeInto = async (sel, text) => {
  await tap(sel);
  await b.ev(`document.activeElement.select()`);
  await b.send('Input.insertText', { text });
  await sleep(250);
};
const scrollTo = async (sel, offset = 12) => {
  await b.ev(`scrollTo({ top: document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top + scrollY - ${offset}, behavior: 'smooth' })`);
  await sleep(800);
};
const scrollTop = async () => { await b.ev(`scrollTo({ top: 0, behavior: 'smooth' })`); await sleep(800); };
const phase = () => b.ev(`document.getElementById('status').dataset.phase`);
const waitPhase = async (p, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if ((await phase()) === p) return true; await sleep(100); } return false; };
const text = (id) => b.ev(`document.getElementById('${id}').textContent`);

const cues = [];
const problems = [];
const expect = (name, ok) => { if (!ok) problems.push(name); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); };

// Runs one narrated step: the cue starts now, actions run, then we wait until the sentence has finished.
async function step(id, actions) {
  const entry = live.find(([k]) => k === id);
  const d = dur[`live-${id}`];
  const start = now();
  cues.push({ id: `live-${id}`, start, end: start + d, text: entry[1] });
  await actions?.();
  const wait = start + d + 0.35 - now();
  if (wait > 0) await sleep(wait * 1000);
}

await sleep(300);
await step('lcd', async () => { await sleep(500); });
await step('edit-open', async () => {
  await sleep(1200);
  await scrollTo('#list-h');
  await tap('#row-edit-0');
});
await step('edit-bad', async () => {
  await typeInto('#f-sets', '0');
  await tap('form.editor button[type=submit]');
  expect('invalid sets shows an error', (await b.ev(`document.querySelectorAll('.editor .err').length`)) === 1);
});
await step('edit-fix', async () => {
  await typeInto('#f-sets', '2');
  await typeInto('#f-restSeconds', '12');
  await tap('form.editor button[type=submit]');
  expect('edited exercise saved (2 sets, 12 s)', (await text('playlist')).includes('2 sets · rest 12s'));
});
await step('start', async () => {
  await scrollTop();
  await tap('#btn-start');
  expect('working after Start', (await phase()) === 'working');
});
await step('complete', async () => {
  await sleep(900);
  await doubleTap('#btn-set');
  expect('double tap counted once (1 / 2 done)', (await text('setinfo')) === '1 / 2 done');
});
await step('pause', async () => {
  await sleep(1000);
  await tap('#btn-pause');
  expect('paused', (await phase()) === 'paused');
  await sleep(1400);
  await tap('#btn-pause');
  expect('resumed to resting', (await phase()) === 'resting');
});
await step('restover', async () => {
  expect('rest ran out by itself -> working', await waitPhase('working', 15000));
  expect('rest-over text alert shown', (await text('notice')).startsWith('Rest over'));
});
await step('skip', async () => {
  await sleep(500);
  await tap('#btn-set');
  await sleep(600);
  await tap('#btn-skip');
  expect('skip rest -> working Bench Press', (await phase()) === 'working' && (await text('exercise')) === 'Bench Press');
});
await step('reload', async () => {
  await tap('#btn-set');
  await sleep(900);
  await b.send('Page.reload');
  await sleep(1300);
  expect('after reload: Resume/Discard shown, nothing auto-started', (await b.ev(`!document.getElementById('recover').hidden`)) && (await phase()) === 'idle');
  await sleep(1200);
  await tap('#btn-recover-resume');
  expect('resumed into rest', (await phase()) === 'resting');
});
await step('finish', async () => {
  await tap('#btn-skip');
  await sleep(500);
  await tap('#btn-set');
  expect('last set -> completed without rest', (await phase()) === 'completed');
});
await step('log', async () => {
  await scrollTo('#log-h');
  await sleep(600);
  expect('summary lists 4 of 4 sets', (await text('summary')).includes('4 of 4'));
});
await sleep(600);
const duration = now();
await b.send('Page.stopScreencast');
b.close();
writeFileSync(`${work}recording.json`, JSON.stringify({ duration, frames: frames.map((f) => ({ file: f.file, t: f.t })), cues, problems }, null, 1));
console.log(`recorded ${frames.length} frames, ${duration.toFixed(1)} s, problems: ${problems.length}`);
process.exitCode = problems.length ? 1 : 0;
