// CP5 checks: text contrast (computed), touch target sizes, keyboard-only flow and focus handling.
import { launch, checker, sleep } from './cdp.mjs';
const URL = process.env.URL ?? 'http://localhost:4173/';
const b = await launch(9337);
const { check, done } = checker();

const contrastFn = `
  const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return [0,1,2].map(i => { const v = m[i] / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const bg = (el) => { while (el) { const s = getComputedStyle(el); const c = s.backgroundColor; if (s.backgroundImage !== 'none') { const g = s.backgroundImage.match(/rgba?\\([^)]*\\)/g); if (g) return g[g.length - 1]; } if (c && !c.startsWith('rgba(0, 0, 0, 0)')) return c; el = el.parentElement; } return 'rgb(27,28,30)'; };
  const ratio = (el) => { const a = lum(getComputedStyle(el).color), c = lum(bg(el)); return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05); };
`;
const ratioOf = (sel) => b.ev(`(() => { ${contrastFn} const e = document.querySelector(${JSON.stringify(sel)}); return e ? ratio(e) : -1; })()`);
// Real key events: keyDown must carry text '\r' for Enter to activate a focused button.
const key = async () => {
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
};
await b.send('Emulation.setFocusEmulationEnabled', { enabled: true });
await b.send('Page.bringToFront');
const active = () => b.ev(`document.activeElement.id`);

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 402, height: 740, deviceScaleFactor: 2, mobile: true });
  await b.goto(URL); await b.ev('localStorage.clear()'); await b.goto(URL);

  // Contrast: main information and enabled controls need >= 4.5:1.
  await b.ev(`document.getElementById('btn-start').click(); document.getElementById('btn-set').click();`);
  await sleep(150);
  const targets = [
    ['LCD status', '#status'], ['LCD exercise', '#exercise'], ['LCD set label', '.cell .k'], ['LCD set value', '#setinfo'],
    ['LCD clock', '#clock'], ['notice text', '#notice'], ['model label', '.model'],
    ['enabled cream key', '#btn-skip'], ['enabled orange key', '#btn-start:not(:disabled), .key.accent:not(:disabled), #btn-recover-resume'],
    ['track name', '.track b'], ['track meta', '.track .m'], ['card heading', '#list-h'], ['switch key', '#btn-sound'],
  ];
  for (const [name, sel] of targets) {
    const r = await ratioOf(sel);
    check(`contrast ${name} ${r.toFixed(2)}:1 >= 4.5`, r >= 4.5, sel);
  }
  // Disabled keys must look different from enabled keys (background + border style), and stay readable (>= 3:1).
  const look = await b.ev(`(() => { const s = (id) => { const c = getComputedStyle(document.getElementById(id)); return c.backgroundImage + '|' + c.backgroundColor + '|' + c.borderTopStyle; };
    return { enabled: s('btn-skip'), disabled: s('btn-set'), primaryEnabled: s('btn-end') }; })()`);
  check('disabled key styled differently from enabled', look.enabled !== look.disabled, JSON.stringify(look));
  check('disabled key label still >= 3:1', (await ratioOf('#btn-set')) >= 3);

  // Touch targets
  const small = await b.ev(`[...document.querySelectorAll('button')].filter(x => x.offsetParent && x.getBoundingClientRect().height < 40).map(x => x.id || x.textContent)`);
  check('all visible buttons >= 40 px tall', small.length === 0, JSON.stringify(small));

  // Keyboard-only flow
  await b.goto(URL); await b.ev('localStorage.clear()'); await b.goto(URL);
  await b.ev(`document.getElementById('btn-start').focus()`);
  await key('Enter', 'Enter');
  await sleep(50);
  check('keyboard: Enter on Start begins session', (await b.ev(`document.getElementById('status').dataset.phase`)) === 'working');
  check('keyboard: focus moves to Complete Set when Start disables', (await active()) === 'btn-set', await active());
  await key('Enter', 'Enter'); await sleep(50);
  check('keyboard: Enter completes one set; focus moves to Skip Rest', (await b.ev(`document.getElementById('status').dataset.phase`)) === 'resting' && (await active()) === 'btn-skip', await active());
  await key('Enter', 'Enter'); await sleep(50);
  check('keyboard: Skip Rest returns focus to Complete Set', (await active()) === 'btn-set', await active());
  const ring = await b.ev(`getComputedStyle(document.activeElement).outlineStyle`);
  check('keyboard: visible focus ring on focused key', ring !== 'none', ring);
  // Escape closes the confirm dialog without ending
  await b.ev(`document.getElementById('btn-end').focus()`); await key('Enter', 'Enter'); await sleep(50);
  check('keyboard: End opens dialog', await b.ev(`document.getElementById('confirm').open`));
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(100);
  check('keyboard: Escape cancels and keeps session', !(await b.ev(`document.getElementById('confirm').open`)) && (await b.ev(`document.getElementById('status').dataset.phase`)) === 'working');

  // Sound toggle: a real pointer click (user gesture) unlocks audio; rest-over then beeps without the failure text.
  const r = await b.ev(`(() => { const x = document.getElementById('btn-sound').getBoundingClientRect(); return { x: x.x + x.width / 2, y: x.y + x.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await sleep(300);
  check('sound toggle: on and aria-pressed', (await b.ev(`document.getElementById('btn-sound').getAttribute('aria-pressed')`)) === 'true');
  check('sound toggle: saved', (await b.ev(`JSON.parse(localStorage.getItem('gymamp')).sound`)) === true);
  await b.ev(`document.getElementById('btn-set').click()`);
  await b.ev(`(() => { const o = Date.now.bind(Date); Date.now = () => o() + 600000; document.dispatchEvent(new Event('visibilitychange')); })()`);
  const n = await b.ev(`document.getElementById('notice').textContent`);
  check('rest over with sound on: text alert shown, beep() did not report failure', n.startsWith('Rest over') && !n.includes('could not play'), n);
} catch (e) { check('script error', false, String(e?.stack ?? e)); }
b.close(); done();
