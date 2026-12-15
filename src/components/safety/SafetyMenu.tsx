import { useState } from 'react';
import { Flag, MoreHorizontal, UserX } from 'lucide-react';
import { toast } from 'sonner';
import ReportDialog from '@/components/safety/ReportDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { blockUser } from '@/lib/repo/safety';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import type { ReportTargetType } from '@/lib/types';

interface SafetyMenuProps {
  reportTarget: { type: ReportTargetType; id: string; label: string };
  blockUserId?: string;
  blockNickname?: string;
  onBlocked?: () => void;
  triggerClassName?: string;
  label?: string;
}

export default function SafetyMenu({
  reportTarget,
  blockUserId,
  blockNickname,
  onBlocked,
  triggerClassName,
  label = '更多操作',
}: SafetyMenuProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const { offline } = useNetworkStatus();

  const confirmBlock = async () => {
    if (!blockUserId || blocking) return;
    if (offline) {
      toast.error('离线时不能拉黑，联网后再试');
      return;
    }
    setBlocking(true);
    const result = await blockUser(blockUserId);
    setBlocking(false);
    setBlockOpen(false);
    if (!result.ok) {
      toast.error(result.message ?? '拉黑失败');
      return;
    }
    toast.success(`已拉黑${blockNickname ? ` ${blockNickname}` : ''}`);
    onBlocked?.();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={
              triggerClassName ??
              'tap flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground'
            }
            aria-label={label}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem disabled={offline} onSelect={() => setReportOpen(true)}>
            <Flag className="mr-2 h-4 w-4" aria-hidden="true" />
            举报
          </DropdownMenuItem>
          {blockUserId ? (
            <DropdownMenuItem
              variant="destructive"
              disabled={offline}
              onSelect={() => setBlockOpen(true)}
            >
              <UserX className="mr-2 h-4 w-4" aria-hidden="true" />
              拉黑
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ReportDialog
        targetType={reportTarget.type}
        targetId={reportTarget.id}
        targetLabel={reportTarget.label}
        open={reportOpen}
        onOpenChange={setReportOpen}
      />

      <AlertDialog open={blockOpen} onOpenChange={setBlockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>拉黑{blockNickname ? ` ${blockNickname}` : '这个人'}？</AlertDialogTitle>
            <AlertDialogDescription>
              拉黑后，对方的动态和评论不会出现在你这里，个人页隐藏对方状态，聊天也不能发新消息。绑定关系默认保留，你可以在“我的 → 黑名单”解除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={blocking}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={blocking}
              onClick={(event) => {
                event.preventDefault();
                void confirmBlock();
              }}
            >
              {blocking ? '处理中…' : '确认拉黑'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
