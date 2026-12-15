import { useState, type FormEvent } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { setStatus } from '@/lib/repo/statuses';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

interface StatusDialogProps {
  puppyId: string;
  current?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}

export default function StatusDialog({
  puppyId,
  current,
  open,
  onOpenChange,
  onDone,
}: StatusDialogProps) {
  const [text, setText] = useState(current ?? '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { offline } = useNetworkStatus();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (offline) {
      setError('离线时不能更新状态，联网后再试');
      return;
    }
    setError('');
    setSubmitting(true);
    const result = await setStatus(puppyId, text);
    setSubmitting(false);

    if (result.ok === false) {
      setError(result.message ?? '保存失败');
      return;
    }
    toast.success('状态已同步给主人');
    onOpenChange(false);
    onDone?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>我的状态</DialogTitle>
          <DialogDescription>更新后，主人的首页会立刻看到这句话。</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <Textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="例如：今天乖乖等主人回家"
            maxLength={100}
            rows={3}
            aria-label="状态内容"
          />
          <p className="text-right text-xs text-muted-foreground">{text.length}/100</p>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {offline ? <p className="text-sm text-muted-foreground">离线时只能查看，联网后才能更新状态。</p> : null}

          <DialogFooter>
            <Button type="submit" className="w-full" disabled={offline || submitting}>
              {offline ? '离线不可更新' : submitting ? '保存中…' : '保存状态'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
