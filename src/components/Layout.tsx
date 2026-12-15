import { Outlet, useLocation } from 'react-router-dom';
import CoinCelebration from '@/components/coins/CoinCelebration';
import AppHeader from '@/components/nav/AppHeader';
import BottomNav from '@/components/nav/BottomNav';
import { useAuth } from '@/contexts/auth-context';
import type { Role } from '@/lib/nav';

function roleForPath(pathname: string): Role | null {
  if (pathname === '/puppy' || pathname.startsWith('/puppy/')) return 'puppy';
  if (pathname === '/owner' || pathname.startsWith('/owner/')) return 'owner';
  return null;
}

export default function Layout() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const pathRole = roleForPath(pathname);

  if (!pathRole) {
    return <Outlet />;
  }

  const role = user?.role ?? pathRole;

  return (
    <div className="app-aurora relative flex min-h-dvh flex-col overflow-x-clip">
      <AppHeader role={role} nickname={user?.nickname} avatar={user?.avatar} />
      <main
        key={pathname}
        className="page-enter relative z-10 mx-auto w-full min-w-0 max-w-3xl flex-1 px-4 pb-32 pt-4"
      >
        <Outlet />
      </main>
      <BottomNav role={role} />
      <CoinCelebration />
    </div>
  );
}

