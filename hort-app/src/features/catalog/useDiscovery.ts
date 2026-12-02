import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { addressApi } from '@/features/addresses/api';
import { privateScope } from '@/shared/query/cache';
import { useSession } from '@/shared/session/SessionProvider';
import { authenticatedApi } from '@/shared/session/runtime';
import {
  createDiscoveryApi,
  discoveryKey,
  discoveryOptions,
  producerDetailOptions,
  publicProductsOptions,
  publicProductOptions,
  type DiscoveryFilters,
} from './discovery';

const api = createDiscoveryApi(authenticatedApi);

export function useProducer(id: number | null) {
  const session = useSession();
  const focused = useIsFocused();
  return useQuery({
    ...producerDetailOptions(api, privateScope(session) ?? 'guest', id ?? 0),
    enabled: !!session.session && focused && id !== null,
    subscribed: focused,
  });
}

export function usePublicProducts(id: number | null, enabled = true) {
  const session = useSession();
  const focused = useIsFocused();
  return useInfiniteQuery({
    ...publicProductsOptions(api, privateScope(session) ?? 'guest', id ?? 0),
    enabled: !!session.session && focused && id !== null && enabled,
    subscribed: focused,
  });
}

export function usePublicProduct(
  producer: number | null,
  product: number | null,
) {
  const session = useSession();
  const focused = useIsFocused();
  return useQuery({
    ...publicProductOptions(
      api,
      privateScope(session) ?? 'guest',
      producer ?? 0,
      product ?? 0,
    ),
    enabled:
      !!session.session && focused && producer !== null && product !== null,
    subscribed: focused,
  });
}

export function useHomeAddress() {
  const session = useSession();
  const focused = useIsFocused();
  return useQuery({
    queryKey: ['private', privateScope(session), 'home-address'],
    queryFn: ({ signal }) => addressApi.list(1, signal),
    enabled: !!session.session && focused,
    subscribed: focused,
    staleTime: 0,
    retry: false,
  });
}

export function useDiscovery(filters: DiscoveryFilters, enabled: boolean) {
  const session = useSession();
  const focused = useIsFocused();
  return useInfiniteQuery({
    ...discoveryOptions(api, privateScope(session) ?? 'guest', filters),
    enabled: !!session.session && focused && enabled,
    subscribed: focused,
  });
}

export function useFavoriteProducer() {
  const client = useQueryClient();
  const session = useSession();
  const scope = privateScope(session) ?? 'guest';
  return useMutation({
    mutationFn: ({ id, selected }: { id: number; selected: boolean }) =>
      api.favorite(id, selected),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: discoveryKey(scope) }),
    retry: false,
  });
}
