import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import AuthShell from '@/components/common/AuthShell';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { homePathFor } from '@/lib/nav';
import { cancelAccountDeletion } from '@/lib/repo/users';

export default function RestoreAccountPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;
  if (!user.deletionPending) return <Navigate to={homePathFor(user.role)} replace />;

  const dueAt = user.deletionDueAt
    ? new Date(user.deletionDueAt).toLocaleString('zh-CN', { hour12: false })
    : '7 天后';

  const handleRestore = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const restored = await cancelAccountDeletion();
      updateUser(restored);
      toast.success('已撤销注销，欢迎回来');
      navigate(homePathFor(restored.role), { replace: true });
    } catch {
      setError('撤销失败，请检查网络后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="账号注销中"
      description="冷静期内只能登录撤销，其他功能已停用"
      footer={
        <button type="button" className="text-sm text-muted-foreground hover:text-foreground" onClick={logout}>
          退出登录
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-amber-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1 text-xs leading-relaxed">
            <p className="font-semibold">你的账号将在 {dueAt} 自动删除</p>
            <p>提交注销后账号已立即停用，资料和内容对其他用户隐藏，不能发动态、聊天或加扣币。</p>
          </div>
        </div>

        <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>期满后会删除：账号、头像、动态、评论、点赞、状态、绑定、币记录、登录令牌，以及你在聊天中发送的内容。</p>
          <p>主人注销时小狗账号会保留并解除绑定；小狗注销时绑定关系和币记录会一并处理。</p>
          <p>如果你改变主意，现在仍可以撤销注销，账号和内容会恢复。</p>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <Button type="button" className="w-full" disabled={submitting} onClick={handleRestore}>
          {submitting ? '撤销中…' : '撤销注销并恢复账号'}
        </Button>
      </div>
    </AuthShell>
  );
}
