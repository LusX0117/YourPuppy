// 与后端通信的唯一出口：统一处理 baseURL、token、客户端标识、错误和本地缓存回退。
// 服务器地址可以在运行时修改，见 src/lib/server-config.ts。
import {
  emitCacheEvent,
  hasCachedResponse,
  isCacheablePath,
  readCachedResponse,
  writeCachedResponse,
} from '@/lib/local-cache';
import { getApiBase, getClientKey } from '@/lib/server-config';

const TOKEN_KEY = 'puppy-app:token';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // 隐私模式下忽略
  }
}

export function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function headers(body?: unknown): Record<string, string> {
  const token = getToken();
  const clientKey = getClientKey();
  return {
    ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(clientKey ? { 'X-Puppy-Client': clientKey } : {}),
  };
}

let offlineNotified = false;
let networkDownUntil = 0;

async function cachedFallback<T>(path: string): Promise<T | null> {
  if (!isCacheablePath(path)) return null;
  const cached = await readCachedResponse<T>(path);
  if (cached === null) return null;
  if (!offlineNotified) {
    offlineNotified = true;
    emitCacheEvent('puppy:offline');
  }
  return cached;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const base = getApiBase();
  if (!base) throw new ApiError(0, '请先在“服务器设置”里填写服务器地址');
  const cacheable = method === 'GET' && isCacheablePath(path);

  if (method !== 'GET' && isOffline()) {
    throw new ApiError(0, '离线状态只能查看，联网后再操作');
  }

  // 明确断网时直接读缓存，避免启动时白等 8 秒。
  if (cacheable && isOffline()) {
    const cached = await cachedFallback<T>(path);
    if (cached !== null) return cached;
    throw new ApiError(0, '当前没有网络，这部分内容还没有缓存');
  }

  // 刚失败过的 15 秒内先读缓存，避免 6 秒轮询反复卡在不可达的网络上。
  if (cacheable && Date.now() < networkDownUntil) {
    const cached = await cachedFallback<T>(path);
    if (cached !== null) return cached;
  }

  const controller = new AbortController();
  const timeout = cacheable ? 8000 : 15000;
  const timer = setTimeout(() => controller.abort(), timeout);
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers: headers(body),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    console.error('[api] 请求失败', method, path, error);
    networkDownUntil = Date.now() + 15000;
    if (cacheable) {
      const cached = await cachedFallback<T>(path);
      if (cached !== null) return cached;
    }
    throw new ApiError(0, '连不上服务器，请检查手机网络后重试');
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let message = '网络不太顺，稍后再试';    try {
      const data = (await response.json()) as { message?: string };
      if (data.message) message = data.message;
    } catch {
      // 非 JSON 错误体，保留兜底文案
    }
    if (response.status === 401) setToken(null);
    // 401/403/404 等确定性错误不回退缓存，避免把过期权限当成离线。
    throw new ApiError(response.status, message);
  }

  if (offlineNotified) {
    offlineNotified = false;
    emitCacheEvent('puppy:online');
  }
  networkDownUntil = 0;

  if (response.status === 204) return undefined as T;
  const data = (await response.json()) as T;
  if (cacheable) void writeCachedResponse(path, data);
  return data;
}

/** 图片等二进制资源：必须带登录态，不能走 <img src> 直接访问。 */
async function requestBlob(path: string): Promise<Blob> {
  if (isOffline()) throw new ApiError(0, '当前没有网络');
  const base = getApiBase();
  if (!base) throw new ApiError(0, '请先在“服务器设置”里填写服务器地址');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method: 'GET',
      headers: headers(),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, '图片加载失败');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    if (response.status === 401) setToken(null);
    let message = '图片加载失败';
    try {
      const data = (await response.json()) as { message?: string };
      if (data.message) message = data.message;
    } catch {
      // 二进制错误体忽略
    }
    throw new ApiError(response.status, message);
  }
  const blob = await response.blob();
  if (!blob.size) throw new ApiError(0, '图片为空');
  return blob;
}

export function hasCachedGet(path: string) {
  return hasCachedResponse(path).catch(() => false);
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  getBlob: (path: string) => requestBlob(path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return '网络不太顺，稍后再试';
}
