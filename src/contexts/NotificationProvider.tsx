import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useLiveTick } from '@/lib/live';
import type { IUser } from '@/lib/types';
import {
  NotificationContext,
  type ILatestPost,
  type ILatestStatus,
  type ILatestUnread,
  type INotificationValue,
} from '@/contexts/notification-context';

interface SummaryResponse {
  chatUnread: number;
  byConversation: Record<string, number>;
  latestUnread: ILatestUnread | null;
  latestPost: ILatestPost | null;
  latestStatus: ILatestStatus | null;
}

interface NotificationProviderProps {
  user: IUser | null;
  children: ReactNode;
}

function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 隐私模式忽略
  }
}

export default function NotificationProvider({ user, children }: NotificationProviderProps) {
  const tick = useLiveTick();
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [hasNewPost, setHasNewPost] = useState(false);
  const [hasNewStatus, setHasNewStatus] = useState(false);

  const seenPostKey = user ? `puppy:seen:post:${user.id}` : '';
  const seenStatusKey = user ? `puppy:seen:status:${user.id}` : '';
  const initialized = useRef(false);
  const lastChatAt = useRef('');
  const activeConversation = useRef<string | null>(null);
  // 同一条动态/状态只提示一次，直到有更新的一条出现。
  const notifiedPostId = useRef('');
  const notifiedStatusKey = useRef('');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    api
      .get<SummaryResponse>('/api/notifications/summary')
      .then((data) => {
        if (cancelled) return;
        setSummary(data);

        const first = !initialized.current;
        initialized.current = true;

        // 首次进入以「当前最新」为已读基线，避免一登录就弹一堆旧通知
        if (first) {
          if (data.latestPost) {
            notifiedPostId.current = data.latestPost.id;
            if (!readKey(seenPostKey)) writeKey(seenPostKey, data.latestPost.createdAt);
          }
          if (data.latestStatus) {
            notifiedStatusKey.current = `${data.latestStatus.puppyId}:${data.latestStatus.createdAt}`;
            if (!readKey(seenStatusKey)) writeKey(seenStatusKey, data.latestStatus.createdAt);
          }
        }

        const seenPost = readKey(seenPostKey);
        const seenStatus = readKey(seenStatusKey);
        const postIsNew = Boolean(
          data.latestPost &&
            data.latestPost.authorId !== user.id &&
            (!seenPost || data.latestPost.createdAt > seenPost),
        );
        const statusIsNew = Boolean(
          data.latestStatus && (!seenStatus || data.latestStatus.createdAt > seenStatus),
        );
        setHasNewPost(postIsNew);
        setHasNewStatus(statusIsNew);

        if (
          !first &&
          postIsNew &&
          data.latestPost &&
          data.latestPost.id !== notifiedPostId.current
        ) {
          notifiedPostId.current = data.latestPost.id;
          toast('团体有了新动态', {
            description: `${data.latestPost.authorNickname}：${data.latestPost.preview}`,
          });
        }
        if (statusIsNew && data.latestStatus) {
          const statusKey = `${data.latestStatus.puppyId}:${data.latestStatus.createdAt}`;
          if (!first && statusKey !== notifiedStatusKey.current) {
            notifiedStatusKey.current = statusKey;
            toast('小狗更新了状态', {
              description: `${data.latestStatus.puppyNickname}：${data.latestStatus.text}`,
            });
          }
        }

        const unread = data.latestUnread;
        if (
          !first &&
          unread &&
          unread.createdAt !== lastChatAt.current &&
          unread.conversationId !== activeConversation.current
        ) {
          toast('新消息', { description: `${unread.senderNickname}：${unread.preview}` });
        }
        if (unread) lastChatAt.current = unread.createdAt;
      })
      .catch(() => {
        // 网络抖动时不打扰界面，下个心跳会重试
      });

    return () => {
      cancelled = true;
    };
  }, [user, tick, seenPostKey, seenStatusKey]);

  const markFeedSeen = useCallback(() => {
    if (!summary?.latestPost) return;
    writeKey(seenPostKey, summary.latestPost.createdAt);
    setHasNewPost(false);
  }, [summary, seenPostKey]);

  const markStatusSeen = useCallback(() => {
    if (!summary?.latestStatus) return;
    writeKey(seenStatusKey, summary.latestStatus.createdAt);
    setHasNewStatus(false);
  }, [summary, seenStatusKey]);

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      setSummary((current) => {
        if (!current) return current;
        const count = current.byConversation[conversationId] ?? 0;
        if (count === 0) return current;
        const byConversation = { ...current.byConversation };
        delete byConversation[conversationId];
        return {
          ...current,
          chatUnread: Math.max(0, current.chatUnread - count),
          byConversation,
        };
      });
      try {
        await api.post(`/api/conversations/${encodeURIComponent(conversationId)}/read`);
      } catch {
        // 已读写失败下次进入会补写
      }
    },
    [],
  );

  const setActiveConversation = useCallback((conversationId: string | null) => {
    activeConversation.current = conversationId;
  }, []);

  const value: INotificationValue = {
    chatUnread: summary?.chatUnread ?? 0,
    unreadByConversation: summary?.byConversation ?? {},
    hasNewPost,
    hasNewStatus,
    latestPost: summary?.latestPost ?? null,
    latestStatus: summary?.latestStatus ?? null,
    markFeedSeen,
    markStatusSeen,
    markConversationRead,
    setActiveConversation,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

