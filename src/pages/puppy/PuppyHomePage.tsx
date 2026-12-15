import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, MessageCircle, PencilLine, Receipt, ShoppingBag, UserRound } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import CoinTxDialog from '@/components/coins/CoinTxDialog';
import StatusDialog from '@/components/status/StatusDialog';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { useCoinBalance, usePairOwner, usePuppyStatus } from '@/hooks/useData';
import { useLiveTick } from '@/lib/live';
import { getCoinEvents } from '@/lib/repo/coinEvents';
import { formatRelativeTime } from '@/lib/time';
import type { ICoinEvent } from '@/lib/types';

export default function PuppyHomePage() {
  const { user } = useAuth();
  const { balance, loading } = useCoinBalance(user?.id);
  const { owner } = usePairOwner(user?.id);
  const { status, reload: reloadStatus } = usePuppyStatus(user?.id);
  const [txOpen, setTxOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [latestCoin, setLatestCoin] = useState<ICoinEvent | null>(null);
  const tick = useLiveTick();

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    void getCoinEvents().then((data) => {
      if (alive) setLatestCoin(data.latest);
    });
    return () => {
      alive = false;
    };
  }, [user, tick]);

  if (!user) return null;

  const good = latestCoin?.type === 'add';

  return (
    <div className="space-y-4">
      <PageHeader title="小狗首页" description={`你好，${user.nickname}`} />

      <GlassCard
        className="relative overflow-hidden rounded-[26px] p-5"
        tint={0.44}
        blur={8}
        optics={{
          tintColor: 'hsl(32 100% 98%)',
          borderColor: 'hsl(28 60% 76%)',
          borderAlpha: 0.45,
          borderWidth: 1,
          outlineColor: '#ffffff',
          outlineAlpha: 0.55,
          outlineWidth: 1,
          saturation: 1.15,
          mirror: 0,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-[radial-gradient(circle,hsl(28_100%_70%/0.55),transparent_70%)] blur-md"
        />
        <div className="relative flex items-center justify-between">
          <p className="text-xs font-medium tracking-wide text-muted-foreground">我的 puppy 币</p>
          <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-white/70 text-primary shadow-[inset_0_1px_0_white]">
            <Coins className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="relative mt-2 flex items-baseline gap-2">
          <span className="num-shimmer text-[44px] font-semibold leading-none tabular-nums">
            {loading ? '—' : balance}
          </span>
          <span className="text-sm text-muted-foreground">币</span>
        </div>
        <Button size="sm" variant="outline" className="relative mt-4" onClick={() => setTxOpen(true)}>
          <Receipt className="mr-1 h-4 w-4" aria-hidden="true" />
          查看流水
        </Button>
      </GlassCard>

      {latestCoin ? (
        <section
          data-testid="latest-coin-event"
          className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
            good
              ? 'border-[hsl(28_90%_82%)] bg-[linear-gradient(135deg,hsl(38_100%_96%),hsl(24_96%_91%))]'
              : 'border-[hsl(212_40%_84%)] bg-[linear-gradient(135deg,hsl(210_50%_97%),hsl(212_40%_92%))]'
          }`}
        >
          <span className="text-2xl" aria-hidden="true">{good ? '🦴' : '🌧️'}</span>
          <div className="min-w-0 flex-1">
            <p className="cute-font text-sm font-extrabold text-foreground">
              {good ? 'Good Boy' : 'Bad Boy'}
              <span className={`ml-2 tabular-nums ${good ? 'text-[hsl(22_85%_46%)]' : 'text-[hsl(214_45%_45%)]'}`}>
                {good ? '+' : '−'}
                {latestCoin.amount} 币
              </span>
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {latestCoin.note || '主人调整了你的 puppy 币'} · {formatRelativeTime(latestCoin.createdAt)}
            </p>
          </div>
        </section>
      ) : null}

      {!owner && !loading ? (
        <section className="rounded-2xl border border-dashed border-border bg-card/60 p-4">
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">还没有绑定主人</p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            绑定主人后，才有人的首页会显示你的余额和状态。
          </p>
          <Button size="sm" className="mt-3" asChild>
            <Link to="/puppy/profile">去绑定主人</Link>
          </Button>
        </section>
      ) : null}

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">我的状态</p>
          <Button size="sm" variant="ghost" onClick={() => setStatusOpen(true)}>
            <PencilLine className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            更新
          </Button>
        </div>
        <p className="mt-1 text-sm text-foreground">
          {status ?? <span className="text-muted-foreground">还没有更新状态，主人首页会显示这里的话。</span>}
        </p>
      </section>

      <section className="grid grid-cols-3 gap-2">
        <Button variant="outline" className="h-auto flex-col gap-1.5 py-3" asChild>
          <Link to="/puppy/store">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs">商店</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-1.5 py-3" asChild>
          <Link to="/puppy/chat">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs">聊天</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-auto flex-col gap-1.5 py-3" asChild>
          <Link to="/puppy/feed">
            <Coins className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs">动态</span>
          </Link>
        </Button>
      </section>

      <CoinTxDialog puppy={user} open={txOpen} onOpenChange={setTxOpen} />

      {statusOpen ? (
        <StatusDialog
          puppyId={user.id}
          current={status}
          open
          onOpenChange={setStatusOpen}
          onDone={reloadStatus}
        />
      ) : null}
    </div>
  );
}
