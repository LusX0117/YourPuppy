// 应用内更新：启动时向服务器询问最新版本，有新版就下载并拉起系统安装器。
import { getApiBase } from '@/lib/server-config';
import { isNativePushAvailable, PuppyPush } from '@/lib/native-push';

export interface IUpdateInfo {
  versionCode: number;
  versionName: string;
  notes: string;
  size: number;
  url: string;
  /** 低于此版本必须更新 */
  required?: boolean;
}

/** 只有服务器版本号更大才提示，避免同版本反复弹窗。 */
export function pickUpdate(
  currentCode: number,
  latest: { versionCode?: number; versionName?: string } | null,
): { versionCode: number; versionName: string } | null {
  const code = Number(latest?.versionCode);
  if (!Number.isFinite(code) || code <= currentCode) return null;
  return { versionCode: code, versionName: String(latest?.versionName ?? code) };
}

export async function checkAppUpdate(): Promise<IUpdateInfo | null> {
  if (!isNativePushAvailable()) return null;
  const base = getApiBase();
  if (!base) return null;
  const current = await PuppyPush.getVersion();
  const response = await fetch(`${base}/api/app/version`, { cache: 'no-store' });
  if (!response.ok) return null;
  const latest = (await response.json()) as IUpdateInfo & { minVersionCode?: number };
  const next = pickUpdate(Number(current.versionCode), latest);
  if (!next) return null;
  return {
    versionCode: next.versionCode,
    versionName: next.versionName,
    notes: String(latest.notes ?? ''),
    size: Number(latest.size ?? 0),
    url: latest.url?.startsWith('http') ? latest.url : `${base}${latest.url ?? ''}`,
    required: Number(current.versionCode) < Number(latest.minVersionCode ?? latest.versionCode ?? 0),
  };
}

/** 当前安装包的版本；网页版返回 null。 */
export async function getCurrentVersion(): Promise<{ versionCode: number; versionName: string } | null> {
  if (!isNativePushAvailable()) return null;
  try {
    const version = await PuppyPush.getVersion();
    return { versionCode: Number(version.versionCode), versionName: String(version.versionName) };
  } catch {
    return null;
  }
}

export async function installAppUpdate(url: string): Promise<void> {
  await PuppyPush.installUpdate({ url });
}

export async function onUpdateProgress(
  handler: (state: { percent?: number; message?: string; done?: boolean }) => void,
): Promise<() => Promise<void>> {
  const handles: Promise<{ remove: () => Promise<void> }>[] = [
    PuppyPush.addListener('downloadProgress', (data) => handler({ percent: data.percent ?? 0 })),
    PuppyPush.addListener('downloadDone', () => handler({ done: true, percent: 100 })),
    PuppyPush.addListener('downloadError', (data) => handler({ message: data.message ?? '下载失败' })),
  ];
  const resolved = await Promise.all(handles);
  return async () => {
    for (const handle of resolved) await handle.remove();
  };
}
