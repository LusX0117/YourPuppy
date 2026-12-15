import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

declare global {
  interface Window {
    /** 由安卓原生 onBackPressed 调用：返回 "handled" 表示已消费，其他值表示退出 App */
    __puppyHandleBack?: () => string;
  }
}

const ROOT_PATHS = new Set(['/', '/login', '/register', '/owner', '/puppy']);

function parentOf(pathname: string): string | null {
  if (pathname.startsWith('/owner/')) return '/owner';
  if (pathname.startsWith('/puppy/')) return '/puppy';
  return null;
}

/**
 * 安卓返回键/侧滑手势：优先在应用内返回上一级，只有停在 Tab 首页时才交给原生退出。
 * 原生侧见 MainActivity.onBackPressed。
 */
export default function AndroidBackHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.__puppyHandleBack = () => {
      const { pathname, key } = location;
      if (ROOT_PATHS.has(pathname)) return 'exit';

      const parent = parentOf(pathname);
      // 直接深链进入（没有历史栈）时退到所属 Tab，避免把 WebView 退空
      if (key === 'default' && parent) {
        navigate(parent, { replace: true });
        return 'handled';
      }
      navigate(-1);
      return 'handled';
    };

    return () => {
      delete window.__puppyHandleBack;
    };
  }, [location, navigate]);

  return null;
}
