import { AGREEMENT_VERSION, registerUser } from '@/lib/repo/users';
import { getToken, setToken } from '@/lib/api';
import { getApiBase } from '@/lib/server-config';
import { listIncomingRequests, respondToRequest, sendPairRequest } from '@/lib/repo/pairs';
import { SESSION_STORAGE_KEY } from '@/contexts/auth-context';
import type { IUser } from '@/lib/types';

// EXPORTS: seedOwner, seedPuppy, bindPuppy, setSession

/** userId -> 登录 token；服务端鉴权后，切账号只需要切 token */
const tokens = new Map<string, string>();

async function remember(user: IUser): Promise<IUser> {
  const token = getToken();
  if (token) tokens.set(user.id, token);
  return user;
}

export async function seedOwner(username = 'owner_01', nickname = '橘猫'): Promise<IUser> {
  const result = await registerUser({
    username,
    gender: 'female',
    birthDate: '2000-03-08',
    password: 'secret123',
    confirmPassword: 'secret123',
    nickname,
    role: 'owner',
    acceptedAgreements: true,
    agreementVersion: AGREEMENT_VERSION,
  });
  if (result.ok === false) throw new Error(`创建主人失败: ${result.message}`);
  return remember(result.user);
}

export async function seedPuppy(username = 'puppy_01', nickname = '小柴'): Promise<IUser> {
  const result = await registerUser({
    username,
    gender: 'male',
    birthDate: '2001-07-01',
    password: 'puppy123',
    confirmPassword: 'puppy123',
    nickname,
    role: 'puppy',
    acceptedAgreements: true,
    agreementVersion: AGREEMENT_VERSION,
  });
  if (result.ok === false) throw new Error(`创建小狗失败: ${result.message}`);
  return remember(result.user);
}

export function setSession(userId: string | null) {
  if (userId) {
    const token = tokens.get(userId) ?? null;
    setToken(token);
    localStorage.setItem(SESSION_STORAGE_KEY, userId);
  } else {
    setToken(null);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

/** 测试专用：直接读各表行数（仅测试服务开启） */
export async function testCounts(): Promise<Record<string, number>> {
  const base = getApiBase();
  const response = await fetch(`${base}/api/test/counts`);
  if (!response.ok) throw new Error('读取测试计数失败');
  const data = (await response.json()) as { counts: Record<string, number> };
  return data.counts;
}

/** 测试专用：把物品改成已过期 */
export async function expireItem(itemId: string): Promise<void> {
  const base = getApiBase();
  const response = await fetch(`${base}/api/test/expire-item`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: itemId }),
  });
  if (!response.ok) throw new Error('设置过期物品失败');
}

/** 建立绑定关系（主人发起 → 小狗同意），完成后以主人身份继续（多数用例接着操作主人数据） */
export async function bindPuppy(owner: IUser, puppy: IUser): Promise<void> {
  setSession(owner.id);
  const sent = await sendPairRequest(owner.id, puppy.username);
  if (sent.ok === false) throw new Error(`发送绑定申请失败: ${sent.message}`);

  setSession(puppy.id);
  const pending = await listIncomingRequests(puppy.id);
  if (pending.length === 0) throw new Error('小狗没有收到绑定申请');
  const accepted = await respondToRequest(pending[0].id, puppy.id, true);
  if (accepted.ok === false) throw new Error(`同意绑定失败: ${accepted.message}`);

  setSession(owner.id);
}
