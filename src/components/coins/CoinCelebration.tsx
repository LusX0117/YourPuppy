import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { getCoinEvents, markCoinEventSeen } from '@/lib/repo/coinEvents';
import { notifyDataChanged } from '@/lib/live';
import type { ICoinEvent } from '@/lib/types';

const AUTO_CLOSE_MS = 3400;

const CONFETTI_COLORS = ['#FFD27A', '#FF9F56', '#FFF0CF', '#F9C74F', '#FFE3B0', '#FFF8EA'];

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function CelebrationConfetti() {
  const pieces = useMemo(() => {
    const random = seededRandom(20261214);
    return Array.from({ length: 22 }, (_, index) => ({
      id: index,
      left: 4 + random() * 92,
      drift: (random() - 0.5) * 90,
      rotation: 360 + random() * 540,
      duration: 3.4 + random() * 2.4,
      delay: random() * 2.6,
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    }));
  }, []);

  return (
    <div className="celebration-confetti" aria-hidden="true">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="celebration-confetti__piece"
          style={
            {
              left: `${piece.left}%`,
              '--drift': `${piece.drift}px`,
              '--rot': `${piece.rotation}deg`,
              '--duration': `${piece.duration}s`,
              '--delay': `${piece.delay}s`,
              '--confetti-color': piece.color,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * 小狗端全屏加币 / 扣币动画：主人调整后自动出现，播完（或点一下）后标记已看。
 * 同一笔只播放一次；离线时下次打开 App 补播。
 */
export default function CoinCelebration() {
  const { user } = useAuth();
  const [event, setEvent] = useState<ICoinEvent | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'puppy') {
      return undefined;
    }
    let alive = true;
    const load = async () => {
      const data = await getCoinEvents();
      if (alive && data.pending) setEvent((current) => current ?? data.pending);
    };
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 5000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [user]);

  useEffect(() => {
    if (!event) return undefined;
    const timer = window.setTimeout(() => {
      void dismiss();
    }, AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  async function dismiss() {
    const current = event;
    if (!current) return;
    setEvent(null);
    await markCoinEventSeen(current.id);
    notifyDataChanged();
  }

  if (!user || user.role !== 'puppy') return null;
  if (!event) return null;

  const good = event.type === 'add';
  const sign = good ? '+' : '−';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={good ? 'Good Boy' : 'Bad Boy'}
      data-testid="coin-celebration"
      onClick={() => void dismiss()}
      className={`fixed inset-0 z-[60] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-6 text-center ${
        good
          ? 'bg-[radial-gradient(circle_at_30%_20%,hsl(38_100%_88%),hsl(24_96%_72%)_45%,hsl(18_82%_58%))]'
          : 'bg-[radial-gradient(circle_at_30%_20%,hsl(210_40%_90%),hsl(212_38%_72%)_45%,hsl(216_34%_56%))]'
      }`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {good ? <CelebrationConfetti /> : null}
        {['🐾', '🦴', '💛', '🐾', '✨', '🐾', '🦴', '💛'].map((emoji, index) => (
          <span
            key={`${emoji}-${index}`}
            className="coin-float absolute text-3xl opacity-70"
            style={{
              left: `${8 + index * 12}%`,
              top: `${12 + (index % 3) * 18}%`,
              animationDelay: `${index * 0.18}s`,
            }}
          >
            {emoji}
          </span>
        ))}
      </div>

      <p className="cute-font relative text-sm font-semibold uppercase tracking-[0.35em] text-white/80">
        {good ? 'A little treat' : 'Oops, naughty'}
      </p>
      <h2 className="cute-font coin-pop relative mt-3 text-[64px] font-extrabold leading-none text-white drop-shadow-[0_10px_24px_rgba(120,60,20,0.35)]">
        {good ? 'Good Boy' : 'Bad Boy'}
      </h2>
      <p className="cute-font relative mt-4 text-6xl font-bold tabular-nums text-white">
        {sign}
        {event.amount}
        <span className="ml-2 text-2xl font-semibold text-white/85">币</span>
      </p>

      <div className="coin-rise relative mt-6 w-full max-w-xs rounded-3xl bg-white/22 px-5 py-4 text-white backdrop-blur-md ring-1 ring-white/40">
        <p className="text-[15px] font-medium leading-6">{event.note || '主人调整了你的 puppy 币'}</p>
        <p className="mt-2 text-xs text-white/80">来自 {event.operatorNickname}</p>
      </div>

      <p className="relative mt-8 text-xs text-white/70">点一下收起</p>
    </div>
  );
}
