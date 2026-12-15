import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AuthContext, SESSION_STORAGE_KEY, writeSession, type AuthSubmitResult } from '@/contexts/auth-context';
import { currentUser, loginUser, logoutUser, registerUser, writeUserSnapshot, type IRegisterPayload } from '@/lib/repo/users';
import { getToken } from '@/lib/api';
import { clearLocalCache } from '@/lib/local-cache';
import { clearMediaCache } from '@/lib/media-cache';
import { bindNativePushVisibility, syncNativePush } from '@/lib/native-push';
import type { IUser } from '@/lib/types';

interface AuthProviderProps {
  children: ReactNode;
}

function readSession(): string | null {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      const hasToken = Boolean(getToken());
      const storedId = readSession();
      if (!hasToken && !storedId) {
        if (!cancelled) setLoading(false);
        return;
      }
      const restored = await currentUser();
      if (cancelled) return;
      setUser(restored);
      if (!restored) writeSession(null);
      else writeSession(restored.id);
      setLoading(false);
    };
    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<AuthSubmitResult> => {
    if (!username.trim() || !password) {
      return { ok: false, message: '请填写账户名和密码' };
    }
    const result = await loginUser(username, password);
    if (result.ok === false) {
      return { ok: false, message: result.message };
    }
    writeSession(result.user.id);
    setUser(result.user);
    return { ok: true, role: result.user.role, user: result.user };
  }, []);

  const register = useCallback(async (payload: IRegisterPayload): Promise<AuthSubmitResult> => {
    const result = await registerUser(payload);
    if (result.ok === false) {
      return { ok: false, message: result.message, fieldErrors: result.fieldErrors };
    }
    writeSession(result.user.id);
    setUser(result.user);
    return { ok: true, role: result.user.role, user: result.user };
  }, []);

  const logout = useCallback(() => {
    void logoutUser();
    void clearLocalCache();
    void clearMediaCache();
    writeSession(null);
    setUser(null);
  }, []);

  const reload = useCallback(async () => {
    const restored = await currentUser();
    setUser(restored);
    writeSession(restored?.id ?? null);
  }, []);

  const updateUser = useCallback((next: IUser) => {
    setUser(next);
    writeSession(next.id);
    writeUserSnapshot(next);
  }, []);

  useEffect(() => {
    void syncNativePush(Boolean(user?.id && !user.deletionPending));
  }, [user?.id, user?.deletionPending]);

  useEffect(() => bindNativePushVisibility(), []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, reload, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}
