import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, Receipt, ShoppingBag } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import CoinBalance from '@/components/coins/CoinBalanceBadge';
import BuyDialog from '@/components/store/BuyDialog';
import {
  RedemptionTicket,
  TICKET_TEAR_DURATION_MS,
  TicketTearOverlay,
} from '@/components/store/RedemptionTicket';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { usePuppyRedemptions, usePuppyStore } from '@/hooks/useData';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { canBuy, isSoldOut, itemDisplayStatus } from '@/lib/rules';
import { todayString } from '@/lib/time';
import type { IItem, IRedemption } from '@/lib/types';

export default function PuppyStorePage() {
  const { user } = useAuth();
  const { items, balance, hasOwner, loading, reload } = usePuppyStore(user?.id);
  const { redemptions, reload: reloadRedemptions } = usePuppyRedemptions(user?.id);
  const [buying, setBuying] = useState<IItem | null>(null);
  const [tearTicket, setTearTicket] = useState<IRedemption | null>(null);
  const previousStatuses = useRef<Map<string, IRedemption['status']> | null>(null);
  const { offline } = useNetworkStatus();

  const ownedCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of redemptions) {
      if (row.status === 'pending' || row.status === 'used') {
        map.set(row.itemId, (map.get(row.itemId) ?? 0) + 1);
      }
    }
    return map;
  }, [redemptions]);

  // 主人核销后，轮询会把 pending 变成 used；这里只对「刚刚变成已使用」的票播放一次撕票动画。
  useEffect(() => {
    if (previousStatuses.current === null) {
      previousStatuses.current = new Map(redemptions.map((row) => [row.id, row.status]));
      return;
    }
    const last = previousStatuses.current;
    const justUsed = redemptions.find(
      (row) => row.status === 'used' && last.get(row.id) === 'pending',
    );
    previousStatuses.current = new Map(redemptions.map((row) => [row.id, row.status]));
    if (justUsed) setTearTicket(justUsed);
  }, [redemptions]);

  useEffect(() => {
    if (!tearTicket) return;
    const timer = window.setTimeout(() => setTearTicket(null), TICKET_TEAR_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [tearTicket]);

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
              const soldOut = isSoldOut(item);
              const count = ownedCount.get(item.id) ?? 0;
              const limitReached = item.perPuppyLimit !== null
                && item.perPuppyLimit !== undefined
                && count >= item.perPuppyLimit;
              const check = canBuy(item, balance, today, { ownedCount: count });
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
                      {soldOut && !expired ? <Badge variant="outline">已售罄</Badge> : null}
                      {limitReached && !soldOut ? <Badge variant="outline">已兑满</Badge> : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      有效期至 {item.expiresAt}
                      {item.stock !== null && item.stock !== undefined ? ` · 剩 ${item.stock} 份` : ''}
                    </p>
                    {item.perPuppyLimit !== null && item.perPuppyLimit !== undefined ? (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        每人限兑 {item.perPuppyLimit} 次，你已兑 {count} 次
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-primary">
                      {item.price} 币
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={!check.ok || offline}
                    onClick={() => setBuying(item)}
                    className="shrink-0"
                  >
                    {expired
                      ? '已过期'
                      : soldOut
                        ? '已售罄'
                        : limitReached
                          ? '已兑满'
                          : check.reason === 'insufficient'
                            ? '余额不足'
                            : offline
                              ? '离线'
                              : '兑换'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="cute-font text-base font-bold text-foreground">我的票夹</h2>
        {redemptions.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
            title="还没有兑换记录"
            description="兑换成功后，会在这里得到一张小票，等主人确认使用。"
          />
        ) : (
          <ul className="space-y-3">
            {redemptions.map((row) => (
              <li key={row.id}>
                <RedemptionTicket redemption={row} role="puppy" />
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

      {tearTicket ? (
        <TicketTearOverlay redemption={tearTicket} onDone={() => setTearTicket(null)} />
      ) : null}
    </div>
  );
}
