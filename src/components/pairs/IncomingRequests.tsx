import { toast } from 'sonner';
import { Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import { useIncomingRequests } from '@/hooks/useData';
import { respondToRequest } from '@/lib/repo/pairs';
import { formatRelativeTime } from '@/lib/time';

interface IncomingRequestsProps {
  userId: string;
  onChange?: () => void;
  emptyHint?: string;
}

export default function IncomingRequests({ userId, onChange, emptyHint }: IncomingRequestsProps) {
  const { requests, reload } = useIncomingRequests(userId);

  const handleRespond = async (requestId: string, accept: boolean) => {
    const result = await respondToRequest(requestId, userId, accept);
    if (result.ok === false) {
      toast.error(result.message);
      return;
    }
    toast.success(accept ? '已同意绑定' : '已拒绝申请');
    reload();
    onChange?.();
  };

  if (requests.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card/60 px-4 py-3 text-sm text-muted-foreground">
        {emptyHint ?? '暂无待处理的绑定申请'}
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {requests.map((request) => (
        <li
          key={request.id}
          data-glass-host=""
          className="relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-border bg-card px-3 py-2.5"
        >
          <ReadableGlassLayer tint={0.91} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-medium text-foreground">
                {request.otherUser.nickname}
              </span>
              <Badge variant="secondary">
                {request.otherUser.role === 'owner' ? '主人' : '小狗'}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {request.otherUser.username} · {formatRelativeTime(request.createdAt)}申请
            </p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleRespond(request.id, false)}
            >
              <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              拒绝
            </Button>
            <Button size="sm" onClick={() => void handleRespond(request.id, true)}>
              <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              同意
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
