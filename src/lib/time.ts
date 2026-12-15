// EXPORTS: nowISO, nextISO, todayString, toDateString, formatRelativeTime, formatDateTime, isPastDay, daysUntil

export function nowISO(): string {
  return new Date().toISOString();
}

let lastTick = 0;

/**
 * 保证单调递增的时间戳（毫秒），同一毫秒内连续写入会各加 1ms。
 * 用于流水、消息、动态等需要按时间稳定排序的记录。
 */
export function nextISO(): string {
  const now = Date.now();
  lastTick = now > lastTick ? now : lastTick + 1;
  return new Date(lastTick).toISOString();
}

/** 本地时区的 YYYY-MM-DD */
export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

/** 有效期按自然日计算：expiresAt 当天仍有效，次日起过期 */
export function isPastDay(expiresAt: string, today = todayString()): boolean {
  return expiresAt < today;
}

export function daysUntil(target: string, today = todayString()): number {
  const targetDate = new Date(`${target}T00:00:00`);
  const todayDate = new Date(`${today}T00:00:00`);
  return Math.round((targetDate.getTime() - todayDate.getTime()) / 86400000);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  return `${month}-${day} ${hours}:${minutes}`;
}

export function formatRelativeTime(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const diff = Date.now() - time;
  if (diff < 60 * 1000) return '刚刚';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} 天前`;
  return formatDateTime(iso);
}
