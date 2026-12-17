import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { errorMessage } from '@/lib/api';
import { peekCachedResponse } from '@/lib/local-cache';
import { useLiveTick } from '@/lib/live';
import {
  listIncomingRequests,
  listOutgoingRequests,
  listPuppiesOfOwner,
  getOwnerOfPuppy,
  type IRequestWithUser,
} from '@/lib/repo/pairs';
import { getCoinAccount, listCoinTx } from '@/lib/repo/coins';
import {
  listItemsByOwner,
  listItemsForPuppy,
  listRedemptionsByOwner,
  listRedemptionsByPuppy,
} from '@/lib/repo/items';
import type { ICoinTx, IComment, IItem, IMessage, IPost, IRedemption, IUser } from '@/lib/types';
import {
  listConversationsForOwner,
  listConversationsForPuppy,
  listMessages,
  type IConversationView,
  type IMessagePage,
} from '@/lib/repo/chat';
import { getLatestStatus, listLatestStatusesForOwner } from '@/lib/repo/statuses';
import { listComments, listFeed } from '@/lib/repo/posts';

// EXPORTS: IPuppyCard, usePuppies, usePuppyCards, useIncomingRequests, useOutgoingRequests,
//          usePairOwner, useCoinBalance, useCoinTx, useOwnerItems, useOwnerRedemptions,
//          usePuppyStore, usePuppyRedemptions, useConversations, useMessages,
//          usePuppyStatus, usePuppyStatuses, useFeed, usePostComments

function mergeMessages(first: IMessage[], second: IMessage[]): IMessage[] {
  const byId = new Map<string, IMessage>();
  for (const message of first) byId.set(message.id, message);
  for (const message of second) byId.set(message.id, message);
  return [...byId.values()].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  );
}

export interface IPuppyCard {
  puppy: IUser;
  balance: number;
}

export function usePuppies(ownerId: string | undefined) {
  const seed = useMemo(
    () => peekCachedResponse<{ puppies: Array<{ user: IUser }> }>('/api/puppies'),
    [],
  );
  const [puppies, setPuppies] = useState<IUser[]>(() => seed?.puppies.map((row) => row.user) ?? []);
  const [loading, setLoading] = useState(() => seed === null);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    listPuppiesOfOwner(ownerId).then((list) => {
      if (!cancelled) {
        setPuppies(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ownerId, version, tick]);

  return { puppies, loading, reload: () => setVersion((value) => value + 1) };
}

export function usePuppyCards(ownerId: string | undefined) {
  const [cards, setCards] = useState<IPuppyCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    listPuppiesOfOwner(ownerId)
      .then(async (puppies) => {
        const rows = await Promise.all(
          puppies.map(async (puppy) => {
            const account = await getCoinAccount(puppy.id).catch(() => null);
            return { puppy, balance: account?.balance ?? 0 };
          }),
        );
        if (!cancelled) {
          setCards(rows);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCards([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ownerId, version, tick]);

  return { cards, loading, reload: () => setVersion((value) => value + 1) };
}

export function useIncomingRequests(userId: string | undefined) {
  const [requests, setRequests] = useState<IRequestWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    listIncomingRequests(userId).then((list) => {
      if (!cancelled) {
        setRequests(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userId, version, tick]);

  return { requests, loading, reload: () => setVersion((value) => value + 1) };
}

export function useOutgoingRequests(userId: string | undefined) {
  const [requests, setRequests] = useState<IRequestWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    listOutgoingRequests(userId).then((list) => {
      if (!cancelled) {
        setRequests(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userId, version, tick]);

  return { requests, loading, reload: () => setVersion((value) => value + 1) };
}

export function usePairOwner(puppyId: string | undefined) {
  const [owner, setOwner] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!puppyId) return;
    let cancelled = false;
    getOwnerOfPuppy(puppyId).then((result) => {
      if (!cancelled) {
        setOwner(result ?? null);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [puppyId, version, tick]);

  return { owner, loading, reload: () => setVersion((value) => value + 1) };
}

export function useCoinBalance(puppyId: string | undefined) {
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!puppyId) return;
    let cancelled = false;
    getCoinAccount(puppyId)
      .then((account) => {
        if (!cancelled) {
          setBalance(account?.balance ?? 0);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [puppyId, version, tick]);

  return { balance, loading, reload: () => setVersion((value) => value + 1) };
}

export function useCoinTx(puppyId: string | undefined, open = true) {
  const [records, setRecords] = useState<ICoinTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!puppyId || !open) return;
    let cancelled = false;
    listCoinTx(puppyId).then((list) => {
      if (!cancelled) {
        setRecords(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [puppyId, open, version, tick]);

  return { records, loading, reload: () => setVersion((value) => value + 1) };
}

/* ---------------- 商店 ---------------- */

export function useOwnerItems(ownerId: string | undefined) {
  const seed = useMemo(() => peekCachedResponse<{ items: IItem[] }>('/api/items'), []);
  const [items, setItems] = useState<IItem[]>(() => seed?.items ?? []);
  const [loading, setLoading] = useState(() => seed === null);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    listItemsByOwner(ownerId).then((list) => {
      if (!cancelled) {
        setItems(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ownerId, version, tick]);

  return { items, loading, reload: () => setVersion((value) => value + 1) };
}

export function useOwnerRedemptions(ownerId: string | undefined) {
  const seed = useMemo(
    () => peekCachedResponse<{ redemptions: IRedemption[] }>('/api/redemptions'),
    [],
  );
  const [redemptions, setRedemptions] = useState<IRedemption[]>(() => seed?.redemptions ?? []);
  const [loading, setLoading] = useState(() => seed === null);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    listRedemptionsByOwner(ownerId).then((list) => {
      if (!cancelled) {
        setRedemptions(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ownerId, version, tick]);

  return { redemptions, loading, reload: () => setVersion((value) => value + 1) };
}

export function usePuppyStore(puppyId: string | undefined) {
  const seed = useMemo(
    () => peekCachedResponse<{ items: IItem[]; balance: number }>('/api/store'),
    [],
  );
  const pairSeed = useMemo(() => peekCachedResponse<{ owner: IUser | null }>('/api/pair'), []);
  const [items, setItems] = useState<IItem[]>(() => seed?.items ?? []);
  const [balance, setBalance] = useState(() => seed?.balance ?? 0);
  const [hasOwner, setHasOwner] = useState(() => (pairSeed ? Boolean(pairSeed.owner) : true));
  const [loading, setLoading] = useState(() => seed === null);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!puppyId) return;
    let cancelled = false;
    Promise.all([listItemsForPuppy(puppyId), getCoinAccount(puppyId), getOwnerOfPuppy(puppyId)])
      .then(([list, account, owner]) => {
        if (!cancelled) {
          setItems(list);
          setBalance(account?.balance ?? 0);
          setHasOwner(Boolean(owner));
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [puppyId, version, tick]);

  return { items, balance, hasOwner, loading, reload: () => setVersion((value) => value + 1) };
}

export function usePuppyRedemptions(puppyId: string | undefined) {
  const [redemptions, setRedemptions] = useState<IRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!puppyId) return;
    let cancelled = false;
    listRedemptionsByPuppy(puppyId).then((list) => {
      if (!cancelled) {
        setRedemptions(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [puppyId, version, tick]);

  return { redemptions, loading, reload: () => setVersion((value) => value + 1) };
}

/* ---------------- 聊天 ---------------- */

export function useConversations(role: 'owner' | 'puppy', userId: string | undefined) {
  const seed = useMemo(
    () => peekCachedResponse<{ views: IConversationView[] }>('/api/conversations'),
    [],
  );
  const [views, setViews] = useState<IConversationView[]>(() => seed?.views ?? []);
  const [loading, setLoading] = useState(() => seed === null);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const load = role === 'owner' ? listConversationsForOwner : listConversationsForPuppy;
    load(userId).then((list) => {
      if (!cancelled) {
        setViews(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [role, userId, version, tick]);

  return { views, loading, reload: () => setVersion((value) => value + 1) };
}

export function useMessages(conversationId: string | null) {
  const seed = useMemo(
    () =>
      conversationId
        ? peekCachedResponse<IMessagePage>(
            `/api/conversations/${encodeURIComponent(conversationId)}/messages?limit=50`,
          )
        : null,
    [conversationId],
  );
  const [messages, setMessages] = useState<IMessage[]>(() => seed?.messages ?? []);
  const [loading, setLoading] = useState(() => seed === null);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(() => seed?.hasMore ?? false);
  const [olderCursor, setOlderCursor] = useState(() => seed?.nextBefore ?? '');
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();
  const messagesRef = useRef<IMessage[]>([]);
  const loadedConversation = useRef<string | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (!conversationId) return;
    loadedConversation.current = null;
    /* eslint-disable react-hooks/set-state-in-effect -- 切换会话必须先清空上一段聊天，避免旧消息闪现在新会话里 */
    setMessages(seed?.messages ?? []);
    messagesRef.current = seed?.messages ?? [];
    setLoading(seed === null);
    setError('');
    setHasMore(seed?.hasMore ?? false);
    setOlderCursor(seed?.nextBefore ?? '');
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [conversationId, seed]);

  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 缓存为空时首屏请求开始前显示加载态
    setLoading(seed === null);
    setError('');
    listMessages(conversationId, { limit: 50 })
      .then((page) => {
        if (cancelled) return;
        const firstLoad = loadedConversation.current !== conversationId;
        loadedConversation.current = conversationId;
        setMessages((current) => mergeMessages(current, page.messages));
        if (firstLoad) {
          setHasMore(page.hasMore);
          setOlderCursor(page.nextBefore);
        }
        setLoading(false);
      })
      .catch((caught) => {
        if (cancelled) return;
        setError(errorMessage(caught));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId, version, seed]);

  // 每 6 秒只拉“最后一条之后”的新消息，不再重复取整段历史。
  useEffect(() => {
    if (!conversationId || loading) return;
    let cancelled = false;
    const run = async () => {
      let cursor = messagesRef.current[messagesRef.current.length - 1]?.id ?? '';
      if (!cursor) return;
      for (let pageIndex = 0; pageIndex < 5; pageIndex += 1) {
        const page = await listMessages(conversationId, { limit: 100, after: cursor });
        if (cancelled || page.messages.length === 0) return;
        setMessages((current) => mergeMessages(current, page.messages));
        cursor = page.nextAfter || page.messages[page.messages.length - 1]?.id || cursor;
        if (!page.hasMore) return;
      }
    };
    void run().catch(() => {
      // 轮询失败不覆盖已有聊天记录，下个心跳再试
    });
    return () => {
      cancelled = true;
    };
  }, [conversationId, loading, tick]);

  const loadOlder = useCallback(async () => {
    if (!conversationId || loadingOlder || !hasMore || !olderCursor) return;
    setLoadingOlder(true);
    try {
      const page = await listMessages(conversationId, { limit: 50, before: olderCursor });
      setMessages((current) => mergeMessages(page.messages, current));
      setHasMore(page.hasMore);
      setOlderCursor(page.nextBefore || olderCursor);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, hasMore, loadingOlder, olderCursor]);

  const appendMessage = useCallback((message: IMessage) => {
    setMessages((current) => mergeMessages(current, [message]));
  }, []);

  const markDeleted = useCallback((messageId: string) => {
    setMessages((current) =>
      current.map((message) => (message.id === messageId ? { ...message, deleted: true } : message)),
    );
  }, []);

  return {
    messages,
    loading,
    error,
    hasMore,
    loadingOlder,
    loadOlder,
    appendMessage,
    markDeleted,
    reload: () => setVersion((value) => value + 1),
  };
}

/* ---------------- 状态 ---------------- */

export function usePuppyStatus(puppyId: string | undefined) {
  const [status, setStatus] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!puppyId) return;
    let cancelled = false;
    getLatestStatus(puppyId).then((latest) => {
      if (!cancelled) {
        setStatus(latest?.text ?? null);
        setUpdatedAt(latest?.createdAt ?? null);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [puppyId, version, tick]);

  return {
    status,
    updatedAt,
    loading,
    reload: () => setVersion((value) => value + 1),
  };
}

export function usePuppyStatuses(ownerId: string | undefined) {
  const seed = useMemo(() => peekCachedResponse<{ statuses: Array<{ puppyId: string; text: string; createdAt: string }> }>('/api/statuses'), []);
  const [statuses, setStatuses] = useState<Record<string, { text: string; createdAt: string }>>(
    () => {
      const result: Record<string, { text: string; createdAt: string }> = {};
      for (const status of seed?.statuses ?? []) result[status.puppyId] = status;
      return result;
    },
  );
  const [loading, setLoading] = useState(() => seed === null);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    listLatestStatusesForOwner(ownerId).then((map) => {
      if (!cancelled) {
        setStatuses(map);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [ownerId, version, tick]);

  return { statuses, loading, reload: () => setVersion((value) => value + 1) };
}

/* ---------------- 动态 ---------------- */

export function useFeed(userId: string | undefined) {
  const seed = useMemo(() => peekCachedResponse<{ posts: IPost[] }>('/api/posts'), []);
  const [posts, setPosts] = useState<IPost[]>(() => seed?.posts ?? []);
  const [loading, setLoading] = useState(() => seed === null);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const list = await listFeed(userId);
        if (!cancelled) {
          setPosts(list);
          setLoading(false);
        }
      } catch {
        // 请求失败时保留上一次成功结果；api 层已优先回退到本地缓存
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, version, tick]);

  return { posts, loading, reload: () => setVersion((value) => value + 1) };
}

export function usePostComments(postId: string) {
  const [comments, setComments] = useState<IComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    let cancelled = false;
    listComments(postId).then((list) => {
      if (!cancelled) {
        setComments(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [postId, version, tick]);

  return { comments, loading, reload: () => setVersion((value) => value + 1) };
}

