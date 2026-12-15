import { useState } from 'react';
import { toast } from 'sonner';
import { PackageOpen, Plus, Receipt, Store } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import ItemFormDialog from '@/components/store/ItemFormDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { useOwnerItems, useOwnerRedemptions } from '@/hooks/useData';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { setItemStatus } from '@/lib/repo/items';
import { itemDisplayStatus } from '@/lib/rules';
import { formatDateTime, todayString } from '@/lib/time';
import type { IItem } from '@/lib/types';

const STATUS_TEXT: Record<'active' | 'expired' | 'removed', string> = {
  active: '在售',
  expired: '已过期',
  removed: '已下架',
};

export default function OwnerStorePage() {
  const { user } = useAuth();
  const { items, loading, reload } = useOwnerItems(user?.id);
  const { redemptions, reload: reloadRedemptions } = useOwnerRedemptions(user?.id);
  const { offline } = useNetworkStatus();
  const [formOpen, setFormOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!user) return null;

  const today = todayString();

  const openForm = () => {
    if (offline) {
      toast.error('离线时只能查看，联网后再上架');
      return;
    }
    setFormOpen(true);
  };

  const toggleStatus = async (item: IItem) => {
    if (busyId || offline) return;
    setBusyId(item.id);
    const next = item.status === 'active' ? 'removed' : 'active';
    const result = await setItemStatus(item.id, user.id, next);
    setBusyId(null);
    if (result.ok === false) {
      toast.error(result.message ?? '操作失败');
      return;
    }
    toast.success(next === 'active' ? '已重新上架' : '已下架');
    reload();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="我的商店"
        description="上架小狗可以用 puppy 币兑换的奖励"
        action={
          <Button size="sm" onClick={openForm} disabled={offline}>
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            {offline ? '离线' : '上架'}
          </Button>
        }
      />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">货架</h2>

        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Store className="h-5 w-5" aria-hidden="true" />}
            title="货架还是空的"
            description="上架一个奖励，比如「一起看一场电影」，让小狗用 puppy 币来换。"
            action={
              <Button size="sm" onClick={openForm} disabled={offline}>
                {offline ? '离线不可上架' : '上架第一个物品'}
              </Button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const status = itemDisplayStatus(item, today);
              return (
                <li
                  key={item.id}
                  data-glass-host=""
                  className="relative overflow-hidden rounded-xl border border-border bg-card p-3"
                >
                  <ReadableGlassLayer tint={0.91} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {item.name}
                        </span>
                        <Badge variant={status === 'active' ? 'secondary' : 'outline'}>
                          {STATUS_TEXT[status]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        有效期至 {item.expiresAt}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-primary">
                      {item.price} 币
                    </span>
                  </div>

                  {item.status === 'active' ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2"
                      disabled={busyId === item.id || offline}
                      onClick={() => toggleStatus(item)}
                    >
                      {offline ? '离线' : '下架'}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2"
                      disabled={busyId === item.id || offline}
                      onClick={() => toggleStatus(item)}
                    >
                      {offline ? '离线' : '重新上架'}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">兑换记录</h2>
        {redemptions.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
            title="还没有小狗来兑换"
            description="小狗兑换后会在这里留下记录，包含当时的价格。"
          />
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-3">
            {redemptions.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    {row.puppyNickname} 兑换了「{row.itemName}」
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDateTime(row.redeemedAt)}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-medium tabular-nums text-muted-foreground">
                  -{row.price} 币
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {offline ? (
        <p className="text-xs text-muted-foreground">离线时只能查看货架和兑换记录，联网后才能上架或上下架。</p>
      ) : null}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <PackageOpen className="h-3.5 w-3.5" aria-hidden="true" />
        物品只做上架和下架，不提供删除，历史兑换记录会一直保留。
      </p>

      <ItemFormDialog
        ownerId={user.id}
        open={formOpen}
        onOpenChange={setFormOpen}
        onDone={() => {
          reload();
          reloadRedemptions();
        }}
      />
    </div>
  );
}
