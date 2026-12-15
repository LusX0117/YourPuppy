import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Users } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import CoinBalance from '@/components/coins/CoinBalanceBadge';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { useNotifications } from '@/contexts/notification-context';
import { useIncomingRequests, usePuppyCards, usePuppyStatuses } from '@/hooks/useData';
import { formatRelativeTime } from '@/lib/time';

export default function OwnerHomePage() {
  const { user } = useAuth();
  const { cards, loading } = usePuppyCards(user?.id);
  const { requests } = useIncomingRequests(user?.id);
  const { statuses } = usePuppyStatuses(user?.id);
  const { markStatusSeen } = useNotifications();

  // 主人正在首页看状态，清掉「有新状态」小红点
  useEffect(() => {
    if (Object.keys(statuses).length > 0) markStatusSeen();
  }, [statuses, markStatusSeen]);

  if (!user) return null;

  return (
    <div className="space-y-4">
      <PageHeader title="主人首页" description={`你好，${user.nickname}`} />

      <GlassCard
        className="relative overflow-hidden rounded-[26px] p-4"
        tint={0.46}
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
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">我的小狗</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {cards.length}
              <span className="ml-1 text-sm font-normal text-muted-foreground">只</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">待处理申请</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {requests.length}
              <span className="ml-1 text-sm font-normal text-muted-foreground">条</span>
            </p>
          </div>
        </div>
      </GlassCard>

      {requests.length > 0 ? (
        <Alert className="border-primary/40 bg-secondary/60">
          <Bell className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>有 {requests.length} 条绑定申请等你处理</AlertTitle>
          <AlertDescription>
            <Link to="/owner/members" className="font-medium text-primary hover:underline">
              去成员页处理
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">小狗的近况</h2>

        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : cards.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden="true" />}
            title="还没有绑定小狗"
            description="去成员页输入小狗的账户名，发送绑定申请。"
            action={
              <Button size="sm" asChild>
                <Link to="/owner/members">去绑定小狗</Link>
              </Button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {cards.map(({ puppy, balance }) => {
              const status = statuses[puppy.id];
              return (
                <li
                  key={puppy.id}
                  className="glass lift rounded-2xl px-3.5 py-3"
                >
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
                    <div className="flex shrink-0 items-center gap-2">
                      <CoinBalance balance={balance} />
                      <Button size="sm" variant="ghost" asChild>
                        <Link to="/owner/members" aria-label={`查看 ${puppy.nickname}`}>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                  <p className="mt-2 rounded-lg bg-secondary/50 px-2.5 py-1.5 text-xs text-foreground">
                    {status ? (
                      <>
                        <span className="text-muted-foreground">状态：</span>
                        {status.text}
                        <span className="ml-1 text-muted-foreground">
                          · {formatRelativeTime(status.createdAt)}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">还没有更新状态</span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
