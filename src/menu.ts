// Menu validation and editing helpers. Pure: no DOM, no storage.
import type { Exercise } from './logic';
import type { Key } from './i18n';

export const LIMITS = {
  nameMax: 60, targetMax: 60, setsMin: 1, setsMax: 10, restMin: 5, restMax: 600, menuMin: 1, menuMax: 12,
} as const;

/** Raw form input. Numbers arrive as strings so bad input is never silently coerced. */
export interface Draft {
  name: string;
  sets: string;
  target: string;
  restSeconds: string;
}

export type FieldErrors = Partial<Record<keyof Draft, Key>>;

function strictInt(v: string): number | null {
  const s = v.trim();
  return /^\d+$/.test(s) ? Number(s) : null;
}

/** Character count that treats emoji / surrogate pairs as one character. */
function len(s: string): number {
  return [...s].length;
}

export function validateDraft(d: Draft): { ok: true; value: Omit<Exercise, 'id'> } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const name = d.name.trim();
  const target = d.target.trim();
  const sets = strictInt(d.sets);
  const rest = strictInt(d.restSeconds);
  if (len(name) < 1 || len(name) > LIMITS.nameMax) errors.name = 'errName';
  if (sets === null || sets < LIMITS.setsMin || sets > LIMITS.setsMax) errors.sets = 'errSets';
  if (len(target) > LIMITS.targetMax) errors.target = 'errTarget';
  if (rest === null || rest < LIMITS.restMin || rest > LIMITS.restMax) errors.restSeconds = 'errRest';
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, sets: sets!, target, restSeconds: rest! } };
}

export function isValidExercise(x: unknown): x is Exercise {
  if (typeof x !== 'object' || x === null) return false;
  const e = x as Record<string, unknown>;
  return typeof e.id === 'string' && e.id.length > 0
    && typeof e.name === 'string' && e.name.trim() === e.name && len(e.name) >= 1 && len(e.name) <= LIMITS.nameMax
    && Number.isInteger(e.sets) && (e.sets as number) >= LIMITS.setsMin && (e.sets as number) <= LIMITS.setsMax
    && typeof e.target === 'string' && len(e.target) <= LIMITS.targetMax
    && Number.isInteger(e.restSeconds) && (e.restSeconds as number) >= LIMITS.restMin && (e.restSeconds as number) <= LIMITS.restMax;
}

/** Returns an error key if the menu cannot be started, else null. */
export function validateMenu(menu: unknown[]): Key | null {
  if (menu.length < LIMITS.menuMin) return 'errMenuEmpty';
  if (menu.length > LIMITS.menuMax) return 'errMenuFull';
  if (!menu.every(isValidExercise)) return 'errMenuInvalid';
  return null;
}

export function toDraft(e: Exercise): Draft {
  return { name: e.name, sets: String(e.sets), target: e.target, restSeconds: String(e.restSeconds) };
}

export function emptyDraft(): Draft {
  return { name: '', sets: '3', target: '', restSeconds: '60' };
}

let seq = 0;
export function newId(now: number = Date.now()): string {
  seq += 1;
  return `ex-${now.toString(36)}-${seq.toString(36)}`;
}

export function move<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return list;
  const next = list.slice();
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export function removeAt<T>(list: T[], index: number): T[] {
  if (index < 0 || index >= list.length) return list;
  return list.filter((_, i) => i !== index);
}
