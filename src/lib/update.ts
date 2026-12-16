// 应用内更新：启动时检查最新版本，有新版就下载并拉起系统安装器。
// 空白包从 GitHub 的 latest.json 检查；官方包继续走自己的服务器。
import { getApiBase } from '@/lib/server-config';
import { IS_OPEN_SOURCE_BUILD } from '@/lib/source';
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

/**
 * 空白包从 GitHub 读取版本清单。
 * 国内网络访问 raw.githubusercontent.com 经常被重置，所以走 api.github.com；
 * 这个接口带 CORS 头，WebView 里可以直接 fetch。
 */
export const GITHUB_LATEST_API =
  'https://api.github.com/repos/YiDiandianBL/YourPuppy/contents/latest.json?ref=main';

/** 只有版本号更大才提示，避免同版本反复弹窗。 */
export function pickUpdate(
  currentCode: number,
  latest: { versionCode?: number; versionName?: string } | null,
): { versionCode: number; versionName: string } | null {
  const code = Number(latest?.versionCode);
  if (!Number.isFinite(code) || code <= currentCode) return null;
  return { versionCode: code, versionName: String(latest?.versionName ?? code) };
}

type LatestManifest = IUpdateInfo & {
  minVersionCode?: number;
  apkUrl?: string;
};

async function fetchGithubManifest(): Promise<LatestManifest | null> {
  const response = await fetch(`${GITHUB_LATEST_API}&t=${Date.now()}`, {
    cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as { content?: string; encoding?: string };
  if (!payload.content) return null;

  // contents 接口把文件内容放在 base64 里，解出来才是 latest.json。
  const binary = atob(payload.content.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as LatestManifest;
}

async function fetchManifest(): Promise<{ base: string; latest: LatestManifest } | null> {
  if (IS_OPEN_SOURCE_BUILD) {
    const latest = await fetchGithubManifest();
    if (!latest) return null;
    return { base: '', latest };
  }

  const base = getApiBase();
  if (!base) return null;
  const response = await fetch(`${base}/api/app/version`, { cache: 'no-store' });
  if (!response.ok) return null;
  return { base, latest: (await response.json()) as LatestManifest };
}

export async function checkAppUpdate(): Promise<IUpdateInfo | null> {
  if (!isNativePushAvailable()) return null;
  const manifest = await fetchManifest();
  if (!manifest) return null;

  const current = await PuppyPush.getVersion();
  const next = pickUpdate(Number(current.versionCode), manifest.latest);
  if (!next) return null;

  const rawUrl = String(manifest.latest.url ?? manifest.latest.apkUrl ?? '');
  const minCode = Number(
    manifest.latest.minVersionCode ?? (IS_OPEN_SOURCE_BUILD ? 0 : manifest.latest.versionCode ?? 0),
  );

  return {
    versionCode: next.versionCode,
    versionName: next.versionName,
    notes: String(manifest.latest.notes ?? ''),
    size: Number(manifest.latest.size ?? 0),
    url: rawUrl.startsWith('http') ? rawUrl : `${manifest.base}${rawUrl}`,
    required: Number(current.versionCode) < minCode,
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
