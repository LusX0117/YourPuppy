import { api, ApiError, errorMessage } from '@/lib/api';
import { notifyDataChanged } from '@/lib/live';
import { validateItem, type IItemInput, type ItemErrors } from '@/lib/rules';
import { todayString } from '@/lib/time';
import type { IItem, IRedemption } from '@/lib/types';

// EXPORTS: ItemResult, PurchaseResult, createItem, getItem, listItemsByOwner, setItemStatus,
//          listItemsForPuppy, purchaseItem, listRedemptionsByPuppy, listRedemptionsByOwner

export type ItemResult =
  | { ok: true; item: IItem }
  | { ok: false; message: string; errors?: ItemErrors };

export type PurchaseResult =
  | { ok: true; balance: number; redemption: IRedemption }
  | {
      ok: false;
      reason: 'forbidden' | 'not-found' | 'removed' | 'expired' | 'insufficient';
      message: string;
      balance?: number;
    };

export async function createItem(_ownerId: string, input: IItemInput): Promise<ItemResult> {
  const errors = validateItem(input, todayString());
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: '请检查填写内容', errors };
  }
  try {
    const data = await api.post<{ item: IItem }>('/api/items', {
      name: input.name.trim(),
      price: Number(input.price),
      expiresAt: input.expiresAt,
    });
    notifyDataChanged();
    return { ok: true, item: data.item };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function getItem(itemId: string): Promise<IItem | undefined> {
  try {
    const data = await api.get<{ item: IItem }>(`/api/items/${encodeURIComponent(itemId)}`);
    return data.item;
  } catch {
    return undefined;
  }
}

export async function listItemsByOwner(_ownerId: string): Promise<IItem[]> {
  try {
    const data = await api.get<{ items: IItem[] }>('/api/items');
    return data.items;
  } catch {
    return [];
  }
}

export async function listItemsForPuppy(_puppyId: string): Promise<IItem[]> {
  try {
    const data = await api.get<{ items: IItem[] }>('/api/store');
    return data.items;
  } catch {
    return [];
  }
}

export async function setItemStatus(
  itemId: string,
  _ownerId: string,
  status: 'active' | 'removed',
): Promise<ItemResult> {
  try {
    const data = await api.patch<{ item: IItem }>(`/api/items/${encodeURIComponent(itemId)}`, {
      status,
    });
    notifyDataChanged();
    return { ok: true, item: data.item };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function purchaseItem(itemId: string, _puppyId: string): Promise<PurchaseResult> {
  try {
    const data = await api.post<{ balance: number; redemption: IRedemption }>(
      `/api/items/${encodeURIComponent(itemId)}/purchase`,
    );
    notifyDataChanged();
    return { ok: true, balance: data.balance, redemption: data.redemption };
  } catch (error) {
    const message = errorMessage(error);
    if (message.includes('币不够')) return { ok: false, reason: 'insufficient', message };
    if (message.includes('过期')) return { ok: false, reason: 'expired', message };
    if (message.includes('下架')) return { ok: false, reason: 'removed', message };
    if (error instanceof ApiError && error.status === 403) {
      return { ok: false, reason: 'forbidden', message };
    }
    if (error instanceof ApiError && error.status === 404) {
      return { ok: false, reason: 'not-found', message };
    }
    return { ok: false, reason: 'forbidden', message };
  }
}

export async function listRedemptionsByPuppy(_puppyId: string): Promise<IRedemption[]> {
  try {
    const data = await api.get<{ redemptions: IRedemption[] }>('/api/redemptions');
    return data.redemptions;
  } catch {
    return [];
  }
}

export async function listRedemptionsByOwner(_ownerId: string): Promise<IRedemption[]> {
  return listRedemptionsByPuppy(_ownerId);
}
