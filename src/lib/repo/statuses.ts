import { api, errorMessage } from '@/lib/api';
import { notifyDataChanged } from '@/lib/live';
import { validateStatusText } from '@/lib/rules';
import type { IPuppyStatus } from '@/lib/types';

// EXPORTS: setStatus, getLatestStatus, listLatestStatusesForOwner

/** 小狗更新状态；保留历史，首页展示最新一条 */
export async function setStatus(
  _puppyId: string,
  text: string,
): Promise<{ ok: boolean; message?: string; data?: IPuppyStatus }> {
  const error = validateStatusText(text);
  if (error) return { ok: false, message: error };

  try {
    const data = await api.put<{ status: IPuppyStatus }>('/api/status', { text });
    notifyDataChanged();
    return { ok: true, data: data.status };
  } catch (err) {
    return { ok: false, message: errorMessage(err) };
  }
}

export async function getLatestStatus(_puppyId: string): Promise<IPuppyStatus | undefined> {
  try {
    const data = await api.get<{ status: IPuppyStatus | null }>('/api/status');
    return data.status ?? undefined;
  } catch {
    return undefined;
  }
}

/** 主人首页用：每只小狗的最新状态 */
export async function listLatestStatusesForOwner(
  _ownerId: string,
): Promise<Record<string, IPuppyStatus>> {
  try {
    const data = await api.get<{ statuses: IPuppyStatus[] }>('/api/statuses');
    const result: Record<string, IPuppyStatus> = {};
    for (const status of data.statuses) result[status.puppyId] = status;
    return result;
  } catch {
    return {};
  }
}
