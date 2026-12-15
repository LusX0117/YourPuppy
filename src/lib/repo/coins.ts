import { api, ApiError, errorMessage } from '@/lib/api';
import { notifyDataChanged } from '@/lib/live';
import { validateCoinAmount } from '@/lib/rules';
import type { ICoinAccount, ICoinTx } from '@/lib/types';

// EXPORTS: CoinResult, ensureCoinAccount, getCoinAccount, adjustCoins, listCoinTx

export type CoinResult =
  | { ok: true; balance: number }
  | {
      ok: false;
      reason: 'forbidden' | 'insufficient' | 'invalid' | 'not-found';
      message: string;
      balance?: number;
    };

interface IAdjustInput {
  puppyId: string;
  operatorId: string;
  amount: number;
  type: 'add' | 'deduct';
  note?: string;
}

/** 币账户在小狗绑定主人时由服务端创建；这里用于读取（不存在会 403/404） */
export async function ensureCoinAccount(puppyId: string): Promise<ICoinAccount> {
  const account = await getCoinAccount(puppyId);
  if (!account) throw new Error('还没有 puppy 币账户');
  return account;
}

export async function getCoinAccount(puppyId: string): Promise<ICoinAccount | undefined> {
  try {
    const data = await api.get<{ account: ICoinAccount }>(
      `/api/puppies/${encodeURIComponent(puppyId)}/coins`,
    );
    return data.account;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) return undefined;
    throw error;
  }
}

export async function adjustCoins(input: IAdjustInput): Promise<CoinResult> {
  const validation = validateCoinAmount(input.amount);
  if (validation) return { ok: false, reason: 'invalid', message: validation };

  try {
    const data = await api.post<{ balance: number }>('/api/coins/adjust', {
      puppyId: input.puppyId,
      amount: input.amount,
      type: input.type,
      note: input.note ?? '',
    });
    notifyDataChanged();
    return { ok: true, balance: data.balance };
  } catch (error) {
    const message = errorMessage(error);
    if (message.includes('余额不足')) {
      return { ok: false, reason: 'insufficient', message };
    }
    if (error instanceof ApiError && error.status === 403) {
      return { ok: false, reason: 'forbidden', message };
    }
    if (error instanceof ApiError && error.status === 404) {
      return { ok: false, reason: 'not-found', message };
    }
    return { ok: false, reason: 'invalid', message };
  }
}

export async function listCoinTx(puppyId: string): Promise<ICoinTx[]> {
  try {
    const data = await api.get<{ transactions: ICoinTx[] }>(
      `/api/puppies/${encodeURIComponent(puppyId)}/coin-tx`,
    );
    return data.transactions;
  } catch {
    return [];
  }
}
