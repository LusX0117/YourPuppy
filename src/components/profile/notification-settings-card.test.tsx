import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const push = vi.hoisted(() => ({
  notificationStatus: vi.fn(),
  openNotificationSettings: vi.fn(async () => undefined),
  requestIgnoreBatteryOptimizations: vi.fn(async () => undefined),
  openAutoStartSettings: vi.fn(async () => undefined),
}));

vi.mock('@/lib/native-push', () => ({
  isNativePushAvailable: () => true,
  PuppyPush: push,
}));

import NotificationSettingsCard from '@/components/profile/NotificationSettingsCard';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('通知与后台设置卡片', () => {
  it('权限缺失时给出品牌化引导与按钮', async () => {
    push.notificationStatus.mockResolvedValue({
      enabled: false,
      ignoringBatteryOptimizations: false,
      serviceRunning: false,
      brand: 'Xiaomi',
      sdk: 34,
    });

    render(<NotificationSettingsCard />);

    expect(await screen.findByText('通知与后台')).toBeTruthy();
    expect(await screen.findByText('通知权限')).toBeTruthy();
    expect(await screen.findByText(/小米 \/ 红米/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /开启通知权限/ }));
    await waitFor(() => expect(push.openNotificationSettings).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /允许后台运行/ }));
    await waitFor(() => expect(push.requestIgnoreBatteryOptimizations).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /设置自启动/ }));
    await waitFor(() => expect(push.openAutoStartSettings).toHaveBeenCalledTimes(1));
  });

  it('全部正常时不再展示修复按钮', async () => {
    push.notificationStatus.mockResolvedValue({
      enabled: true,
      ignoringBatteryOptimizations: true,
      serviceRunning: true,
      brand: 'HUAWEI',
      sdk: 33,
    });

    render(<NotificationSettingsCard />);

    expect(await screen.findByText('设置完成，锁屏也能收到消息')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /开启通知权限/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /允许后台运行/ })).toBeNull();
    expect(screen.getByRole('button', { name: /设置自启动/ })).toBeTruthy();
  });
});
