// 安卓常驻通知通道：登录后由原生前台服务保持 SSE 长连接，锁屏也能收到消息。
// 浏览器 / 开发环境自动降级为空操作，不影响现有 6 秒轮询。
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { getToken } from '@/lib/api';
import { getApiBase } from '@/lib/server-config';

interface INotificationStatus {
  enabled: boolean;
  ignoringBatteryOptimizations: boolean;
  serviceRunning: boolean;
  brand: string;
  sdk: number;
}

interface IPuppyPush {
  start(options: { baseUrl: string; token: string }): Promise<void>;
  stop(): Promise<void>;
  setForeground(options: { foreground: boolean }): Promise<void>;
  getVersion(): Promise<{ versionCode: number; versionName: string }>;
  installUpdate(options: { url: string }): Promise<void>;
  notificationStatus(): Promise<INotificationStatus>;
  openNotificationSettings(): Promise<void>;
  requestIgnoreBatteryOptimizations(): Promise<void>;
  openAutoStartSettings(): Promise<void>;
  addListener(
    event: 'downloadProgress' | 'downloadDone' | 'downloadError',
    listener: (data: { percent?: number; message?: string }) => void,
  ): Promise<PluginListenerHandle>;
}

export const PuppyPush = registerPlugin<IPuppyPush>('PuppyPush');

/**
 * 安卓前台服务 + APK 安装器专用。
 * iOS 没有常驻前台服务，也不允许安装 APK：消息继续走页面轮询，更新走 App Store / TestFlight，
 * 所以这些能力在 iOS 上一律关闭，避免误触发安卓专属的原生调用。
 */
export const isNativePushAvailable = () =>
  Capacitor.getPlatform() === 'android' && Boolean(getApiBase());

/** 登录态变化时调用：有用户就保持连接，退出就断开。 */
export async function syncNativePush(hasUser: boolean) {
  if (!isNativePushAvailable()) return;
  const token = getToken();
  if (!hasUser || !token) {
    await PuppyPush.stop().catch(() => undefined);
    return;
  }
  await PuppyPush.start({ baseUrl: getApiBase(), token }).catch(() => undefined);
}

/** 应用在前台时不再弹系统通知，避免和页面里的 toast 重复。 */
export function bindNativePushVisibility() {
  if (!isNativePushAvailable()) return () => undefined;
  const report = () => {
    void PuppyPush.setForeground({ foreground: document.visibilityState === 'visible' }).catch(() => undefined);
  };
  report();
  document.addEventListener('visibilitychange', report);
  return () => document.removeEventListener('visibilitychange', report);
}
