import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import { Toaster } from 'sonner';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { StatusBar, Style } from '@capacitor/status-bar';
import { ErrorFallback } from '@/components/ErrorFallback';
import UpdatePrompt from '@/components/common/UpdatePrompt';
import ServerGate from '@/components/system/ServerGate';
import { IS_SELF_HOSTED_BUILD } from '@/lib/server-config';
import AuthProvider from '@/contexts/AuthProvider';
import NotificationGate from '@/contexts/NotificationGate';
import App from './app';
import './index.css';

if (IS_SELF_HOSTED_BUILD) document.title = 'YourPuppy';

// 手机上把状态栏调成和页面一样的暖色、深色图标，避免顶部出现黑边或灰带
if (Capacitor.isNativePlatform()) {
  const platform = Capacitor.getPlatform();
  if (platform === 'ios') {
    // iOS 让 WebView 顶到状态栏下面，页面用 env(safe-area-inset-top) 自己留白，
    // 否则状态栏那一条会露出原生背景变成黑边。
    void StatusBar.setOverlaysWebView({ overlay: true });
    void StatusBar.setStyle({ style: Style.Light });
  } else {
    void StatusBar.setOverlaysWebView({ overlay: false });
    void StatusBar.setBackgroundColor({ color: '#FDF3E7' });
    void StatusBar.setStyle({ style: Style.Dark });
  }

  // iOS WebView 里 target="_blank" 会被拦掉，统一交给系统浏览器打开
  document.addEventListener('click', (event) => {
    const anchor = (event.target as Element | null)?.closest?.('a[target="_blank"]') as HTMLAnchorElement | null;
    if (!anchor?.href || !/^https?:\/\//.test(anchor.href)) return;
    event.preventDefault();
    void Browser.open({ url: anchor.href });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.MIAODA_CLIENT_BASE_PATH || '/'}>
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <ServerGate>
          <AuthProvider>
            <NotificationGate>
              <App />
            </NotificationGate>
            <UpdatePrompt />
            <Toaster position="top-center" offset={56} mobileOffset={56} richColors closeButton />
          </AuthProvider>
        </ServerGate>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);

