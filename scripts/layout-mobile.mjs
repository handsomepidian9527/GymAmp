// Phone layout check: training keys fit in the first screen; no horizontal overflow; screenshots per state.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, checker, sleep } from './cdp.mjs';
const URL = process.env.URL ?? 'http://localhost:4173/';
const OUT = process.env.OUT ?? '/tmp/gymamp';
mkdirSync(OUT, { recursive: true });
// Visible viewport estimates with browser bars shown.
const sizes = [
  { name: 'iphone-pro', w: 402, h: 740 },
  { name: 'iphone-se', w: 375, h: 560 },
];
const b = await launch(9334);
const { check, done } = checker();
const shot = async (file) => {
  const r = await b.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/${file}.png`, Buffer.from(r.result.data, 'base64'));
};
const click = (id) => b.ev(`document.getElementById('${id}').click()`);
try {
  for (const s of sizes) {
    await b.send('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: 2, mobile: true });
    await b.goto(URL);
    await b.ev('localStorage.clear()'); await b.goto(URL);
    const m = await b.ev(`(() => {
      const ids = ['btn-start','btn-end','btn-pause','btn-skip','btn-set','clock','setinfo','exercise'];
      const bottom = Math.max(...ids.map(i => document.getElementById(i).getBoundingClientRect().bottom));
      const main = document.getElementById('btn-set').getBoundingClientRect();
      const others = ['btn-pause','btn-skip','btn-start','btn-end'].map(i => document.getElementById(i).getBoundingClientRect().height);
      return { bottom, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth,
               mainH: main.height, maxOther: Math.max(...others),
               scrollable: document.documentElement.scrollHeight > innerHeight };
    })()`);
    check(`${s.name}: training controls within first screen (bottom ${Math.round(m.bottom)} <= ${m.ih})`, m.bottom <= m.ih, JSON.stringify(m));
    check(`${s.name}: no horizontal overflow`, m.sw <= m.iw, `${m.sw} > ${m.iw}`);
    check(`${s.name}: Complete Set is the largest key`, m.mainH > m.maxOther, JSON.stringify(m));
    check(`${s.name}: page still scrolls to playlist/log`, m.scrollable);
    await shot(`${s.name}-1-idle`);
    await click('btn-start'); await click('btn-set'); await sleep(300);
    await shot(`${s.name}-2-resting`);
    await click('btn-pause'); await sleep(100);
    await shot(`${s.name}-3-paused`);
    await click('btn-pause'); await click('btn-skip'); await sleep(100);
    await shot(`${s.name}-4-working`);
    for (let i = 0; i < 9; i++) { await click('btn-set'); if (i < 8) await click('btn-skip'); }
    await sleep(100);
    const st = await b.ev(`document.getElementById('status').dataset.phase ?? document.getElementById('status').textContent`);
    check(`${s.name}: flow reaches Completed`, st === 'completed' || st === 'Completed', st);
    await shot(`${s.name}-5-completed`);
    await b.ev('scrollTo(0, document.body.scrollHeight)'); await sleep(100);
    await shot(`${s.name}-6-completed-scrolled`);
  }
} catch (e) { check('script error', false, String(e)); }
b.close(); done();
