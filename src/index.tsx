import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import { Toaster } from 'sonner';
import { Capacitor } from '@capacitor/core';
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

// 手机上把状态栏调成和页面一样的暖色、深色图标，避免顶部出现一条灰带
if (Capacitor.isNativePlatform()) {
  void StatusBar.setOverlaysWebView({ overlay: false });
  void StatusBar.setBackgroundColor({ color: '#FDF3E7' });
  void StatusBar.setStyle({ style: Style.Dark });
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

