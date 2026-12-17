import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AtSign, Camera, ChevronRight, Code2, ExternalLink, FileText, HardDrive, LogOut, MessageSquareHeart, Pencil, RotateCcw, Server, ShieldAlert, Trash2, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import LegalDialog from '@/components/legal/LegalDialog';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import { countHiddenTips, resetHiddenTips } from '@/lib/tips';
import DeleteAccountDialog from '@/components/profile/DeleteAccountDialog';
import { useAuth } from '@/contexts/auth-context';
import type { LegalDocumentKey } from '@/lib/legal';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import AppUpdateCard from '@/components/profile/AppUpdateCard';
import FeedbackDialog from '@/components/profile/FeedbackDialog';
import NotificationSettingsCard from '@/components/profile/NotificationSettingsCard';
import { pickAvatar } from '@/lib/image';
import { updateProfile } from '@/lib/repo/users';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { canChangeServer } from '@/lib/server-config';
import { SOURCE_LICENSE, SOURCE_URL, CONTACT_X_HANDLE, CONTACT_X_URL, IS_OPEN_SOURCE_BUILD } from '@/lib/source';
import type { IUser } from '@/lib/types';

interface AccountInfoProps {
  user: IUser;
}

const GENDER_LABELS: Record<IUser['gender'], string> = {
  male: '男',
  female: '女',
  other: '其他',
};

export default function AccountInfo({ user }: AccountInfoProps) {
  const { logout, updateUser } = useAuth();
  const { online } = useNetworkStatus();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(user.nickname);
  const [savingNickname, setSavingNickname] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocumentKey | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const rows: { label: string; value: string; editable?: boolean }[] = [
    { label: '账户名', value: user.username },
    { label: '性别', value: GENDER_LABELS[user.gender] },
    { label: '出生日期', value: user.birthDate },
    { label: '身份', value: user.role === 'owner' ? '主人' : '小狗' },
    { label: '昵称', value: user.nickname, editable: true },
  ];

  const handleLogout = () => {
    setLoggingOut(true);
    logout();
    toast.success('已退出登录');
    navigate('/login', { replace: true });
  };

  const handleResetTips = () => {
    const count = countHiddenTips(user.id);
    resetHiddenTips(user.id);
    toast.success(count > 0 ? `已恢复 ${count} 条功能提示` : '当前没有隐藏的功能提示');
  };

  const saveAvatar = async (avatar: string) => {
    setSavingAvatar(true);
    try {
      const updated = await updateProfile(user.id, { avatar });
      updateUser(updated);
      toast.success(avatar ? '头像已更新' : '已恢复默认头像');
    } catch {
      toast.error('头像保存失败，请检查网络');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const result = await pickAvatar(file);
    if (result.error || !result.url) {
      toast.error(result.error ?? '这张图片用不了');
      return;
    }
    await saveAvatar(result.url);
  };

  const openNicknameEditor = () => {
    setNicknameDraft(user.nickname);
    setEditingNickname(true);
  };

  const saveNickname = async () => {
    const next = nicknameDraft.trim();
    if (!next) {
      toast.error('昵称不能为空');
      return;
    }
    if (next.length > 12) {
      toast.error('昵称最多 12 个字');
      return;
    }
    if (next === user.nickname) {
      setEditingNickname(false);
      return;
    }
    setSavingNickname(true);
    try {
      const updated = await updateProfile(user.id, { nickname: next });
      updateUser(updated);
      toast.success('昵称已更新');
      setEditingNickname(false);
    } catch {
      toast.error('昵称保存失败，请检查网络');
    } finally {
      setSavingNickname(false);
    }
  };

  return (
    <div className="space-y-4">
      <section
        data-glass-host=""
        className="glass-strong relative overflow-hidden rounded-[26px] p-4"
      >
        <ReadableGlassLayer tint={0.9} />
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            className="tap relative h-[68px] w-[68px] shrink-0 rounded-full"
            aria-label="更换头像"
            onClick={() => inputRef.current?.click()}
            disabled={savingAvatar || !online}
          >
            {user.avatar ? (
              <img
                src={user.avatar}
                alt="我的头像"
                className="h-full w-full rounded-full object-cover ring-2 ring-white/80"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[hsl(30_100%_90%)] to-[hsl(22_95%_80%)] text-2xl font-semibold text-primary ring-2 ring-white/80">
                {user.nickname.slice(0, 1)}
              </span>
            )}
            <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_4px_10px_-4px_hsl(22_80%_45%/0.8)]">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold text-foreground">{user.nickname}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {user.role === 'owner' ? '主人' : '小狗'} · @{user.username}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => inputRef.current?.click()}
                disabled={savingAvatar || !online}
              >
                <Camera className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                {savingAvatar ? '保存中…' : user.avatar ? '更换头像' : '设置头像'}
              </Button>
              {user.avatar ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-full text-muted-foreground"
                  onClick={() => void saveAvatar('')}
                  disabled={savingAvatar || !online}
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  恢复默认
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          aria-label="选择头像图片"
          onChange={handleFile}
        />
      </section>

      <div data-glass-host="" className="glass relative overflow-hidden rounded-2xl p-4">
        <ReadableGlassLayer tint={0.9} />
        <dl className="divide-y divide-border/70">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-sm text-muted-foreground">{row.label}</dt>
              <dd className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-medium text-foreground">{row.value}</span>
                {row.editable ? (
                  <button
                    type="button"
                    onClick={openNicknameEditor}
                    disabled={!online}
                    className="tap flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10 disabled:opacity-40"
                    aria-label="修改昵称"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {IS_OPEN_SOURCE_BUILD ? (
        <a
          href={CONTACT_X_URL}
          target="_blank"
          rel="noreferrer"
          className="glass tap flex w-full items-center gap-3 rounded-2xl p-4 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <AtSign className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">联系开发者</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              X 私信 {CONTACT_X_HANDLE}
            </span>
          </span>
          <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setFeedbackOpen(true)}
          className="glass tap flex w-full items-center gap-3 rounded-2xl p-4 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">意见反馈</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              用得不顺手？告诉我们，会直接发到管理后台
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      )}

      <section className="glass overflow-hidden rounded-2xl p-2">
        <button
          type="button"
          onClick={() => navigate('/settings/storage')}
          className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/50"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <HardDrive className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium text-foreground">本地缓存</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => navigate('/blocks')}
          className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/50"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <UserX className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium text-foreground">黑名单</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        {canChangeServer() ? (
          <button
            type="button"
            onClick={() => navigate('/settings/server')}
            className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/50"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
              <Server className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 text-sm font-medium text-foreground">服务器设置</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={handleResetTips}
          className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/50"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">恢复功能提示</span>
            <span className="block text-[11px] text-muted-foreground">把关闭过的说明重新显示出来</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setLegalDoc('terms')}
          className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/50"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium text-foreground">用户协议</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setLegalDoc('privacy')}
          className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/50"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium text-foreground">隐私政策</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted/50"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">开源代码</span>
            <span className="block text-[11px] text-muted-foreground">{SOURCE_LICENSE} · 可自托管</span>
          </span>
          <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="tap flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-destructive/5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium text-destructive">注销账号</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </section>

      <NotificationSettingsCard />

      <AppUpdateCard />

      {IS_OPEN_SOURCE_BUILD ? null : (
        <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
      )}
      <LegalDialog
        documentKey={legalDoc ?? 'terms'}
        open={legalDoc !== null}
        onOpenChange={(next) => {
          if (!next) setLegalDoc(null);
        }}
      />
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />

      <Dialog
        open={editingNickname}
        onOpenChange={(next) => {
          if (!savingNickname) setEditingNickname(next);
        }}
      >
        <DialogContent className="glass max-w-sm rounded-3xl border-white/70">
          <DialogHeader>
            <DialogTitle>修改昵称</DialogTitle>
            <DialogDescription>昵称会显示在首页、聊天和动态里，最多 12 个字。</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="nickname-input" className="sr-only">
              昵称
            </Label>
            <Input
              id="nickname-input"
              value={nicknameDraft}
              maxLength={12}
              autoFocus
              onChange={(event) => setNicknameDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void saveNickname();
              }}
              placeholder="给自己起个昵称"
            />
            <p className="text-right text-xs text-muted-foreground">{nicknameDraft.trim().length}/12</p>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="ghost" onClick={() => setEditingNickname(false)} disabled={savingNickname}>
              取消
            </Button>
            <Button onClick={() => void saveNickname()} disabled={savingNickname || !online}>
              {savingNickname ? '保存中…' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="w-full text-destructive" disabled={loggingOut}>
            <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
            退出登录
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>退出当前账户？</AlertDialogTitle>
            <AlertDialogDescription>
              账户和团体数据都保存在云端，下次用账户名和密码登录就能继续。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogout}>退出登录</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
