import { api, errorMessage } from '@/lib/api';

const APP_VERSION = String(import.meta.env.VITE_APP_VERSION ?? '2.0.2');
const PACKAGE_NAME = String(import.meta.env.VITE_APP_PACKAGE ?? 'com.puppy.app');

export interface IFeedback {
  id: string;
  content: string;
  status: 'open' | 'handled';
  appVersion?: string;
  packageName?: string;
  createdAt: string;
}

/** 提交一条意见反馈，内容会出现在管理后台的「反馈」页 */
export async function submitFeedback(content: string): Promise<{ ok: true; feedback: IFeedback } | { ok: false; message: string }> {
  try {
    const data = await api.post<{ feedback: IFeedback }>('/api/feedback', {
      content,
      source: 'official',
      appVersion: APP_VERSION,
      packageName: PACKAGE_NAME,
    });
    return { ok: true, feedback: data.feedback };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
