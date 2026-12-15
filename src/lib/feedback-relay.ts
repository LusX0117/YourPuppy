// 反馈回传：只发送反馈正文、来源和版本，不发送账号、token、聊天或图片。
// URL 和 key 由构建脚本注入；公开源码不包含任何官方地址。
import { getApiBase } from '@/lib/server-config';

const RELAY_BASE = (import.meta.env.VITE_FEEDBACK_URL ?? '').trim().replace(/\/+$/, '');
const RELAY_KEY = (import.meta.env.VITE_FEEDBACK_KEY ?? '').trim();
export const FEEDBACK_SOURCE = import.meta.env.VITE_APP_FLAVOR === 'yourpuppy' ? 'yourpuppy' : 'official';
export const FEEDBACK_APP_VERSION = (import.meta.env.VITE_APP_VERSION ?? '2.0.0-dev').trim();
export const FEEDBACK_PACKAGE_NAME = (import.meta.env.VITE_APP_PACKAGE ?? 'com.puppy.app').trim();

export function hasFeedbackRelay() {
  return Boolean(RELAY_BASE && RELAY_KEY);
}

export async function relayFeedback(content: string): Promise<void> {
  if (!hasFeedbackRelay()) return;
  // 如果 App 本身就连着主服务器，本地上报已经到达，不需要再复制一份。
  if (getApiBase().replace(/\/+$/, '') === RELAY_BASE) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    await fetch(`${RELAY_BASE}/api/feedback/relay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Feedback-Key': RELAY_KEY,
      },
      body: JSON.stringify({
        content,
        source: FEEDBACK_SOURCE,
        appVersion: FEEDBACK_APP_VERSION,
        packageName: FEEDBACK_PACKAGE_NAME,
      }),
      signal: controller.signal,
    });
  } catch {
    // 回传失败不影响本地反馈已经提交成功。
  } finally {
    clearTimeout(timer);
  }
}
