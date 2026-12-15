import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldOff, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import { listBlockedUsers, unblockUser } from '@/lib/repo/safety';
import type { IBlockedUser } from '@/lib/types';

export default function BlockedUsersPage() {
  const navigate = useNavigate();
  const [blocks, setBlocks] = useState<IBlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    let active = true;
    listBlockedUsers()
      .then((rows) => {
        if (active) setBlocks(rows);
      })
      .catch(() => {
        if (active) toast.error('黑名单加载失败，请检查网络');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const unblock = async (userId: string) => {
    if (busyId) return;
    setBusyId(userId);
    const result = await unblockUser(userId);
    setBusyId('');
    if (!result.ok) {
      toast.error(result.message ?? '解除失败');
      return;
    }
    setBlocks((current) => current.filter((item) => item.userId !== userId));
    toast.success('已解除拉黑');
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+1rem)]">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="tap mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        返回
      </button>
      <PageHeader
        title="黑名单"
        description="被拉黑的人不会出现在你的动态和评论里，也不能和你发新消息。"
      />

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">加载中…</p>
      ) : blocks.length === 0 ? (
        <div className="glass flex flex-col items-center gap-2 rounded-2xl px-5 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShieldOff className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-foreground">还没有拉黑任何人</p>
          <p className="text-xs text-muted-foreground">在动态、聊天或个人页可以选择拉黑。</p>
        </div>
      ) : (
        <div className="space-y-2">
          {blocks.map((item) => (
            <div
              key={item.userId}
              data-glass-host=""
              className="glass relative flex items-center gap-3 overflow-hidden rounded-2xl p-3"
            >
              <ReadableGlassLayer tint={0.91} />
              {item.avatar ? (
                <img src={item.avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">
                  {item.nickname.slice(0, 1)}
                </span>
              )}
              <Link to={`/users/${item.userId}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{item.nickname}</p>
                <p className="truncate text-xs text-muted-foreground">
                  @{item.username} · {item.role === 'owner' ? '主人' : '小狗'}
                </p>
              </Link>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="shrink-0 rounded-full"
                disabled={busyId === item.userId}
                onClick={() => void unblock(item.userId)}
              >
                <UserX className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                {busyId === item.userId ? '处理中…' : '解除'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
