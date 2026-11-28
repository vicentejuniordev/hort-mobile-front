import { z } from 'zod';
import type { components } from '../../shared/api/generated/schema';
import type { RequestOptions } from '../../shared/api/http';
import type { SessionState } from '../../shared/session/manager';

export type DeletionPolicy = components['schemas']['PoliticaExclusao'];
type DeletionInput = components['schemas']['ExcluirContaInput'];
type Transport = <T>(
  path: string,
  options?: Omit<RequestOptions, 'accessToken'>,
) => Promise<T>;
const policySchema = z.object({
  versao: z.literal('1'),
  prazo: z.literal('imediato'),
  efeitos: z.array(z.string().min(1)).min(1),
  retencao: z.string().min(1),
});
const inputSchema = z.object({
  password: z.string().min(1).max(1024),
  confirmacao: z.literal('EXCLUIR'),
  versao: z.literal('1'),
});
const failure = (message: string, code: string) =>
  Object.assign(new Error(message), { code });

export function createDeletionPolicyApi(request: Transport) {
  return async (signal: AbortSignal): Promise<DeletionPolicy> => {
    const result = policySchema.safeParse(
      await request('auth/account-deletion/', { signal }),
    );
    if (!result.success)
      throw failure(
        'Os efeitos da exclusão mudaram ou não estão disponíveis. Atualize o aplicativo antes de continuar.',
        'unsupported_policy',
      );
    return result.data;
  };
}

export class AccountDeletion {
  private busy = false;
  private request: Transport;
  private snapshot: () => SessionState;
  private complete: (generation: number) => Promise<void>;
  constructor(
    request: Transport,
    snapshot: () => SessionState,
    complete: (generation: number) => Promise<void>,
  ) {
    this.request = request;
    this.snapshot = snapshot;
    this.complete = complete;
  }
  async submit(input: DeletionInput) {
    if (this.busy)
      throw failure('Uma exclusão já está em andamento.', 'operation_pending');
    const parsed = inputSchema.safeParse(input);
    if (!parsed.success)
      throw failure(
        'Informe a senha atual e digite EXCLUIR após ler os efeitos.',
        'invalid_deletion',
      );
    const before = this.snapshot();
    if (before.status !== 'authenticated' || !before.session)
      throw failure('Entre para gerenciar sua conta.', 'unauthenticated');
    const { generation, user } = before.session;
    this.busy = true;
    try {
      const result = await this.request('auth/account-deletion/', {
        method: 'POST',
        body: parsed.data,
        expectedStatus: 204,
      });
      if (result !== undefined)
        throw failure(
          'Não foi possível confirmar a exclusão.',
          'invalid_response',
        );
      const after = this.snapshot();
      if (
        after.status !== 'authenticated' ||
        after.session?.generation !== generation ||
        after.session.user.id !== user.id
      )
        throw failure('A conta em uso mudou.', 'cancelled');
      await this.complete(generation);
    } finally {
      this.busy = false;
    }
  }
}

export function deletionFailure(error: unknown) {
  const value =
    error && typeof error === 'object'
      ? (error as {
          status?: number;
          code?: string;
          details?: Record<string, unknown>;
        })
      : {};
  const rejected =
    value.status !== undefined &&
    value.status >= 400 &&
    value.status < 500 &&
    value.code !== 'invalid_response';
  const uncertain =
    !rejected &&
    (value.status === 0 ||
      (value.status ?? 0) >= 500 ||
      ['network_error', 'timeout', 'invalid_response', 'cancelled'].includes(
        value.code ?? '',
      ));
  const field = (name: string) => {
    const detail = value.details?.[name];
    return typeof detail === 'string'
      ? detail
      : Array.isArray(detail)
        ? detail.filter((entry) => typeof entry === 'string').join(' ')
        : undefined;
  };
  return {
    uncertain,
    password: field('password'),
    confirmacao: field('confirmacao'),
    message: uncertain
      ? 'Não foi possível confirmar a exclusão. Ela pode ter sido concluída. Não envie novamente sem verificar sua conta. Sair deste aparelho não confirma a exclusão no servidor.'
      : value.status === 429
        ? 'Muitas tentativas. Aguarde antes de tentar novamente.'
        : value.status === 404 || value.code === 'unsupported_policy'
          ? 'A exclusão ainda não está disponível nesta versão do serviço. Tente novamente mais tarde.'
          : value.code === 'invalid_deletion'
            ? 'Informe a senha atual e digite EXCLUIR após ler os efeitos.'
            : 'Não foi possível excluir a conta. Confira os campos e consulte os efeitos atuais antes de tentar novamente.',
  };
}
