import { useEffect, useRef, useState } from 'react';

// EXPORTS: notifyDataChanged, useLiveTick

const DATA_CHANGED = 'puppy:data-changed';
const TICK_INTERVAL = 6000;
const listeners = new Set<() => void>();
let timer: number | null = null;

function fanout() {
  for (const listener of listeners) listener();
}

function startTimer() {
  if (timer !== null || typeof window === 'undefined') return;
  timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') fanout();
  }, TICK_INTERVAL);
  window.addEventListener('focus', fanout);
  window.addEventListener('online', fanout);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') fanout();
  });
}

/** 任何写操作后调用，让所有正在展示数据的页面立刻重新拉取 */
export function notifyDataChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(DATA_CHANGED));
}

/**
 * 数据「保鲜」心跳：全应用共用一个定时器，页面不可见时不触发。
 * 写操作、回到前台、网络恢复都会立刻触发一次。
 */
export function useLiveTick() {
  const [tick, setTick] = useState(0);
  const hidden = useRef(false);

  useEffect(() => {
    startTimer();
    const listener = () => {
      if (!hidden.current) setTick((value) => value + 1);
    };
    listeners.add(listener);
    window.addEventListener(DATA_CHANGED, listener);

    const onVisibility = () => {
      const isHidden = document.visibilityState !== 'visible';
      const justShown = hidden.current && !isHidden;
      hidden.current = isHidden;
      if (justShown) listener();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      listeners.delete(listener);
      window.removeEventListener(DATA_CHANGED, listener);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return tick;
}
