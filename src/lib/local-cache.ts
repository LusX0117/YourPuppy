// App 本地缓存：IndexedDB 保存接口 JSON（文字、会话摘要、页面数据）。
// 只缓存成功响应；网络失败时回退到最后一次成功内容，实现断网只读。
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

const DB_NAME = 'puppy-local-v2';
const DB_VERSION = 1;
const SESSION_KEY = 'puppy-app:currentUserId';
const MAX_RESPONSE_BYTES = 1.5 * 1024 * 1024; // 单条 JSON 上限，防止历史 data URL 把缓存撑爆
const MAX_RESPONSE_ENTRIES = 600;

interface CacheSchema extends DBSchema {
  responses: {
    key: string;
    value: {
      key: string;
      scope: string;
      path: string;
      data: unknown;
      bytes: number;
      savedAt: number;
    };
    indexes: { 'by-scope': string; 'by-savedAt': number };
  };
  media: {
    key: string;
    value: {
      key: string;
      scope: string;
      path: string;
      group: 'chat' | 'feed' | 'avatar' | 'other';
      blob: Blob;
      bytes: number;
      createdAt: number;
      lastAccess: number;
    };
    indexes: { 'by-scope': string; 'by-lastAccess': number; 'by-group': string };
  };
  meta: {
    key: string;
    value: { key: string; value: unknown };
  };
}

let dbPromise: Promise<IDBPDatabase<CacheSchema> | null> | null = null;
// 本次启动已读过的接口响应。切换页面时先同步拿到上次内容，避免闪“加载中”。
const memoryResponses = new Map<string, unknown>();

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined';
}

function db() {
  if (!dbPromise) {
    dbPromise = hasIndexedDb()
      ? openDB<CacheSchema>(DB_NAME, DB_VERSION, {
          upgrade(database) {
            if (!database.objectStoreNames.contains('responses')) {
              const store = database.createObjectStore('responses', { keyPath: 'key' });
              store.createIndex('by-scope', 'scope');
              store.createIndex('by-savedAt', 'savedAt');
            }
            if (!database.objectStoreNames.contains('media')) {
              const store = database.createObjectStore('media', { keyPath: 'key' });
              store.createIndex('by-scope', 'scope');
              store.createIndex('by-lastAccess', 'lastAccess');
              store.createIndex('by-group', 'group');
            }
            if (!database.objectStoreNames.contains('meta')) {
              database.createObjectStore('meta', { keyPath: 'key' });
            }
          },
        })
      : Promise.resolve(null);
  }
  return dbPromise;
}

export function getCacheScope(): string {
  try {
    return localStorage.getItem(SESSION_KEY) || 'anonymous';
  } catch {
    return 'anonymous';
  }
}

export function cacheKey(path: string, scope = getCacheScope()) {
  return `${scope}:${path}`;
}

function emit(name: 'puppy:cache-updated' | 'puppy:offline' | 'puppy:online') {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(name));
}

export function isCacheablePath(path: string) {
  if (!path.startsWith('/api/')) return false;
  if (path.startsWith('/api/media/')) return false;
  if (path.startsWith('/api/app/')) return false;
  if (path === '/api/health' || path === '/api/backup') return false;
  return true;
}

export async function readCachedResponse<T>(path: string): Promise<T | null> {
  const key = cacheKey(path);
  if (memoryResponses.has(key)) return memoryResponses.get(key) as T;
  const database = await db();
  if (!database) return null;
  const record = await database.get('responses', key);
  if (!record) return null;
  memoryResponses.set(key, record.data);
  return (record.data as T | undefined) ?? null;
}

/** 同步读取本次启动已经加载过的响应；没有则返回 null。 */
export function peekCachedResponse<T>(path: string): T | null {
  const key = cacheKey(path);
  return memoryResponses.has(key) ? (memoryResponses.get(key) as T) : null;
}

export async function hasCachedResponse(path: string): Promise<boolean> {
  if (memoryResponses.has(cacheKey(path))) return true;
  const database = await db();
  if (!database) return false;
  return Boolean(await database.getKey('responses', cacheKey(path)));
}

export async function writeCachedResponse(path: string, data: unknown): Promise<boolean> {
  if (!isCacheablePath(path)) return false;
  let serialized = '';
  try {
    serialized = JSON.stringify(data ?? null);
  } catch {
    return false;
  }
  const bytes = new Blob([serialized]).size;
  if (bytes > MAX_RESPONSE_BYTES) return false;
  const scope = getCacheScope();
  const key = cacheKey(path, scope);
  memoryResponses.set(key, data);
  const database = await db();
  if (!database) return true;
  const previous = await database.get('responses', key);
  if (previous && previous.bytes === bytes) {
    try {
      if (JSON.stringify(previous.data ?? null) === serialized) return false;
    } catch {
      // 旧数据无法序列化时按有变化处理，覆盖掉它
    }
  }
  await database.put('responses', {
    key,
    scope,
    path,
    data,
    bytes,
    savedAt: Date.now(),
  });
  await pruneResponses(database, scope);
  emit('puppy:cache-updated');
  return true;
}

async function pruneResponses(database: IDBPDatabase<CacheSchema>, scope: string) {
  const tx = database.transaction('responses', 'readwrite');
  const index = tx.store.index('by-scope');
  const keys = await index.getAllKeys(scope);
  if (keys.length <= MAX_RESPONSE_ENTRIES) {
    await tx.done;
    return;
  }
  const rows = await index.getAll(scope);
  rows.sort((a, b) => a.savedAt - b.savedAt);
  for (const row of rows.slice(0, rows.length - MAX_RESPONSE_ENTRIES)) {
    await tx.store.delete(row.key);
  }
  await tx.done;
}

export async function clearLocalCache(scope = getCacheScope()): Promise<void> {
  const prefix = `${scope}:`;
  for (const key of [...memoryResponses.keys()]) {
    if (key.startsWith(prefix)) memoryResponses.delete(key);
  }
  const database = await db();
  if (!database) return;
  const tx = database.transaction(['responses', 'media'], 'readwrite');
  const responseKeys = await tx.objectStore('responses').index('by-scope').getAllKeys(scope);
  const mediaKeys = await tx.objectStore('media').index('by-scope').getAllKeys(scope);
  for (const key of responseKeys) await tx.objectStore('responses').delete(key);
  for (const key of mediaKeys) await tx.objectStore('media').delete(key);
  await tx.done;
  emit('puppy:cache-updated');
}

export async function clearAllLocalCache(): Promise<void> {
  memoryResponses.clear();
  const database = await db();
  if (!database) return;
  await database.clear('responses');
  await database.clear('media');
  emit('puppy:cache-updated');
}

export interface ICacheStats {
  responseEntries: number;
  responseBytes: number;
  mediaBytes: number;
  mediaEntries: number;
  chatBytes: number;
  feedBytes: number;
}

export interface ICachedResponseRow {
  path: string;
  data: unknown;
  savedAt: number;
}

/** 本地搜索用：拿到当前账户所有已缓存的接口响应。 */
export async function listCachedResponses(): Promise<ICachedResponseRow[]> {
  const database = await db();
  if (!database) return [];
  const rows = await database.getAllFromIndex('responses', 'by-scope', getCacheScope());
  return rows.map((row) => ({ path: row.path, data: row.data, savedAt: row.savedAt }));
}

export async function getCacheStats(): Promise<ICacheStats> {
  const database = await db();
  if (!database) {
    return { responseEntries: 0, responseBytes: 0, mediaBytes: 0, mediaEntries: 0, chatBytes: 0, feedBytes: 0 };
  }
  const scope = getCacheScope();
  const responses = await database.getAllFromIndex('responses', 'by-scope', scope);
  const media = await database.getAllFromIndex('media', 'by-scope', scope);
  return {
    responseEntries: responses.length,
    responseBytes: responses.reduce((sum, row) => sum + row.bytes, 0),
    mediaEntries: media.length,
    mediaBytes: media.reduce((sum, row) => sum + row.bytes, 0),
    chatBytes: media.filter((row) => row.group === 'chat').reduce((sum, row) => sum + row.bytes, 0),
    feedBytes: media.filter((row) => row.group === 'feed').reduce((sum, row) => sum + row.bytes, 0),
  };
}

/** 供测试使用：重置连接，避免 fake-indexeddb 在用例间残留。 */
export async function resetLocalCacheConnection(): Promise<void> {
  memoryResponses.clear();
  if (dbPromise) {
    const database = await dbPromise;
    database?.close();
  }
  dbPromise = null;
}

export { emit as emitCacheEvent };
