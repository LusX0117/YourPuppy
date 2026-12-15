import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, HardDrive, Image, MessageSquareText, Trash2 } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { clearLocalCache, getCacheStats, type ICacheStats } from '@/lib/local-cache';
import { clearMediaCache, MEDIA_LIMITS } from '@/lib/media-cache';

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const EMPTY: ICacheStats = {
  responseEntries: 0,
  responseBytes: 0,
  mediaBytes: 0,
  mediaEntries: 0,
  chatBytes: 0,
  feedBytes: 0,
};

export default function StorageSettingsPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ICacheStats>(EMPTY);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setStats(await getCacheStats());
  }, []);

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener('puppy:cache-updated', onChange);
    return () => window.removeEventListener('puppy:cache-updated', onChange);
  }, [refresh]);

  const clear = async (kind: 'chat' | 'feed' | 'all') => {
    if (busy) return;
    const label = kind === 'chat' ? '聊天图片' : kind === 'feed' ? '动态/状态图片' : '全部本地缓存';
    if (!window.confirm(`确定清理${label}吗？清理后断网时这些内容需要重新联网加载。`)) return;
    setBusy(true);
    try {
      if (kind === 'all') {
        await clearLocalCache();
      } else {
        await clearMediaCache(kind);
      }
      await refresh();
      toast.success(`${label}已清理`);
    } finally {
      setBusy(false);
    }
  };

  const totalPercent = Math.min(100, (stats.mediaBytes / MEDIA_LIMITS.global) * 100);
  const chatPercent = Math.min(100, (stats.chatBytes / MEDIA_LIMITS.chat) * 100);
  const feedPercent = Math.min(100, (stats.feedBytes / MEDIA_LIMITS.feed) * 100);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+1rem)]">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="tap flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        返回
      </button>
      <PageHeader title="本地缓存" description="断网时也能查看已经加载过的内容" />

      <section className="glass-strong rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/12 text-primary">
            <HardDrive className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">图片缓存</p>
            <p className="text-xs text-muted-foreground">
              已用 {formatBytes(stats.mediaBytes)} / 上限 {formatBytes(MEDIA_LIMITS.global)}
            </p>
          </div>
          <span className="text-sm font-semibold tabular-nums text-primary">{totalPercent.toFixed(0)}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${totalPercent}%` }} />
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          只缓存打开过的会话和已加载的动态；未看过的原图不会提前下载。超出上限会按最近使用时间清理最旧图片。
        </p>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <MessageSquareText className="h-4 w-4 text-primary" aria-hidden="true" />
            聊天图片
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatBytes(stats.chatBytes)} / {formatBytes(MEDIA_LIMITS.chat)}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${chatPercent}%` }} />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full rounded-full"
            disabled={busy}
            onClick={() => void clear('chat')}
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            清理聊天图片
          </Button>
        </section>

        <section className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Image className="h-4 w-4 text-primary" aria-hidden="true" />
            动态 / 状态图片
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatBytes(stats.feedBytes)} / {formatBytes(MEDIA_LIMITS.feed)}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${feedPercent}%` }} />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full rounded-full"
            disabled={busy}
            onClick={() => void clear('feed')}
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            清理动态图片
          </Button>
        </section>
      </div>

      <section className="glass rounded-2xl p-4">
        <p className="text-sm font-medium text-foreground">文字和页面缓存</p>
        <p className="mt-1 text-xs text-muted-foreground">
          已缓存 {stats.responseEntries} 个页面数据，约 {formatBytes(stats.responseBytes)}。包含会话摘要、聊天文字、动态和评论文字、首页/成员/金币/商店/我的上次内容。
        </p>
        <Button
          variant="destructive"
          size="sm"
          className="mt-3 w-full rounded-full"
          disabled={busy}
          onClick={() => void clear('all')}
        >
          <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          清空全部本地缓存
        </Button>
        <p className="mt-2 text-[11px] text-muted-foreground">
          清空不会删除服务器数据，也不会退出登录；下次联网会重新缓存。
        </p>
      </section>
    </div>
  );
}
