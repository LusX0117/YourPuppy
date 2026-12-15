import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, Receipt, ShoppingBag } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import CoinBalance from '@/components/coins/CoinBalanceBadge';
import BuyDialog from '@/components/store/BuyDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { usePuppyRedemptions, usePuppyStore } from '@/hooks/useData';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { itemDisplayStatus } from '@/lib/rules';
import { formatDateTime, todayString } from '@/lib/time';
import type { IItem } from '@/lib/types';

export default function PuppyStorePage() {
  const { user } = useAuth();
  const { items, balance, hasOwner, loading, reload } = usePuppyStore(user?.id);
  const { redemptions, reload: reloadRedemptions } = usePuppyRedemptions(user?.id);
  const [buying, setBuying] = useState<IItem | null>(null);
  const { offline } = useNetworkStatus();

  if (!user) return null;

  const today = todayString();

  return (
    <div className="space-y-5">
      <PageHeader
        title="主人的商店"
        description="用 puppy 币兑换主人准备的奖励"
        action={<CoinBalance balance={balance} />}
      />

      {!hasOwner && !loading ? (
        <EmptyState
          icon={<Coins className="h-5 w-5" aria-hidden="true" />}
          title="还没有绑定主人"
          description="绑定主人后，就能看到主人的商店。"
          action={
            <Button size="sm" asChild>
              <Link to="/puppy/profile">去绑定主人</Link>
            </Button>
          }
        />
      ) : loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" aria-hidden="true" />}
          title="商店还没有上架物品"
          description="等主人上架奖励后，这里就会出现可以兑换的东西。"
        />
      ) : (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">可以兑换</h2>
          <ul className="space-y-2">
            {items.map((item) => {
              const status = itemDisplayStatus(item, today);
              const expired = status === 'expired';
              return (
                <li
                  key={item.id}
                  data-glass-host=""
                  className="relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-border bg-card p-3"
                >
                  <ReadableGlassLayer tint={0.91} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {item.name}
                      </span>
                      {expired ? <Badge variant="outline">已过期</Badge> : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      有效期至 {item.expiresAt}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-primary">
                      {item.price} 币
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={expired || offline}
                    onClick={() => setBuying(item)}
                    className="shrink-0"
                  >
                    {expired ? '已过期' : offline ? '离线' : '兑换'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">我兑换过的</h2>
        {redemptions.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
            title="还没有兑换记录"
            description="兑换成功后，记录会显示在这里。"
          />
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-3">
            {redemptions.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">{row.itemName}</p>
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

      {buying ? (
        <BuyDialog
          item={buying}
          puppyId={user.id}
          balance={balance}
          open
          onOpenChange={(open) => {
            if (!open) setBuying(null);
          }}
          onDone={() => {
            reload();
            reloadRedemptions();
          }}
        />
      ) : null}
    </div>
  );
}
