import { NavLink, useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { cn } from '@/lib/utils';
import { homePathFor, navForRole } from '@/lib/nav';
import { useNotifications } from '@/contexts/notification-context';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import type { Role } from '@/lib/nav';

interface BottomNavProps {
  role: Role;
}

export default function BottomNav({ role }: BottomNavProps) {
  const items = navForRole(role);
  const home = homePathFor(role);
  const location = useLocation();
  const { chatUnread, hasNewPost, hasNewStatus } = useNotifications();

  const isItemActive = (path: string) =>
    path === home ? location.pathname === path : location.pathname === path || location.pathname.startsWith(`${path}/`);

  const badgeFor = (path: string) => {
    if (!path.endsWith('/chat') || chatUnread <= 0) return '';
    return chatUnread > 9 ? '9+' : String(chatUnread);
  };

  const dotFor = (path: string) => {
    if (path.endsWith('/feed')) return hasNewPost;
    if (path === '/owner') return hasNewStatus;
    return false;
  };

  return (
    <nav aria-label="主导航" className="app-bottom-nav fixed inset-x-0 bottom-0 z-40 px-3">
      <div
        data-glass-host=""
        className="glass-strong mx-auto flex w-full max-w-md items-stretch gap-0.5 rounded-[26px] p-1.5"
      >
        <GlassLayer
          material="clear"
          tint={0.84}
          blur={8}
          pull={false}
          pulse={location.pathname}
          optics={{
            tintColor: 'hsl(32 100% 97%)',
            saturation: 1.25,
            light: 0.7,
            reflection: 0.2,
            fresnel: 0.55,
            inner: 0.35,
            caustic: 0.12,
            rim: 0.75,
            shadow: 0.55,
          }}
        />
        {items.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === home}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (Capacitor.isNativePlatform()) {
                  void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
                }
              }}
              className={cn(
                'tap group relative flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-1.5 text-[10.5px] font-medium transition-colors',
                active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'relative flex h-8 w-11 items-center justify-center rounded-2xl transition-all duration-300',
                  active
                    ? 'bg-gradient-to-b from-[hsl(30_100%_94%)] to-[hsl(24_100%_88%)] shadow-[inset_0_1px_0_hsl(0_0%_100%/0.9),0_6px_14px_-8px_hsl(22_80%_45%/0.75)]'
                    : 'group-active:bg-black/5',
                )}
              >
                <Icon
                  className={cn(
                    'transition-transform duration-300',
                    active ? 'h-5 w-5 scale-105 stroke-[2.4]' : 'h-5 w-5',
                  )}
                  aria-hidden="true"
                />
                {dotFor(item.path) ? (
                  <span
                    aria-label="有新内容"
                    className="absolute right-1.5 top-1 h-2 w-2 rounded-full bg-primary shadow-[0_0_0_2px_hsl(30_100%_96%)]"
                  />
                ) : null}
                {badgeFor(item.path) ? (
                  <span
                    aria-label={`${chatUnread} 条未读消息`}
                    className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold leading-none text-primary-foreground shadow-[0_2px_6px_hsl(22_80%_45%/0.5)]"
                  >
                    {badgeFor(item.path)}
                  </span>
                ) : null}
              </span>
              <span className={cn('transition-opacity', active ? 'opacity-100' : 'opacity-80')}>
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
