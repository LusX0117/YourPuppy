import { useState } from 'react';
import { ExternalLink, PawPrint } from 'lucide-react';
import ServerConfigForm from '@/components/server/ServerConfigForm';
import { setServerConfig } from '@/lib/server-config';
import { SOURCE_URL } from '@/lib/source';

/** 空白包首次启动：必须填写自己的服务器才能进入 App。 */
export default function ServerSetupPage() {
  const [busy, setBusy] = useState(false);

  const save = ({ url, clientKey }: { url: string; clientKey: string }) => {
    setBusy(true);
    setServerConfig(url, clientKey);
    // 让所有模块用新地址重新初始化，回到干净的首屏
    window.location.replace('/');
  };

  return (
    <div className="app-aurora relative flex min-h-dvh flex-col overflow-x-clip">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-10 pt-[calc(env(safe-area-inset-top,0px)+2rem)]">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary shadow-sm">
            <PawPrint className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">YourPuppy</p>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">连接你的服务器</h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          这个安装包不预置任何服务器。请填写你自己部署的 Puppy 服务地址，账号和数据只会存在那台服务器上。
        </p>

        <section className="glass-strong rounded-3xl p-4">
          <ServerConfigForm submitLabel={busy ? '正在进入…' : '连接并进入'} busy={busy} onSubmit={save} />
        </section>

        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          还没有服务器？查看自托管部署文档
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </main>
    </div>
  );
}
