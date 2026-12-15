import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/app';
import AuthProvider from '@/contexts/AuthProvider';
import { resetDatabase } from '@/lib/db';
import { seedOwner, seedPuppy, setSession } from '@/test/fixtures';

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
});

describe('路由与身份权限', () => {
  it('未登录访问受保护页面跳转到登录页', async () => {
    renderAt('/owner/members');
    expect(await screen.findByRole('heading', { name: '登录' })).toBeTruthy();
  });

  it('未登录访问首页跳转到登录页', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { name: '登录' })).toBeTruthy();
  });

  it('主人端六个页面都能渲染', async () => {
    const owner = await seedOwner();
    setSession(owner.id);
    const pages = [
      ['/owner', '主人首页'],
      ['/owner/members', '团体成员'],
      ['/owner/store', '我的商店'],
      ['/owner/chat', '聊天'],
      ['/owner/feed', '动态'],
      ['/owner/profile', '我的'],
    ];
    for (const [path, title] of pages) {
      renderAt(path);
      expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
      cleanup();
    }
  });

  it('小狗端五个页面都能渲染', async () => {
    const puppy = await seedPuppy();
    setSession(puppy.id);
    const pages = [
      ['/puppy', '小狗首页'],
      ['/puppy/store', '主人的商店'],
      ['/puppy/chat', '聊天'],
      ['/puppy/feed', '动态'],
      ['/puppy/profile', '我的'],
    ];
    for (const [path, title] of pages) {
      renderAt(path);
      expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
      cleanup();
    }
  });

  it('小狗访问主人页面会被带回小狗首页', async () => {
    const puppy = await seedPuppy();
    setSession(puppy.id);
    renderAt('/owner/members');
    expect(await screen.findByRole('heading', { name: '小狗首页' })).toBeTruthy();
  });

  it('主人访问小狗页面会被带回主人首页', async () => {
    const owner = await seedOwner();
    setSession(owner.id);
    renderAt('/puppy/store');
    expect(await screen.findByRole('heading', { name: '主人首页' })).toBeTruthy();
  });

  it('底部导航按身份渲染并高亮当前项', async () => {
    const owner = await seedOwner();
    setSession(owner.id);
    renderAt('/owner/members');
    const nav = await screen.findByRole('navigation', { name: '主导航' });
    expect(nav.textContent).toContain('成员');
    const active = nav.querySelector('a[aria-current="page"]');
    expect(active?.textContent).toContain('成员');
  });

  it('小狗端导航不出现成员入口', async () => {
    const puppy = await seedPuppy();
    setSession(puppy.id);
    renderAt('/puppy');
    const nav = await screen.findByRole('navigation', { name: '主导航' });
    expect(nav.textContent).not.toContain('成员');
  });

  it('未知路径显示 404', async () => {
    renderAt('/no-such-page');
    expect(await screen.findByText('页面不存在')).toBeTruthy();
  });
});
