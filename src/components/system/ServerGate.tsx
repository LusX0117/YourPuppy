import type { ReactNode } from 'react';
import ServerSetupPage from '@/pages/settings/ServerSetupPage';
import { needsServerSetup } from '@/lib/server-config';

/** 空白包第一次启动时先要求填写服务器，避免在未配置状态下发起任何 API 请求。 */
export default function ServerGate({ children }: { children: ReactNode }) {
  if (needsServerSetup()) return <ServerSetupPage />;
  return <>{children}</>;
}
