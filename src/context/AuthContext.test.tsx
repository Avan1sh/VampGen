import { describe, it, expect, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './AuthContext';
import { api } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  api: { me: vi.fn(), login: vi.fn(), register: vi.fn(), googleLogin: vi.fn(), logout: vi.fn() },
}));

const ada = { id: 'u1', email: 'ada@b.co', name: 'Ada', role: 'CUSTOMER' };
const bram = { id: 'u2', email: 'bram@b.co', name: 'Bram', role: 'CUSTOMER' };

const PRIVATE_KEYS = [
  ['cart'],
  ['wishlist'],
  ['orders'],
  ['order', 'o1'],
  ['addresses'],
  ['reviews', 'midnight-velvet-coat'],
];

/** Sign Ada in with every private query, plus one public one, already cached. */
async function setupAsAda() {
  vi.mocked(api.me).mockResolvedValue({ user: ada });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(() => useAuth(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    ),
  });
  await waitFor(() => expect(result.current.user).toEqual(ada));
  for (const key of PRIVATE_KEYS) client.setQueryData(key, "Ada's data");
  client.setQueryData(['products', {}], 'catalogue');
  return { result, client };
}

const cachedPrivately = (client: QueryClient) =>
  PRIVATE_KEYS.filter((key) => client.getQueryData(key) !== undefined);

describe('AuthContext — private data', () => {
  it('is cleared on sign-out, while the public catalogue stays cached', async () => {
    const { result, client } = await setupAsAda();
    vi.mocked(api.logout).mockResolvedValue({ ok: true });

    await act(() => result.current.logout());

    await waitFor(() => expect(result.current.user).toBeNull());
    expect(cachedPrivately(client)).toEqual([]);
    expect(client.getQueryData(['products', {}])).toBe('catalogue');
  });

  it('is cleared when someone else signs in after a session expired', async () => {
    const { result, client } = await setupAsAda();
    vi.mocked(api.login).mockResolvedValue({ user: bram });

    await act(() => result.current.login('bram@b.co', 'password'));

    await waitFor(() => expect(result.current.user).toEqual(bram));
    expect(cachedPrivately(client)).toEqual([]);
  });
});
