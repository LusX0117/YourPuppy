import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearMediaCache,
  getCachedMediaBlob,
  getMediaStats,
  putMediaBlob,
} from '@/lib/media-cache';

function blobOf(size: number) {
  return new Blob([new Uint8Array(size)], { type: 'image/jpeg' });
}

describe('图片缓存', () => {
  beforeEach(async () => {
    localStorage.setItem('puppy-app:currentUserId', 'user_media_test');
    await clearMediaCache();
  });

  it('按路径缓存缩略图和原图', async () => {
    await putMediaBlob('/api/media/med_1/thumb', 'chat', blobOf(12));
    await putMediaBlob('/api/media/med_1/original', 'chat', blobOf(24));
    expect((await getCachedMediaBlob('/api/media/med_1/thumb'))?.size).toBe(12);
    expect((await getCachedMediaBlob('/api/media/med_1/original'))?.size).toBe(24);
    const stats = await getMediaStats();
    expect(stats.entries).toBe(2);
    expect(stats.chatBytes).toBe(36);
  });

  it('按分组清理', async () => {
    await putMediaBlob('/api/media/chat/thumb', 'chat', blobOf(8));
    await putMediaBlob('/api/media/feed/thumb', 'feed', blobOf(9));
    await clearMediaCache('chat');
    expect(await getCachedMediaBlob('/api/media/chat/thumb')).toBeNull();
    expect((await getCachedMediaBlob('/api/media/feed/thumb'))?.size).toBe(9);
  });
});
