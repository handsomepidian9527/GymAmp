import { launch, checker, sleep } from './cdp.mjs';
const URL = process.env.URL ?? 'http://localhost:4173/';
const b = await launch();
const { check, done } = checker();
const q = (id) => `document.getElementById('${id}')`;
const text = (id) => b.ev(`${q(id)}.textContent`);
const dis = (id) => b.ev(`${q(id)}.disabled`);
try {
  await b.goto(URL);
  check('idle: status Ready', (await text('status')) === 'Ready');
  check('idle: only Start enabled', (await dis('btn-start')) === false && (await dis('btn-set')) && (await dis('btn-pause')) && (await dis('btn-skip')) && (await dis('btn-end')));
  await b.ev(`${q('btn-start')}.click()`);
  check('start: working, set 1 / 4', (await text('status')) === 'Working' && (await text('setinfo')) === '1 / 4');
  // rapid clicks in the same tick
  await b.ev(`for (let i=0;i<5;i++) ${q('btn-set')}.click()`);
  check('rapid clicks add exactly one set', (await text('setinfo')) === '1 / 4 done', await text('setinfo'));
  check('resting: Complete Set disabled, Skip enabled', (await dis('btn-set')) && !(await dis('btn-skip')));
  // pause / resume keeps remaining time
  await sleep(1100);
  await b.ev(`${q('btn-pause')}.click()`);
  const c1 = await text('clock'); await sleep(1500); const c2 = await text('clock');
  check('paused: clock frozen', (await text('status')) === 'Paused' && c1 === c2, `${c1} ${c2}`);
  await b.ev(`${q('btn-pause')}.click()`);
  check('resume: resting again', (await text('status')) === 'Resting');
  // simulate time passing: shift Date.now 10 minutes ahead, then fire visibilitychange
  await b.ev(`(()=>{const o=Date.now.bind(Date);Date.now=()=>o()+600000;document.dispatchEvent(new Event('visibilitychange'));})()`);
  check('overdue rest advances once to next set (not completing sets)', (await text('status')) === 'Working' && (await text('setinfo')) === '2 / 4', `${await text('status')} ${await text('setinfo')}`);
  check('rest-over text notice shown', (await text('notice')).startsWith('Rest over'));
  // skip rest does not add a set
  await b.ev(`${q('btn-set')}.click()`); await b.ev(`${q('btn-skip')}.click()`);
  check('skip rest: no extra set', (await text('setinfo')) === '3 / 4', await text('setinfo'));
  // end session with confirm: cancel then end
  await b.ev(`${q('btn-end')}.click()`);
  check('end opens confirm dialog', await b.ev(`${q('confirm')}.open`));
  await b.ev(`${q('confirm')}.querySelector('button[value=cancel]').click()`);
  check('cancel keeps session', (await text('status')) === 'Working');
  await b.ev(`${q('btn-end')}.click()`); await b.ev(`${q('confirm')}.querySelector('button[value=end]').click()`);
  await sleep(100);
  check('confirm end -> idle, nothing in recent', (await text('status')) === 'Ready' && (await text('recent')).includes('No completed'));
  // full run: 10 sets total, rests skipped
  await b.ev(`${q('btn-start')}.click()`);
  for (let i = 0; i < 10; i++) {
    await b.ev(`${q('btn-set')}.click()`);
    if (i < 9) await b.ev(`${q('btn-skip')}.click()`);
  }
  check('last set -> completed with no rest', (await text('status')) === 'Completed' && (await text('clock')) === '00:00');
  check('summary shows 10 of 10 sets and elapsed note', (await text('summary')).includes('10 of 10') && (await text('summary')).includes('wall clock'));
  check('recent has one entry', (await b.ev(`${q('recent')}.children.length`)) === 1);
} catch (e) { check('script error', false, String(e)); }
b.close(); done();
