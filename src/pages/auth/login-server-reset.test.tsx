import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// 单独一个文件：默认测试环境是“官方包”（预置了服务器地址），这里把空白包开关打开
vi.mock('@/lib/server-config', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/server-config')>();
  return { ...actual, canChangeServer: () => true };
});

const { default: App } = await import('@/app');
const { default: AuthProvider } = await import('@/contexts/AuthProvider');
const { resetDatabase } = await import('@/lib/db');

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  await resetDatabase();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('空白包登录页重新配置服务器', () => {
  it('登录页显示当前服务器，确认后清掉旧地址并回到配置页', async () => {
    localStorage.setItem('puppy-app:server-url', 'http://10.0.0.5:8080');
    const replace = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, replace },
    });

    try {
      renderAt('/login');
      expect(screen.getByText(/当前：http:\/\/10\.0\.0\.5:8080/)).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: '重新配置服务器' }));
      expect(await screen.findByText('重新配置服务器？')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: '去重新配置' }));
      await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
      expect(localStorage.getItem('puppy-app:server-url')).toBeNull();
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
    }
  });
});
