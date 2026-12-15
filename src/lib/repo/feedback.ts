import { api, errorMessage } from '@/lib/api';
import {
  FEEDBACK_APP_VERSION,
  FEEDBACK_PACKAGE_NAME,
  FEEDBACK_SOURCE,
  relayFeedback,
} from '@/lib/feedback-relay';

export interface IFeedback {
  id: string;
  content: string;
  status: 'open' | 'handled';
  source?: 'official' | 'yourpuppy';
  appVersion?: string;
  packageName?: string;
  createdAt: string;
}

/** 提交一条意见反馈，内容会出现在管理后台的「反馈」页 */
export async function submitFeedback(content: string): Promise<{ ok: true; feedback: IFeedback } | { ok: false; message: string }> {
  try {
    const data = await api.post<{ feedback: IFeedback }>('/api/feedback', {
      content,
      source: FEEDBACK_SOURCE,
      appVersion: FEEDBACK_APP_VERSION,
      packageName: FEEDBACK_PACKAGE_NAME,
    });
    // 空白包额外回传到主管理后台；失败不回滚本地反馈。
    void relayFeedback(content);
    return { ok: true, feedback: data.feedback };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}
