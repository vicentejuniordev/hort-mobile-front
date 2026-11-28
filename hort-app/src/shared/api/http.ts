export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  constructor(
    message: string,
    status = 0,
    code = 'network_error',
    details: unknown = null,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  accessToken?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
  expectedStatus?: number;
};
export type HttpFailure = {
  area:
    | 'auth'
    | 'catalog'
    | 'subscriptions'
    | 'products'
    | 'plans'
    | 'addresses'
    | 'other';
  method: NonNullable<RequestOptions['method']>;
  status: number;
  kind: 'network_error' | 'timeout' | 'invalid_response' | 'http_error';
};
export type FailureReporter = (failure: HttpFailure) => void;

function failureArea(path: string): HttpFailure['area'] {
  const resource = path.split('/')[0];
  switch (resource) {
    case 'auth':
      return 'auth';
    case 'catalogo-planos':
      return 'catalog';
    case 'assinaturas':
    case 'programacoes':
      return 'subscriptions';
    case 'products':
      return 'products';
    case 'planos':
    case 'cestas':
    case 'itens-cesta':
      return 'plans';
    case 'enderecos':
      return 'addresses';
    default:
      return 'other';
  }
}
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export function createHttpClient(
  baseUrl: () => string,
  transport: typeof fetch = fetch,
  timeoutMs = 15000,
  reportFailure: FailureReporter = () => {},
) {
  return async function request<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    if (
      !path ||
      path.startsWith('/') ||
      path.includes('\\') ||
      path.includes('#') ||
      path.includes('..') ||
      path.includes(':')
    ) {
      throw new ApiError('Caminho de API inválido.', 0, 'configuration_error');
    }
    if (
      options.idempotencyKey !== undefined &&
      (!/^[A-Za-z0-9_-]{1,128}$/.test(options.idempotencyKey) ||
        path !== 'assinaturas/' ||
        options.method !== 'POST')
    ) {
      throw new ApiError(
        'Chave de contratação inválida.',
        0,
        'configuration_error',
      );
    }
    const base = new URL(baseUrl());
    const url = new URL(path, base);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) {
      throw new ApiError('Caminho de API inválido.', 0, 'configuration_error');
    }
    const controller = new AbortController();
    let timedOut = false;
    const abort = () => controller.abort();
    options.signal?.addEventListener('abort', abort, { once: true });
    if (options.signal?.aborted) abort();
    const timer = setTimeout(() => {
      if (!controller.signal.aborted) timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      if (controller.signal.aborted)
        throw new ApiError('Solicitação cancelada.', 0, 'cancelled');
      const response = await transport(url.toString(), {
        method: options.method ?? 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(options.idempotencyKey && {
            'Idempotency-Key': options.idempotencyKey,
          }),
          ...(options.body !== undefined && {
            'Content-Type': 'application/json',
          }),
          ...(options.accessToken && {
            Authorization: `Bearer ${options.accessToken}`,
          }),
        },
        ...(options.body !== undefined && {
          body: JSON.stringify(options.body),
        }),
      });
      const text = await response.text();
      if (controller.signal.aborted)
        throw new ApiError(
          timedOut
            ? 'A API demorou para responder. Tente novamente.'
            : 'Solicitação cancelada.',
          0,
          timedOut ? 'timeout' : 'cancelled',
        );
      if (
        response.ok &&
        options.expectedStatus !== undefined &&
        response.status !== options.expectedStatus
      )
        throw new ApiError(
          'A API retornou uma confirmação inesperada. Verifique o resultado antes de tentar novamente.',
          response.status,
          'invalid_response',
        );
      let data: unknown;
      try {
        data = text ? JSON.parse(text) : undefined;
      } catch {
        throw new ApiError(
          'A API retornou uma resposta inesperada. Tente novamente.',
          response.status,
          'invalid_response',
        );
      }
      if (!response.ok) {
        const error =
          isObject(data) && isObject(data.error) ? data.error : undefined;
        throw new ApiError(
          typeof error?.message === 'string'
            ? error.message
            : 'Não foi possível concluir a solicitação.',
          response.status,
          typeof error?.code === 'string' ? error.code : 'http_error',
          error?.details ?? null,
        );
      }
      return data as T;
    } catch (error) {
      const failure =
        error instanceof ApiError
          ? error
          : timedOut
            ? new ApiError(
                'A API demorou para responder. Tente novamente.',
                0,
                'timeout',
              )
            : controller.signal.aborted
              ? new ApiError('Solicitação cancelada.', 0, 'cancelled')
              : new ApiError(
                  'Não foi possível conectar à API. Verifique sua conexão.',
                  0,
                  'network_error',
                );
      if (failure.code !== 'cancelled') {
        try {
          reportFailure({
            area: failureArea(path),
            method: options.method ?? 'GET',
            status: failure.status,
            kind:
              failure.code === 'network_error' ||
              failure.code === 'timeout' ||
              failure.code === 'invalid_response'
                ? failure.code
                : 'http_error',
          });
        } catch {
          // Diagnostics must never interfere with requests or safe replay.
        }
      }
      throw failure;
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', abort);
    }
  };
}
