// 服务器地址的运行时配置。
//
// - 官方包在构建时注入 VITE_API_BASE / VITE_CLIENT_KEY，用户看不到“服务器设置”。
// - 自托管空白包不注入服务器地址，首次启动必须填写；填写后保存在本机。
// - 登录后也可以在“我的 → 服务器设置”里更换，更换会退出登录并清空本地缓存。

const SERVER_URL_KEY = 'puppy-app:server-url';
const CLIENT_KEY_KEY = 'puppy-app:client-key';

const BUILD_API_BASE = String(import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');
const BUILD_CLIENT_KEY = String(import.meta.env.VITE_CLIENT_KEY ?? '');

/** 空白包/自托管构建：允许用户填写服务器，并允许 http + 风险提示。 */
export const IS_SELF_HOSTED_BUILD =
  String(import.meta.env.VITE_SELFHOST ?? '') === '1' || !BUILD_API_BASE;

function readStorage(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function writeStorage(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // 隐私模式/存储被禁用时忽略，界面仍会提示
  }
}

/** 当前生效的服务器根地址，不带末尾斜杠。 */
export function getApiBase(): string {
  const saved = readStorage(SERVER_URL_KEY).replace(/\/+$/, '');
  return saved || BUILD_API_BASE;
}

/** 当前生效的客户端标识；自托管部署可以留空。 */
export function getClientKey(): string {
  return readStorage(CLIENT_KEY_KEY) || BUILD_CLIENT_KEY;
}

/** 构建时是否已经预置了服务器（官方包为 true）。 */
export function hasBuildServer(): boolean {
  return Boolean(BUILD_API_BASE);
}

/** 是否允许用户改服务器；官方包为 false，空白包为 true。 */
export function canChangeServer(): boolean {
  return IS_SELF_HOSTED_BUILD;
}

/** 自托管包首次启动、还没有保存服务器地址。 */
export function needsServerSetup(): boolean {
  return canChangeServer() && !getApiBase();
}

export function setServerConfig(url: string, clientKey = '') {
  writeStorage(SERVER_URL_KEY, normalizeServerUrl(url));
  writeStorage(CLIENT_KEY_KEY, clientKey.trim());
}

export function clearServerConfig() {
  writeStorage(SERVER_URL_KEY, '');
  writeStorage(CLIENT_KEY_KEY, '');
}

/**
 * 把用户输入规整成服务器根地址：
 * - 不写协议时默认 http://（自托管常见局域网地址）
 * - 只允许 http/https
 * - 去掉末尾斜杠、查询串和 hash
 */
export function normalizeServerUrl(input: string): string {
  const raw = input.trim();
  if (!raw) throw new Error('请填写服务器地址');

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error('服务器地址格式不正确，例如 https://puppy.example.com');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('服务器地址只能使用 http:// 或 https://');
  }
  if (!url.hostname) throw new Error('服务器地址缺少域名或 IP');
  if (url.username || url.password) throw new Error('服务器地址里不要带用户名或密码');

  const path = url.pathname.replace(/\/+$/, '');
  if (path && path !== '/') {
    // 允许反代到子路径，但去掉末尾斜杠
    return `${url.protocol}//${url.host}${path}`;
  }
  return `${url.protocol}//${url.host}`;
}

export function isInsecureHttp(url: string): boolean {
  try {
    return new URL(url).protocol === 'http:';
  } catch {
    return false;
  }
}
