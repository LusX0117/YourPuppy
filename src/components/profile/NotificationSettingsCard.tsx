import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BellRing, ChevronRight, ShieldCheck, Smartphone } from 'lucide-react';
import { isNativePushAvailable, PuppyPush } from '@/lib/native-push';

interface IStatus {
  enabled: boolean;
  ignoringBatteryOptimizations: boolean;
  serviceRunning: boolean;
  brand: string;
  sdk: number;
}

const BRAND_HINTS: { match: RegExp; label: string }[] = [
  { match: /xiaomi|redmi/i, label: '小米 / 红米：自启动 + 省电策略选「无限制」' },
  { match: /huawei|honor/i, label: '华为 / 荣耀：应用启动管理改为「手动管理」，全部允许' },
  { match: /oppo|oneplus|realme/i, label: 'OPPO / 一加：允许自启动，耗电管理设为「允许后台运行」' },
  { match: /vivo|iqoo/i, label: 'vivo / iQOO：允许后台高耗电与自启动' },
  { match: /meizu/i, label: '魅族：允许自启动与后台运行' },
  { match: /samsung/i, label: '三星：电池设置里把 Puppy 设为「不受限制」' },
];

function brandHint(brand: string) {
  return BRAND_HINTS.find((item) => item.match.test(brand))?.label
    ?? '在系统设置里允许 Puppy 自启动与后台运行';
}

function StatusRow({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${ok ? 'bg-emerald-500' : 'bg-amber-500'}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">
          {label}
          <span className={`ml-2 text-xs ${ok ? 'text-emerald-600' : 'text-amber-600'}`}>
            {ok ? '正常' : '需处理'}
          </span>
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

/**
 * 通知与后台设置：国产 ROM 没有 FCM，靠前台服务 + SSE 保持连接，
 * 所以把「通知权限 / 电池白名单 / 自启动」做成可一键跳转的品牌化引导。
 */
export default function NotificationSettingsCard() {
  const native = isNativePushAvailable();
  const [status, setStatus] = useState<IStatus | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!native) return;
    try {
      setStatus(await PuppyPush.notificationStatus());
    } catch {
      setStatus(null);
    }
  }, [native]);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(initial);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  if (!native) return null;

  const enabled = status?.enabled ?? false;
  const whitelisted = status?.ignoringBatteryOptimizations ?? false;
  const running = status?.serviceRunning ?? false;
  const allGood = enabled && whitelisted;

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    try {
      await action();
    } catch {
      toast.error(fallback);
    } finally {
      setBusy(false);
      setTimeout(() => void refresh(), 800);
    }
  };

  return (
    <section className="glass rounded-2xl p-4" aria-label="通知与后台设置">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
          <BellRing className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">通知与后台</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {allGood ? '设置完成，锁屏也能收到消息' : '国产手机需要手动放行，才能稳定收到消息'}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <StatusRow
          ok={enabled}
          label="通知权限"
          detail={enabled ? '系统允许 Puppy 发通知' : '未开启，消息、动态、状态都不会提醒'}
        />
        <StatusRow
          ok={whitelisted}
          label="电池优化白名单"
          detail={whitelisted ? '已允许后台运行' : '未允许，息屏后可能被系统冻结'}
        />
        <StatusRow
          ok={running}
          label="后台连接"
          detail={running ? '常驻连接已启动' : '未启动，请先确认已登录并开启通知'}
        />
      </div>

      {status ? (
        <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-primary/8 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {brandHint(status.brand)}
        </p>
      ) : null}

      <div className="mt-3 grid gap-2">
        {!enabled ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(() => PuppyPush.openNotificationSettings(), '打不开通知设置，请手动到系统设置里开启')}
            className="tap flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            开启通知权限
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
        {!whitelisted ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(() => PuppyPush.requestIgnoreBatteryOptimizations(), '打不开电池设置，请手动允许后台运行')}
            className="tap flex h-10 items-center justify-center gap-1.5 rounded-xl border border-primary/30 bg-white/60 text-sm font-medium text-primary disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            允许后台运行
          </button>
        ) : null}
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => PuppyPush.openAutoStartSettings(), '打不开自启动设置，请手动到应用信息页设置')}
          className="tap flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/70 bg-white/45 text-sm font-medium text-foreground disabled:opacity-60"
        >
          设置自启动 / 后台保护
        </button>
      </div>
    </section>
  );
}
