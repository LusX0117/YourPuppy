import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import ServerConfigForm from '@/components/server/ServerConfigForm';
import { useAuth } from '@/contexts/auth-context';
import { writeSession } from '@/contexts/auth-context';
import { setToken } from '@/lib/api';
import { clearLocalCache } from '@/lib/local-cache';
import { clearMediaCache } from '@/lib/media-cache';
import { canChangeServer, getApiBase, getClientKey, setServerConfig } from '@/lib/server-config';
import { SOURCE_URL } from '@/lib/source';

/** 自托管包登录后更换服务器；官方包不会显示这个入口。 */
export default function ServerSettingsPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const currentUrl = getApiBase();
  const currentKey = getClientKey();
  const [busy, setBusy] = useState(false);

  if (!canChangeServer()) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+1rem)]">
        <PageHeader title="服务器设置" description="当前安装包由管理员预置服务器，不能在这里修改。" />
      </div>
    );
  }

  const save = async ({ url, clientKey }: { url: string; clientKey: string }) => {
    if (url === currentUrl && clientKey === currentKey) {
      toast('服务器没有变化');
      return;
    }
    const ok = window.confirm(
      '更换服务器会退出当前账号，并清空这台手机上已经缓存的聊天和图片。确定继续吗？',
    );
    if (!ok) return;

    setBusy(true);
    try {
      // 先本地退出，避免把旧服务器的 token 带到新服务器
      logout();
      setToken(null);
      writeSession(null);
      await Promise.all([clearLocalCache(), clearMediaCache()]);
      setServerConfig(url, clientKey);
      window.location.reload();
    } catch {
      setBusy(false);
      toast.error('切换失败，请重试');
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+1rem)]">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="tap flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        返回
      </button>
      <PageHeader title="服务器设置" description="这个 App 不绑定官方服务器，数据只存在你填写的服务器上。" />

      <section className="glass rounded-2xl p-4">
        <p className="text-xs text-muted-foreground">当前服务器</p>
        <p className="mt-1 break-all text-sm font-medium text-foreground">{currentUrl || '尚未设置'}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          客户端标识：{currentKey ? '已设置' : '未设置'}
        </p>
      </section>

      <section className="glass-strong rounded-2xl p-4">
        <ServerConfigForm
          initialUrl={currentUrl}
          initialClientKey={currentKey}
          submitLabel={busy ? '正在切换…' : '保存并切换'}
          busy={busy}
          onSubmit={save}
        />
      </section>

      <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
        切换后会回到登录页。旧服务器的数据不会被删除，只是这台手机不再显示它。
      </p>

      <a
        href={SOURCE_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:underline"
      >
        查看服务器部署文档
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </div>
  );
}
