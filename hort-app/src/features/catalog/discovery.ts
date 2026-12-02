import { infiniteQueryOptions } from '@tanstack/react-query';
import type { components } from '@/shared/api/generated/schema';
import type { RequestOptions } from '@/shared/api/http';

export type Producer = components['schemas']['ProdutorPublico'];
export type DiscoveryPage =
  components['schemas']['PaginatedProdutorPublicoList'];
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
