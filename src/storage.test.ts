import { describe, expect, it } from 'vitest';
import { completeSet, initialSession, pause, start, skipRest, tick, type Exercise } from './logic';
import { emptyDraft, move, removeAt, validateDraft, validateMenu } from './menu';
import { addHistory, clear, defaults, load, save, STORAGE_KEY, type KV } from './storage';

const menu: Exercise[] = [
  { id: 'a', name: 'A', sets: 2, target: '', restSeconds: 10 },
  { id: 'b', name: 'B', sets: 1, target: '', restSeconds: 20 },
];
const fb = () => defaults('Demo', menu);
const T0 = 1_000_000;

function memKV(init: Record<string, string> = {}): KV & { map: Map<string, string> } {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
}

describe('validateDraft', () => {
  const ok = { name: 'Squat', sets: '3', target: '8-12 reps', restSeconds: '90' };
  it('accepts valid input and trims text', () => {
    const r = validateDraft({ ...ok, name: '  Squat ' });
    expect(r.ok && r.value).toEqual({ name: 'Squat', sets: 3, target: '8-12 reps', restSeconds: 90 });
  });
  it('accepts the boundaries', () => {
    expect(validateDraft({ name: 'x'.repeat(60), sets: '10', target: 'y'.repeat(60), restSeconds: '600' }).ok).toBe(true);
    expect(validateDraft({ name: 'x', sets: '1', target: '', restSeconds: '5' }).ok).toBe(true);
  });
  it('rejects out-of-range and non-integer values without coercing', () => {
    const cases: [Partial<typeof ok>, string][] = [
      [{ name: '' }, 'name'], [{ name: '   ' }, 'name'], [{ name: 'x'.repeat(61) }, 'name'],
      [{ sets: '0' }, 'sets'], [{ sets: '11' }, 'sets'], [{ sets: '2.5' }, 'sets'], [{ sets: '3a' }, 'sets'], [{ sets: '' }, 'sets'],
      [{ target: 'y'.repeat(61) }, 'target'],
      [{ restSeconds: '4' }, 'restSeconds'], [{ restSeconds: '601' }, 'restSeconds'], [{ restSeconds: '-10' }, 'restSeconds'], [{ restSeconds: '1e2' }, 'restSeconds'],
    ];
    for (const [patch, field] of cases) {
      const r = validateDraft({ ...ok, ...patch });
      expect(r.ok, JSON.stringify(patch)).toBe(false);
      if (!r.ok) expect(Object.keys(r.errors)).toEqual([field]);
    }
  });
  it('empty draft is not valid until a name is entered', () => {
    expect(validateDraft(emptyDraft()).ok).toBe(false);
  });
});

describe('menu list helpers', () => {
  it('validateMenu enforces 1..12 and valid items', () => {
    expect(validateMenu([])).toBe('errMenuEmpty');
    expect(validateMenu(menu)).toBeNull();
    expect(validateMenu(Array.from({ length: 13 }, (_, i) => ({ ...menu[0], id: `x${i}` })))).toBe('errMenuFull');
    expect(validateMenu([{ ...menu[0], sets: 0 }])).toBe('errMenuInvalid');
  });
  it('move swaps neighbours and ignores moves past the ends', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 2, -1)).toEqual([1, 3, 2]);
    const l = [1, 2, 3];
    expect(move(l, 0, -1)).toBe(l);
    expect(move(l, 2, 1)).toBe(l);
  });
  it('removeAt deletes one item', () => {
    expect(removeAt([1, 2, 3], 1)).toEqual([1, 3]);
  });
});

describe('load', () => {
  it('returns defaults with no problem when nothing is saved', () => {
    const r = load(memKV(), fb);
    expect(r.problem).toBe('none');
    expect(r.data.menu).toEqual(menu);
  });
  it('round-trips saved data', () => {
    const kv = memKV();
    const d = { ...fb(), menuName: 'Mine', sound: true };
    expect(save(kv, d)).toBe(true);
    expect(load(kv, fb)).toEqual({ data: d, problem: 'none' });
  });
  it('reports corrupt JSON without throwing', () => {
    const r = load(memKV({ [STORAGE_KEY]: '{not json' }), fb);
    expect(r.problem).toBe('corrupt');
    expect(r.data.menu).toEqual(menu);
  });
  it('reports wrong shapes as corrupt', () => {
    const bad = [
      'null', '42', '"x"',
      JSON.stringify({ ...fb(), menu: [{ id: 'a', name: '', sets: 3, target: '', restSeconds: 60 }] }),
      JSON.stringify({ ...fb(), menu: 'nope' }),
      JSON.stringify({ ...fb(), history: [{}] }),
      JSON.stringify({ ...fb(), session: { phase: 'resting' } }),
      JSON.stringify({ ...fb(), lang: 'fr' }),
    ];
    for (const raw of bad) expect(load(memKV({ [STORAGE_KEY]: raw }), fb).problem, raw).toBe('corrupt');
  });
  it('reports a different version as incompatible', () => {
    const r = load(memKV({ [STORAGE_KEY]: JSON.stringify({ ...fb(), version: 2 }) }), fb);
    expect(r.problem).toBe('incompatible');
  });
  it('reports unavailable storage', () => {
    expect(load(null, fb).problem).toBe('unavailable');
    const throwing: KV = { getItem: () => { throw new Error('denied'); }, setItem: () => {}, removeItem: () => {} };
    expect(load(throwing, fb).problem).toBe('unavailable');
  });
});

describe('session restore', () => {
  const kv = memKV();
  const roundTrip = (s: ReturnType<typeof initialSession>) => {
    save(kv, { ...fb(), session: s });
    const r = load(kv, fb);
    expect(r.problem).toBe('none');
    return r.data.session!;
  };
  it('working', () => {
    const s = start(initialSession(), 'Demo', menu, T0);
    expect(roundTrip(s)).toEqual(s);
  });
  it('resting keeps the original deadline; an expired rest advances once on tick', () => {
    const s = completeSet(start(initialSession(), 'Demo', menu, T0), T0 + 1000);
    const r = roundTrip(s);
    expect(r.restDeadline).toBe(T0 + 11_000);
    const later = tick(r, T0 + 3_600_000);
    expect(later.phase).toBe('working');
    expect(later.done).toEqual([1, 0]);
  });
  it('paused stays paused with the remaining rest', () => {
    const s = pause(completeSet(start(initialSession(), 'Demo', menu, T0), T0), T0 + 4000);
    const r = roundTrip(s);
    expect(r.phase).toBe('paused');
    expect(r.restRemainingMs).toBe(6000);
  });
  it('rejects a session whose done count exceeds the planned sets', () => {
    const s = { ...start(initialSession(), 'Demo', menu, T0), done: [5, 0] };
    save(kv, { ...fb(), session: s });
    expect(load(kv, fb).problem).toBe('corrupt');
  });
});

describe('save failure and history', () => {
  it('save returns false when the browser refuses, and does not throw', () => {
    const full: KV = { getItem: () => null, setItem: () => { throw new DOMException('full', 'QuotaExceededError'); }, removeItem: () => {} };
    expect(save(full, fb())).toBe(false);
    expect(save(null, fb())).toBe(false);
  });
  it('clear removes the record', () => {
    const kv = memKV({ [STORAGE_KEY]: 'x' });
    expect(clear(kv)).toBe(true);
    expect(kv.map.has(STORAGE_KEY)).toBe(false);
  });
  it('keeps only the 10 most recent completed sessions, newest first', () => {
    const one: Exercise[] = [{ id: 'a', name: 'A', sets: 1, target: '', restSeconds: 10 }];
    let h: ReturnType<typeof addHistory> = [];
    for (let i = 0; i < 12; i++) {
      const done = completeSet(start(initialSession(), `S${i}`, one, i * 100), i * 100 + 50);
      h = addHistory(h, done);
    }
    expect(h).toHaveLength(10);
    expect(h[0].menuName).toBe('S11');
    expect(h[9].menuName).toBe('S2');
    expect(h[0].items).toEqual([{ name: 'A', done: 1, sets: 1 }]);
  });
  it('ignores sessions that are not completed', () => {
    const s = skipRest(completeSet(start(initialSession(), 'Demo', menu, T0), T0));
    expect(addHistory([], s)).toEqual([]);
  });
});
