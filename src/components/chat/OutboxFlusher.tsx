import { useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { flushOutbox } from '@/lib/outbox-flush';

/** 登录后在后台补发离线消息，不依赖用户停在聊天页。 */
export default function OutboxFlusher() {
  const { user } = useAuth();
  const { online } = useNetworkStatus();
  const userId = user?.id;

  useEffect(() => {
    if (!userId || !online) return;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      void flushOutbox(userId);
    };
    run();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') run();
    }, 15000);
    window.addEventListener('online', run);
    document.addEventListener('visibilitychange', run);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('online', run);
      document.removeEventListener('visibilitychange', run);
    };
  }, [online, userId]);

  return null;
}
