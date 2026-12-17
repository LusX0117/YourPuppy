import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { PackageOpen, Pencil, Plus, Receipt, Store, Trash2 } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import DismissibleTip from '@/components/common/DismissibleTip';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import ItemFormDialog from '@/components/store/ItemFormDialog';
import {
  RedemptionTicket,
  TICKET_TEAR_DURATION_MS,
  TicketTearOverlay,
} from '@/components/store/RedemptionTicket';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/auth-context';
import { useOwnerItems, useOwnerRedemptions } from '@/hooks/useData';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { cancelRedemption, deleteItem, setItemStatus, useRedemption as markRedemptionUsed } from '@/lib/repo/items';
import { isSoldOut, itemDisplayStatus } from '@/lib/rules';
import { todayString } from '@/lib/time';
import type { IItem, IRedemption } from '@/lib/types';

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
  const [editingItem, setEditingItem] = useState<IItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [useTarget, setUseTarget] = useState<IRedemption | null>(null);
  const [cancelTarget, setCancelTarget] = useState<IRedemption | null>(null);
  const [acting, setActing] = useState(false);
  const [tearTicket, setTearTicket] = useState<IRedemption | null>(null);
  // 等确认弹窗（200ms 退场）完全收起再开始撕票，否则弹窗遮罩会把票糊住
  const tearStartTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tearStartTimer.current) window.clearTimeout(tearStartTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!tearTicket) return;
    const timer = window.setTimeout(() => {
      setTearTicket(null);
      toast.success('已核销，票根收好啦');
    }, TICKET_TEAR_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [tearTicket]);

  if (!user) return null;

  const today = todayString();

  const openForm = () => {
    if (offline) {
      toast.error('离线时只能查看，联网后再上架');
      return;
    }
    setEditingItem(null);
    setFormOpen(true);
  };

  const openEdit = (item: IItem) => {
    if (offline) {
      toast.error('离线时只能查看，联网后再编辑');
      return;
    }
    setEditingItem(item);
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

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    if (offline) {
      toast.error('离线时不能删除，联网后再试');
      return;
    }
    setDeleting(true);
    const result = await deleteItem(deleteTarget.id);
    setDeleting(false);
    if (result.ok === false) {
      toast.error(result.message ?? '删除失败');
      return;
    }
    toast.success(`已删除「${deleteTarget.name}」`);
    setDeleteTarget(null);
    reload();
    reloadRedemptions();
  };

  const confirmUse = async () => {
    if (!useTarget || acting) return;
    if (offline) {
      toast.error('离线时不能核销，联网后再试');
      return;
    }
    const target = useTarget;
    setActing(true);
    const result = await markRedemptionUsed(target.id);
    setActing(false);
    if (result.ok === false) {
      toast.error(result.message);
      return;
    }
    setUseTarget(null);
    reloadRedemptions();
    if (tearStartTimer.current) window.clearTimeout(tearStartTimer.current);
    tearStartTimer.current = window.setTimeout(() => setTearTicket(result.redemption), 220);
  };

  const confirmCancel = async () => {
    if (!cancelTarget || acting) return;
    if (offline) {
      toast.error('离线时不能取消，联网后再试');
      return;
    }
    const target = cancelTarget;
    setActing(true);
    const result = await cancelRedemption(target.id);
    setActing(false);
    if (result.ok === false) {
      toast.error(result.message);
      return;
    }
    toast.success(`已取消「${target.itemName}」，${target.price} 币已退回`);
    setCancelTarget(null);
    reloadRedemptions();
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
              const soldOut = status === 'active' && isSoldOut(item);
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
                        {soldOut && status === 'active' ? (
                          <Badge variant="outline">已售罄</Badge>
                        ) : (
                          <>
                            <Badge variant={status === 'active' ? 'secondary' : 'outline'}>
                              {STATUS_TEXT[status]}
                            </Badge>
                            {soldOut ? <Badge variant="outline">已售罄</Badge> : null}
                          </>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        有效期至 {item.expiresAt}
                        {item.stock !== null && item.stock !== undefined
                          ? ` · 库存 ${item.stock}`
                          : ' · 库存不限'}
                        {item.perPuppyLimit !== null && item.perPuppyLimit !== undefined
                          ? ` · 每人限兑 ${item.perPuppyLimit} 次`
                          : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-primary">
                      {item.price} 币
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2"
                      disabled={busyId === item.id || offline}
                      onClick={() => openEdit(item)}
                    >
                      <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      {offline ? '离线' : '编辑'}
                    </Button>
                    {item.status === 'active' ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2"
                        disabled={busyId === item.id || offline}
                        onClick={() => toggleStatus(item)}
                      >
                        {offline ? '离线' : '下架'}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2"
                        disabled={busyId === item.id || offline}
                        onClick={() => toggleStatus(item)}
                      >
                        {offline ? '离线' : '重新上架'}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2 text-destructive hover:bg-destructive/5 hover:text-destructive"
                      disabled={busyId === item.id || offline}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      删除
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="cute-font text-base font-bold text-foreground">小狗的票夹</h2>
          {redemptions.some((row) => row.status === 'pending') ? (
            <Badge variant="secondary">
              {redemptions.filter((row) => row.status === 'pending').length} 张待使用
            </Badge>
          ) : null}
        </div>
        {redemptions.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-5 w-5" aria-hidden="true" />}
            title="还没有小狗来兑换"
            description="小狗兑换后会在这里留下票根，包含当时的价格和兑换时间。"
          />
        ) : (
          <ul className="space-y-3">
            {redemptions.map((row) => (
              <li key={row.id}>
                <RedemptionTicket
                  redemption={row}
                  role="owner"
                  busy={acting || offline}
                  onUse={setUseTarget}
                  onCancel={setCancelTarget}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {offline ? (
        <p className="text-xs text-muted-foreground">离线时只能查看货架和票夹，联网后才能上架、核销或取消。</p>
      ) : null}

      <DismissibleTip id="owner-store-delete" className="text-xs">
        <PackageOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        删除只会移除货架上的物品，已经兑换的票根会保留当时的价格；待使用的票仍可核销或取消。
      </DismissibleTip>

      <ItemFormDialog
        key={formOpen ? (editingItem?.id ?? 'new') : 'closed'}
        ownerId={user.id}
        item={editingItem}
        open={formOpen}
        onOpenChange={(next) => {
          setFormOpen(next);
          if (!next) setEditingItem(null);
        }}
        onDone={() => {
          reload();
          reloadRedemptions();
        }}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => {
          if (!next && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除「{deleteTarget?.name}」？</AlertDialogTitle>
            <AlertDialogDescription>
              删除后这件物品会从货架和你的物品列表里消失，小狗不能再兑换。已经兑换过的记录和价格仍会保留。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting ? '删除中…' : '确认删除'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(useTarget)}
        onOpenChange={(next) => {
          if (!next && !acting) setUseTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>撕下「{useTarget?.itemName}」的票根？</AlertDialogTitle>
            <AlertDialogDescription>
              确认后这张票会变成「已使用」，不能撤回。{useTarget?.puppyNickname} 那边会同步看到。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={acting}>再想想</AlertDialogCancel>
            <AlertDialogAction
              disabled={acting}
              onClick={(event) => {
                event.preventDefault();
                void confirmUse();
              }}
            >
              {acting ? '核销中…' : '确认使用'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(next) => {
          if (!next && !acting) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>取消「{cancelTarget?.itemName}」？</AlertDialogTitle>
            <AlertDialogDescription>
              取消后票会变成「已取消」，{cancelTarget?.price ?? 0} puppy 币会全额退回给
              {cancelTarget?.puppyNickname}；如果这件物品有库存，也会退回 1 份。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={acting}>保留这张票</AlertDialogCancel>
            <AlertDialogAction
              disabled={acting}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirmCancel();
              }}
            >
              {acting ? '取消中…' : '取消并退币'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {tearTicket ? (
        <TicketTearOverlay
          redemption={tearTicket}
          onDone={() => {
            setTearTicket(null);
            toast.success('已核销，票根收好啦');
          }}
        />
      ) : null}
    </div>
  );
}
