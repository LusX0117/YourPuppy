import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/auth-context';
import { requestAccountDeletion } from '@/lib/repo/users';

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const close = (next: boolean) => {
    if (submitting) return;
    if (!next) {
      setPassword('');
      setConfirmed(false);
      setError('');
    }
    onOpenChange(next);
  };

  const submit = async () => {
    if (submitting) return;
    if (!password) {
      setError('请输入当前密码');
      return;
    }
    if (!confirmed) {
      setError('请先确认你已了解注销后的数据处理方式');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await requestAccountDeletion(password);
      logout();
      toast.success('注销申请已提交，7 天后生效');
      navigate('/login', { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '提交失败，请检查网络后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[88dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-destructive">注销账号</DialogTitle>
          <DialogDescription>提交后账号立即停用，7 天后自动删除。</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs leading-relaxed text-foreground/80">
          <p className="font-semibold text-destructive">注销后会发生什么</p>
          <p>· 立即退出所有设备，资料和内容对其他用户隐藏，不能发动态、聊天或加扣币。</p>
          <p>· 7 天内只能用原账号密码登录撤销注销；撤销后账号和内容恢复。</p>
          <p>· 期满删除账号、头像、动态、评论、点赞、状态、绑定、币记录和登录令牌。</p>
          <p>· 你在聊天中发送的内容会一并删除；主人注销时小狗账号保留并解除绑定。</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="delete-password">输入当前密码</Label>
          <Input
            id="delete-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            placeholder="确认是你本人操作"
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(0_72%_51%)]"
          />
          <span>我已了解注销后的数据处理方式，并确认要注销这个账号。</span>
        </label>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={() => close(false)} disabled={submitting}>
            取消
          </Button>
          <Button variant="destructive" onClick={() => void submit()} disabled={submitting}>
            {submitting ? '提交中…' : '确认注销'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
