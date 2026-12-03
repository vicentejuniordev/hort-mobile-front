import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { z } from 'zod';
import { privateScope } from '@/shared/query/cache';
import { authenticatedApi } from '@/shared/session/runtime';
import { useSession } from '@/shared/session/SessionProvider';
import type { components } from '@/shared/api/generated/schema';

export type ProducerSummary = components['schemas']['ResumoProdutor'];
const count = z.number().int().nonnegative();
const summarySchema = z.object({
  nome_produtor: z.string(),
  foto_url: z.string(),
  data_referencia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ganhos_hoje: z.string().regex(/^\d+\.\d{2}$/),
  cestas_previstas_hoje: count,
  entregas_concluidas_hoje: count,
  cestas_pendentes_hoje: count,
  cestas_ativas_total: count,
  cestas_ativas: z
    .array(
      z.object({
        id: count.positive(),
        nome: z.string(),
        plano: count.positive(),
        plano_nome: z.string(),
      }),
    )
    .max(2),
  relatorio_semanal: z
    .array(
      z.object({
        data: z.string(),
        dia_semana: count.min(1).max(7),
        concluidas: count,
        pendentes: count,
      }),
    )
    .length(7),
  programacao_semanal: z
    .array(
      z.object({
        dia_semana: count.min(1).max(7),
        quantidade: count,
      }),
    )
    .length(7)
    .refine((days) => days.every((day, index) => day.dia_semana === index + 1)),
});

export function useProducerSummary() {
  const state = useSession();
  const focused = useIsFocused();
  const enabled =
    focused &&
    state.status === 'authenticated' &&
    state.session?.mode === 'produtor';
  return useQuery<ProducerSummary>({
    queryKey: ['private', privateScope(state) ?? 'guest', 'producer-summary'],
    queryFn: async ({ signal }) =>
      summarySchema.parse(
        await authenticatedApi<unknown>('produtor/resumo/', { signal }),
      ),
    enabled,
    subscribed: enabled,
    retry: false,
  });
}

const activePlansSchema = z.object({
  count,
  results: z
    .array(
      z.object({
        id: count.positive(),
        nome: z.string(),
        categoria: z.string(),
        is_ativo: z.literal(true),
        valor: z.string().regex(/^\d+\.\d{2}$/),
      }),
    )
    .max(2),
});
export type ActiveProducerPlan = z.infer<
  typeof activePlansSchema
>['results'][number];

export function useProducerActivePlans() {
  const state = useSession();
  const focused = useIsFocused();
  const enabled =
    focused &&
    state.status === 'authenticated' &&
    state.session?.mode === 'produtor';
  return useQuery({
    queryKey: [
      'private',
      privateScope(state) ?? 'guest',
      'producer-active-plans',
    ],
    queryFn: async ({ signal }) =>
      activePlansSchema.parse(
        await authenticatedApi<unknown>(
          'planos/?is_ativo=true&page_size=2&ordering=id',
          { signal },
        ),
      ),
    enabled,
    subscribed: enabled,
    retry: false,
  });
}
