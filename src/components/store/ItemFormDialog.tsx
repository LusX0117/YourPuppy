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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createItem } from '@/lib/repo/items';
import { validateItem, type ItemErrors } from '@/lib/rules';
import { todayString } from '@/lib/time';

interface ItemFormDialogProps {
  ownerId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}

export default function ItemFormDialog({
  ownerId,
  open,
  onOpenChange,
  onDone,
}: ItemFormDialogProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [errors, setErrors] = useState<ItemErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setName('');
    setPrice('');
    setExpiresAt('');
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const input = { name, price, expiresAt };
    const nextErrors = validateItem(input, todayString());
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = await createItem(ownerId, input);
    setSubmitting(false);

    if (result.ok === false) {
      setErrors(result.errors ?? {});
      return;
    }
    toast.success(`已上架「${result.item.name}」`);
    reset();
    onOpenChange(false);
    onDone?.();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>上架新物品</DialogTitle>
          <DialogDescription>小狗会用 puppy 币来兑换，有效期当天仍然可以兑换。</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="item-name">物品名称</Label>
            <Input
              id="item-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={20}
              placeholder="例如：一起看一场电影"
            />
            {errors.name ? <p className="text-sm text-destructive">{errors.name}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="item-price">需要多少 puppy 币</Label>
            <Input
              id="item-price"
              type="number"
              min={1}
              step={1}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="例如：30"
            />
            {errors.price ? <p className="text-sm text-destructive">{errors.price}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="item-expires">有效期至</Label>
            <Input
              id="item-expires"
              type="date"
              min={todayString()}
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
            {errors.expiresAt ? (
              <p className="text-sm text-destructive">{errors.expiresAt}</p>
            ) : (
              <p className="text-xs text-muted-foreground">过了这一天就不能再兑换了。</p>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? '上架中…' : '确认上架'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
