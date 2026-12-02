// CP4 browser checks: menu editing, validation, locking, persistence, recovery, bad data, save failure.
import { launch, checker, sleep } from './cdp.mjs';
const URL = process.env.URL ?? 'http://localhost:4173/';
const b = await launch(9335);
const { check, done } = checker();
const q = (id) => `document.getElementById('${id}')`;
const text = (id) => b.ev(`${q(id)}.textContent`);
const dis = (id) => b.ev(`${q(id)}.disabled`);
const phase = () => b.ev(`${q('status')}.dataset.phase`);
const click = (id) => b.ev(`${q(id)}.click()`);
const hidden = (id) => b.ev(`${q(id)}.hidden`);
const saved = () => b.ev(`JSON.parse(localStorage.getItem('gymamp'))`);
const fill = (vals) => b.ev(`(() => { const v = ${JSON.stringify(vals)};
  for (const [k, x] of Object.entries(v)) { const i = document.getElementById('f-' + k); i.value = x; i.dispatchEvent(new Event('input')); }
  document.querySelector('form.editor').requestSubmit(); })()`);
const trackNames = () => b.ev(`[...document.querySelectorAll('#playlist .track b')].map(x => x.textContent)`);
const reload = async () => { await b.goto(URL); await sleep(200); };
const fresh = async () => { await b.goto(URL); await b.ev('localStorage.clear()'); await reload(); };
const startAndSkipTo = async (sets) => { await click('btn-start'); for (let i = 0; i < sets; i++) { await click('btn-set'); await click('btn-skip'); } };

try {
  // ---- Menu editing ----
  await fresh();
  check('demo menu has 3 exercises', (await trackNames()).length === 3);
  check('first-run: no alert, no recovery panel', (await hidden('alerts')) && (await hidden('recover')));

  await click('btn-add');
  check('add opens editor with focus on name', await b.ev(`document.activeElement.id === 'f-name'`));
  await fill({ name: '', sets: '0', target: 'x'.repeat(61), restSeconds: '3' });
  const errs = await b.ev(`[...document.querySelectorAll('.editor .err')].map(e => e.textContent)`);
  check('invalid input shows 4 field errors', errs.length === 4, JSON.stringify(errs));
  check('invalid fields marked aria-invalid', (await b.ev(`document.querySelectorAll('.editor [aria-invalid=true]').length`)) === 4);
  check('values are not silently corrected', (await b.ev(`${q('f-sets')}.value`)) === '0');
  check('nothing was added', (await trackNames()).length === 3);
  check('Start disabled while editing', await dis('btn-start'));
  await fill({ name: 'Plank', sets: '2', target: '30 s', restSeconds: '5' });
  check('valid exercise added at the end', JSON.stringify(await trackNames()) === JSON.stringify(['Barbell Squat', 'Bench Press', 'Seated Row', 'Plank']));
  check('menu saved to localStorage', (await saved()).menu.length === 4);

  await click('row-edit-0');
  await fill({ name: 'Front Squat', sets: '1' });
  check('edit updates name', (await trackNames())[0] === 'Front Squat');
  await click('row-down-0');
  check('move down', JSON.stringify((await trackNames()).slice(0, 2)) === JSON.stringify(['Bench Press', 'Front Squat']));
  check('focus follows moved row', await b.ev(`document.activeElement.id === 'row-down-1'`));
  await click('row-up-1');
  check('move up', (await trackNames())[0] === 'Front Squat');
  check('first row cannot move up; last cannot move down', (await dis('row-up-0')) && (await dis('row-down-3')));
  await click('row-del-1');
  check('delete removes one', JSON.stringify(await trackNames()) === JSON.stringify(['Front Squat', 'Seated Row', 'Plank']));
  await reload();
  check('edited menu persists after reload', JSON.stringify(await trackNames()) === JSON.stringify(['Front Squat', 'Seated Row', 'Plank']));

  // Max 12, empty menu blocks start
  await b.ev(`(() => { const d = JSON.parse(localStorage.getItem('gymamp'));
    d.menu = Array.from({length: 12}, (_, i) => ({ id: 'm' + i, name: 'Ex ' + i, sets: 1, target: '', restSeconds: 5 }));
    localStorage.setItem('gymamp', JSON.stringify(d)); })()`);
  await reload();
  check('Add disabled at 12 exercises', await dis('btn-add'));
  await b.ev(`(() => { const d = JSON.parse(localStorage.getItem('gymamp')); d.menu = []; localStorage.setItem('gymamp', JSON.stringify(d)); })()`);
  await reload();
  await click('btn-start');
  check('empty menu: Start refused with message', (await phase()) === 'idle' && (await text('notice')).includes('at least one'), await text('notice'));

  // Restore demo (confirm stubbed to true)
  await b.ev('window.confirm = () => true');
  await click('btn-reset');
  check('restore demo', (await trackNames()).length === 3 && (await trackNames())[0] === 'Barbell Squat');

  // ---- Lock during session ----
  await click('btn-start');
  check('session: Add/Restore disabled, row actions hidden, lock note',
    (await dis('btn-add')) && (await dis('btn-reset')) && (await b.ev(`document.querySelectorAll('.row-actions').length`)) === 0
    && (await text('menu-note')).includes('locked'));
  check('session snapshot saved', (await saved()).session.phase === 'working');

  // ---- No per-second writes while resting ----
  await click('btn-set');
  await b.ev(`(() => { window.__writes = 0; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (...a) { window.__writes++; return o.apply(this, a); }; })()`);
  await sleep(2600);
  check('no localStorage writes during 2.6 s of rest', (await b.ev('window.__writes')) === 0, String(await b.ev('window.__writes')));

  // ---- Restore: resting with original deadline ----
  const deadline = (await saved()).session.restDeadline;
  await reload();
  check('reload: recovery panel shown, not auto-started', !(await hidden('recover')) && (await phase()) === 'idle');
  check('reload: Start disabled until choice', await dis('btn-start'));
  await click('btn-recover-resume');
  check('resume resting keeps saved deadline', (await phase()) === 'resting' && (await saved()).session.restDeadline === deadline);

  // ---- Restore: paused stays paused ----
  await click('btn-pause');
  const remaining = (await saved()).session.restRemainingMs;
  await sleep(1200);
  await reload();
  await click('btn-recover-resume');
  check('resume paused stays paused with same remaining', (await phase()) === 'paused' && (await saved()).session.restRemainingMs === remaining);

  // ---- Restore: expired rest advances once ----
  await click('btn-pause'); // back to resting
  await b.ev(`(() => { const d = JSON.parse(localStorage.getItem('gymamp')); d.session.restDeadline = Date.now() - 3600000; localStorage.setItem('gymamp', JSON.stringify(d)); })()`);
  await reload();
  await click('btn-recover-resume');
  const s1 = await saved();
  check('expired rest on resume: working, set 2, no extra sets', (await phase()) === 'working' && s1.session.done[0] === 1 && (await text('setinfo')) === '2 / 4', await text('setinfo'));

  // ---- Restore: working ----
  await reload();
  await click('btn-recover-resume');
  check('resume working', (await phase()) === 'working' && (await text('setinfo')) === '2 / 4');

  // ---- Discard ----
  await reload();
  await click('btn-recover-discard');
  check('discard: idle, session cleared, not in history', (await phase()) === 'idle' && (await saved()).session === null && (await saved()).history.length === 0);

  // ---- Completed session goes to history and survives reload ----
  await startAndSkipTo(9); await click('btn-set');
  check('completed', (await phase()) === 'completed');
  await reload();
  check('history survives reload, no recovery for completed', (await saved()).history.length === 1 && (await hidden('recover')) && (await text('summary')).includes('10 of 10'), await text('summary'));

  // ---- Corrupt data ----
  await b.ev(`localStorage.setItem('gymamp', '{oops')`);
  await reload();
  check('corrupt: page renders demo, alert + reset shown', (await trackNames()).length === 3 && !(await hidden('alerts')) && !(await hidden('btn-resetdata')));
  await click('btn-add'); await fill({ name: 'Temp', sets: '1', target: '', restSeconds: '5' });
  check('corrupt: bad record not overwritten before reset', (await b.ev(`localStorage.getItem('gymamp')`)) === '{oops');
  await click('btn-resetdata');
  check('reset: alert hidden, valid data saved', (await hidden('alerts')) && (await saved()).version === 1);

  // ---- Incompatible version ----
  await b.ev(`localStorage.setItem('gymamp', JSON.stringify({ version: 99, foo: 1 }))`);
  await reload();
  check('incompatible version: handled like damaged data', !(await hidden('alerts')) && (await text('alert-text')).includes('incompatible'));
  await click('btn-resetdata');

  // ---- Save failure ----
  const { result } = await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); };`,
  });
  await reload();
  await click('btn-start');
  check('save failure: warning shown, session continues', !(await hidden('alerts')) && (await text('alert-text')).includes('Could not save') && (await phase()) === 'working');
  await click('btn-set');
  check('save failure: can still complete a set', (await phase()) === 'resting');
  await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: result.identifier });

  // ---- Language toggle ----
  await fresh();
  await click('btn-lang');
  check('zh-Hant: labels switch', (await text('btn-set')) === '完成一組' && (await text('status')) === '就緒' && (await b.ev('document.documentElement.lang')) === 'zh-Hant');
  await reload();
  check('zh-Hant persists', (await text('btn-start')) === '開始');
  await click('btn-lang');
  check('back to English', (await text('btn-start')) === 'Start');
} catch (e) { check('script error', false, String(e?.stack ?? e)); }
b.close(); done();
