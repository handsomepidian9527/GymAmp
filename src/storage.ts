// Versioned localStorage persistence. Never throws to callers; reports problems instead.
import type { Exercise, Session } from './logic';
import { isValidExercise, LIMITS } from './menu';
import { isLang, type Lang } from './i18n';

export const STORAGE_KEY = 'gymamp';
export const VERSION = 1;
export const HISTORY_MAX = 10;

export interface HistoryEntry {
  menuName: string;
  startedAt: number;
  completedAt: number;
  items: { name: string; done: number; sets: number }[];
}

export interface SavedData {
  version: typeof VERSION;
  menuName: string;
  menu: Exercise[];
  /** Only active sessions (working/resting/paused) are stored. */
  session: Session | null;
  history: HistoryEntry[];
  sound: boolean;
  lang: Lang;
}

export type LoadProblem = 'none' | 'corrupt' | 'incompatible' | 'unavailable';

/** The subset of Storage we use, so tests can pass a fake. */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const int = (v: unknown): v is number => Number.isInteger(v);

export function isValidSession(x: unknown): x is Session {
  if (typeof x !== 'object' || x === null) return false;
  const s = x as Record<string, unknown>;
  if (s.phase !== 'working' && s.phase !== 'resting' && s.phase !== 'paused') return false;
  if (typeof s.menuName !== 'string') return false;
  if (!Array.isArray(s.snapshot) || s.snapshot.length < 1 || s.snapshot.length > LIMITS.menuMax) return false;
  if (!s.snapshot.every(isValidExercise)) return false;
  const snap = s.snapshot as Exercise[];
  if (!int(s.exIndex) || s.exIndex < 0 || s.exIndex >= snap.length) return false;
  if (!Array.isArray(s.done) || s.done.length !== snap.length) return false;
  if (!s.done.every((d, i) => int(d) && d >= 0 && d <= snap[i].sets)) return false;
  if (!num(s.startedAt)) return false;
  if (s.completedAt !== null) return false;
  if (s.phase === 'resting' && !(num(s.restDeadline) && s.pausedFrom === null)) return false;
  if (s.phase === 'working' && !(s.restDeadline === null && s.pausedFrom === null)) return false;
  if (s.phase === 'paused') {
    if (s.pausedFrom === 'resting') { if (!num(s.restRemainingMs) || s.restRemainingMs < 0) return false; }
    else if (s.pausedFrom !== 'working') return false;
  }
  return true;
}

function isValidHistory(x: unknown): x is HistoryEntry {
  if (typeof x !== 'object' || x === null) return false;
  const h = x as Record<string, unknown>;
  return typeof h.menuName === 'string' && num(h.startedAt) && num(h.completedAt)
    && Array.isArray(h.items) && h.items.every((i) => typeof i === 'object' && i !== null
      && typeof (i as Record<string, unknown>).name === 'string'
      && int((i as Record<string, unknown>).done) && int((i as Record<string, unknown>).sets));
}

export function defaults(menuName: string, menu: Exercise[]): SavedData {
  return { version: VERSION, menuName, menu, session: null, history: [], sound: false, lang: 'en' };
}

/**
 * Load saved data. Any parse or shape problem returns defaults plus the reason,
 * so a bad record can never crash the page.
 */
export function load(kv: KV | null, fallback: () => SavedData): { data: SavedData; problem: LoadProblem } {
  if (!kv) return { data: fallback(), problem: 'unavailable' };
  let raw: string | null;
  try { raw = kv.getItem(STORAGE_KEY); } catch { return { data: fallback(), problem: 'unavailable' }; }
  if (raw === null) return { data: fallback(), problem: 'none' };
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { data: fallback(), problem: 'corrupt' }; }
  if (typeof parsed !== 'object' || parsed === null) return { data: fallback(), problem: 'corrupt' };
  const p = parsed as Record<string, unknown>;
  if (p.version !== VERSION) return { data: fallback(), problem: 'incompatible' };
  const ok = typeof p.menuName === 'string'
    && Array.isArray(p.menu) && p.menu.length <= LIMITS.menuMax && p.menu.every(isValidExercise)
    && (p.session === null || isValidSession(p.session))
    && Array.isArray(p.history) && p.history.every(isValidHistory)
    && typeof p.sound === 'boolean' && isLang(p.lang);
  if (!ok) return { data: fallback(), problem: 'corrupt' };
  const data = parsed as SavedData;
  return { data: { ...data, history: data.history.slice(0, HISTORY_MAX) }, problem: 'none' };
}

/** Returns false when the browser refuses to store (quota, private mode, disabled). */
export function save(kv: KV | null, data: SavedData): boolean {
  if (!kv) return false;
  try {
    kv.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clear(kv: KV | null): boolean {
  if (!kv) return false;
  try { kv.removeItem(STORAGE_KEY); return true; } catch { return false; }
}

export function addHistory(history: HistoryEntry[], s: Session): HistoryEntry[] {
  if (s.phase !== 'completed' || s.startedAt === null || s.completedAt === null) return history;
  const entry: HistoryEntry = {
    menuName: s.menuName,
    startedAt: s.startedAt,
    completedAt: s.completedAt,
    items: s.snapshot.map((e, i) => ({ name: e.name, done: s.done[i], sets: e.sets })),
  };
  return [entry, ...history].slice(0, HISTORY_MAX);
}

/** Get localStorage if the browser allows touching it at all. */
export function browserKV(): KV | null {
  try { return window.localStorage; } catch { return null; }
}
