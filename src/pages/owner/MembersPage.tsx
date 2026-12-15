import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Plus, Receipt, Users } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import BindDialog from '@/components/pairs/BindDialog';
import IncomingRequests from '@/components/pairs/IncomingRequests';
import CoinBalance from '@/components/coins/CoinBalanceBadge';
import CoinAdjustDialog, { type CoinAdjustResult } from '@/components/coins/CoinAdjustDialog';
import CoinActionButton, { type CoinAction } from '@/components/coins/CoinActionButton';
import CoinConfetti, { type ConfettiBurst } from '@/components/coins/CoinConfetti';
import CoinTxDialog from '@/components/coins/CoinTxDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { usePuppyCards } from '@/hooks/useData';
import type { IUser } from '@/lib/types';

interface IAdjustTarget {
  puppy: IUser;
  balance: number;
  type: CoinAction;
}

export default function MembersPage() {
  const { user } = useAuth();
  const { cards, loading, reload } = usePuppyCards(user?.id);
  const [bindOpen, setBindOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<IAdjustTarget | null>(null);
  const [txTarget, setTxTarget] = useState<IUser | null>(null);
  const [burst, setBurst] = useState<ConfettiBurst | null>(null);
  const originRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!burst) return undefined;
    const timer = window.setTimeout(() => setBurst(null), 1200);
    return () => window.clearTimeout(timer);
  }, [burst]);

  if (!user) return null;

  const openAdjust = (
    event: MouseEvent<HTMLButtonElement>,
    puppy: IUser,
    balance: number,
    type: CoinAction,
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    originRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    setAdjustTarget({ puppy, balance, type });
  };

  const handleAdjustDone = (result: CoinAdjustResult) => {
    reload();
    if (result.type === 'add') {
      setBurst({ key: Date.now(), x: originRef.current.x, y: originRef.current.y });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="团体成员"
        description="绑定小狗、调整 puppy 币"
        action={
          <Button size="sm" onClick={() => setBindOpen(true)}>
            <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
            绑定小狗
          </Button>
        }
      />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">待处理申请</h2>
        <IncomingRequests userId={user.id} onChange={reload} />
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">我的小狗</h2>
          <span className="text-xs text-muted-foreground">{cards.length} 只</span>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : cards.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden="true" />}
            title="还没有绑定小狗"
            description="输入小狗的账户名发送申请，对方同意后就会出现在这里。"
            action={
              <Button size="sm" onClick={() => setBindOpen(true)}>
                去绑定
              </Button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {cards.map(({ puppy, balance }) => (
              <li
                key={puppy.id}
                data-glass-host=""
                className="relative overflow-hidden rounded-xl border border-border bg-card p-3"
              >
                <ReadableGlassLayer tint={0.91} />
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {puppy.nickname}
                      </span>
                      <Badge variant="secondary">小狗</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{puppy.username}</p>
                  </div>
                  <CoinBalance balance={balance} />
                </div>
                <div className="mt-3 grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                  <CoinActionButton
                    action="add"
                    aria-label="Good Boy"
                    onClick={(event) => openAdjust(event, puppy, balance, 'add')}
                  />
                  <CoinActionButton
                    action="deduct"
                    aria-label="Bad Boy"
                    onClick={(event) => openAdjust(event, puppy, balance, 'deduct')}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-[60px] w-11 rounded-2xl px-0 text-muted-foreground"
                    aria-label={`${puppy.nickname} 的流水`}
                    onClick={() => setTxTarget(puppy)}
                  >
                    <Receipt className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BindDialog open={bindOpen} onOpenChange={setBindOpen} mode="owner" onDone={reload} />

      {adjustTarget ? (
        <CoinAdjustDialog
          puppy={adjustTarget.puppy}
          balance={adjustTarget.balance}
          initialType={adjustTarget.type}
          open
          onOpenChange={(open) => {
            if (!open) setAdjustTarget(null);
          }}
          onDone={handleAdjustDone}
        />
      ) : null}

      <CoinConfetti burst={burst} />

      {txTarget ? (
        <CoinTxDialog
          puppy={txTarget}
          open
          onOpenChange={(open) => {
            if (!open) setTxTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}
