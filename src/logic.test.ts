import { describe, expect, it } from 'vitest';
import {
  completeSet, elapsedMs, endSession, initialSession, pause, restRemaining, resume,
  skipRest, start, tick, totalSetsDone, type Exercise, type Session,
} from './logic';

const menu: Exercise[] = [
  { id: 'a', name: 'A', sets: 2, target: '', restSeconds: 10 },
  { id: 'b', name: 'B', sets: 1, target: '', restSeconds: 20 },
];
const T0 = 1_000_000;
const begin = (): Session => start(initialSession(), 'Test', menu, T0);

describe('start', () => {
  it('enters working on the first exercise with a snapshot', () => {
    const s = begin();
    expect(s.phase).toBe('working');
    expect(s.exIndex).toBe(0);
    expect(s.done).toEqual([0, 0]);
    menu[0].name = 'changed';
    expect(s.snapshot[0].name).toBe('A');
    menu[0].name = 'A';
  });
  it('is ignored while a session is running', () => {
    const s = begin();
    expect(start(s, 'x', menu, T0 + 5)).toBe(s);
  });
});

describe('completeSet', () => {
  it('adds one set and rests; a second rapid call is ignored', () => {
    const a = completeSet(begin(), T0 + 1);
    const b = completeSet(a, T0 + 2);
    expect(a.phase).toBe('resting');
    expect(a.done[0]).toBe(1);
    expect(b).toBe(a);
    expect(totalSetsDone(b)).toBe(1);
  });
  it('rests after the last set of a non-final exercise, then goes to the next exercise', () => {
    let s = completeSet(begin(), T0);
    s = skipRest(s);
    expect(s.exIndex).toBe(0);
    s = completeSet(s, T0 + 100);
    expect(s.phase).toBe('resting');
    expect(s.restDeadline).toBe(T0 + 100 + 10_000);
    s = tick(s, T0 + 100 + 10_000);
    expect(s.phase).toBe('working');
    expect(s.exIndex).toBe(1);
  });
  it('finishes immediately after the very last set, with no rest', () => {
    let s = completeSet(begin(), T0);
    s = skipRest(s);
    s = completeSet(s, T0 + 1);
    s = skipRest(s);
    s = completeSet(s, T0 + 5000);
    expect(s.phase).toBe('completed');
    expect(s.restDeadline).toBeNull();
    expect(s.completedAt).toBe(T0 + 5000);
    expect(s.done).toEqual([2, 1]);
  });
});

describe('pause and resume', () => {
  it('keeps remaining rest time and rebuilds the deadline on resume', () => {
    let s = completeSet(begin(), T0);
    s = pause(s, T0 + 4000);
    expect(s.phase).toBe('paused');
    expect(restRemaining(s, T0 + 999_999)).toBe(6000);
    expect(tick(s, T0 + 999_999)).toBe(s);
    s = resume(s, T0 + 50_000);
    expect(s.phase).toBe('resting');
    expect(s.restDeadline).toBe(T0 + 56_000);
  });
  it('resumes working when paused during a set', () => {
    const s = resume(pause(begin(), T0 + 10), T0 + 20);
    expect(s.phase).toBe('working');
  });
});

describe('skipRest', () => {
  it('ends rest without adding a set', () => {
    const rested = completeSet(begin(), T0);
    const s = skipRest(rested);
    expect(s.phase).toBe('working');
    expect(totalSetsDone(s)).toBe(1);
  });
});

describe('rest timeout', () => {
  it('advances once to working and never completes later sets', () => {
    const rested = completeSet(begin(), T0);
    const s = tick(rested, T0 + 10 * 60_000);
    expect(s.phase).toBe('working');
    expect(totalSetsDone(s)).toBe(1);
    expect(tick(s, T0 + 20 * 60_000)).toBe(s);
  });
  it('does nothing before the deadline', () => {
    const rested = completeSet(begin(), T0);
    expect(tick(rested, T0 + 9_999)).toBe(rested);
  });
});

describe('invalid operations are ignored', () => {
  const idle = initialSession();
  it('idle', () => {
    expect(completeSet(idle, T0)).toBe(idle);
    expect(pause(idle, T0)).toBe(idle);
    expect(resume(idle, T0)).toBe(idle);
    expect(skipRest(idle)).toBe(idle);
    expect(endSession(idle)).toBe(idle);
  });
  it('working cannot skip rest, resume or tick', () => {
    const w = begin();
    expect(skipRest(w)).toBe(w);
    expect(resume(w, T0)).toBe(w);
    expect(tick(w, T0 + 1e9)).toBe(w);
  });
  it('resting cannot complete a set', () => {
    const r = completeSet(begin(), T0);
    expect(completeSet(r, T0 + 1)).toBe(r);
  });
  it('paused cannot complete a set or skip rest', () => {
    const p = pause(begin(), T0);
    expect(completeSet(p, T0)).toBe(p);
    expect(skipRest(p)).toBe(p);
  });
  it('completed accepts nothing but start', () => {
    let s = completeSet(begin(), T0);
    s = skipRest(s); s = completeSet(s, T0); s = skipRest(s); s = completeSet(s, T0);
    expect(s.phase).toBe('completed');
    expect(completeSet(s, T0)).toBe(s);
    expect(pause(s, T0)).toBe(s);
    expect(endSession(s)).toBe(s);
    expect(start(s, 'again', menu, T0 + 1).phase).toBe('working');
  });
});

describe('endSession and elapsed', () => {
  it('returns to idle and is never completed', () => {
    const s = endSession(completeSet(begin(), T0));
    expect(s.phase).toBe('idle');
    expect(s.completedAt).toBeNull();
  });
  it('counts wall-clock time including pauses and freezes at completion', () => {
    let s = pause(begin(), T0 + 1000);
    expect(elapsedMs(s, T0 + 61_000)).toBe(61_000);
    s = resume(s, T0 + 61_000);
    s = completeSet(s, T0 + 62_000); s = skipRest(s);
    s = completeSet(s, T0 + 63_000); s = skipRest(s);
    s = completeSet(s, T0 + 64_000);
    expect(elapsedMs(s, T0 + 999_999)).toBe(64_000);
  });
});
