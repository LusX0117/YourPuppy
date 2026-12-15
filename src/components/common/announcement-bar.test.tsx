import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import AnnouncementBar from '@/components/common/AnnouncementBar';
import { AuthContext, type IAuthContextValue } from '@/contexts/auth-context';
import type { IUser } from '@/lib/types';
import { getAnnouncement } from '@/lib/repo/announcements';

vi.mock('@/lib/repo/announcements', () => ({
  getAnnouncement: vi.fn(),
}));

const user: IUser = {
  id: 'u1',
  username: 'demo',
  gender: 'female',
  birthDate: '2000-01-01',
  passwordHash: 'x',
  passwordSalt: 'y',
  role: 'owner',
  nickname: '演示主人',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const auth: IAuthContextValue = {
  user,
  loading: false,
  login: async () => ({ ok: true }),
  register: async () => ({ ok: true }),
  logout: () => undefined,
  reload: async () => undefined,
  updateUser: () => undefined,
};

function renderBar(value: IAuthContextValue = auth) {
  return render(
    <AuthContext.Provider value={value}>
      <AnnouncementBar />
    </AuthContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  vi.mocked(getAnnouncement).mockReset();
});

describe('App 顶部公告条', () => {
  it('没有公告时不渲染、不占位置', async () => {
    vi.mocked(getAnnouncement).mockResolvedValue(null);
    renderBar();
    await Promise.resolve();
    expect(screen.queryByTestId('announcement-bar')).toBeNull();
  });

  it('有公告时显示标题和正文', async () => {
    vi.mocked(getAnnouncement).mockResolvedValue({
      id: 'a1',
      title: '周末活动',
      body: '周六晚八点团体语音',
      updatedAt: '2026-12-14T00:00:00.000Z',
    });
    renderBar();
    const bar = await screen.findByTestId('announcement-bar');
    expect(bar.textContent).toContain('周六晚八点团体语音');
    expect(bar.textContent).toContain('公告');
  });

  it('未登录时不请求公告', async () => {
    renderBar({ ...auth, user: null });
    await Promise.resolve();
    expect(getAnnouncement).not.toHaveBeenCalled();
    expect(screen.queryByTestId('announcement-bar')).toBeNull();
  });
});
