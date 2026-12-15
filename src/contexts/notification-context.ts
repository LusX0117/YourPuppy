import { createContext, useContext } from 'react';

// EXPORTS: ILatestUnread, ILatestPost, ILatestStatus, INotificationValue, NotificationContext, useNotifications

export interface ILatestUnread {
  conversationId: string;
  title: string;
  senderNickname: string;
  preview: string;
  createdAt: string;
}

export interface ILatestPost {
  id: string;
  authorId: string;
  authorNickname: string;
  preview: string;
  createdAt: string;
}

export interface ILatestStatus {
  puppyId: string;
  puppyNickname: string;
  text: string;
  createdAt: string;
}

export interface INotificationValue {
  chatUnread: number;
  unreadByConversation: Record<string, number>;
  hasNewPost: boolean;
  hasNewStatus: boolean;
  latestPost: ILatestPost | null;
  latestStatus: ILatestStatus | null;
  markFeedSeen: () => void;
  markStatusSeen: () => void;
  markConversationRead: (conversationId: string) => Promise<void>;
  setActiveConversation: (conversationId: string | null) => void;
}

export const NotificationContext = createContext<INotificationValue | null>(null);

/** 在通知 Provider 之外调用时返回空实现，方便单页测试与局部渲染 */
export function useNotifications(): INotificationValue {
  return (
    useContext(NotificationContext) ?? {
      chatUnread: 0,
      unreadByConversation: {},
      hasNewPost: false,
      hasNewStatus: false,
      latestPost: null,
      latestStatus: null,
      markFeedSeen: () => {},
      markStatusSeen: () => {},
      markConversationRead: async () => {},
      setActiveConversation: () => {},
    }
  );
}
