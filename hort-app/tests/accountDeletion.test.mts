import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  AccountDeletion,
  createDeletionPolicyApi,
  deletionFailure,
} from '../src/features/account/deletion.ts';
import {
  createHttpClient,
  ApiError,
  type RequestOptions,
} from '../src/shared/api/http.ts';
import type { SessionState } from '../src/shared/session/manager.ts';
import { deletionInput, deletionPolicy } from './fixtures/account-deletion.mts';

function harness(
  handler: <T>(
    path: string,
    options?: RequestOptions,
  ) => Promise<T> = async () => undefined as never,
) {
  let state: SessionState = {
    status: 'authenticated',
    session: {
      user: {
        id: 1,
        nome: 'Teste',
        email: 'test@example.test',
        perfis: ['cliente'],
      },
      mode: 'cliente',
      generation: 7,
    },
    error: '',
    notice: '',
  };
  const calls: { path: string; options: RequestOptions }[] = [];
  const completed: number[] = [];
  const command = new AccountDeletion(
    async <T,>(path: string, options: RequestOptions = {}) => {
      calls.push({ path, options });
      return handler<T>(path, options);
    },
    () => state,
    async (generation) => {
      completed.push(generation);
    },
  );
  return {
    command,
    calls,
    completed,
    change(next: SessionState) {
      state = next;
    },
  };
}

test('política usa somente GET autenticado com cancelamento e recusa versão futura', async () => {
  const signal = new AbortController().signal;
  const load = createDeletionPolicyApi(async <T,>(path, options) => {
    assert.equal(path, 'auth/account-deletion/');
    assert.equal(options?.method, undefined);
    assert.equal(options?.signal, signal);
    return deletionPolicy as T;
  });
  assert.deepEqual(await load(signal), deletionPolicy);
  for (const result of [
    { ...deletionPolicy, versao: '2' },
    { ...deletionPolicy, prazo: '30 dias' },
    {},
  ]) {
    const invalid = createDeletionPolicyApi(async <T,>() => result as T);
    await assert.rejects(invalid(signal), { code: 'unsupported_policy' });
  }
});

test('confirmação copia somente campos do contrato, preserva a senha e exige HTTP 204', async () => {
  const h = harness();
  await h.command.submit({
    ...deletionInput,
    usuario: 99,
  } as typeof deletionInput);
  assert.deepEqual(h.calls, [
    {
      path: 'auth/account-deletion/',
      options: { method: 'POST', body: deletionInput, expectedStatus: 204 },
    },
  ]);
  assert.deepEqual(h.completed, [7]);
});

test('senha, confirmação e versão inválidas nunca enviam POST', async () => {
  const h = harness();
  for (const changes of [
    { password: '' },
    { confirmacao: 'excluir' },
    { versao: '2' },
  ]) {
    await assert.rejects(
      h.command.submit({
        ...deletionInput,
        ...changes,
      } as typeof deletionInput),
      { code: 'invalid_deletion' },
    );
  }
  assert.equal(h.calls.length, 0);
});

test('duplo envio não duplica a operação nem antecipa limpeza da sessão', async () => {
  let resolve!: () => void;
  const pending = new Promise<void>((done) => {
    resolve = done;
  });
  const h = harness(async <T,>() => {
    await pending;
    return undefined as T;
  });
  const first = h.command.submit(deletionInput);
  await assert.rejects(h.command.submit(deletionInput), {
    code: 'operation_pending',
  });
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.completed, []);
  resolve();
  await first;
  assert.deepEqual(h.completed, [7]);
});

for (const error of [
  new ApiError('Offline'),
  new ApiError('Timeout', 0, 'timeout'),
  new ApiError('Servidor', 503, 'http_error'),
]) {
  test(`resultado incerto ${error.code}/${error.status} não repete nem limpa a sessão`, async () => {
    const h = harness(async () => {
      throw error;
    });
    await assert.rejects(h.command.submit(deletionInput));
    assert.equal(h.calls.length, 1);
    assert.deepEqual(h.completed, []);
    assert.equal(deletionFailure(error).uncertain, true);
  });
}

test('HTTP 200 vazio não é confirmação suficiente para excluir sessão local', async () => {
  const http = createHttpClient(
    () => 'https://api.example.test/api/v1/',
    async () => new Response(null, { status: 200 }),
  );
  const h = harness(http);
  await assert.rejects(h.command.submit(deletionInput), {
    code: 'invalid_response',
  });
  assert.deepEqual(h.completed, []);
});

test('resposta incompatível e resposta de uma conta anterior não limpam a conta atual', async () => {
  const incompatible = harness(async <T,>() => ({ ok: true }) as T);
  await assert.rejects(incompatible.command.submit(deletionInput), {
    code: 'invalid_response',
  });
  assert.deepEqual(incompatible.completed, []);
  let resolve!: () => void;
  const pending = new Promise<void>((done) => {
    resolve = done;
  });
  const h = harness(async <T,>() => {
    await pending;
    return undefined as T;
  });
  const call = h.command.submit(deletionInput);
  const rejected = assert.rejects(call, { code: 'cancelled' });
  h.change({ status: 'anonymous', session: null, error: '', notice: '' });
  resolve();
  await rejected;
  assert.deepEqual(h.completed, []);
});

test('erro de senha é distribuído sem confundir rejeição com exclusão incerta', () => {
  const result = deletionFailure(
    new ApiError('Dados inválidos', 400, 'validation_error', {
      password: ['Senha incorreta.'],
    }),
  );
  assert.equal(result.password, 'Senha incorreta.');
  assert.equal(result.uncertain, false);
  assert.match(deletionFailure(new ApiError('Limite', 429)).message, /Aguarde/);
});

test('contrato oferece política, confirmação autenticada e senha somente de escrita', async () => {
  const schema = JSON.parse(
    await readFile(
      new URL('../contracts/openapi.json', import.meta.url),
      'utf8',
    ),
  );
  const path = schema.paths['/api/v1/auth/account-deletion/'];
  assert.ok(path.get.responses['200']);
  assert.ok(path.post.responses['204']);
  assert.ok(path.post.security.some((item: object) => 'Bearer' in item));
  assert.equal(
    schema.components.schemas.ExcluirContaInput.properties.password.writeOnly,
    true,
  );
  assert.deepEqual(
    schema.components.schemas.ExcluirContaInput.required.sort(),
    ['confirmacao', 'password', 'versao'],
  );
});
