import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Flag, ShieldOff, UserX } from 'lucide-react';
import { toast } from 'sonner';
import ReportDialog from '@/components/safety/ReportDialog';
import { Button } from '@/components/ui/button';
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
import { blockUser, unblockUser } from '@/lib/repo/safety';
import { getUserById } from '@/lib/repo/users';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import type { IUser } from '@/lib/types';

export default function UserProfilePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const { offline } = useNetworkStatus();

  useEffect(() => {
    let active = true;
    getUserById(id)
      .then((row) => {
        if (active) setProfile(row ?? null);
      })
      .catch(() => {
        if (active) setProfile(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const isSelf = Boolean(profile && me && profile.id === me.id);

  const confirmBlock = async () => {
    if (!profile || blocking) return;
    if (offline) {
      toast.error('离线时不能拉黑，联网后再试');
      return;
    }
    setBlocking(true);
    const result = await blockUser(profile.id);
    setBlocking(false);
    setBlockOpen(false);
    if (!result.ok) {
      toast.error(result.message ?? '拉黑失败');
      return;
    }
    setProfile({ ...profile, blockedByMe: true });
    toast.success('已拉黑');
  };

  const handleUnblock = async () => {
    if (!profile) return;
    const result = await unblockUser(profile.id);
    if (!result.ok) {
      toast.error(result.message ?? '解除失败');
      return;
    }
    setProfile({ ...profile, blockedByMe: false });
    toast.success('已解除拉黑');
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+1rem)]">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="tap mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        返回
      </button>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">加载中…</p>
      ) : !profile ? (
        <div className="glass rounded-2xl px-5 py-10 text-center text-sm text-muted-foreground">
          这个用户不存在，或者你们不在同一个团体。
        </div>
      ) : (
        <div className="space-y-4">
          <section className="glass-strong glass-sheen rounded-[26px] p-5">
            <div className="flex items-center gap-4">
              {profile.avatar ? (
                <img src={profile.avatar} alt="" className="h-20 w-20 rounded-full object-cover ring-2 ring-white/80" />
              ) : (
                <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[hsl(30_100%_90%)] to-[hsl(22_95%_80%)] text-3xl font-semibold text-primary ring-2 ring-white/80">
                  {profile.nickname.slice(0, 1)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-xl font-semibold text-foreground">{profile.nickname}</h1>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {profile.role === 'owner' ? '主人' : '小狗'} · @{profile.username}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">加入于 {profile.createdAt.slice(0, 10)}</p>
              </div>
            </div>

            {profile.latestStatus ? (
              <div className="mt-4 rounded-2xl bg-secondary/60 px-3.5 py-3">
                <p className="text-[11px] text-muted-foreground">最新状态</p>
                <p className="mt-0.5 text-sm leading-relaxed text-foreground">{profile.latestStatus.text}</p>
              </div>
            ) : null}

            {profile.blockedMe ? (
              <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                对方已经把你拉黑，你暂时不能和对方聊天或互动。
              </p>
            ) : null}

            {!isSelf ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={offline}
                  onClick={() => setReportOpen(true)}
                >
                  <Flag className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  举报
                </Button>
                {profile.blockedByMe ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    disabled={offline}
                    onClick={() => void handleUnblock()}
                  >
                    <ShieldOff className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    解除拉黑
                  </Button>
                ) : (
                  <Button
                    variant="destructive"
                    size="sm"
                    className="rounded-full"
                    disabled={offline}
                    onClick={() => setBlockOpen(true)}
                  >
                    <UserX className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    拉黑
                  </Button>
                )}
              </div>
            ) : null}
          </section>
        </div>
      )}

      {profile ? (
        <ReportDialog
          targetType="user"
          targetId={profile.id}
          targetLabel={`${profile.nickname}（@${profile.username}）`}
          open={reportOpen}
          onOpenChange={setReportOpen}
        />
      ) : null}

      <AlertDialog open={blockOpen} onOpenChange={setBlockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>拉黑 {profile?.nickname ?? '这个人'}？</AlertDialogTitle>
            <AlertDialogDescription>
              拉黑后，对方的动态和评论不会出现在你这里，个人页隐藏对方状态，聊天也不能发新消息。绑定关系默认保留，可以在“我的 → 黑名单”解除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={blocking}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={blocking}
              onClick={(event) => {
                event.preventDefault();
                void confirmBlock();
              }}
            >
              {blocking ? '处理中…' : '确认拉黑'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
