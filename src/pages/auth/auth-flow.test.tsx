import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/app';
import AuthProvider from '@/contexts/AuthProvider';
import { resetDatabase } from '@/lib/db';
import { seedOwner, setSession } from '@/test/fixtures';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

function fillRegisterForm(overrides: Partial<Record<string, string>> = {}) {
  const values: Record<string, string> = {
    账户名: 'owner_new',
    性别: 'female',
    出生日期: '1999-05-05',
    昵称: '小橘',
    密码: 'secret123',
    确认密码: 'secret123',
    ...overrides,
  };
  for (const [label, value] of Object.entries(values)) {
    if (label === '出生日期') {
      const [year, month, day] = value.split('-');
      fireEvent.change(screen.getByLabelText('出生年份'), { target: { value: year } });
      fireEvent.change(screen.getByLabelText('出生月份'), { target: { value: month } });
      fireEvent.change(screen.getByLabelText('出生日期'), { target: { value: day } });
      continue;
    }
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

function acceptAgreements() {
  fireEvent.click(screen.getByRole('checkbox'));
}

beforeEach(async () => {
  await resetDatabase();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('注册与登录流程', () => {
  it('注册主人账户后进入主人首页', async () => {
    renderAt('/register');
    fillRegisterForm();
    fireEvent.click(screen.getByRole('button', { name: /^主人/ }));
    acceptAgreements();
    fireEvent.click(screen.getByRole('button', { name: '创建账户' }));

    expect(await screen.findByRole('heading', { name: '主人首页' })).toBeTruthy();
  });

  it('注册小狗账户后进入小狗首页', async () => {
    renderAt('/register');
    fillRegisterForm({ 账户名: 'puppy_new', 昵称: '小豆' });
    fireEvent.click(screen.getByRole('button', { name: /^小狗/ }));
    acceptAgreements();
    fireEvent.click(screen.getByRole('button', { name: '创建账户' }));

    expect(await screen.findByRole('heading', { name: '小狗首页' })).toBeTruthy();
  });

  it('出生年份只提供已满 18 岁的选项', async () => {
    renderAt('/register');
    const yearSelect = screen.getByLabelText('出生年份') as HTMLSelectElement;
    const years = Array.from(yearSelect.options)
      .map((option) => option.value)
      .filter(Boolean)
      .map(Number);
    const currentYear = new Date().getFullYear();

    expect(Math.max(...years)).toBe(currentYear - 18);
    expect(years).not.toContain(currentYear - 10);
  });

  it('两次密码不一致被拦截', async () => {
    renderAt('/register');
    fillRegisterForm({ 确认密码: 'another123' });
    fireEvent.click(screen.getByRole('button', { name: /^主人/ }));
    fireEvent.click(screen.getByRole('button', { name: '创建账户' }));

    expect(await screen.findByText('两次输入的密码不一致')).toBeTruthy();
  });

  it('账户名重复被拦截', async () => {
    await seedOwner('owner_01');
    setSession(null);
    renderAt('/register');
    fillRegisterForm({ 账户名: 'owner_01' });
    fireEvent.click(screen.getByRole('button', { name: /^主人/ }));
    acceptAgreements();
    fireEvent.click(screen.getByRole('button', { name: '创建账户' }));

    expect(await screen.findByText('该账户名已被使用')).toBeTruthy();
  });

  it('未同意协议时不能注册', async () => {
    renderAt('/register');
    fillRegisterForm({ 账户名: 'no_agree' });
    fireEvent.click(screen.getByRole('button', { name: /^主人/ }));
    fireEvent.click(screen.getByRole('button', { name: '创建账户' }));

    expect(await screen.findByText('请先阅读并同意用户协议和隐私政策')).toBeTruthy();
  });

  it('正确密码登录后按身份进入首页', async () => {
    await seedOwner('owner_01');
    setSession(null);
    renderAt('/login');
    fireEvent.change(screen.getByLabelText('账户名'), { target: { value: 'owner_01' } });
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByRole('heading', { name: '主人首页' })).toBeTruthy();
  });

  it('密码错误时提示且不跳转', async () => {
    await seedOwner('owner_01');
    setSession(null);
    renderAt('/login');
    fireEvent.change(screen.getByLabelText('账户名'), { target: { value: 'owner_01' } });
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'wrong-pass' } });
    fireEvent.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByText('密码不正确')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '登录' })).toBeTruthy();
  });

  it('账户不存在时提示', async () => {
    renderAt('/login');
    fireEvent.change(screen.getByLabelText('账户名'), { target: { value: 'nobody' } });
    fireEvent.change(screen.getByLabelText('密码'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByText('账户不存在')).toBeTruthy();
  });

  it('已登录状态访问登录页会回到首页', async () => {
    const owner = await seedOwner('owner_01');
    localStorage.setItem('puppy-app:currentUserId', owner.id);
    renderAt('/login');
    expect(await screen.findByRole('heading', { name: '主人首页' })).toBeTruthy();
  });
});
