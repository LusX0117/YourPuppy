import type { ReactNode } from 'react';
import { useAuth } from '@/contexts/auth-context';
import NotificationProvider from '@/contexts/NotificationProvider';

// EXPORTS: NotificationGate

/** 换了账户就整个重建通知状态，避免上一个人的未读数残留 */
export default function NotificationGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return (
    <NotificationProvider key={user?.id ?? 'guest'} user={user}>
      {children}
    </NotificationProvider>
  );
}
