import { Coins } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import EmptyState from '@/components/common/EmptyState';
import { useCoinTx } from '@/hooks/useData';
import { formatDateTime } from '@/lib/time';
import type { IUser } from '@/lib/types';

interface CoinTxDialogProps {
  puppy: IUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CoinTxDialog({ puppy, open, onOpenChange }: CoinTxDialogProps) {
  const { records, loading } = useCoinTx(puppy.id, open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{puppy.nickname} 的积分流水</DialogTitle>
          <DialogDescription>每一笔加币和扣币都会留在这里。</DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : records.length === 0 ? (
          <EmptyState
            icon={<Coins className="h-5 w-5" aria-hidden="true" />}
            title="还没有积分记录"
            description="主人给这只小狗加币或扣币后，记录会显示在这里。"
          />
        ) : (
          <ul className="divide-y divide-border">
            {records.map((record) => (
              <li key={record.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm text-foreground">
                    {record.type === 'add' ? '加币' : '扣币'}
                    {record.note ? ` · ${record.note}` : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {record.operatorNickname} · {formatDateTime(record.createdAt)} · 余额{' '}
                    {record.balanceAfter}
                  </p>
                </div>
                <span
                  className={
                    record.type === 'add'
                      ? 'shrink-0 text-sm font-semibold tabular-nums text-primary'
                      : 'shrink-0 text-sm font-semibold tabular-nums text-destructive'
                  }
                >
                  {record.type === 'add' ? '+' : '-'}
                  {record.amount}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
