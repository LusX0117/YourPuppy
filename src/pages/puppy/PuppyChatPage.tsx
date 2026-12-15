import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Info, MessageCircle, Users } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import ChatView from '@/components/chat/ChatView';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { useNotifications } from '@/contexts/notification-context';
import { useConversations } from '@/hooks/useData';
import { formatRelativeTime } from '@/lib/time';

export default function PuppyChatPage() {
  const { user } = useAuth();
  const { views, loading, reload } = useConversations('puppy', user?.id);
  const { unreadByConversation } = useNotifications();
  const [params] = useSearchParams();
  const [activeId, setActiveId] = useState<string | null>(() => params.get('conversation'));

  if (!user) return null;

  const active = views.find((view) => view.conversation.id === activeId);

  if (active) {
    return (
      <ChatView
        conversation={active.conversation}
        title={active.title}
        hint={active.hint}
        currentUser={user}
        peerId={active.peerId}
        blockedByMe={active.blockedByMe}
        blockedMe={active.blockedMe}
        onBack={() => setActiveId(null)}
        onBlockChanged={reload}
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="聊天" description="和主人的私聊、团体频道都在这里" />

      {views.some((view) => view.conversation.type === 'group') ? (
        <div className="glass flex items-start gap-2 rounded-2xl px-3.5 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">团体频道</span>
            是你、主人和主人的其他小狗一起的群聊：这里的消息团体里所有人都能看到。只想和主人说，就点下面的私聊。
          </p>
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : views.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
          title="还没有绑定主人"
          description="绑定主人后，就能和主人私聊，也能在团体频道里说话。"
          action={
            <Button size="sm" asChild>
              <Link to="/puppy/profile">去绑定主人</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-2">
          {views.map((view) => (
            <li key={view.conversation.id}>
              <button
                type="button"
                data-glass-host=""
                className="relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-xl border border-border bg-card p-3 text-left transition-transform active:scale-[0.995] active:bg-secondary/60"
                onClick={() => setActiveId(view.conversation.id)}
              >
                <ReadableGlassLayer tint={0.91} />
                <div className="flex min-w-0 items-center gap-3">
                  {view.avatar ? (
                    <img
                      src={view.avatar}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-white/70"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                      {view.conversation.type === 'group' ? (
                        <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                      ) : (
                        <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                      )}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {view.title}
                      </span>
                      {view.conversation.type === 'dm' ? (
                        <Badge variant="secondary">私聊</Badge>
                      ) : null}
                      {unreadByConversation[view.conversation.id] ? (
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold text-primary-foreground">
                          {unreadByConversation[view.conversation.id] > 9
                            ? '9+'
                            : unreadByConversation[view.conversation.id]}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {view.lastAt ? `最近消息 ${formatRelativeTime(view.lastAt)}` : view.hint}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
