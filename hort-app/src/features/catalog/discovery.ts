import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import type { components } from '@/shared/api/generated/schema';
import type { RequestOptions } from '@/shared/api/http';

export type Producer = components['schemas']['ProdutorPublico'];
export type DiscoveryPage =
  components['schemas']['PaginatedProdutorPublicoList'];
export type PublicProduct = components['schemas']['ProdutoPublico'];
export type PublicProductPage =
  components['schemas']['PaginatedProdutoPublicoList'];
export type DiscoveryFilters = {
  tipo: Producer['tipo_estabelecimento'];
  organico?: boolean;
  cidade?: string;
  estado?: string;
};
type Transport = <T>(
  path: string,
  options?: Omit<RequestOptions, 'accessToken'>,
) => Promise<T>;

export function createDiscoveryApi(request: Transport) {
  return {
    detail(id: number, signal?: AbortSignal) {
      return request<Producer>(`produtores/${id}/`, { signal });
    },
    products(id: number, page = 1, signal?: AbortSignal) {
      return request<PublicProductPage>(
        `produtores/${id}/produtos/?page=${page}&page_size=20`,
        { signal },
      );
    },
    product(producer: number, product: number, signal?: AbortSignal) {
      return request<PublicProduct>(
        `produtores/${producer}/produtos/${product}/`,
        { signal },
      );
    },
    list(filters: DiscoveryFilters, page = 1, signal?: AbortSignal) {
      const query = new URLSearchParams({
        tipo: filters.tipo,
        page: String(page),
        page_size: '20',
      });
      if (filters.organico) query.set('organico', 'true');
      if (filters.cidade) query.set('cidade', filters.cidade);
      if (filters.estado) query.set('estado', filters.estado);
      return request<DiscoveryPage>(`produtores/?${query}`, { signal });
    },
    favorite(id: number, selected: boolean) {
      return request<components['schemas']['Favorito']>(
        `produtores/${id}/favorito/`,
        {
          method: selected ? 'POST' : 'DELETE',
        },
      );
    },
  };
}

export const discoveryKey = (scope: string) =>
  ['private', scope, 'discovery'] as const;

export function producerDetailOptions(
  api: ReturnType<typeof createDiscoveryApi>,
  scope: string,
  id: number,
) {
  return queryOptions({
    queryKey: [...discoveryKey(scope), 'detail', id],
    queryFn: ({ signal }) => api.detail(id, signal),
    retry: false,
  });
}

export function publicProductsOptions(
  api: ReturnType<typeof createDiscoveryApi>,
  scope: string,
  id: number,
) {
  return infiniteQueryOptions({
    queryKey: ['private', scope, 'public-products', id],
    queryFn: ({ pageParam, signal }) => api.products(id, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last, _pages, page) =>
      last.next && last.results.length ? page + 1 : undefined,
    retry: false,
  });
}

export function publicProductOptions(
  api: ReturnType<typeof createDiscoveryApi>,
  scope: string,
  producer: number,
  product: number,
) {
  return queryOptions({
    queryKey: ['private', scope, 'public-product', producer, product],
    queryFn: ({ signal }) => api.product(producer, product, signal),
    retry: false,
  });
}
export function discoveryOptions(
  api: ReturnType<typeof createDiscoveryApi>,
  scope: string,
  filters: DiscoveryFilters,
) {
  return infiniteQueryOptions({
    queryKey: [...discoveryKey(scope), filters],
    queryFn: ({ pageParam, signal }) => api.list(filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last, _pages, current) =>
      last.next && last.results.length ? current + 1 : undefined,
    retry: false,
  });
}
