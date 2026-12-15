import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/auth-context';
import { homePathFor } from '@/lib/nav';
import type { Role } from '@/lib/nav';
import LoadingScreen from '@/components/common/LoadingScreen';

interface RequireRoleProps {
  role: Role;
}

export default function RequireRole({ role }: RequireRoleProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.deletionPending) {
    return <Navigate to="/restore-account" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }

  return <Outlet />;
}
