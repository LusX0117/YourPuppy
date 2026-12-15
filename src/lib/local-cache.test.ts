import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllLocalCache,
  clearLocalCache,
  getCacheStats,
  readCachedResponse,
  writeCachedResponse,
} from '@/lib/local-cache';

describe('本地接口缓存', () => {
  beforeEach(async () => {
    localStorage.setItem('puppy-app:currentUserId', 'user_cache_test');
    await clearAllLocalCache();
  });

  it('写入后能读回同一份数据', async () => {
    await writeCachedResponse('/api/conversations', { views: [{ title: '团体频道' }] });
    const cached = await readCachedResponse<{ views: { title: string }[] }>('/api/conversations');
    expect(cached?.views[0]?.title).toBe('团体频道');
  });

  it('不同账户的缓存互不串用', async () => {
    await writeCachedResponse('/api/posts', { posts: [{ id: 'a' }] });
    localStorage.setItem('puppy-app:currentUserId', 'another_user');
    expect(await readCachedResponse('/api/posts')).toBeNull();
  });

  it('清理当前账户会同时清掉文字和图片计数', async () => {
    await writeCachedResponse('/api/posts', { posts: [] });
    const stats = await getCacheStats();
    expect(stats.responseEntries).toBe(1);
    await clearLocalCache();
    expect((await getCacheStats()).responseEntries).toBe(0);
  });

  it('备份和版本接口不进入缓存', async () => {
    await writeCachedResponse('/api/backup', { data: {} });
    await writeCachedResponse('/api/app/version', { versionCode: 1 });
    const stats = await getCacheStats();
    expect(stats.responseEntries).toBe(0);
  });
});
