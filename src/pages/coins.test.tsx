import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/app';
import AuthProvider from '@/contexts/AuthProvider';
import { resetDatabase } from '@/lib/db';
import { adjustCoins } from '@/lib/repo/coins';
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

describe('小狗首页积分', () => {
  it('展示 puppy 币余额', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({ puppyId: puppy.id, operatorId: owner.id, amount: 25, type: 'add' });

    setSession(puppy.id);
    renderAt('/puppy');

    expect(await screen.findByText('我的 puppy 币')).toBeTruthy();
    expect(await screen.findByText('25')).toBeTruthy();
  });

  it('未绑定主人时提示去绑定', async () => {
    const puppy = await seedPuppy();
    setSession(puppy.id);
    renderAt('/puppy');

    expect(await screen.findByText('还没有绑定主人')).toBeTruthy();
  });

  it('可以打开自己的积分流水', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({
      puppyId: puppy.id,
      operatorId: owner.id,
      amount: 12,
      type: 'add',
      note: '散步奖励',
    });

    setSession(puppy.id);
    renderAt('/puppy');

    fireEvent.click(await screen.findByRole('button', { name: /查看流水/ }));

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText(/散步奖励/)).toBeTruthy();
    expect(await within(dialog).findByText('+12')).toBeTruthy();
  });
});

describe('主人首页', () => {
  it('展示小狗数量、余额和待处理申请数', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({ puppyId: puppy.id, operatorId: owner.id, amount: 40, type: 'add' });

    const applicant = await seedPuppy('puppy_02', '小白');
    await sendPairRequest(applicant.id, 'owner_01');

    setSession(owner.id);
    renderAt('/owner');

    expect(await screen.findByText('小柴')).toBeTruthy();
    expect(await screen.findByText('40')).toBeTruthy();
    expect(await screen.findByText('有 1 条绑定申请等你处理')).toBeTruthy();
  });

  it('没有小狗时展示引导', async () => {
    const owner = await seedOwner();
    setSession(owner.id);
    renderAt('/owner');

    expect(await screen.findByText('还没有绑定小狗')).toBeTruthy();
    expect(screen.getByRole('link', { name: '去绑定小狗' })).toBeTruthy();
  });
});

describe('主人给小狗调整积分', () => {
  it('成员卡片直接标注加币 / 扣币，弹窗使用高对比底板', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(owner.id);

    renderAt('/owner/members');

    expect(await screen.findByText('加币 · 做得好')).toBeTruthy();
    expect(screen.getByText('扣币 · 下次加油')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Good Boy' }));
    const dialog = await screen.findByTestId('coin-adjust-dialog');
    expect(dialog.className).toContain('coin-dialog');
    expect(within(dialog).getByText('加币 · 做得好')).toBeTruthy();
    expect(within(dialog).getByText('扣币 · 下次加油')).toBeTruthy();
  });

  it('加币后列表余额更新并留下流水', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(owner.id);

    renderAt('/owner/members');

    fireEvent.click(await screen.findByRole('button', { name: 'Good Boy' }));
    fireEvent.change(await screen.findByLabelText('数量'), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/为什么加币/), { target: { value: '第一次奖励' } });
    fireEvent.click(screen.getByRole('button', { name: 'Good Boy +30' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Good Boy +30' })).toBeNull();
    });
    expect(await screen.findByTestId('coin-confetti')).toBeTruthy();
    expect(await screen.findByText('30')).toBeTruthy();

    fireEvent.click(await screen.findByRole('button', { name: /流水/ }));
    expect(await screen.findByText(/第一次奖励/)).toBeTruthy();
    expect(await screen.findByText('+30')).toBeTruthy();
  });

  it('扣币超过余额时报错，余额保持不变', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({ puppyId: puppy.id, operatorId: owner.id, amount: 10, type: 'add' });
    setSession(owner.id);

    renderAt('/owner/members');

    fireEvent.click(await screen.findByRole('button', { name: 'Bad Boy' }));
    fireEvent.change(await screen.findByLabelText('数量'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText(/为什么扣币/), { target: { value: '咬坏拖鞋' } });
    fireEvent.click(screen.getByRole('button', { name: 'Bad Boy −100' }));

    expect(await screen.findByText('余额不足，当前 10 币')).toBeTruthy();
    expect(screen.getByText('10')).toBeTruthy();
  });

  it('扣币后余额减少', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({ puppyId: puppy.id, operatorId: owner.id, amount: 30, type: 'add' });
    setSession(owner.id);

    renderAt('/owner/members');

    fireEvent.click(await screen.findByRole('button', { name: 'Bad Boy' }));
    fireEvent.change(await screen.findByLabelText('数量'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText(/为什么扣币/), { target: { value: '今天赖床' } });
    fireEvent.click(screen.getByRole('button', { name: 'Bad Boy −8' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Bad Boy −8' })).toBeNull();
    });
    expect(await screen.findByText('22')).toBeTruthy();
  });
});
