import { useEffect, useState } from 'react';
import { Download, PawPrint, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { installAppUpdate, onUpdateProgress, type IUpdateInfo } from '@/lib/update';

interface UpdateDialogProps {
  info: IUpdateInfo | null;
  open: boolean;
  onClose: () => void;
  /** 低于服务器最低版本时必须更新，不能关闭 */
  required?: boolean;
}

/** 新版提示 + 下载进度，启动自动检查和手动检查共用。 */
export default function UpdateDialog({ info, open, onClose, required = false }: UpdateDialogProps) {
  const [percent, setPercent] = useState(0);
  const [status, setStatus] = useState<'idle' | 'downloading' | 'installing'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    if (status !== 'downloading') return undefined;
    let cancelled = false;
    let dispose: (() => Promise<void>) | undefined;
    void onUpdateProgress((state) => {
      if (state.message) {
        setError(state.message);
        setStatus('idle');
        return;
      }
      if (typeof state.percent === 'number') setPercent(state.percent);
      if (state.done) setStatus('installing');
    }).then((cleanup) => {
      if (cancelled) void cleanup();
      else dispose = cleanup;
    });
    return () => {
      cancelled = true;
      void dispose?.();
    };
  }, [status]);

  if (!info) return null;

  const start = async () => {
    setError('');
    setPercent(0);
    setStatus('downloading');
    try {
      await installAppUpdate(info.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : '无法开始更新');
      setStatus('idle');
    }
  };

  const size = info.size ? `${(info.size / 1024 / 1024).toFixed(1)} MB` : '';

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          if (required && status === 'idle') return;
          if (status !== 'idle') return;
          setPercent(0);
          setStatus('idle');
          setError('');
          onClose();
        }
      }}
    >
      <DialogContent className="glass max-w-sm rounded-3xl border-white/70">
        <DialogHeader>
          <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[hsl(28_95%_62%)] to-[hsl(20_85%_50%)] text-white shadow-lg">
            <PawPrint className="h-6 w-6" aria-hidden="true" />
          </div>
          <DialogTitle className="flex items-center gap-2 text-lg">
            发现新版本 v{info.versionName}
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          </DialogTitle>
          <DialogDescription>
            {size ? `安装包 ${size}，` : ''}下载完成后会直接打开安装界面。
            {required ? ' 2.0.0 使用新的发布签名，如果系统提示签名不一致，请先卸载旧版再安装；聊天记录保存在服务器，不会丢失。' : ' 账户数据不受影响。'}
          </DialogDescription>
        </DialogHeader>

        {info.notes ? (
          <div className="rounded-2xl bg-secondary/60 px-4 py-3 text-sm leading-relaxed text-foreground/80">
            {info.notes}
          </div>
        ) : null}

        {status === 'downloading' ? (
          <div className="space-y-2">
            <Progress value={percent} className="h-2" />
            <p className="text-xs text-muted-foreground">正在下载 {percent}%…</p>
          </div>
        ) : null}
        {status === 'installing' ? (
          <p className="text-sm text-primary">下载完成，正在打开安装界面…</p>
        ) : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter className="gap-2 sm:gap-2">
          {required ? (
            <p className="mr-auto text-xs text-muted-foreground">当前版本已停止服务，请更新后继续使用</p>
          ) : (
            <Button variant="ghost" disabled={status !== 'idle'} onClick={onClose}>
              以后再说
            </Button>
          )}
          <Button onClick={() => void start()} disabled={status !== 'idle'}>
            <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {status === 'idle' ? '立即更新' : '更新中…'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
