import { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type AuthUser } from '@/lib/api';

interface AuthValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return (await api.me()).user;
      } catch {
        return null; // not signed in
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const login = async (email: string, password: string) => {
    const { user } = await api.login({ email, password });
    qc.setQueryData(['me'], user);
  };

  const register = async (name: string, email: string, password: string) => {
    const { user } = await api.register({ name, email, password });
    qc.setQueryData(['me'], user);
  };

  const loginWithGoogle = async (credential: string) => {
    const { user } = await api.googleLogin(credential);
    qc.setQueryData(['me'], user);
  };

  const logout = async () => {
    await api.logout();
    qc.setQueryData(['me'], null);
  };

  return (
    <AuthContext.Provider value={{ user: data ?? null, isLoading, login, register, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
