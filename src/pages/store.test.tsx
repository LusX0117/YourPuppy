import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/app';
import AuthProvider from '@/contexts/AuthProvider';
import { resetDatabase } from '@/lib/db';
import { adjustCoins } from '@/lib/repo/coins';
import { createItem } from '@/lib/repo/items';
import { bindPuppy, expireItem, seedOwner, seedPuppy, setSession } from '@/test/fixtures';
import { toDateString } from '@/lib/time';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

async function addItem(ownerId: string, name: string, price: string, expiresAt = dateOffset(3)) {
  const result = await createItem(ownerId, { name, price, expiresAt, stock: '', perPuppyLimit: '' });
  if (result.ok === false) throw new Error(`上架测试物品失败: ${result.message}`);
  return result.item;
}

beforeEach(async () => {
  await resetDatabase();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('主人商店', () => {
  it('可以上架物品，货架显示名称、价格和在售状态', async () => {
    const owner = await seedOwner();
    setSession(owner.id);

    renderAt('/owner/store');

    fireEvent.click(await screen.findByRole('button', { name: '上架' }));
    fireEvent.change(await screen.findByLabelText('物品名称'), {
      target: { value: '一起看一场电影' },
    });
    fireEvent.change(screen.getByLabelText('需要多少 puppy 币'), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText('有效期至'), { target: { value: dateOffset(5) } });
    fireEvent.click(screen.getByRole('button', { name: '确认上架' }));

    expect(await screen.findByText('一起看一场电影')).toBeTruthy();
    expect(screen.getByText('在售')).toBeTruthy();
    expect(screen.getByText('30 币')).toBeTruthy();
  });

  it('空名称不会提交', async () => {
    const owner = await seedOwner();
    setSession(owner.id);
    renderAt('/owner/store');

    fireEvent.click(await screen.findByRole('button', { name: '上架' }));
    fireEvent.click(screen.getByRole('button', { name: '确认上架' }));

    expect(await screen.findByText('请填写物品名称')).toBeTruthy();
  });

  it('下架后状态变为已下架，可以重新上架', async () => {
    const owner = await seedOwner();
    await addItem(owner.id, '摸摸头', '10');
    setSession(owner.id);

    renderAt('/owner/store');

    fireEvent.click(await screen.findByRole('button', { name: '下架' }));
    expect(await screen.findByText('已下架')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '重新上架' }));
    await waitFor(() => {
      expect(screen.getByText('在售')).toBeTruthy();
    });
  });

  it('可以编辑物品名称、价格和有效期', async () => {
    const owner = await seedOwner();
    await addItem(owner.id, '摸摸头', '10');
    setSession(owner.id);

    renderAt('/owner/store');

    fireEvent.click(await screen.findByRole('button', { name: '编辑' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('编辑物品')).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText('物品名称'), {
      target: { value: '摸头十分钟' },
    });
    fireEvent.change(within(dialog).getByLabelText('需要多少 puppy 币'), {
      target: { value: '18' },
    });
    fireEvent.change(within(dialog).getByLabelText('有效期至'), {
      target: { value: dateOffset(8) },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存修改' }));

    expect(await screen.findByText('摸头十分钟')).toBeTruthy();
    expect(screen.getByText('18 币')).toBeTruthy();
    expect(screen.getByText(new RegExp(`有效期至 ${dateOffset(8)}`))).toBeTruthy();
  });

  it('删除后物品从货架消失', async () => {
    const owner = await seedOwner();
    await addItem(owner.id, '摸摸头', '10');
    setSession(owner.id);

    renderAt('/owner/store');

    fireEvent.click(await screen.findByRole('button', { name: '删除' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText('删除「摸摸头」？')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '确认删除' }));

    await waitFor(() => {
      expect(screen.queryByText('摸摸头')).toBeNull();
    });
    expect(await screen.findByText('货架还是空的')).toBeTruthy();
  });
});

describe('小狗商店', () => {
  it('看到主人的物品和兑换按钮，兑换后扣币并生成记录', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({ puppyId: puppy.id, operatorId: owner.id, amount: 50, type: 'add' });
    await addItem(owner.id, '看电影', '30');

    setSession(puppy.id);
    renderAt('/puppy/store');

    expect(await screen.findByText('看电影')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '兑换' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('兑换「看电影」')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '确认兑换' }));

    expect(await screen.findByText('20')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('我的票夹')).toBeTruthy();
    });
    expect(screen.getAllByText('看电影').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('待使用')).toBeTruthy();
  });

  it('余额不足时按钮显示余额不足', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({ puppyId: puppy.id, operatorId: owner.id, amount: 5, type: 'add' });
    await addItem(owner.id, '大餐', '100');

    setSession(puppy.id);
    renderAt('/puppy/store');

    const confirm = await screen.findByRole('button', { name: '余额不足' });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
  });

  it('过期物品显示已过期且不能兑换', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    const item = await addItem(owner.id, '过期奖励', '10');
    await expireItem(item.id);

    setSession(puppy.id);
    renderAt('/puppy/store');

    expect(await screen.findByText('过期奖励')).toBeTruthy();
    expect(screen.getAllByText('已过期').length).toBeGreaterThanOrEqual(1);
    const button = screen.getByRole('button', { name: '已过期' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('主人查看兑换记录', () => {
  it('小狗兑换后，主人端显示小狗昵称、物品与价格', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({ puppyId: puppy.id, operatorId: owner.id, amount: 50, type: 'add' });
    await addItem(owner.id, '看电影', '30');

    setSession(puppy.id);
    const first = renderAt('/puppy/store');
    fireEvent.click(await screen.findByRole('button', { name: '兑换' }));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: '确认兑换' }),
    );
    await screen.findByText('待使用');
    first.unmount();

    setSession(owner.id);
    renderAt('/owner/store');

    expect(await screen.findByText('小狗的票夹')).toBeTruthy();
    expect(await screen.findByText(/小柴/)).toBeTruthy();
    expect(screen.getAllByText(/看电影/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/待使用/).length).toBeGreaterThanOrEqual(1);
  });
});
