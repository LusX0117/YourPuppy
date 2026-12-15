import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CoinCelebration from '@/components/coins/CoinCelebration';
import AuthProvider from '@/contexts/AuthProvider';
import { resetDatabase } from '@/lib/db';
import { adjustCoins } from '@/lib/repo/coins';
import { getCoinEvents, markCoinEventSeen } from '@/lib/repo/coinEvents';
import { bindPuppy, seedOwner, seedPuppy, setSession } from '@/test/fixtures';

function renderCelebration() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CoinCelebration />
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

describe('小狗端币动画', () => {
  it('加币后播放全屏 Good Boy，显示金额和理由', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await adjustCoins({
      puppyId: puppy.id,
      operatorId: owner.id,
      amount: 9,
      type: 'add',
      note: '今天乖乖吃饭',
    });

    setSession(puppy.id);
    renderCelebration();

    const overlay = await screen.findByTestId('coin-celebration');
    expect(overlay.getAttribute('aria-label')).toBe('Good Boy');
    expect(await screen.findByText('Good Boy')).toBeTruthy();
    expect(await screen.findByText(/\+9/)).toBeTruthy();
    expect(await screen.findByText('今天乖乖吃饭')).toBeTruthy();
  });

  it('扣币播放 Bad Boy，点一下收起并标记已看', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(owner.id);
    await adjustCoins({
      puppyId: puppy.id,
      operatorId: owner.id,
      amount: 30,
      type: 'add',
      note: '初始',
    });
    setSession(puppy.id);
    const first = await getCoinEvents();
    expect(first.pending).not.toBeNull();
    await markCoinEventSeen(first.pending!.id);

    setSession(owner.id);
    await adjustCoins({
      puppyId: puppy.id,
      operatorId: owner.id,
      amount: 7,
      type: 'deduct',
      note: '把拖鞋咬坏了',
    });

    setSession(puppy.id);
    renderCelebration();

    const overlay = await screen.findByTestId('coin-celebration');
    expect(overlay.getAttribute('aria-label')).toBe('Bad Boy');
    expect(await screen.findByText(/−7/)).toBeTruthy();

    fireEvent.click(overlay);
    await waitFor(() => {
      expect(screen.queryByTestId('coin-celebration')).toBeNull();
    });
    await waitFor(async () => {
      expect((await getCoinEvents()).pending).toBeNull();
    });
  });

  it('主人端不会出现币动画', async () => {
    const owner = await seedOwner();
    setSession(owner.id);
    renderCelebration();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByTestId('coin-celebration')).toBeNull();
  });
});
