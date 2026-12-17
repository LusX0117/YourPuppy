import { api, ApiError, errorMessage } from '@/lib/api';
import { notifyDataChanged } from '@/lib/live';
import { validateItem, type IItemInput, type ItemErrors } from '@/lib/rules';
import { todayString } from '@/lib/time';
import type { IItem, IRedemption } from '@/lib/types';

// EXPORTS: ItemResult, PurchaseResult, RedemptionActionResult, createItem, getItem, listItemsByOwner,
//          updateItem, deleteItem, setItemStatus, listItemsForPuppy, purchaseItem,
//          listRedemptionsByPuppy, listRedemptionsByOwner, useRedemption, cancelRedemption

export type ItemResult =
  | { ok: true; item: IItem }
  | { ok: false; message: string; errors?: ItemErrors };

export type PurchaseResult =
  | { ok: true; balance: number; redemption: IRedemption }
  | {
      ok: false;
      reason: 'forbidden' | 'not-found' | 'removed' | 'expired' | 'insufficient' | 'sold-out' | 'limit';
      message: string;
      balance?: number;
    };

export type RedemptionActionResult =
  | { ok: true; redemption: IRedemption; balance?: number }
  | { ok: false; message: string };

const limitBody = (input: IItemInput) => ({
  stock: input.stock.trim() === '' ? null : Number(input.stock),
  perPuppyLimit: input.perPuppyLimit.trim() === '' ? null : Number(input.perPuppyLimit),
});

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
      ...limitBody(input),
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

export async function updateItem(
  itemId: string,
  input: IItemInput,
  original: IItem,
): Promise<ItemResult> {
  const errors = validateItem(input, todayString(), {
    // 已过期的物品仍可改名称/价格；只有日期真的被改动时才要求不能填过去。
    allowPastExpiry: input.expiresAt === original.expiresAt,
  });
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: '请检查填写内容', errors };
  }

  const body: {
    name?: string;
    price?: number;
    expiresAt?: string;
    stock?: number | null;
    perPuppyLimit?: number | null;
  } = {};
  const name = input.name.trim();
  const price = Number(input.price);
  if (name !== original.name) body.name = name;
  if (price !== original.price) body.price = price;
  if (input.expiresAt !== original.expiresAt) body.expiresAt = input.expiresAt;
  const nextStock = input.stock.trim() === '' ? null : Number(input.stock);
  const nextLimit = input.perPuppyLimit.trim() === '' ? null : Number(input.perPuppyLimit);
  if (nextStock !== (original.stock ?? null)) body.stock = nextStock;
  if (nextLimit !== (original.perPuppyLimit ?? null)) body.perPuppyLimit = nextLimit;
  if (Object.keys(body).length === 0) return { ok: true, item: original };

  try {
    const data = await api.patch<{ item: IItem }>(`/api/items/${encodeURIComponent(itemId)}`, body);
    notifyDataChanged();
    return { ok: true, item: data.item };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function deleteItem(
  itemId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await api.del<{ ok: boolean }>(`/api/items/${encodeURIComponent(itemId)}`);
    notifyDataChanged();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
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
    if (message.includes('售罄')) return { ok: false, reason: 'sold-out', message };
    if (message.includes('最多兑换')) return { ok: false, reason: 'limit', message };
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

export async function useRedemption(redemptionId: string): Promise<RedemptionActionResult> {
  try {
    const data = await api.post<{ redemption: IRedemption }>(
      `/api/redemptions/${encodeURIComponent(redemptionId)}/use`,
    );
    notifyDataChanged();
    return { ok: true, redemption: data.redemption };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function cancelRedemption(redemptionId: string): Promise<RedemptionActionResult> {
  try {
    const data = await api.post<{ redemption: IRedemption; balance: number }>(
      `/api/redemptions/${encodeURIComponent(redemptionId)}/cancel`,
    );
    notifyDataChanged();
    return { ok: true, redemption: data.redemption, balance: data.balance };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
