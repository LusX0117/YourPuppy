import { api } from '@/lib/api';

export interface IAnnouncement {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

/** 当前展示中的公告；没有或网络失败都返回 null，公告栏直接不渲染。 */
export async function getAnnouncement(): Promise<IAnnouncement | null> {
  try {
    const data = await api.get<{ announcement: IAnnouncement | null }>('/api/announcement');
    return data.announcement ?? null;
  } catch {
    return null;
  }
}
