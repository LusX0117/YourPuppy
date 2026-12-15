import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Toaster } from 'sonner';
import AppUpdateCard from '@/components/profile/AppUpdateCard';
import { checkAppUpdate } from '@/lib/update';

vi.mock('@/lib/native-push', () => ({
  isNativePushAvailable: () => true,
  PuppyPush: {
    getVersion: async () => ({ versionCode: 8, versionName: '1.4.2' }),
    installUpdate: async () => undefined,
    addListener: async () => ({ remove: async () => undefined }),
  },
}));

vi.mock('@/lib/update', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/update')>();
  return { ...actual, checkAppUpdate: vi.fn() };
});

function renderCard() {
  return render(
    <>
      <AppUpdateCard />
      <Toaster />
    </>,
  );
}

afterEach(() => {
  cleanup();
  vi.mocked(checkAppUpdate).mockReset();
});

describe('App 内检查更新', () => {
  it('当前版本从原生插件读取并显示', async () => {
    renderCard();
    expect(await screen.findByText('当前版本 v1.4.2（8）')).toBeTruthy();
  });

  it('没有新版本时提示已是最新', async () => {
    vi.mocked(checkAppUpdate).mockResolvedValue(null);
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: '检查更新' }));
    expect(await screen.findByText('已经是最新版本啦')).toBeTruthy();
  });

  it('有新版本时弹出更新对话框', async () => {
    vi.mocked(checkAppUpdate).mockResolvedValue({
      versionCode: 9,
      versionName: '1.5.0',
      notes: '新增昵称修改与检查更新',
      size: 4_800_000,
      url: 'http://example.com/puppy.apk',
    });
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: '检查更新' }));
    expect(await screen.findByText('发现新版本 v1.5.0')).toBeTruthy();
    expect(screen.getByText('新增昵称修改与检查更新')).toBeTruthy();
  });

  it('请求失败时提示稍后重试', async () => {
    vi.mocked(checkAppUpdate).mockRejectedValue(new Error('offline'));
    renderCard();

    fireEvent.click(screen.getByRole('button', { name: '检查更新' }));
    expect(await screen.findByText('检查更新失败，请检查网络后重试')).toBeTruthy();
  });
});
