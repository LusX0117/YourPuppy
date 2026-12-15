import { useState } from 'react';
import { toast } from 'sonner';
import { Link2, X } from 'lucide-react';
import BindDialog from '@/components/pairs/BindDialog';
import IncomingRequests from '@/components/pairs/IncomingRequests';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useOutgoingRequests, usePairOwner } from '@/hooks/useData';
import { cancelRequest } from '@/lib/repo/pairs';
import { formatRelativeTime } from '@/lib/time';
import type { IUser } from '@/lib/types';

interface PuppyBindingSectionProps {
  user: IUser;
}

export default function PuppyBindingSection({ user }: PuppyBindingSectionProps) {
  const { owner, loading, reload } = usePairOwner(user.id);
  const { requests, reload: reloadOutgoing } = useOutgoingRequests(user.id);
  const [bindOpen, setBindOpen] = useState(false);

  const refresh = () => {
    reload();
    reloadOutgoing();
  };

  const handleCancel = async (requestId: string) => {
    const result = await cancelRequest(requestId, user.id);
    if (result.ok === false) {
      toast.error(result.message);
      return;
    }
    toast.success('已撤回申请');
    reloadOutgoing();
  };

  return (
    <section
      data-glass-host=""
      className="relative space-y-3 overflow-hidden rounded-2xl border border-border bg-card p-4"
    >
      <ReadableGlassLayer tint={0.92} />
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">我的主人</h2>
        {owner ? <Badge variant="secondary">已绑定</Badge> : null}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : owner ? (
        <div>
          <p className="text-base font-medium text-foreground">{owner.nickname}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{owner.username}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            还没有绑定主人。输入主人的账户名发送申请，或等待主人来邀请你。
          </p>
          <Button size="sm" onClick={() => setBindOpen(true)}>
            <Link2 className="mr-1 h-4 w-4" aria-hidden="true" />
            绑定主人
          </Button>
        </div>
      )}

      {!owner && requests.length > 0 ? (
        <div className="space-y-2 border-t border-border pt-3">
          <h3 className="text-xs font-medium text-muted-foreground">已发出的申请</h3>
          <ul className="space-y-1.5">
            {requests.map((request) => (
              <li
                key={request.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">{request.otherUser.nickname}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatRelativeTime(request.createdAt)}发送 · 等待确认
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleCancel(request.id)}
                >
                  <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  撤回
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!owner ? (
        <div className="space-y-2 border-t border-border pt-3">
          <h3 className="text-xs font-medium text-muted-foreground">主人的邀请</h3>
          <IncomingRequests userId={user.id} onChange={refresh} emptyHint="暂未收到主人的邀请" />
        </div>
      ) : null}

      <BindDialog
        open={bindOpen}
        onOpenChange={setBindOpen}
        mode="puppy"
        onDone={refresh}
      />
    </section>
  );
}
