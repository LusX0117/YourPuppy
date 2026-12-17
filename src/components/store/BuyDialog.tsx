import { useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { purchaseItem } from '@/lib/repo/items';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import type { IItem } from '@/lib/types';

interface BuyDialogProps {
  item: IItem;
  puppyId: string;
  balance: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}

export default function BuyDialog({
  item,
  puppyId,
  balance,
  open,
  onOpenChange,
  onDone,
}: BuyDialogProps) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { offline } = useNetworkStatus();

  const shortage = balance < item.price ? item.price - balance : 0;

  const handleBuy = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    const result = await purchaseItem(item.id, puppyId);
    setSubmitting(false);

    if (result.ok === false) {
      setError(result.message);
      return;
    }
    toast.success(`兑换成功，还剩 ${result.balance} 币`);
    onOpenChange(false);
    onDone?.();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError('');
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>兑换「{item.name}」</DialogTitle>
          <DialogDescription>
            兑换后会先得到一张「待使用」的票，等主人确认使用后生效；主人取消会全额退币。
          </DialogDescription>
        </DialogHeader>

        <dl className="space-y-2 rounded-xl border border-border bg-secondary/40 p-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">需要</dt>
            <dd className="font-semibold tabular-nums text-foreground">{item.price} 币</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">当前余额</dt>
            <dd className="tabular-nums text-foreground">{balance} 币</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">兑换后</dt>
            <dd className="tabular-nums text-foreground">
              {shortage > 0 ? `还差 ${shortage} 币` : `${balance - item.price} 币`}
            </dd>
          </div>
        </dl>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {offline ? <p className="text-sm text-muted-foreground">离线时不能兑换，联网后再试。</p> : null}

        <DialogFooter>
          <Button
            className="w-full"
            onClick={handleBuy}
            disabled={offline || submitting || shortage > 0}
          >
            {offline ? '离线不可兑换' : submitting ? '兑换中…' : shortage > 0 ? '余额不足' : '确认兑换'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
