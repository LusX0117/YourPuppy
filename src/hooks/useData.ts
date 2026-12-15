import { useEffect, useState } from 'react';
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
} from '@/lib/repo/chat';
import { getLatestStatus, listLatestStatusesForOwner } from '@/lib/repo/statuses';
import { listComments, listFeed } from '@/lib/repo/posts';

// EXPORTS: IPuppyCard, usePuppies, usePuppyCards, useIncomingRequests, useOutgoingRequests,
//          usePairOwner, useCoinBalance, useCoinTx, useOwnerItems, useOwnerRedemptions,
//          usePuppyStore, usePuppyRedemptions, useConversations, useMessages,
//          usePuppyStatus, usePuppyStatuses, useFeed, usePostComments

export interface IPuppyCard {
  puppy: IUser;
  balance: number;
}

export function usePuppies(ownerId: string | undefined) {
  const [puppies, setPuppies] = useState<IUser[]>([]);
  const [loading, setLoading] = useState(true);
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
    listPuppiesOfOwner(ownerId).then(async (puppies) => {
      const rows = await Promise.all(
        puppies.map(async (puppy) => {
          const account = await getCoinAccount(puppy.id);
          return { puppy, balance: account?.balance ?? 0 };
        }),
      );
      if (!cancelled) {
        setCards(rows);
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
    getCoinAccount(puppyId).then((account) => {
      if (!cancelled) {
        setBalance(account?.balance ?? 0);
        setLoading(false);
      }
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
  const [items, setItems] = useState<IItem[]>([]);
  const [loading, setLoading] = useState(true);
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
  const [redemptions, setRedemptions] = useState<IRedemption[]>([]);
  const [loading, setLoading] = useState(true);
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
  const [items, setItems] = useState<IItem[]>([]);
  const [balance, setBalance] = useState(0);
  const [hasOwner, setHasOwner] = useState(true);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!puppyId) return;
    let cancelled = false;
    Promise.all([listItemsForPuppy(puppyId), getCoinAccount(puppyId), getOwnerOfPuppy(puppyId)]).then(
      ([list, account, owner]) => {
        if (!cancelled) {
          setItems(list);
          setBalance(account?.balance ?? 0);
          setHasOwner(Boolean(owner));
          setLoading(false);
        }
      },
    );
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
  const [views, setViews] = useState<IConversationView[]>([]);
  const [loading, setLoading] = useState(true);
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
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const tick = useLiveTick();

  useEffect(() => {
    if (!conversationId) return;
    let cancelled = false;
    listMessages(conversationId).then((list) => {
      if (!cancelled) {
        setMessages(list);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [conversationId, version, tick]);

  return { messages, loading, reload: () => setVersion((value) => value + 1) };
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
  const [statuses, setStatuses] = useState<Record<string, { text: string; createdAt: string }>>({});
  const [loading, setLoading] = useState(true);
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
  const [posts, setPosts] = useState<IPost[]>([]);
  const [loading, setLoading] = useState(true);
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

