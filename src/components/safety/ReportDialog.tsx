import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { REPORT_REASONS, reportContent } from '@/lib/repo/safety';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import type { ReportReason, ReportTargetType } from '@/lib/types';

interface ReportDialogProps {
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ReportDialog({
  targetType,
  targetId,
  targetLabel,
  open,
  onOpenChange,
}: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason>('harassment');
  const [detail, setDetail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { offline } = useNetworkStatus();

  const close = (next: boolean) => {
    if (submitting) return;
    if (!next) {
      setReason('harassment');
      setDetail('');
      setError('');
    }
    onOpenChange(next);
  };

  const submit = async () => {
    if (submitting) return;
    if (offline) {
      setError('离线时不能举报，联网后再试');
      return;
    }
    if (reason === 'other' && !detail.trim()) {
      setError('选择“其他”时请简单说明原因');
      return;
    }
    setSubmitting(true);
    setError('');
    const result = await reportContent({ targetType, targetId, reason, detail: detail.trim() });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.message ?? '举报失败，请稍后重试');
      return;
    }
    toast.success('举报已提交，管理员会尽快处理');
    close(false);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[88dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>举报{targetType === 'post' ? '动态' : '用户'}</DialogTitle>
          <DialogDescription className="break-words">对象：{targetLabel}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">举报原因</p>
          <div className="grid grid-cols-2 gap-2">
            {REPORT_REASONS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setReason(item.value);
                  setError('');
                }}
                aria-pressed={reason === item.value}
                className={
                  reason === item.value
                    ? 'rounded-xl border-2 border-primary bg-secondary/60 px-3 py-2 text-sm font-medium text-foreground'
                    : 'rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground hover:border-primary/40'
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="report-detail" className="text-sm font-medium text-foreground">
            补充说明 <span className="text-xs font-normal text-muted-foreground">（选填，最多 200 字）</span>
          </label>
          <Textarea
            id="report-detail"
            value={detail}
            maxLength={200}
            rows={3}
            onChange={(event) => setDetail(event.target.value)}
            placeholder="简单说明发生了什么，方便管理员判断"
          />
          <p className="text-right text-[11px] text-muted-foreground">{detail.length}/200</p>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {offline ? <p className="text-sm text-muted-foreground">离线时只能查看，联网后才能举报。</p> : null}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={() => close(false)} disabled={submitting}>
            取消
          </Button>
          <Button onClick={() => void submit()} disabled={offline || submitting}>
            {offline ? '离线不可举报' : submitting ? '提交中…' : '提交举报'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
