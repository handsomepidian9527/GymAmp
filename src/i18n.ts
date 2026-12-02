// UI strings. English is the default; zh-Hant must define every key (enforced by the type).

const en = {
  langToggle: '中文',
  langToggleLabel: 'Switch to Traditional Chinese',
  title: 'GymAmp – Set & Rest Player',
  tagline: 'set & rest player',
  player: 'Player',
  idle: 'Ready',
  working: 'Working',
  resting: 'Resting',
  paused: 'Paused',
  completed: 'Completed',
  setLabel: 'Set',
  restLabel: 'Rest',
  start: 'Start',
  startAgain: 'Start again',
  completeSet: 'Complete Set',
  pause: 'Pause',
  resume: 'Resume',
  skipRest: 'Skip Rest',
  endSession: 'End Session',
  playlist: 'Workout playlist',
  add: 'Add',
  restoreDemo: 'Restore demo',
  log: 'Session log',
  recent: 'Recent sessions',
  summaryEmpty: 'Finish a session to see its summary here.',
  recentEmpty: 'No completed sessions yet.',
  confirmTitle: 'End this session?',
  confirmBody: 'Progress will be discarded and not saved as a completed workout.',
  keepGoing: 'Keep going',
  confirmEnd: 'End session',
  next: 'Next: {x}',
  restOver: 'Rest over. Go: {x}',
  ended: 'Session ended. Not saved as completed.',
  setOf: '{name}, set {n} of {total}',
  setCurrent: '{n} / {total}',
  setDone: '{n} / {total} done',
  allDone: 'All sets done',
  workoutComplete: 'Workout complete',
  trackMeta: '{sets} sets · rest {rest}s',
  trackDone: ' · {d}/{s} done',
  noTarget: 'No target',
  sumMenu: 'Menu',
  sumStarted: 'Started',
  sumFinished: 'Finished',
  sumElapsed: 'Elapsed (wall clock, includes pauses and time away)',
  sumSets: 'Sets completed',
  sumSetsValue: '{a} of {b}',
  sumExercise: '{d} / {s} sets',
  durHms: '{h}h {m}m {s}s',
  durMs: '{m}m {s}s',
  recentLine: '{menu} · {date} · {sets} sets · {dur}',
  menuName: 'My Workout',
  // Menu editing (CP4)
  edit: 'Edit',
  delete: 'Delete',
  moveUp: 'Move up',
  moveDown: 'Move down',
  save: 'Save',
  cancel: 'Cancel',
  fName: 'Exercise name',
  fSets: 'Sets (1–10)',
  fTarget: 'Target (optional)',
  fRest: 'Rest seconds (5–600)',
  errName: 'Name must be 1–60 characters.',
  errSets: 'Sets must be a whole number from 1 to 10.',
  errTarget: 'Target must be 60 characters or fewer.',
  errRest: 'Rest must be a whole number from 5 to 600 seconds.',
  errMenuEmpty: 'Add at least one exercise before starting.',
  errMenuFull: 'A menu can have at most 12 exercises.',
  errMenuInvalid: 'Fix the highlighted exercise before starting.',
  locked: 'The menu is locked during a session.',
  rowActions: '{name}: edit or move',
  language: 'Language',
  confirmRestore: 'Replace the current menu with the demo menu?',
  // Storage (CP4)
  saveFailed: 'Could not save to this browser. Changes will be lost when you close the page.',
  resumeFound: 'An unfinished session was found.',
  resumeBtn: 'Resume',
  discardBtn: 'Discard',
  discarded: 'Unfinished session discarded.',
  badData: 'Saved data is damaged or from an incompatible version. GymAmp started with the demo menu.',
  badDataHold: 'Your changes are not saved until you reset saved data.',
  resetData: 'Reset saved data',
  resetDone: 'Saved data was reset.',
  // Sound (CP5)
  soundOn: 'Sound: On',
  soundOff: 'Sound: Off',
  soundFailed: 'Sound could not play in this browser. The text alert still works.',
} as const;

export type Key = keyof typeof en;
export type Lang = 'en' | 'zh-Hant';

const zh: Record<Key, string> = {
  langToggle: 'English',
  langToggleLabel: '切換為英文',
  title: 'GymAmp – 組間休息播放器',
  tagline: '組間休息播放器',
  player: '播放器',
  idle: '就緒',
  working: '訓練中',
  resting: '休息中',
  paused: '已暫停',
  completed: '已完成',
  setLabel: '組數',
  restLabel: '休息',
  start: '開始',
  startAgain: '再練一次',
  completeSet: '完成一組',
  pause: '暫停',
  resume: '繼續',
  skipRest: '跳過休息',
  endSession: '結束訓練',
  playlist: '訓練清單',
  add: '新增',
  restoreDemo: '恢復示範菜單',
  log: '訓練紀錄',
  recent: '最近紀錄',
  summaryEmpty: '完成一次訓練後，摘要會顯示在這裡。',
  recentEmpty: '尚無完成紀錄。',
  confirmTitle: '要結束這次訓練嗎？',
  confirmBody: '目前進度會被捨棄，不會記為已完成訓練。',
  keepGoing: '繼續訓練',
  confirmEnd: '結束訓練',
  next: '下一個：{x}',
  restOver: '休息結束，開始：{x}',
  ended: '訓練已結束，未記為完成。',
  setOf: '{name}，第 {n}／{total} 組',
  setCurrent: '{n} / {total}',
  setDone: '已完成 {n} / {total}',
  allDone: '全部完成',
  workoutComplete: '訓練完成',
  trackMeta: '{sets} 組 · 休息 {rest} 秒',
  trackDone: ' · 已完成 {d}/{s}',
  noTarget: '未設定目標',
  sumMenu: '菜單',
  sumStarted: '開始時間',
  sumFinished: '完成時間',
  sumElapsed: '經過時間（實際時間，含暫停與離開頁面）',
  sumSets: '完成組數',
  sumSetsValue: '{a} / {b}',
  sumExercise: '{d} / {s} 組',
  durHms: '{h} 小時 {m} 分 {s} 秒',
  durMs: '{m} 分 {s} 秒',
  recentLine: '{menu} · {date} · {sets} 組 · {dur}',
  menuName: '我的訓練',
  edit: '編輯',
  delete: '刪除',
  moveUp: '上移',
  moveDown: '下移',
  save: '儲存',
  cancel: '取消',
  fName: '動作名稱',
  fSets: '組數（1–10）',
  fTarget: '目標（選填）',
  fRest: '休息秒數（5–600）',
  errName: '名稱須為 1–60 字。',
  errSets: '組數須為 1 到 10 的整數。',
  errTarget: '目標最多 60 字。',
  errRest: '休息須為 5 到 600 的整數秒。',
  errMenuEmpty: '開始前請至少新增一個動作。',
  errMenuFull: '每份菜單最多 12 個動作。',
  errMenuInvalid: '請先修正標示的動作再開始。',
  locked: '訓練進行中，菜單已鎖定。',
  rowActions: '{name}：編輯或移動',
  language: '語言',
  confirmRestore: '要用示範菜單取代目前菜單嗎？',
  saveFailed: '無法保存到此瀏覽器，關閉頁面後變更將會遺失。',
  resumeFound: '發現尚未完成的訓練。',
  resumeBtn: '繼續',
  discardBtn: '捨棄',
  discarded: '已捨棄未完成的訓練。',
  badData: '保存的資料已損壞或版本不相容，已改用示範菜單啟動。',
  badDataHold: '重設保存資料之前，本次變更不會保存。',
  resetData: '重設保存資料',
  resetDone: '保存資料已重設。',
  soundOn: '提示音：開',
  soundOff: '提示音：關',
  soundFailed: '此瀏覽器無法播放提示音，文字提示仍有效。',
};

const tables: Record<Lang, Record<Key, string>> = { en, 'zh-Hant': zh };

let current: Lang = 'en';

export function setLang(lang: Lang): void {
  current = lang;
}
export function getLang(): Lang {
  return current;
}
export function isLang(v: unknown): v is Lang {
  return v === 'en' || v === 'zh-Hant';
}

/** Translate a key and fill {placeholders}. Unknown placeholders are left as-is. */
export function t(key: Key, vars: Record<string, string | number> = {}, lang: Lang = current): string {
  return tables[lang][key].replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Apply translations to static elements marked with data-i18n / data-i18n-aria. */
export function applyStatic(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as Key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria as Key));
  });
  document.documentElement.lang = current;
  document.title = t('title');
}
