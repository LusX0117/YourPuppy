import { api, errorMessage } from '@/lib/api';
import { notifyDataChanged } from '@/lib/live';
import type { IBlockedUser, IReport, ReportReason, ReportTargetType } from '@/lib/types';

// EXPORTS: REPORT_REASONS, reportContent, listBlockedUsers, blockUser, unblockUser

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'porn', label: '色情低俗' },
  { value: 'harassment', label: '骚扰辱骂' },
  { value: 'scam', label: '诈骗广告' },
  { value: 'minor', label: '未成年人相关' },
  { value: 'infringement', label: '侵权' },
  { value: 'other', label: '其他' },
];

export async function reportContent(input: {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  detail?: string;
}): Promise<{ ok: boolean; message?: string }> {
  try {
    await api.post<{ report: IReport }>('/api/reports', input);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function listBlockedUsers(): Promise<IBlockedUser[]> {
  const data = await api.get<{ blocks: IBlockedUser[] }>('/api/blocks');
  return data.blocks;
}

export async function blockUser(userId: string): Promise<{ ok: boolean; message?: string }> {
  try {
    await api.post('/api/blocks', { userId });
    notifyDataChanged();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function unblockUser(userId: string): Promise<{ ok: boolean; message?: string }> {
  try {
    await api.del(`/api/blocks/${encodeURIComponent(userId)}`);
    notifyDataChanged();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
