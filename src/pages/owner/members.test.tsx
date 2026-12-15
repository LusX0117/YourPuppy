import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/app';
import AuthProvider from '@/contexts/AuthProvider';
import { resetDatabase } from '@/lib/db';
import { sendPairRequest } from '@/lib/repo/pairs';
import { bindPuppy, seedOwner, seedPuppy, setSession } from '@/test/fixtures';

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

describe('绑定交互', () => {
  it('主人同意申请后，小狗出现在「我的小狗」列表', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await sendPairRequest(puppy.id, 'owner_01');
    setSession(owner.id);

    renderAt('/owner/members');

    expect(await screen.findByText('小柴')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /同意/ }));

    expect(await screen.findByText('1 只')).toBeTruthy();
  });

  it('未绑定任何小狗时展示空态引导', async () => {
    const owner = await seedOwner();
    setSession(owner.id);

    renderAt('/owner/members');

    expect(await screen.findByText('还没有绑定小狗')).toBeTruthy();
    expect(screen.getByRole('button', { name: '去绑定' })).toBeTruthy();
  });

  it('小狗在「我的」里能看到已绑定的主人', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);

    setSession(puppy.id);
    renderAt('/puppy/profile');

    expect(await screen.findByText('橘猫')).toBeTruthy();
    expect(screen.getByText('已绑定')).toBeTruthy();
  });
});
