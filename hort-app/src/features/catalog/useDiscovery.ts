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
  type DiscoveryFilters,
} from './discovery';

const api = createDiscoveryApi(authenticatedApi);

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
