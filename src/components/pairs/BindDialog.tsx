import { useState, type FormEvent } from 'react';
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
import { sendPairRequest } from '@/lib/repo/pairs';

interface BindDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'owner' | 'puppy';
  onDone?: () => void;
}

export default function BindDialog({ open, onOpenChange, mode, onDone }: BindDialogProps) {
  const { user } = useAuth();
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const targetLabel = mode === 'owner' ? '小狗的账户名' : '主人的账户名';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || submitting) return;
    setError('');
    setSubmitting(true);
    const result = await sendPairRequest(user.id, username);
    setSubmitting(false);
    if (result.ok === false) {
      setError(result.message);
      return;
    }
    toast.success('申请已发出，等对方确认');
    setUsername('');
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
          <DialogTitle>{mode === 'owner' ? '绑定一只小狗' : '绑定一位主人'}</DialogTitle>
          <DialogDescription>
            输入{targetLabel}发起申请，对方同意后即可组成团体。
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="bind-username">{targetLabel}</Label>
            <Input
              id="bind-username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="例如 puppy_01"
              autoComplete="off"
            />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="submit" className="w-full" disabled={submitting || !username.trim()}>
              {submitting ? '发送中…' : '发送申请'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
