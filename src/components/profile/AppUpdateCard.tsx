import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import UpdateDialog from '@/components/common/UpdateDialog';
import { checkAppUpdate, getCurrentVersion, type IUpdateInfo } from '@/lib/update';
import { isNativePushAvailable } from '@/lib/native-push';

/** 「我的」页里的版本信息与手动检查更新入口。 */
export default function AppUpdateCard() {
  const [version, setVersion] = useState<{ versionCode: number; versionName: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const [info, setInfo] = useState<IUpdateInfo | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void getCurrentVersion().then((next) => {
      if (alive) setVersion(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  const check = async () => {
    if (checking) return;
    if (!isNativePushAvailable()) {
      toast.info('检查更新只在安卓 App 内可用');
      return;
    }
    setChecking(true);
    try {
      const next = await checkAppUpdate();
      if (next) {
        setInfo(next);
        setOpen(true);
      } else {
        toast.success('已经是最新版本啦');
      }
    } catch {
      toast.error('检查更新失败，请检查网络后重试');
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            应用更新
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {version ? `当前版本 v${version.versionName}（${version.versionCode}）` : '网页版无需更新'}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="shrink-0 rounded-full"
          onClick={() => void check()}
          disabled={checking}
        >
          <RefreshCw className={`mr-1 h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
          {checking ? '检查中…' : '检查更新'}
        </Button>
      </div>
      <UpdateDialog info={info} open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
