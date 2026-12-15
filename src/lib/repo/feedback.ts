import { api, errorMessage } from '@/lib/api';

export interface IFeedback {
  id: string;
  content: string;
  status: 'open' | 'handled';
  createdAt: string;
}

/** 提交一条意见反馈，内容会出现在管理后台的「反馈」页 */
export async function submitFeedback(content: string): Promise<{ ok: true; feedback: IFeedback } | { ok: false; message: string }> {
  try {
    const data = await api.post<{ feedback: IFeedback }>('/api/feedback', { content });
    return { ok: true, feedback: data.feedback };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
