import type { ReactNode } from 'react';
import { PawPrint } from 'lucide-react';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export default function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="app-aurora relative flex min-h-dvh items-center justify-center overflow-hidden px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+2rem)]">
      <div className="page-enter w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="float-soft glass-sheen mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-gradient-to-br from-[hsl(28_95%_62%)] to-[hsl(20_85%_50%)] text-white shadow-[0_16px_30px_-14px_hsl(22_80%_45%/0.9)]">
            <PawPrint className="h-7 w-7" strokeWidth={2.1} aria-hidden="true" />
          </span>
          <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-muted-foreground/80">
            Puppy
          </p>
          <h1 className="mt-1.5 text-[26px] font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <div
          data-glass-host=""
          className="glass-strong relative overflow-hidden rounded-[26px] p-5 sm:p-6"
        >
          <GlassLayer
            material="clear"
            tint={0.64}
            blur={14}
            pull={false}
            swell={false}
            pulse={title}
            optics={{
              tintColor: 'hsl(33 100% 98%)',
              borderColor: 'hsl(28 55% 80%)',
              borderAlpha: 0.32,
              borderWidth: 1,
              outlineColor: '#ffffff',
              outlineAlpha: 0.52,
              outlineWidth: 1,
              saturation: 1.12,
              light: 0.48,
              reflection: 0.1,
              fresnel: 0.3,
              inner: 0.22,
              caustic: 0.08,
              rim: 0.58,
              shadow: 0.38,
              mirror: 0,
            }}
          />
          {children}
        </div>
        {footer ? <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
      </div>
    </div>
  );
}
