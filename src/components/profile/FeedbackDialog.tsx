import { useState } from 'react';
import { toast } from 'sonner';
import { MessageSquareHeart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { submitFeedback } from '@/lib/repo/feedback';

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function FeedbackDialog({ open, onOpenChange }: FeedbackDialogProps) {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);

  const trimmed = content.trim();
  const canSubmit = trimmed.length >= 5 && trimmed.length <= 500 && !sending;

  const send = async () => {
    if (!canSubmit) return;
    setSending(true);
    const result = await submitFeedback(trimmed);
    setSending(false);
    if (result.ok === false) {
      toast.error(result.message || '提交失败，请稍后再试');
      return;
    }
    toast.success('反馈已收到，谢谢你！');
    setContent('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!sending ? onOpenChange(next) : undefined)}>
      <DialogContent className="glass max-w-sm rounded-3xl border-white/70">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquareHeart className="h-4 w-4 text-primary" aria-hidden="true" />
            意见反馈
          </DialogTitle>
          <DialogDescription>
            用起来哪里不顺手、想要什么功能，都可以告诉我们，会直接发到管理后台。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="feedback-content" className="sr-only">
            反馈内容
          </Label>
          <textarea
            id="feedback-content"
            value={content}
            maxLength={500}
            rows={5}
            autoFocus
            onChange={(event) => setContent(event.target.value)}
            placeholder="至少写 5 个字，例如：希望首页能更快刷新"
            className="w-full resize-none rounded-2xl border border-border bg-white/70 px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/60"
          />
          <p className="text-right text-xs text-muted-foreground">{trimmed.length}/500</p>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={sending}>
            取消
          </Button>
          <Button onClick={() => void send()} disabled={!canSubmit}>
            {sending ? '发送中…' : '提交反馈'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
