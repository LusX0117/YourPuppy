const STORAGE_KEY = 'puppy-app:hidden-tips';

type HiddenTips = Record<string, true>;

function readHiddenTips(): HiddenTips {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as HiddenTips) : {};
  } catch {
    return {};
  }
}

function writeHiddenTips(value: HiddenTips) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // 隐私模式下忽略，提示下次仍会出现
  }
}

export function tipKey(id: string, scope: string) {
  return `${scope}:${id}`;
}

export function isTipHidden(id: string, scope: string): boolean {
  return Boolean(readHiddenTips()[tipKey(id, scope)]);
}

export function hideTip(id: string, scope: string): void {
  const all = readHiddenTips();
  all[tipKey(id, scope)] = true;
  writeHiddenTips(all);
}

export function countHiddenTips(scope: string): number {
  const prefix = `${scope}:`;
  return Object.keys(readHiddenTips()).filter((key) => key.startsWith(prefix)).length;
}

export function resetHiddenTips(scope: string): number {
  const all = readHiddenTips();
  const prefix = `${scope}:`;
  const next: HiddenTips = {};
  let removed = 0;
  for (const [key, value] of Object.entries(all)) {
    if (key.startsWith(prefix)) removed += 1;
    else next[key] = value;
  }
  writeHiddenTips(next);
  return removed;
}
