// Pure workout state machine. No DOM, audio or localStorage. Time is always passed in.

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  target: string;
  restSeconds: number;
}

export type Phase = 'idle' | 'working' | 'resting' | 'paused' | 'completed';

export interface Session {
  phase: Phase;
  menuName: string;
  /** Menu snapshot taken at Start; never changes during a session. */
  snapshot: Exercise[];
  exIndex: number;
  /** Completed sets per exercise, same order as snapshot. */
  done: number[];
  /** Phase to return to on Resume (only while paused). */
  pausedFrom: 'working' | 'resting' | null;
  /** Epoch ms when the current rest ends (only while resting). */
  restDeadline: number | null;
  /** Remaining rest in ms (only while paused from resting). */
  restRemainingMs: number | null;
  startedAt: number | null;
  completedAt: number | null;
}

export function initialSession(): Session {
  return {
    phase: 'idle', menuName: '', snapshot: [], exIndex: 0, done: [],
    pausedFrom: null, restDeadline: null, restRemainingMs: null,
    startedAt: null, completedAt: null,
  };
}

/** Caller must pass an already validated, non-empty menu. */
export function start(s: Session, menuName: string, menu: Exercise[], now: number): Session {
  if (s.phase !== 'idle' && s.phase !== 'completed') return s;
  if (menu.length === 0) return s;
  const snapshot = menu.map((e) => ({ ...e }));
  return {
    ...initialSession(),
    phase: 'working',
    menuName,
    snapshot,
    done: snapshot.map(() => 0),
    startedAt: now,
  };
}

function isLastSetOverall(s: Session): boolean {
  const last = s.snapshot.length - 1;
  return s.exIndex === last && s.done[last] >= s.snapshot[last].sets;
}

export function completeSet(s: Session, now: number): Session {
  if (s.phase !== 'working') return s;
  const done = s.done.slice();
  done[s.exIndex] += 1;
  const next = { ...s, done };
  if (isLastSetOverall(next)) {
    return { ...next, phase: 'completed', completedAt: now, restDeadline: null, restRemainingMs: null };
  }
  return {
    ...next,
    phase: 'resting',
    restDeadline: now + s.snapshot[s.exIndex].restSeconds * 1000,
    restRemainingMs: null,
  };
}

/** Ends rest and moves to the next set or exercise. Never completes a set. */
function advanceFromRest(s: Session): Session {
  const ex = s.snapshot[s.exIndex];
  const exIndex = s.done[s.exIndex] >= ex.sets ? s.exIndex + 1 : s.exIndex;
  return { ...s, phase: 'working', exIndex, restDeadline: null, restRemainingMs: null, pausedFrom: null };
}

export function skipRest(s: Session): Session {
  if (s.phase !== 'resting') return s;
  return advanceFromRest(s);
}

/** Call from the UI timer. Advances at most once, however late it is. */
export function tick(s: Session, now: number): Session {
  if (s.phase !== 'resting' || s.restDeadline === null) return s;
  return now >= s.restDeadline ? advanceFromRest(s) : s;
}

export function pause(s: Session, now: number): Session {
  if (s.phase === 'working') return { ...s, phase: 'paused', pausedFrom: 'working' };
  if (s.phase === 'resting' && s.restDeadline !== null) {
    return {
      ...s, phase: 'paused', pausedFrom: 'resting',
      restRemainingMs: Math.max(0, s.restDeadline - now), restDeadline: null,
    };
  }
  return s;
}

export function resume(s: Session, now: number): Session {
  if (s.phase !== 'paused' || s.pausedFrom === null) return s;
  if (s.pausedFrom === 'working') return { ...s, phase: 'working', pausedFrom: null };
  return {
    ...s, phase: 'resting', pausedFrom: null,
    restDeadline: now + (s.restRemainingMs ?? 0), restRemainingMs: null,
  };
}

/** Confirmation is the UI's job. Ending never produces a completed session. */
export function endSession(s: Session): Session {
  if (s.phase === 'idle' || s.phase === 'completed') return s;
  return initialSession();
}

export function restRemaining(s: Session, now: number): number {
  if (s.phase === 'resting' && s.restDeadline !== null) return Math.max(0, s.restDeadline - now);
  if (s.phase === 'paused' && s.restRemainingMs !== null) return s.restRemainingMs;
  return 0;
}

/** Wall-clock time since start, including pauses and time away from the page. */
export function elapsedMs(s: Session, now: number): number {
  if (s.startedAt === null) return 0;
  return Math.max(0, (s.completedAt ?? now) - s.startedAt);
}

export function totalSetsDone(s: Session): number {
  return s.done.reduce((a, b) => a + b, 0);
}
