import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import AndroidBackHandler from '@/components/system/AndroidBackHandler';

function Probe() {
  const location = useLocation();
  return <span data-testid="path">{location.pathname}</span>;
}

function renderAt(entries: string[], index = entries.length - 1) {
  return render(
    <MemoryRouter initialEntries={entries} initialIndex={index}>
      <AndroidBackHandler />
      <Routes>
        <Route path="*" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  delete window.__puppyHandleBack;
});

describe('安卓返回键 / 侧滑', () => {
  it('子页面返回上一级而不是退出 App', async () => {
    renderAt(['/owner', '/owner/members']);
    expect(window.__puppyHandleBack?.()).toBe('handled');
    await waitFor(() => {
      expect(screen.getByTestId('path').textContent).toBe('/owner');
    });
  });

  it('深链直接进入子页面时退到所属首页', async () => {
    renderAt(['/puppy/store']);
    expect(window.__puppyHandleBack?.()).toBe('handled');
    await waitFor(() => {
      expect(screen.getByTestId('path').textContent).toBe('/puppy');
    });
  });

  it('已经在 Tab 首页时才交给原生退出', () => {
    renderAt(['/owner']);
    expect(window.__puppyHandleBack?.()).toBe('exit');
  });

  it('组件卸载后不再拦截返回键', () => {
    const view = renderAt(['/owner']);
    view.unmount();
    expect(window.__puppyHandleBack).toBeUndefined();
  });
});
