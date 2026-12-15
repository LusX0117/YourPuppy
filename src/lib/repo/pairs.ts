import { api, ApiError, errorMessage } from '@/lib/api';
import { notifyDataChanged } from '@/lib/live';
import type { IPair, IPairRequest, IUser } from '@/lib/types';

// EXPORTS: PairActionResult, sendPairRequest, respondToRequest, cancelRequest,
//          listIncomingRequests, listOutgoingRequests, getPairByPuppy, listPairsByOwner,
//          listPuppiesOfOwner, getOwnerOfPuppy, isPuppyBound

export type PairActionResult =
  | { ok: true; requestId?: string }
  | {
      ok: false;
      reason:
        | 'self'
        | 'not-found'
        | 'same-role'
        | 'puppy-taken'
        | 'duplicate'
        | 'forbidden'
        | 'not-pending'
        | 'already-bound';
      message: string;
    };

export interface IRequestWithUser extends IPairRequest {
  otherUser: IUser;
}

function toActionError(error: unknown): PairActionResult {
  const message = errorMessage(error);
  if (error instanceof ApiError && error.status === 403) {
    return { ok: false, reason: 'forbidden', message };
  }
  if (message.includes('不能绑定自己')) return { ok: false, reason: 'self', message };
  if (message.includes('没有找到这个账户')) return { ok: false, reason: 'not-found', message };
  if (message.includes('只能绑定')) return { ok: false, reason: 'same-role', message };
  if (message.includes('已经有主人')) return { ok: false, reason: 'puppy-taken', message };
  if (message.includes('已经发出')) return { ok: false, reason: 'duplicate', message };
  if (message.includes('已经处理过')) return { ok: false, reason: 'not-pending', message };
  return { ok: false, reason: 'forbidden', message };
}

/** 搜索并发送绑定申请：双方都可以发起 */
export async function sendPairRequest(
  _fromUserId: string,
  username: string,
): Promise<PairActionResult> {
  try {
    const data = await api.post<{ request: IPairRequest; autoAccepted?: boolean }>(
      '/api/pair-requests',
      { username },
    );
    notifyDataChanged();
    return { ok: true, requestId: data.request.id };
  } catch (error) {
    return toActionError(error);
  }
}

export async function respondToRequest(
  requestId: string,
  _userId: string,
  accept: boolean,
): Promise<PairActionResult> {
  try {
    await api.post(`/api/pair-requests/${encodeURIComponent(requestId)}/respond`, { accept });
    notifyDataChanged();
    return { ok: true, requestId };
  } catch (error) {
    return toActionError(error);
  }
}

export async function cancelRequest(requestId: string, _actorId: string): Promise<PairActionResult> {
  try {
    await api.del(`/api/pair-requests/${encodeURIComponent(requestId)}`);
    notifyDataChanged();
    return { ok: true, requestId };
  } catch (error) {
    return toActionError(error);
  }
}

export async function listIncomingRequests(_userId: string): Promise<IRequestWithUser[]> {
  try {
    const data = await api.get<{ requests: IRequestWithUser[] }>('/api/pair-requests/incoming');
    return data.requests;
  } catch {
    return [];
  }
}

export async function listOutgoingRequests(_userId: string): Promise<IRequestWithUser[]> {
  try {
    const data = await api.get<{ requests: IRequestWithUser[] }>('/api/pair-requests/outgoing');
    return data.requests;
  } catch {
    return [];
  }
}

export async function getPairByPuppy(_puppyId: string): Promise<IPair | undefined> {
  try {
    const data = await api.get<{ pair: IPair | null }>('/api/pair');
    return data.pair ?? undefined;
  } catch {
    return undefined;
  }
}

export async function listPairsByOwner(_ownerId: string): Promise<IPair[]> {
  try {
    const data = await api.get<{ pairs: IPair[] }>('/api/pairs');
    return data.pairs;
  } catch {
    return [];
  }
}

export async function listPuppiesOfOwner(_ownerId: string): Promise<IUser[]> {
  try {
    const data = await api.get<{ puppies: Array<{ user: IUser }> }>('/api/puppies');
    return data.puppies.map((row) => row.user);
  } catch {
    return [];
  }
}

export async function getOwnerOfPuppy(_puppyId: string): Promise<IUser | undefined> {
  try {
    const data = await api.get<{ owner: IUser | null }>('/api/pair');
    return data.owner ?? undefined;
  } catch {
    return undefined;
  }
}

export async function isPuppyBound(_puppyId: string): Promise<boolean> {
  const pair = await getPairByPuppy(_puppyId);
  return Boolean(pair);
}

