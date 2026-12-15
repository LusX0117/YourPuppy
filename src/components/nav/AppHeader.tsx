import { Link, useLocation } from 'react-router-dom';
import { PawPrint, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import AnnouncementBar from '@/components/common/AnnouncementBar';
import OfflineBanner from '@/components/common/OfflineBanner';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import type { Role } from '@/lib/nav';

interface AppHeaderProps {
  role: Role;
  nickname?: string;
  avatar?: string;
}

export default function AppHeader({ role, nickname, avatar }: AppHeaderProps) {
  const location = useLocation();

  return (
    <header
      data-glass-host=""
      className="safe-top glass-bar sticky top-0 z-30 border-b border-white/50"
    >
      <GlassLayer
        material="clear"
        tint={0.5}
        blur={10}
        pull={false}
        swell={false}
        pulse={location.pathname}
        optics={{
          tintColor: 'hsl(34 100% 98%)',
          borderColor: 'hsl(30 60% 82%)',
          borderAlpha: 0.3,
          borderWidth: 1,
          outlineColor: '#ffffff',
          outlineAlpha: 0.5,
          outlineWidth: 1,
          saturation: 1.15,
          light: 0.62,
          reflection: 0.12,
          fresnel: 0.35,
          inner: 0.25,
          caustic: 0.08,
          rim: 0.6,
          shadow: 0.35,
          mirror: 0,
        }}
      />
      <OfflineBanner />
      <AnnouncementBar />
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <span className="glass-sheen flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-[hsl(28_95%_62%)] to-[hsl(20_85%_50%)] text-white shadow-[0_8px_18px_-8px_hsl(22_80%_45%/0.9)]">
            <PawPrint className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-[17px] font-semibold tracking-tight text-foreground">Puppy</span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/search"
            aria-label="搜索"
            className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/65 transition-colors hover:bg-white/50 hover:text-foreground"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Badge
            variant={role === 'owner' ? 'default' : 'secondary'}
            className="rounded-full px-2.5 py-0.5 text-[11px] font-medium shadow-none"
          >
            {role === 'owner' ? '主人' : '小狗'}
          </Badge>
          {nickname ? (
            <span className="glass flex max-w-32 items-center gap-1.5 truncate rounded-full py-0.5 pl-0.5 pr-2.5 text-xs text-foreground/70">
              {avatar ? (
                <img src={avatar} alt="" className="h-6 w-6 rounded-full object-cover" />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-[10px] font-medium text-primary">
                  {nickname.slice(0, 1)}
                </span>
              )}
              <span className="truncate">{nickname}</span>
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
}
