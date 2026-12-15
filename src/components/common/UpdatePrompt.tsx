import { useEffect, useState } from 'react';
import UpdateDialog from '@/components/common/UpdateDialog';
import { checkAppUpdate, type IUpdateInfo } from '@/lib/update';

/** 启动时检查一次更新；没有新版就不渲染任何东西。 */
export default function UpdatePrompt() {
  const [info, setInfo] = useState<IUpdateInfo | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(async () => {
      try {
        const next = await checkAppUpdate();
        if (alive && next) {
          setInfo(next);
          setOpen(true);
        }
      } catch {
        // 网络不好时静默跳过，不打扰使用
      }
    }, 1200);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  return <UpdateDialog info={info} open={open} required={info?.required} onClose={() => setOpen(false)} />;
}
