import { api } from '@/lib/api';
import type { ICoinEvent } from '@/lib/types';

export interface ICoinEventsResult {
  latest: ICoinEvent | null;
  pending: ICoinEvent | null;
}

/** 小狗端：最新一条币变化，以及等待播放动画的那一条 */
export async function getCoinEvents(): Promise<ICoinEventsResult> {
  try {
    return await api.get<ICoinEventsResult>('/api/coins/events');
  } catch {
    return { latest: null, pending: null };
  }
}

/** 动画播放完标记已看，同一笔不会再播 */
export async function markCoinEventSeen(id: string): Promise<void> {
  try {
    await api.post(`/api/coins/events/${encodeURIComponent(id)}/seen`, {});
  } catch {
    // 下次进入还会再试一次，不打断当前操作
  }
}
