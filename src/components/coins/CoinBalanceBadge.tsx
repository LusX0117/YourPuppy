import { Coins } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CoinBalanceProps {
  balance: number;
  size?: 'sm' | 'lg';
  className?: string;
}

export default function CoinBalance({ balance, size = 'sm', className }: CoinBalanceProps) {
  if (size === 'lg') {
    return (
      <div className={cn('flex items-baseline gap-2', className)}>
        <Coins className="h-5 w-5 translate-y-0.5 text-primary" aria-hidden="true" />
        <span className="text-3xl font-semibold tabular-nums text-foreground">{balance}</span>
        <span className="text-sm text-muted-foreground">puppy 币</span>
      </div>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground',
        className,
      )}
    >
      <Coins className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
      <span className="tabular-nums">{balance}</span>
    </span>
  );
}
