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

/**
 * Cached queries whose contents depend on who is signed in. Any new per-user
 * query must be listed here, or the next person to sign in could see it.
 */
const PRIVATE_QUERIES = ['cart', 'wishlist', 'orders', 'order', 'addresses', 'reviews'];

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

  /** Change who is signed in, dropping everything cached for the previous user. */
  const switchUser = (user: AuthUser | null) => {
    for (const key of PRIVATE_QUERIES) qc.removeQueries({ queryKey: [key] });
    qc.setQueryData(['me'], user);
  };

  const login = async (email: string, password: string) => {
    const { user } = await api.login({ email, password });
    switchUser(user);
  };

  const register = async (name: string, email: string, password: string) => {
    const { user } = await api.register({ name, email, password });
    switchUser(user);
  };

  const loginWithGoogle = async (credential: string) => {
    const { user } = await api.googleLogin(credential);
    switchUser(user);
  };

  const logout = async () => {
    await api.logout();
    switchUser(null);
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
