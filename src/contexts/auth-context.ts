import { createContext, useContext } from 'react';
import type { IUser } from '@/lib/types';
import type { IRegisterPayload } from '@/lib/repo/users';
import type { RegisterErrors } from '@/lib/rules';

// EXPORTS: IAuthContextValue, AuthContext, useAuth, SESSION_STORAGE_KEY

export const SESSION_STORAGE_KEY = 'puppy-app:currentUserId';

/** 记录当前登录的账户 id（仅用于刷新后恢复；真正的鉴权靠 token） */
export function writeSession(userId: string | null) {
  try {
    if (userId) {
      localStorage.setItem(SESSION_STORAGE_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // 隐私模式静默降级：本次会话内仍可正常使用
  }
}

export interface AuthSubmitResult {
  ok: boolean;
  message?: string;
  fieldErrors?: RegisterErrors;
  role?: IUser['role'];
  user?: IUser;
}

export interface IAuthContextValue {
  user: IUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<AuthSubmitResult>;
  register: (payload: IRegisterPayload) => Promise<AuthSubmitResult>;
  logout: () => void;
  reload: () => Promise<void>;
  /** 本地更新当前用户资料（头像、昵称） */
  updateUser: (user: IUser) => void;
}

export const AuthContext = createContext<IAuthContextValue | null>(null);

export function useAuth(): IAuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内使用');
  }
  return context;
}
