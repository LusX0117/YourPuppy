import { api, ApiError, errorMessage, getToken, setToken } from '@/lib/api';
import { clearLocalCache } from '@/lib/local-cache';
import { clearMediaCache } from '@/lib/media-cache';
import { notifyDataChanged } from '@/lib/live';
import { validateRegister, type IRegisterInput, type RegisterErrors } from '@/lib/rules';
import type { IUser } from '@/lib/types';

// EXPORTS: IRegisterPayload, AuthResult, LoginResult, registerUser, loginUser, getUserById,
//          updateNickname, updateProfile, requestAccountDeletion, cancelAccountDeletion

export const AGREEMENT_VERSION = '2026-12-14';
const USER_SNAPSHOT_KEY = 'puppy-app:currentUser';

/** 本地用户快照：只用于断网冷启动时恢复界面，鉴权仍然靠 token。 */
export function writeUserSnapshot(user: IUser | null) {
  try {
    if (user) localStorage.setItem(USER_SNAPSHOT_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_SNAPSHOT_KEY);
  } catch {
    // 隐私模式忽略
  }
}

export function readUserSnapshot(): IUser | null {
  try {
    const raw = localStorage.getItem(USER_SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as IUser) : null;
  } catch {
    return null;
  }
}

export type IRegisterPayload = IRegisterInput & {
  acceptedAgreements: boolean;
  agreementVersion: string;
};

export type AuthResult =
  | { ok: true; user: IUser }
  | { ok: false; reason: 'invalid' | 'username-taken'; message: string; fieldErrors?: RegisterErrors };

export type LoginResult =
  | { ok: true; user: IUser }
  | { ok: false; reason: 'not-found' | 'wrong-password'; message: string };

interface AuthResponse {
  token: string;
  user: IUser;
}

export async function registerUser(payload: IRegisterPayload): Promise<AuthResult> {
  const fieldErrors = validateRegister(payload);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, reason: 'invalid', message: '请检查填写内容', fieldErrors };
  }

  try {
    const data = await api.post<AuthResponse>('/api/auth/register', {
      username: payload.username.trim(),
      password: payload.password,
      nickname: payload.nickname.trim(),
      gender: payload.gender,
      birthDate: payload.birthDate,
      role: payload.role,
      acceptedAgreements: payload.acceptedAgreements,
      agreementVersion: payload.agreementVersion,
    });
    setToken(data.token);
    writeUserSnapshot(data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    const message = errorMessage(error);
    const taken = message.includes('已经被使用');
    return { ok: false, reason: taken ? 'username-taken' : 'invalid', message };
  }
}

export async function loginUser(username: string, password: string): Promise<LoginResult> {
  try {
    const data = await api.post<AuthResponse>('/api/auth/login', {
      username: username.trim(),
      password,
    });
    setToken(data.token);
    writeUserSnapshot(data.user);
    return { ok: true, user: data.user };
  } catch (error) {
    const message = errorMessage(error);
    return { ok: false, reason: 'wrong-password', message };
  }
}

export async function getUserById(id: string): Promise<IUser | undefined> {
  try {
    const data = await api.get<{ user: IUser }>(`/api/users/${encodeURIComponent(id)}`);
    return data.user;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 401)) return undefined;
    throw error;
  }
}

export async function currentUser(): Promise<IUser | null> {
  if (!getToken()) return null;
  try {
    const data = await api.get<{ user: IUser }>('/api/auth/me');
    writeUserSnapshot(data.user);
    return data.user;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    // 网络失败时用上次登录快照恢复界面；没有快照才退出。
    return readUserSnapshot();
  }
}

export async function logoutUser(): Promise<void> {
  try {
    if (getToken()) await api.post('/api/auth/logout');
  } catch {
    // 网络失败也要让本地退出
  } finally {
    setToken(null);
    writeUserSnapshot(null);
  }
}

export async function updateNickname(userId: string, nickname: string): Promise<void> {
  await api.patch(`/api/users/${encodeURIComponent(userId)}`, { nickname });
  notifyDataChanged();
}

/** 改昵称或头像，返回服务器上的最新资料 */
export async function updateProfile(
  userId: string,
  input: { nickname?: string; avatar?: string },
): Promise<IUser> {
  const data = await api.patch<{ user: IUser }>(`/api/users/${encodeURIComponent(userId)}`, input);
  writeUserSnapshot(data.user);
  notifyDataChanged();
  return data.user;
}

export async function requestAccountDeletion(password: string): Promise<{ dueAt: string }> {
  const data = await api.post<{ ok: boolean; dueAt: string }>('/api/auth/delete-request', { password });
  setToken(null);
  writeUserSnapshot(null);
  void clearLocalCache();
  void clearMediaCache();
  return { dueAt: data.dueAt };
}

export async function cancelAccountDeletion(): Promise<IUser> {
  const data = await api.post<{ user: IUser }>('/api/auth/cancel-deletion');
  notifyDataChanged();
  return data.user;
}
