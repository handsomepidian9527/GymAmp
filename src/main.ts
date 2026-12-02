import { demoMenu, DEMO_NAME } from './demo';
import { applyStatic, getLang, setLang, t, type Key } from './i18n';
import * as L from './logic';
import { emptyDraft, LIMITS, move, newId, removeAt, toDraft, validateDraft, validateMenu, type Draft, type FieldErrors } from './menu';
import { beep, unlock } from './sound';
import * as S from './storage';

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};

const el = {
  led: $('led'), status: $('status'), exercise: $('exercise'), setinfo: $('setinfo'),
  clock: $('clock'), notice: $('notice'), playlist: $('playlist'), summary: $('summary'),
  recent: $('recent'), cassette: $('cassette'), menuNote: $('menu-note'),
  alerts: $('alerts'), alertText: $('alert-text'), resetData: $<HTMLButtonElement>('btn-resetdata'),
  recover: $('recover'), recoverDetail: $('recover-detail'),
  recoverResume: $<HTMLButtonElement>('btn-recover-resume'), recoverDiscard: $<HTMLButtonElement>('btn-recover-discard'),
  start: $<HTMLButtonElement>('btn-start'), set: $<HTMLButtonElement>('btn-set'),
  pause: $<HTMLButtonElement>('btn-pause'), skip: $<HTMLButtonElement>('btn-skip'),
  end: $<HTMLButtonElement>('btn-end'), add: $<HTMLButtonElement>('btn-add'), reset: $<HTMLButtonElement>('btn-reset'),
  sound: $<HTMLButtonElement>('btn-sound'), lang: $<HTMLButtonElement>('btn-lang'),
  confirm: $<HTMLDialogElement>('confirm'),
};

// ---------- State ----------
const kv = S.browserKV();
const fallback = () => S.defaults(DEMO_NAME, demoMenu());
const loaded = S.load(kv, fallback);
let data: S.SavedData = loaded.data;
let session: L.Session = L.initialSession();
/** A saved active session waiting for the user to choose Resume or Discard. */
let pending: L.Session | null = data.session;
/** Damaged or incompatible data: do not overwrite it until the user resets. */
let holdSaves = loaded.problem === 'corrupt' || loaded.problem === 'incompatible';
let saveOk = loaded.problem !== 'unavailable';
let timerId: number | null = null;
let notice = '';
let editing: { index: number | 'new'; draft: Draft; errors: FieldErrors } | null = null;

setLang(data.lang);

const isActive = (s: L.Session) => s.phase === 'working' || s.phase === 'resting' || s.phase === 'paused';
const locked = () => isActive(session) || pending !== null;

// ---------- Persistence: called on actions and state changes only, never per tick ----------
function persist(): void {
  if (holdSaves) return;
  data.session = isActive(session) ? session : pending;
  saveOk = S.save(kv, data);
}

// ---------- Formatting ----------
function fmtClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function fmtDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return h > 0 ? t('durHms', { h, m, s }) : t('durMs', { m, s });
}
const fmtDate = (ms: number) => new Date(ms).toLocaleString(getLang());

function nextUp(s: L.Session): string {
  const ex = s.snapshot[s.exIndex];
  if (s.done[s.exIndex] >= ex.sets) {
    const n = s.snapshot[s.exIndex + 1];
    return n ? t('setOf', { name: n.name, n: 1, total: n.sets }) : '';
  }
  return t('setOf', { name: ex.name, n: s.done[s.exIndex] + 1, total: ex.sets });
}

// ---------- Transitions ----------
function commit(next: L.Session, message = ''): void {
  if (next === session && !message) return;
  const prev = session;
  session = next;
  notice = message;
  if (prev.phase !== 'completed' && next.phase === 'completed') {
    data.history = S.addHistory(data.history, next);
  }
  persist();
  render();
}

function onStart(): void {
  if (pending) return;
  const err = validateMenu(data.menu);
  if (err) { notice = t(err); render(); return; }
  commit(L.start(session, data.menuName, data.menu, Date.now()));
}

function restOver(next: L.Session): void {
  let msg = t('restOver', { x: nextUp(next) });
  if (data.sound && !beep()) msg += ' ' + t('soundFailed');
  commit(next, msg);
}

// ---------- Rendering ----------
function make<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}

function renderAlerts(): void {
  const msgs: string[] = [];
  if (holdSaves) msgs.push(t('badData'), t('badDataHold'));
  else if (!saveOk) msgs.push(t('saveFailed'));
  el.alerts.hidden = msgs.length === 0;
  el.alertText.textContent = msgs.join(' ');
  el.resetData.hidden = !holdSaves;
}

function renderRecover(): void {
  el.recover.hidden = pending === null;
  if (!pending) return;
  const ex = pending.snapshot[pending.exIndex];
  el.recoverDetail.textContent = `${pending.menuName} · ${ex.name} · ${t(pending.phase as Key)}`;
}

const FIELDS: { key: keyof Draft; label: Key; numeric: boolean }[] = [
  { key: 'name', label: 'fName', numeric: false },
  { key: 'sets', label: 'fSets', numeric: true },
  { key: 'target', label: 'fTarget', numeric: false },
  { key: 'restSeconds', label: 'fRest', numeric: true },
];

function editorRow(): HTMLLIElement {
  const ed = editing!;
  const form = make('form', { className: 'editor', noValidate: true });
  const grid = make('div', { className: 'grid' });
  for (const f of FIELDS) {
    const id = `f-${f.key}`;
    const input = document.createElement('input');
    input.id = id;
    input.name = f.key;
    input.value = ed.draft[f.key];
    input.type = 'text';
    input.autocomplete = 'off';
    input.inputMode = f.numeric ? 'numeric' : 'text';
    input.addEventListener('input', () => { ed.draft[f.key] = input.value; });
    const label = document.createElement('label');
    label.htmlFor = id;
    label.append(t(f.label), input);
    const errKey = ed.errors[f.key];
    if (errKey) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', `${id}-err`);
      label.append(make('p', { className: 'err', id: `${id}-err` }, t(errKey)));
    }
    if (f.key === 'name' || f.key === 'target') form.append(label); else grid.append(label);
  }
  form.insertBefore(grid, form.children[1] ?? null);
  const actions = make('div', { className: 'key-row' },
    make('button', { type: 'submit', className: 'key accent' }, t('save')),
    make('button', { type: 'button', className: 'key', onclick: () => { editing = null; render(); el.add.focus(); } }, t('cancel')),
  );
  form.append(actions);
  form.addEventListener('submit', (e) => { e.preventDefault(); saveEditor(); });
  return make('li', { className: 'track editing' }, form);
}

function saveEditor(): void {
  if (!editing || locked()) return;
  const r = validateDraft(editing.draft);
  if (!r.ok) {
    editing.errors = r.errors;
    render();
    const first = FIELDS.find((f) => r.errors[f.key]);
    if (first) document.getElementById(`f-${first.key}`)?.focus();
    return;
  }
  const { index } = editing;
  if (index === 'new') {
    if (data.menu.length >= LIMITS.menuMax) return;
    data.menu = [...data.menu, { id: newId(), ...r.value }];
  } else {
    data.menu = data.menu.map((e, i) => (i === index ? { ...e, ...r.value } : e));
  }
  data.menuName = t('menuName');
  editing = null;
  notice = '';
  persist();
  render();
  el.add.focus();
}

function openEditor(index: number | 'new'): void {
  if (locked()) return;
  editing = { index, draft: index === 'new' ? emptyDraft() : toDraft(data.menu[index]), errors: {} };
  render();
  document.getElementById('f-name')?.focus();
}

function editMenu(next: L.Exercise[], focusId?: string): void {
  if (locked()) return;
  data.menu = next;
  data.menuName = t('menuName');
  persist();
  render();
  if (focusId) document.getElementById(focusId)?.focus();
}

function renderPlaylist(): void {
  const active = isActive(session);
  const list = active ? session.snapshot : data.menu;
  const canEdit = !locked() && editing === null;
  const rows: HTMLLIElement[] = list.map((ex, i) => {
    if (editing && editing.index === i) return editorRow();
    const li = make('li', { className: 'track' + (active && i === session.exIndex ? ' current' : '') });
    const meta = t('trackMeta', { sets: ex.sets, rest: ex.restSeconds })
      + (active ? t('trackDone', { d: session.done[i], s: ex.sets }) : '');
    li.append(
      make('span', { className: 'n' }, String(i + 1)),
      make('div', { className: 't' }, make('b', {}, ex.name), make('small', {}, ex.target || t('noTarget'))),
      make('span', { className: 'm' }, meta),
    );
    if (canEdit) {
      const btn = (key: Key, idSuffix: string, disabled: boolean, onclick: () => void, glyph: string) => {
        const b = make('button', { type: 'button', className: 'key mini', id: `row-${idSuffix}-${i}`, disabled, onclick }, glyph);
        b.setAttribute('aria-label', `${t(key)}: ${ex.name}`);
        b.title = t(key);
        return b;
      };
      const actions = make('div', { className: 'row-actions' },
        btn('edit', 'edit', false, () => openEditor(i), t('edit')),
        btn('moveUp', 'up', i === 0, () => editMenu(move(data.menu, i, -1), `row-up-${i - 1}`), '↑'),
        btn('moveDown', 'down', i === list.length - 1, () => editMenu(move(data.menu, i, 1), `row-down-${i + 1}`), '↓'),
        btn('delete', 'del', false, () => editMenu(removeAt(data.menu, i)), t('delete')),
      );
      actions.setAttribute('role', 'group');
      actions.setAttribute('aria-label', t('rowActions', { name: ex.name }));
      li.append(actions);
    }
    return li;
  });
  if (editing && editing.index === 'new') rows.push(editorRow());
  el.playlist.replaceChildren(...rows);

  el.add.disabled = !canEdit || data.menu.length >= LIMITS.menuMax;
  el.reset.disabled = locked() || editing !== null;
  if (locked()) el.menuNote.textContent = t('locked');
  else if (data.menu.length === 0) el.menuNote.textContent = t('errMenuEmpty');
  else if (data.menu.length >= LIMITS.menuMax) el.menuNote.textContent = t('errMenuFull');
  else el.menuNote.textContent = '';
}

function renderLog(): void {
  const last = data.history[0];
  if (!last) {
    el.summary.replaceChildren(make('p', { className: 'empty' }, t('summaryEmpty')));
  } else {
    const done = last.items.reduce((a, i) => a + i.done, 0);
    const planned = last.items.reduce((a, i) => a + i.sets, 0);
    const rows: [string, string][] = [
      [t('sumMenu'), last.menuName],
      [t('sumStarted'), fmtDate(last.startedAt)],
      [t('sumFinished'), fmtDate(last.completedAt)],
      [t('sumElapsed'), fmtDuration(last.completedAt - last.startedAt)],
      [t('sumSets'), t('sumSetsValue', { a: done, b: planned })],
      ...last.items.map((i): [string, string] => [i.name, t('sumExercise', { d: i.done, s: i.sets })]),
    ];
    const dl = make('dl');
    for (const [k, v] of rows) dl.append(make('dt', {}, k), make('dd', {}, v));
    el.summary.replaceChildren(dl);
  }
  el.recent.replaceChildren(...(data.history.length === 0
    ? [make('li', { className: 'empty' }, t('recentEmpty'))]
    : data.history.map((h) => make('li', {}, t('recentLine', {
      menu: h.menuName, date: fmtDate(h.completedAt),
      sets: h.items.reduce((a, i) => a + i.done, 0), dur: fmtDuration(h.completedAt - h.startedAt),
    })))));
}

function render(): void {
  const now = Date.now();
  const p = session.phase;
  const ex = session.snapshot[session.exIndex] ?? data.menu[0];
  el.led.dataset.led = p;
  el.status.dataset.phase = p;
  el.status.textContent = t(p);
  const planned = session.snapshot.reduce((a, e) => a + e.sets, 0);
  el.cassette.style.setProperty('--p', String(planned ? L.totalSetsDone(session) / planned : 0));

  if (p === 'completed') el.exercise.textContent = t('workoutComplete');
  else el.exercise.textContent = ex ? ex.name : '—';
  if (p === 'idle') el.setinfo.textContent = ex ? `– / ${ex.sets}` : '–';
  else if (p === 'completed') el.setinfo.textContent = t('allDone');
  else if (p === 'working' || (p === 'paused' && session.pausedFrom === 'working')) {
    el.setinfo.textContent = t('setCurrent', { n: session.done[session.exIndex] + 1, total: ex.sets });
  } else el.setinfo.textContent = t('setDone', { n: session.done[session.exIndex], total: ex.sets });
  el.clock.textContent = fmtClock(L.restRemaining(session, now));

  const inRest = p === 'resting' || (p === 'paused' && session.pausedFrom === 'resting');
  const upNext = inRest ? nextUp(session) : '';
  el.notice.textContent = notice || (upNext ? t('next', { x: upNext }) : '');

  const blocked = pending !== null;
  el.start.disabled = blocked || editing !== null || !(p === 'idle' || p === 'completed');
  el.start.textContent = p === 'completed' ? t('startAgain') : t('start');
  el.set.disabled = p !== 'working';
  el.pause.disabled = !isActive(session);
  el.pause.textContent = p === 'paused' ? t('resume') : t('pause');
  el.skip.disabled = p !== 'resting';
  el.end.disabled = !isActive(session);
  el.sound.textContent = data.sound ? t('soundOn') : t('soundOff');
  el.sound.setAttribute('aria-pressed', String(data.sound));

  renderAlerts();
  renderRecover();
  renderPlaylist();
  renderLog();
  syncTimer();
  keepFocus();
}

/** If the focused key just became disabled (or vanished), move focus to the key that makes sense next. */
function keepFocus(): void {
  const a = document.activeElement;
  const lost = !a || a === document.body || (a instanceof HTMLButtonElement && a.disabled);
  if (!lost || el.confirm.open) return;
  const p = session.phase;
  const target = pending ? el.recoverResume
    : p === 'working' ? el.set
    : p === 'resting' ? el.skip
    : p === 'paused' ? el.pause
    : null;
  // Only steer focus from a control the user was operating; don't grab it on page load.
  if (target && a !== document.body) target.focus({ preventScroll: true });
  else if (target && a === document.body && lastKeyWasKeyboard) target.focus({ preventScroll: true });
}

let lastKeyWasKeyboard = false;
document.addEventListener('keydown', () => { lastKeyWasKeyboard = true; }, true);
document.addEventListener('pointerdown', () => { lastKeyWasKeyboard = false; }, true);

/** One interval at most, and only while resting. */
function syncTimer(): void {
  if (session.phase === 'resting') {
    if (timerId === null) timerId = window.setInterval(onTick, 250);
  } else if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function onTick(): void {
  const after = L.tick(session, Date.now());
  if (after !== session) restOver(after);
  else el.clock.textContent = fmtClock(L.restRemaining(session, Date.now()));
}

// ---------- Events ----------
el.start.addEventListener('click', onStart);
el.set.addEventListener('click', () => commit(L.completeSet(session, Date.now())));
el.skip.addEventListener('click', () => commit(L.skipRest(session)));
el.pause.addEventListener('click', () => {
  const now = Date.now();
  commit(session.phase === 'paused' ? L.resume(session, now) : L.pause(session, now));
});
el.end.addEventListener('click', () => { if (!el.end.disabled) el.confirm.showModal(); });
el.confirm.addEventListener('close', () => {
  if (el.confirm.returnValue === 'end') commit(L.endSession(session), t('ended'));
  el.confirm.returnValue = '';
});

el.recoverResume.addEventListener('click', () => {
  if (!pending) return;
  const restored = pending;
  pending = null;
  session = restored;
  // An expired rest advances once to the next working set; it never completes sets.
  const after = L.tick(restored, Date.now());
  if (after !== restored) restOver(after);
  else { persist(); render(); }
  el.set.focus();
});
el.recoverDiscard.addEventListener('click', () => {
  pending = null;
  session = L.initialSession();
  notice = t('discarded');
  persist();
  render();
  el.start.focus();
});

el.resetData.addEventListener('click', () => {
  S.clear(kv);
  data = { ...fallback(), lang: data.lang };
  session = L.initialSession();
  pending = null;
  editing = null;
  holdSaves = false;
  notice = t('resetDone');
  persist();
  render();
});

el.add.addEventListener('click', () => openEditor('new'));
el.reset.addEventListener('click', () => {
  if (locked() || !window.confirm(t('confirmRestore'))) return;
  data.menu = demoMenu();
  data.menuName = DEMO_NAME;
  persist();
  render();
});

el.lang.addEventListener('click', () => {
  data.lang = getLang() === 'en' ? 'zh-Hant' : 'en';
  setLang(data.lang);
  applyStatic();
  persist();
  render();
});

el.sound.addEventListener('click', async () => {
  data.sound = !data.sound;
  persist();
  render();
  if (data.sound && !(await unlock())) { notice = t('soundFailed'); render(); }
});
// Browsers need a user gesture before audio. Re-unlock after reloads when sound is on.
document.addEventListener('pointerdown', () => { if (data.sound) void unlock(); }, { passive: true });

// Recalculate immediately when the tab becomes visible again.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') onTick();
});

applyStatic();
render();
