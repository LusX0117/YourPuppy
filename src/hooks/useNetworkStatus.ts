import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Network, type ConnectionStatus } from '@capacitor/network';

export interface INetworkStatus {
  online: boolean;
  offline: boolean;
  type: ConnectionStatus['connectionType'];
  checked: boolean;
}

/** 同时看系统网络状态和 API 的实际失败回退事件，避免“Wi-Fi 已连接但服务器不可达”时仍显示在线。 */
export function useNetworkStatus(): INetworkStatus {
  const [status, setStatus] = useState<INetworkStatus>(() => {
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    return { online, offline: !online, type: 'unknown', checked: false };
  });

  useEffect(() => {
    let alive = true;
    const update = (online: boolean, type: ConnectionStatus['connectionType'] = 'unknown') => {
      if (alive) setStatus({ online, offline: !online, type, checked: true });
    };

    const onOffline = () => update(false);
    const onOnline = () => update(true);
    const onApiOffline = () => update(false);
    const onApiOnline = () => update(true);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener('puppy:offline', onApiOffline);
    window.addEventListener('puppy:online', onApiOnline);

    let remove: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      void Network.getStatus()
        .then((next) => update(next.connected, next.connectionType))
        .catch(() => update(navigator.onLine));
      void Network.addListener('networkStatusChange', (next) => update(next.connected, next.connectionType))
        .then((handle) => {
          remove = () => void handle.remove();
        })
        .catch(() => {});
    } else {
      update(navigator.onLine);
    }

    return () => {
      alive = false;
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('puppy:offline', onApiOffline);
      window.removeEventListener('puppy:online', onApiOnline);
      remove?.();
    };
  }, []);

  return { ...status, offline: !status.online };
}
