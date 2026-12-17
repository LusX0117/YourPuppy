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
import { createItem, updateItem } from '@/lib/repo/items';
import { validateItem, type ItemErrors } from '@/lib/rules';
import { todayString } from '@/lib/time';
import type { IItem } from '@/lib/types';

interface ItemFormDialogProps {
  ownerId: string;
  item?: IItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}

export default function ItemFormDialog({
  ownerId,
  item = null,
  open,
  onOpenChange,
  onDone,
}: ItemFormDialogProps) {
  const [name, setName] = useState(item?.name ?? '');
  const [price, setPrice] = useState(item ? String(item.price) : '');
  const [expiresAt, setExpiresAt] = useState(item?.expiresAt ?? '');
  const [stock, setStock] = useState(item?.stock === null || item?.stock === undefined ? '' : String(item.stock));
  const [perPuppyLimit, setPerPuppyLimit] = useState(
    item?.perPuppyLimit === null || item?.perPuppyLimit === undefined ? '' : String(item.perPuppyLimit),
  );
  const [errors, setErrors] = useState<ItemErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const today = todayString();
  const editing = Boolean(item);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const input = { name, price, expiresAt, stock, perPuppyLimit };
    const nextErrors = validateItem(input, today, {
      allowPastExpiry: Boolean(item && item.expiresAt === expiresAt),
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    const result = item
      ? await updateItem(item.id, input, item)
      : await createItem(ownerId, input);
    setSubmitting(false);

    if (result.ok === false) {
      setErrors(result.errors ?? {});
      if (Object.keys(result.errors ?? {}).length === 0) {
        toast.error(result.message);
      }
      return;
    }
    toast.success(editing ? `已保存「${result.item.name}」` : `已上架「${result.item.name}」`);
    onOpenChange(false);
    onDone?.();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !submitting) onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? '编辑物品' : '上架新物品'}</DialogTitle>
          <DialogDescription>
            {editing
              ? '修改后会立即更新货架；已经兑换过的记录仍保留当时的价格。'
              : '小狗会用 puppy 币来兑换，有效期当天仍然可以兑换。'}
          </DialogDescription>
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="item-stock">库存</Label>
              <Input
                id="item-stock"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                placeholder="不限"
              />
              {errors.stock ? (
                <p className="text-sm text-destructive">{errors.stock}</p>
              ) : (
                <p className="text-xs text-muted-foreground">留空不限</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-limit">每人限兑</Label>
              <Input
                id="item-limit"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={perPuppyLimit}
                onChange={(event) => setPerPuppyLimit(event.target.value)}
                placeholder="不限"
              />
              {errors.perPuppyLimit ? (
                <p className="text-sm text-destructive">{errors.perPuppyLimit}</p>
              ) : (
                <p className="text-xs text-muted-foreground">留空不限</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="item-expires">有效期至</Label>
            <Input
              id="item-expires"
              type="date"
              min={item && item.expiresAt < today ? undefined : today}
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
            {errors.expiresAt ? (
              <p className="text-sm text-destructive">{errors.expiresAt}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {item && item.expiresAt < today
                  ? '这件物品已经过期；可以改名称/价格，或把日期延长到今天以后。'
                  : '过了这一天就不能再兑换了。'}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (editing ? '保存中…' : '上架中…') : editing ? '保存修改' : '确认上架'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
