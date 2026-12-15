import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, Info, MessageCircle, Users } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import ChatView from '@/components/chat/ChatView';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/auth-context';
import { useNotifications } from '@/contexts/notification-context';
import { useConversations } from '@/hooks/useData';
import { formatRelativeTime } from '@/lib/time';

export default function OwnerChatPage() {
  const { user } = useAuth();
  const { views, loading, reload } = useConversations('owner', user?.id);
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
      <PageHeader title="聊天" description="团体频道与每只小狗的私聊" />

      <div className="glass flex items-start gap-2 rounded-2xl px-3.5 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">团体频道</span>
          是你和全部小狗的群聊：你发的消息、每只小狗发的消息，团体里所有人都能看到。想单独说话，就点下面某只小狗进入私聊。
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : views.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
          title="还没有可以聊天的地方"
          description="先绑定一只小狗，团体频道和私聊会自动出现。"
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
                      {view.conversation.type === 'group' ? (
                        <Badge variant="secondary">团体</Badge>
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

      <p className="text-xs text-muted-foreground">
        团体里现在有 {views.filter((view) => view.conversation.type === 'dm').length} 只小狗。
      </p>
    </div>
  );
}
