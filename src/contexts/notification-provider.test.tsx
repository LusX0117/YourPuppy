import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, waitFor } from '@testing-library/react';
import type { IUser } from '@/lib/types';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@/lib/api', () => ({ api: { get: mocks.get } }));
vi.mock('sonner', () => ({ toast: mocks.toast }));

import NotificationProvider from '@/contexts/NotificationProvider';
import { notifyDataChanged } from '@/lib/live';

const user = {
  id: 'u_owner',
  username: 'owner',
  gender: 'female',
  birthDate: '2000-01-01',
  passwordHash: '',
  passwordSalt: '',
  role: 'owner',
  nickname: '主人',
  createdAt: '2026-01-01T00:00:00.000Z',
} as IUser;

function summary(postId: string, postPreview: string, statusAt: string) {
  return {
    chatUnread: 0,
    byConversation: {},
    latestUnread: null,
    latestPost: {
      id: postId,
      authorId: 'u_puppy',
      authorNickname: '一点点',
      preview: postPreview,
      createdAt: `2026-12-15T0${postId === 'p1' ? '1' : '2'}:00:00.000Z`,
    },
    latestStatus: {
      puppyId: 'u_puppy',
      puppyNickname: '一点点',
      text: '今天很开心',
      createdAt: statusAt,
    },
  };
}

beforeEach(() => {
  localStorage.clear();
  mocks.get.mockReset();
  mocks.toast.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('通知中心', () => {
  it('同一条新动态和新状态只提示一次，轮询不会反复弹 toast', async () => {
    mocks.get
      .mockResolvedValueOnce(summary('p1', '旧动态', '2026-12-15T01:00:00.000Z'))
      .mockResolvedValueOnce(summary('p2', '新动态', '2026-12-15T02:00:00.000Z'))
      .mockResolvedValue(summary('p2', '新动态', '2026-12-15T02:00:00.000Z'));

    render(
      <NotificationProvider user={user}>
        <div>页面</div>
      </NotificationProvider>,
    );

    await waitFor(() => expect(mocks.get).toHaveBeenCalledTimes(1));
    expect(mocks.toast).not.toHaveBeenCalled();

    act(() => notifyDataChanged());
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledTimes(2));
    expect(mocks.toast).toHaveBeenNthCalledWith(1, '团体有了新动态', {
      description: '一点点：新动态',
    });
    expect(mocks.toast).toHaveBeenNthCalledWith(2, '小狗更新了状态', {
      description: '一点点：今天很开心',
    });

    act(() => notifyDataChanged());
    await waitFor(() => expect(mocks.get).toHaveBeenCalledTimes(3));
    expect(mocks.toast).toHaveBeenCalledTimes(2);
  });
});
