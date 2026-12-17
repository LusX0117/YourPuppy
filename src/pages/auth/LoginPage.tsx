import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ServerCog } from 'lucide-react';
import AuthShell from '@/components/common/AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/auth-context';
import { writeSession } from '@/contexts/auth-context';
import { setToken } from '@/lib/api';
import { clearLocalCache } from '@/lib/local-cache';
import { clearMediaCache } from '@/lib/media-cache';
import { homePathFor } from '@/lib/nav';
import { canChangeServer, clearServerConfig, getApiBase } from '@/lib/server-config';

export default function LoginPage() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (user) {
    return <Navigate to={user.deletionPending ? '/restore-account' : homePathFor(user.role)} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    const result = await login(username, password);
    setSubmitting(false);
    if (result.ok === false) {
      setError(result.message ?? '登录失败');
      return;
    }
    toast.success('登录成功');
    if (result.user?.deletionPending) {
      navigate('/restore-account', { replace: true });
      return;
    }
    navigate(homePathFor(result.role ?? 'owner'), { replace: true });
  };

  /** 空白包：清掉服务器地址和本地缓存，回到“连接你的服务器”页。 */
  const reconfigureServer = async () => {
    logout();
    setToken(null);
    writeSession(null);
    await Promise.all([clearLocalCache(), clearMediaCache()]);
    clearServerConfig();
    window.location.replace('/');
  };

  return (
    <AuthShell
      title="登录"
      description="回到你和你的小狗的小世界"
      footer={
        <span>
          还没有账户？
          <Link to="/register" className="ml-1 font-medium text-primary hover:underline">
            去注册
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="username">账户名</Label>
          <Input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            placeholder="请输入账户名"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">密码</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            placeholder="请输入密码"
          />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? '登录中…' : '登录'}
        </Button>

        {canChangeServer() ? (
          <div className="space-y-1.5 pt-2 text-center">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="tap inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:underline"
            >
              <ServerCog className="h-3.5 w-3.5" aria-hidden="true" />
              重新配置服务器
            </button>
            <p className="break-all text-[11px] text-muted-foreground/80">
              当前：{getApiBase() || '尚未设置'}
            </p>
          </div>
        ) : null}
      </form>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>重新配置服务器？</AlertDialogTitle>
            <AlertDialogDescription>
              会退出当前登录，并清空这台手机上缓存的聊天和图片，然后回到填写服务器地址的页面。旧服务器上的数据不会被删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>先不改</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void reconfigureServer();
              }}
            >
              去重新配置
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AuthShell>
  );
}
