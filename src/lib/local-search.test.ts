import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllLocalCache, writeCachedResponse } from '@/lib/local-cache';
import { searchLocal } from '@/lib/local-search';

describe('本地搜索', () => {
  beforeEach(async () => {
    localStorage.setItem('puppy-app:currentUserId', 'user_search_test');
    await clearAllLocalCache();
  });

  it('能搜到缓存的聊天、动态和评论，并带上跳转路径', async () => {
    await writeCachedResponse('/api/conversations/c1/messages', {
      messages: [
        {
          id: 'm1',
          conversationId: 'c1',
          senderId: 'u1',
          senderNickname: '布丁',
          text: '今天去公园散步啦',
          images: [],
          createdAt: '2026-12-15T10:00:00.000Z',
          deleted: false,
        },
      ],
    });
    await writeCachedResponse('/api/posts', {
      posts: [
        {
          id: 'p1',
          ownerId: 'o1',
          authorId: 'u1',
          authorNickname: '布丁',
          text: '公园的草地很软',
          images: [],
          likedBy: [],
          createdAt: '2026-12-15T11:00:00.000Z',
        },
      ],
    });

    const results = await searchLocal('公园', 'owner');
    expect(results.map((item) => item.kind)).toContain('chat');
    expect(results.map((item) => item.kind)).toContain('post');
    expect(results.find((item) => item.kind === 'chat')?.path).toContain('/owner/chat?conversation=c1');
  });

  it('空关键词不返回结果', async () => {
    expect(await searchLocal('   ', 'puppy')).toEqual([]);
  });
});
