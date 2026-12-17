import { useContext, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '@/contexts/auth-context';

declare global {
  interface Window {
    /** 由安卓原生 onBackPressed 调用：返回 "handled" 表示已消费，其他值表示退出 App */
    __puppyHandleBack?: () => string;
  }
}

const ROOT_PATHS = new Set(['/', '/login', '/register', '/restore-account', '/owner', '/puppy']);

function parentOf(pathname: string, home: string, profile: string): string | null {
  if (pathname.startsWith('/owner/')) return '/owner';
  if (pathname.startsWith('/puppy/')) return '/puppy';
  if (pathname === '/blocks' || pathname.startsWith('/settings/')) return profile;
  if (pathname === '/search' || pathname.startsWith('/users/')) return home;
  return null;
}

/**
 * 安卓返回键/侧滑手势：按界面层级返回上一级，只有停在 Tab 首页时才交给原生退出。
 * 原生侧见 MainActivity.onBackPressed。
 */
export default function AndroidBackHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useContext(AuthContext);
  const role = auth?.user?.role ?? (location.pathname.startsWith('/puppy') ? 'puppy' : 'owner');
  const home = role === 'puppy' ? '/puppy' : '/owner';
  const profile = role === 'puppy' ? '/puppy/profile' : '/owner/profile';

  useEffect(() => {
    window.__puppyHandleBack = () => {
      const { pathname } = location;

      // 聊天详情是页面内的全屏层，不属于路由；先让它有机会消费返回。
      const overlayBack = new CustomEvent('puppy:back', { cancelable: true });
      window.dispatchEvent(overlayBack);
      if (overlayBack.defaultPrevented) return 'handled';

      if (ROOT_PATHS.has(pathname)) return 'exit';

      const parent = parentOf(pathname, home, profile);
      navigate(parent ?? home, { replace: true });
      return 'handled';
    };

    return () => {
      delete window.__puppyHandleBack;
    };
  }, [location, navigate, home, profile]);

  return null;
}
