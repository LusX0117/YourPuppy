import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/auth-context';
import LoadingScreen from '@/components/common/LoadingScreen';
import OutboxFlusher from '@/components/chat/OutboxFlusher';

interface RequireAuthProps {
  /** 注销冷静期页面需要允许已提交注销的账号进入 */
  allowDeleting?: boolean;
}

export default function RequireAuth({ allowDeleting = false }: RequireAuthProps) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.deletionPending && !allowDeleting) {
    return <Navigate to="/restore-account" replace />;
  }

  return (
    <>
      <OutboxFlusher />
      <Outlet />
    </>
  );
}
