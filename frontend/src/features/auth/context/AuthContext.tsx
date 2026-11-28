import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type { AuthUser, SportProfile } from '@/lib/types';

const USER_CACHE_KEY = 'multideporte-user-cache';

function readCachedUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.id === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthUser | null): void {
  try {
    if (user) {
      window.localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  exchangeOAuthToken: (accessToken: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateLocalProfile: (profile: SportProfile) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Hidratación instantánea en PWA con caché local no-sensible mientras se valida/renueva la cookie HttpOnly
  const [user, setUserState] = useState<AuthUser | null>(() => readCachedUser());
  const [isLoading, setIsLoading] = useState<boolean>(() => readCachedUser() === null);

  const setUser = useCallback((next: AuthUser | null) => {
    setUserState(next);
    writeCachedUser(next);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const response = await apiRequest<{ data: { user: AuthUser } }>('/auth/me');
      setUser(response.data.user);
    } catch (err) {
      // Solo cerrar sesión si el servidor rechaza explícitamente (401/403 tras intentar refresh).
      // Si es un corte breve de red al despertar la PWA, conservamos la sesión cacheada.
      if (err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // Al volver a abrir la PWA desde segundo plano, validar y renovar sesión silenciosamente
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshUser();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await apiRequest<{ data: { user: AuthUser } }>(
        '/auth/login',
        {
          method: 'POST',
          body: { email, password },
          skipRefresh: true,
        },
      );
      setUser(response.data.user);
    },
    [setUser],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const response = await apiRequest<{ data: { user: AuthUser } }>(
        '/auth/register',
        {
          method: 'POST',
          body: { name, email, password },
          skipRefresh: true,
        },
      );
      setUser(response.data.user);
    },
    [setUser],
  );

  const exchangeOAuthToken = useCallback(
    async (accessToken: string): Promise<AuthUser> => {
      const response = await apiRequest<{ data: { user: AuthUser } }>(
        '/auth/oauth/exchange',
        {
          method: 'POST',
          body: { accessToken },
          skipRefresh: true,
        },
      );
      setUser(response.data.user);
      return response.data.user;
    },
    [setUser],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', skipRefresh: true });
    } finally {
      setUser(null);
    }
  }, [setUser]);

  const updateLocalProfile = useCallback((profile: SportProfile) => {
    setUserState((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, profile };
      writeCachedUser(updated);
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        exchangeOAuthToken,
        logout,
        updateLocalProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
