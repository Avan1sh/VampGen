import type { Product } from '@/types/product';

/**
 * API origin resolution.
 * `VITE_API_URL` wins when provided, but an unset *or empty* value must not fall
 * through to a relative `/api` path: the SPA rewrite would answer with index.html
 * and the store would silently render as empty. So we pick an explicit default —
 * the deployed API off localhost, the local server during development.
 */
const CONFIGURED = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
const IS_LOCAL =
  typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
const API_ORIGIN = CONFIGURED || (IS_LOCAL ? 'http://localhost:4000' : 'https://vampgen-api.onrender.com');
const BASE = `${API_ORIGIN}/api`;

/** Parse a JSON response, failing loudly if the server returned HTML instead. */
async function parseJSON<T>(res: Response): Promise<T> {
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) {
    throw new Error(
      `Expected JSON from ${res.url} but received "${type || 'unknown'}" — check VITE_API_URL.`
    );
  }
  return (await res.json()) as T;
}

export interface World {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
}

export interface RatingSummary {
  average: number;
  count: number;
}

export interface ProductDetail extends Product {
  worldName: string;
  related: Product[];
  rating?: RatingSummary;
}

export interface Review {
  id: string;
  rating: number;
  body: string;
  verified: boolean;
  createdAt: string;
  /** True when the signed-in viewer wrote this review, so it can be edited. */
  isMine: boolean;
  author: { name: string; avatarUrl: string | null };
}

export interface ReviewsResponse {
  summary: RatingSummary & { breakdown: Record<string, number> };
  reviews: Review[];
}

export interface ReviewInput {
  rating: number;
  body: string;
}

/** A cart line as stored on the server; mirrors the local CartItem shape. */
export interface ServerCartItem {
  key: string;
  productId: string;
  name: string;
  price: number;
  image: string;
  size: string;
  color: string;
  quantity: number;
  stock: number;
}

export interface CartResponse {
  items: ServerCartItem[];
}

export interface VariantRef {
  productId: string;
  size: string;
  color: string;
}

export interface WishlistResponse {
  items: Product[];
}

export interface SavedAddress extends OrderAddress {
  id: string;
  isDefault: boolean;
}

export interface AddressBook {
  items: SavedAddress[];
}

export type AddressInput = OrderAddress & { isDefault?: boolean };

export interface WorldWithProducts extends World {
  products: Product[];
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  avatarUrl?: string | null;
}

export interface OrderAddress {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

export interface OrderItem {
  id: string;
  productName: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  email: string;
  status: string;
  subtotal: number;
  shipping: number;
  total: number;
  shippingAddress: OrderAddress | null;
  items: OrderItem[];
  createdAt: string;
}

export interface CheckoutPayload {
  email: string;
  shippingAddress: OrderAddress;
  items: { productId: string; size: string; color: string; quantity: number }[];
}

export interface ProductQuery {
  category?: string;
  world?: string;
  search?: string;
  sort?: string;
  featured?: boolean;
}

async function getJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { credentials: 'include' });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${res.status})`);
  }
  return parseJSON<T>(res);
}

async function sendJSON<T>(method: string, path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errBody?.error ?? `Request failed (${res.status})`);
  }
  return parseJSON<T>(res);
}

const postJSON = <T,>(path: string, body: unknown) => sendJSON<T>('POST', path, body);

export const api = {
  products(query: ProductQuery = {}) {
    const p = new URLSearchParams();
    if (query.category && query.category !== 'All') p.set('category', query.category);
    if (query.world) p.set('world', query.world);
    if (query.search) p.set('search', query.search);
    if (query.sort) p.set('sort', query.sort);
    if (query.featured) p.set('featured', 'true');
    const qs = p.toString();
    return getJSON<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  },
  product(slug: string) {
    return getJSON<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
  },
  collections() {
    return getJSON<World[]>('/collections');
  },
  collection(slug: string) {
    return getJSON<WorldWithProducts>(`/collections/${encodeURIComponent(slug)}`);
  },

  // --- reviews ---
  reviews(slug: string) {
    return getJSON<ReviewsResponse>(`/products/${encodeURIComponent(slug)}/reviews`);
  },
  submitReview(slug: string, body: ReviewInput) {
    return postJSON<Review>(`/products/${encodeURIComponent(slug)}/reviews`, body);
  },
  updateReview(slug: string, reviewId: string, body: ReviewInput) {
    return sendJSON<Review>(
      'PATCH',
      `/products/${encodeURIComponent(slug)}/reviews/${encodeURIComponent(reviewId)}`,
      body
    );
  },
  async deleteReview(slug: string, reviewId: string) {
    const res = await fetch(
      `${BASE}/products/${encodeURIComponent(slug)}/reviews/${encodeURIComponent(reviewId)}`,
      { method: 'DELETE', credentials: 'include' }
    );
    if (!res.ok) {
      const b = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(b?.error ?? `Request failed (${res.status})`);
    }
  },

  // --- auth ---
  register(body: { name: string; email: string; password: string }) {
    return postJSON<{ user: AuthUser }>('/auth/register', body);
  },
  login(body: { email: string; password: string }) {
    return postJSON<{ user: AuthUser }>('/auth/login', body);
  },
  googleLogin(credential: string) {
    return postJSON<{ user: AuthUser }>('/auth/google', { credential });
  },
  logout() {
    return postJSON<{ ok: boolean }>('/auth/logout', {});
  },
  me() {
    return getJSON<{ user: AuthUser }>('/auth/me');
  },

  // --- cart (signed-in shoppers; guests use localStorage) ---
  cart() {
    return getJSON<CartResponse>('/cart');
  },
  addCartItem(body: VariantRef & { quantity?: number }) {
    return postJSON<CartResponse>('/cart/items', body);
  },
  setCartItemQuantity(body: VariantRef & { quantity: number }) {
    return sendJSON<CartResponse>('PATCH', '/cart/items', body);
  },
  clearServerCart() {
    return sendJSON<CartResponse>('DELETE', '/cart', undefined);
  },
  mergeCart(items: (VariantRef & { quantity: number })[]) {
    return postJSON<CartResponse & { merged: number; skipped: string[] }>('/cart/merge', { items });
  },

  // --- wishlist ---
  wishlist() {
    return getJSON<WishlistResponse>('/wishlist');
  },
  addWishlistItem(productId: string) {
    return postJSON<WishlistResponse>('/wishlist', { productId });
  },
  removeWishlistItem(productId: string) {
    return sendJSON<WishlistResponse>(
      'DELETE',
      `/wishlist/${encodeURIComponent(productId)}`,
      undefined
    );
  },
  mergeWishlist(productIds: string[]) {
    return postJSON<WishlistResponse & { merged: number }>('/wishlist/merge', { productIds });
  },

  // --- address book ---
  addresses() {
    return getJSON<AddressBook>('/addresses');
  },
  createAddress(body: AddressInput) {
    return postJSON<AddressBook>('/addresses', body);
  },
  updateAddress(id: string, body: Partial<AddressInput>) {
    return sendJSON<AddressBook>('PATCH', `/addresses/${encodeURIComponent(id)}`, body);
  },
  setDefaultAddress(id: string) {
    return sendJSON<AddressBook>('PUT', `/addresses/${encodeURIComponent(id)}/default`, {});
  },
  deleteAddress(id: string) {
    return sendJSON<AddressBook>('DELETE', `/addresses/${encodeURIComponent(id)}`, undefined);
  },

  // --- orders ---
  createOrder(payload: CheckoutPayload) {
    return postJSON<Order>('/orders', payload);
  },
  orders() {
    return getJSON<Order[]>('/orders');
  },
  order(id: string) {
    return getJSON<Order>(`/orders/${encodeURIComponent(id)}`);
  },
};
