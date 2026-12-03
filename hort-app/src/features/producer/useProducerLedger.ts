import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/shared/api/http';
import { privateScope } from '@/shared/query/cache';
import { authenticatedApi, sessionManager } from '@/shared/session/runtime';
import { useSession } from '@/shared/session/SessionProvider';
import {
  deliverySchema,
  ledgerPageSchema,
  type DeliverySituation,
  type ProducerDelivery,
} from './deliveries';

export function useProducerLedger(
  kind: 'entregas' | 'recebimentos',
  date: string | null,
  situation: DeliverySituation,
) {
  const state = useSession();
  const focused = useIsFocused();
  const enabled =
    focused &&
    state.status === 'authenticated' &&
    state.session?.mode === 'produtor';
  const query = useInfiniteQuery({
    queryKey: [
      'private',
      privateScope(state) ?? 'guest',
      'producer-ledger',
      kind,
      date ?? 'today',
      situation,
    ],
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({
        page: String(pageParam),
        page_size: '20',
      });
      if (date) params.set('data', date);
      if (kind === 'entregas') params.set('situacao', situation);
      const result = ledgerPageSchema.parse(
        await authenticatedApi<unknown>(`produtor/${kind}/?${params}`, {
          signal,
        }),
      );
      if (kind === 'recebimentos' && result.total_recebido === undefined)
        throw new Error('Resumo de recebimentos inválido.');
      return result;
    },
    initialPageParam: 1,
    getNextPageParam: (last, _pages, page) =>
      last.next && last.results.length ? page + 1 : undefined,
    enabled,
    subscribed: enabled,
    retry: false,
  });
  return {
    ...query,
    rows: [
      ...new Map(
        (query.data?.pages ?? [])
          .flatMap((page) => page.results)
          .map((row) => [`${row.programacao}:${row.data_prevista}`, row]),
      ).values(),
    ],
  };
}

function producerScope() {
  const state = sessionManager.getSnapshot();
  return state.session?.mode === 'produtor' ? privateScope(state) : null;
}
export function useProducerDeliveryAction() {
  const cache = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{
    message: string;
    uncertain: boolean;
  } | null>(null);
  const flight = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const focused = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      flight.current?.abort();
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        flight.current?.abort();
      };
    }, []),
  );
  return {
    busy,
    failure,
    clearFailure: () => setFailure(null),
    async run(delivery: ProducerDelivery, value?: string) {
      const scope = producerScope();
      if (!scope || !focused.current || flight.current) return null;
      const controller = new AbortController();
      flight.current = controller;
      setBusy(true);
      setFailure(null);
      try {
        await cache.cancelQueries({ queryKey: ['private', scope] });
        if (controller.signal.aborted || scope !== producerScope()) return null;
        const result = deliverySchema.parse(
          await authenticatedApi<unknown>(
            `produtor/entregas/${value === undefined ? 'concluir' : 'receber'}/`,
            {
              method: 'POST',
              expectedStatus: 200,
              signal: controller.signal,
              body: {
                programacao: delivery.programacao,
                data_prevista: delivery.data_prevista,
                ...(value === undefined ? {} : { valor: value }),
              },
            },
          ),
        );
        if (
          result.programacao !== delivery.programacao ||
          result.data_prevista !== delivery.data_prevista ||
          result.status !== 'concluida' ||
          (value !== undefined && result.valor_recebido !== value)
        ) {
          throw new Error('Resposta incompatível com o registro solicitado.');
        }
        if (
          scope !== producerScope() ||
          !focused.current ||
          controller.signal.aborted
        )
          return null;
        return result;
      } catch (error) {
        if (
          mounted.current &&
          focused.current &&
          scope === producerScope() &&
          !controller.signal.aborted
        ) {
          const uncertain =
            !(error instanceof ApiError) ||
            error.status === 0 ||
            error.status >= 500;
          setFailure({
            uncertain,
            message: uncertain
              ? 'A resposta não foi confirmada. Atualize os registros para verificar o resultado antes de tentar novamente.'
              : error instanceof Error
                ? error.message
                : 'Não foi possível confirmar o registro.',
          });
        }
        return null;
      } finally {
        if (flight.current === controller) flight.current = null;
        if (mounted.current) setBusy(false);
        if (scope === producerScope())
          void cache
            .invalidateQueries({ queryKey: ['private', scope] })
            .catch(() => {});
      }
    },
  };
}
