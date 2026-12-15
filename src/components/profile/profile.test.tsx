import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import App from '@/app';
import AuthProvider from '@/contexts/AuthProvider';
import { getUserById } from '@/lib/repo/users';
import { resetDatabase } from '@/lib/db';
import { seedOwner, seedPuppy, setSession } from '@/test/fixtures';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
        <Toaster />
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

describe('修改昵称', () => {
  it('保存后立即显示新昵称，并写入服务器', async () => {
    const owner = await seedOwner();
    setSession(owner.id);

    renderAt('/owner/profile');

    fireEvent.click(await screen.findByRole('button', { name: '修改昵称' }));
    const input = screen.getByLabelText('昵称') as HTMLInputElement;
    expect(input.value).toBe('橘猫');

    fireEvent.change(input, { target: { value: '大橘为重' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    expect(await screen.findByText('昵称已更新')).toBeTruthy();
    expect((await screen.findAllByText('大橘为重')).length).toBeGreaterThan(0);

    const saved = await getUserById(owner.id);
    expect(saved?.nickname).toBe('大橘为重');
  });

  it('昵称为空时不允许保存', async () => {
    const owner = await seedOwner();
    setSession(owner.id);

    renderAt('/owner/profile');

    fireEvent.click(await screen.findByRole('button', { name: '修改昵称' }));
    fireEvent.change(screen.getByLabelText('昵称'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    expect(await screen.findByText('昵称不能为空')).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();

    const saved = await getUserById(owner.id);
    expect(saved?.nickname).toBe('橘猫');
  });

  it('小狗也能在「我的」里修改昵称', async () => {
    const puppy = await seedPuppy();
    setSession(puppy.id);

    renderAt('/puppy/profile');

    fireEvent.click(await screen.findByRole('button', { name: '修改昵称' }));
    fireEvent.change(screen.getByLabelText('昵称'), { target: { value: '小豆柴' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    expect(await screen.findByText('昵称已更新')).toBeTruthy();
    const saved = await getUserById(puppy.id);
    expect(saved?.nickname).toBe('小豆柴');
  });
});

describe('检查更新', () => {
  it('「我的」里能看到检查更新按钮，网页版点击时给出提示', async () => {
    const owner = await seedOwner();
    setSession(owner.id);

    renderAt('/owner/profile');

    const button = await screen.findByRole('button', { name: '检查更新' });
    expect(screen.getByText('网页版无需更新')).toBeTruthy();

    fireEvent.click(button);
    expect(await screen.findByText('检查更新只在安卓 App 内可用')).toBeTruthy();
  });
});
