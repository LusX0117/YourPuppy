import type { ButtonHTMLAttributes } from 'react';
import { Minus, Plus } from 'lucide-react';
import { GlassLayer, type GlassOptics } from '@/components/liquid-glass/glass-layer';
import { cn } from '@/lib/utils';

export type CoinAction = 'add' | 'deduct';

interface CoinActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  action: CoinAction;
  selected?: boolean;
  size?: 'sm' | 'lg';
}

const goodOptics = {
  tintColor: 'hsl(24 92% 53%)',
  borderColor: 'hsl(30 90% 70%)',
  borderAlpha: 0.55,
  borderWidth: 1.4,
  outlineColor: 'hsl(20 60% 30%)',
  outlineAlpha: 0.08,
  outlineWidth: 1,
  saturation: 1.2,
  light: 0.4,
  reflection: 0.06,
  fresnel: 0.16,
  inner: 0.12,
  caustic: 0.06,
  bevel: 0.5,
  bendDepth: 0.12,
  mirror: 0,
  shadow: 0.45,
} satisfies GlassOptics;

const badOptics = {
  tintColor: 'hsl(210 42% 94%)',
  borderColor: 'hsl(210 34% 78%)',
  borderAlpha: 0.9,
  borderWidth: 1.2,
  outlineColor: 'hsl(214 40% 30%)',
  outlineAlpha: 0.08,
  outlineWidth: 1,
  saturation: 0.9,
  light: 0.4,
  reflection: 0.06,
  fresnel: 0.16,
  inner: 0.12,
  caustic: 0.05,
  bevel: 0.5,
  bendDepth: 0.12,
  mirror: 0,
  shadow: 0.4,
} satisfies GlassOptics;

/**
 * 加币 / 扣币主按钮：
 * - 左侧硬币徽章用「＋ / －」明确方向，不依赖颜色区分
 * - 主标题下面补一行「加币 · 做得好」/「扣币 · 下次加油」
 * - 两个按钮等大：Good Boy 暖橙实底微微上浮，Bad Boy 雾蓝描边微微内凹
 * - 液态玻璃层负责边缘高光、折射和选中脉冲，保留原来的暖橙/雾蓝语义
 */
export default function CoinActionButton({
  action,
  selected = false,
  size = 'sm',
  className,
  ...props
}: CoinActionButtonProps) {
  const good = action === 'add';
  return (
    <button
      type="button"
      data-glass-host=""
      className={cn(
        'coin-action coin-action--glass',
        good ? 'coin-action--good' : 'coin-action--bad',
        size === 'lg' && 'coin-action--lg',
        selected && 'coin-action--selected',
        className,
      )}
      {...props}
    >
      <GlassLayer
        material="clear"
        tint={0.9}
        pull={false}
        swell={false}
        pulse={selected}
        pulseHold={0.22}
        optics={good ? goodOptics : badOptics}
      />
      <span
        aria-hidden="true"
        className="coin-action__glow pointer-events-none absolute inset-0 z-0 rounded-[inherit]"
      />
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 z-0 rounded-[inherit]',
          good
            ? 'bg-[radial-gradient(120%_170%_at_16%_0%,hsl(36_100%_76%/0.5),transparent_56%)]'
            : 'bg-[linear-gradient(160deg,hsl(210_45%_99%/0.5),transparent_70%)]',
        )}
      />
      <span className="coin-action__badge relative z-10" aria-hidden="true">
        {good ? <Plus className="h-4 w-4" strokeWidth={3.2} /> : <Minus className="h-4 w-4" strokeWidth={3.2} />}
      </span>
      <span className="coin-action__text relative z-10">
        <span className="coin-action__title cute-font">{good ? 'Good Boy' : 'Bad Boy'}</span>
        <span className="coin-action__hint">{good ? '加币 · 做得好' : '扣币 · 下次加油'}</span>
      </span>
    </button>
  );
}
