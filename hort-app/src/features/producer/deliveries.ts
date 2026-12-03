import { z } from 'zod';

export const deliverySchema = z.object({
  programacao: z.number().int().positive(),
  cesta: z.number().int().positive(),
  cesta_nome: z.string(),
  plano: z.number().int().positive(),
  plano_nome: z.string(),
  cliente_nome: z.string(),
  data_prevista: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['pendente', 'concluida']),
  concluida_em: z.string().nullable(),
  valor_recebido: z
    .string()
    .regex(/^\d+\.\d{2}$/)
    .nullable(),
  recebido_em: z.string().nullable(),
});
export type ProducerDelivery = z.infer<typeof deliverySchema>;
export type DeliverySituation =
  'todas' | 'pendentes' | 'concluidas' | 'a_receber';
export const ledgerPageSchema = z.object({
  count: z.number().int().nonnegative(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  data_consulta: z.string(),
  data_referencia: z.string(),
  total_recebido: z
    .string()
    .regex(/^\d+\.\d{2}$/)
    .optional(),
  results: z.array(deliverySchema),
});
export function receiptValue(text: string) {
  const value = text.trim().replace(',', '.');
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) return null;
  const [integer, decimal = ''] = value.split('.');
  const fraction = decimal.padEnd(2, '0');
  if (BigInt(integer) * 100n + BigInt(fraction) <= 0n) return null;
  return `${integer.replace(/^0+(?=\d)/, '')}.${fraction}`;
}
export function shiftDeliveryDate(day: string, direction: number) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + direction))
    .toISOString()
    .slice(0, 10);
}
export const displayDeliveryDate = (day: string) =>
  day.split('-').reverse().join('/');
