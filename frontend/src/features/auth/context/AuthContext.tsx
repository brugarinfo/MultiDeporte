import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '@/lib/api-client';
import type { AuthUser, SportProfile } from '@/lib/types';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateLocalProfile: (profile: SportProfile) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const response = await apiRequest<{ data: { user: AuthUser } }>('/auth/me');
      setUser(response.data.user);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await apiRequest<{ data: { user: AuthUser } }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      skipRefresh: true,
    });
    setUser(response.data.user);
  }, []);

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
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', skipRefresh: true });
    } finally {
      setUser(null);
    }
  }, []);

  const updateLocalProfile = useCallback((profile: SportProfile) => {
    setUser((prev) => (prev ? { ...prev, profile } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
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
