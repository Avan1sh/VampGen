import { useQuery } from '@tanstack/react-query';
import { api, type ProductQuery } from '@/lib/api';

export function useProducts(query: ProductQuery = {}) {
  return useQuery({ queryKey: ['products', query], queryFn: () => api.products(query) });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => api.product(slug as string),
    enabled: Boolean(slug),
  });
}

export function useCollections() {
  return useQuery({ queryKey: ['collections'], queryFn: () => api.collections() });
}

export function useCollection(slug: string | undefined) {
  return useQuery({
    queryKey: ['collection', slug],
    queryFn: () => api.collection(slug as string),
    enabled: Boolean(slug),
  });
}
