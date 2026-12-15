import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/auth-context';
import { homePathFor } from '@/lib/nav';
import LoadingScreen from '@/components/common/LoadingScreen';

export default function EntryRedirect() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.deletionPending) return <Navigate to="/restore-account" replace />;
  return <Navigate to={homePathFor(user.role)} replace />;
}
