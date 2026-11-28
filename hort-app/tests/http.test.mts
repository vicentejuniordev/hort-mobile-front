import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, createHttpClient } from '../src/shared/api/http.ts';
import { createFailureDiagnostics } from '../src/shared/api/diagnostics.ts';
const base = () => 'https://api.example.test/api/v1/';

test('cancelamento anterior ao POST não chega ao transporte', async () => {
  let calls = 0;
  const request = createHttpClient(base, async () => {
    calls++;
    return Response.json({});
  });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    request('assinaturas/', {
      method: 'POST',
      signal: controller.signal,
      body: {},
      idempotencyKey: 'intent',
    }),
    { code: 'cancelled' },
  );
  assert.equal(calls, 0);
});

test('transporte que ignora cancelamento não confirma resposta tardia', async () => {
  const controller = new AbortController();
  const diagnostics = createFailureDiagnostics();
  const request = createHttpClient(
    base,
    async () => {
      controller.abort();
      return Response.json({ id: 1 });
    },
    15000,
    diagnostics.report,
  );
  await assert.rejects(request('assinaturas/', { signal: controller.signal }), {
    code: 'cancelled',
  });
  assert.deepEqual(diagnostics.snapshot(), []);
});

test('bloqueia URLs normalizadas que escapam da base sem enviar Bearer', async () => {
  let calls = 0;
  const request = createHttpClient(base, async () => {
    calls++;
    return Response.json({});
  });
  for (const path of [
    '\\\\other.test/secret',
    '%2e%2e/auth/',
    'products/#secret',
  ]) {
    await assert.rejects(request(path, { accessToken: 'private-token' }), {
      code: 'configuration_error',
    });
  }
  assert.equal(calls, 0);
});

test('diagnóstico limita memória, remove identificadores e não armazena erros do servidor', async () => {
  const diagnostics = createFailureDiagnostics();
  const secret = 'sensitive-token-password-cpf-cnpj';
  const request = createHttpClient(
    base,
    async () =>
      Response.json(
        {
          error: { code: secret, message: secret, details: { cpf: secret } },
        },
        { status: 409 },
      ),
    15000,
    diagnostics.report,
  );
  for (let i = 0; i < 52; i++) {
    await assert.rejects(
      request(`assinaturas/${i}/?search=${secret}`, {
        method: 'PATCH',
        accessToken: secret,
        body: { password: secret },
      }),
    );
  }
  const events = diagnostics.snapshot();
  assert.equal(events.length, 50);
  assert.deepEqual(events[0], {
    area: 'subscriptions',
    method: 'PATCH',
    status: 409,
    kind: 'http_error',
  });
  assert.equal(JSON.stringify(events).includes(secret), false);
  events[0].status = 0;
  assert.equal(diagnostics.snapshot()[0].status, 409);
  diagnostics.clear();
  assert.deepEqual(diagnostics.snapshot(), []);
});

test('falha do coletor não troca o erro da API nem repete a escrita', async () => {
  let calls = 0;
  const request = createHttpClient(
    base,
    async () => {
      calls++;
      throw new TypeError('offline');
    },
    15000,
    () => {
      throw new Error('collector unavailable');
    },
  );
  await assert.rejects(request('products/', { method: 'POST', body: {} }), {
    code: 'network_error',
  });
  assert.equal(calls, 1);
});

test('envia JSON e Bearer apenas quando fornecidos', async () => {
  const calls: RequestInit[] = [];
  const request = createHttpClient(base, async (url, init) => {
    assert.equal(url, 'https://api.example.test/api/v1/auth/login/');
    calls.push(init!);
    return new Response('{"access":"test"}', { status: 200 });
  });
  assert.deepEqual(
    await request('auth/login/', {
      method: 'POST',
      body: { email: 'teste@example.test' },
    }),
    { access: 'test' },
  );
  assert.equal(
    (calls[0].headers as Record<string, string>).Authorization,
    undefined,
  );
  await request('auth/login/', { accessToken: 'test' });
  assert.equal(
    (calls[1].headers as Record<string, string>).Authorization,
    'Bearer test',
  );
});

test('preserva código, status e erros de campo sem repetir escritas', async () => {
  let count = 0;
  const request = createHttpClient(base, async () => {
    count++;
    return new Response(
      JSON.stringify({
        error: {
          code: 'validation_error',
          message: 'Dados inválidos.',
          details: { email: ['Inválido.'] },
        },
      }),
      { status: 400 },
    );
  });
  await assert.rejects(
    request('auth/login/', { method: 'POST', body: {} }),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.code, 'validation_error');
      assert.deepEqual(error.details, { email: ['Inválido.'] });
      return true;
    },
  );
  assert.equal(count, 1);
});

for (const status of [401, 403, 409, 429]) {
  test(`não repete automaticamente uma resposta ${status}`, async () => {
    let count = 0;
    const request = createHttpClient(base, async () => {
      count++;
      return new Response('{}', { status });
    });
    await assert.rejects(
      request('private/'),
      (error: unknown) => error instanceof ApiError && error.status === status,
    );
    assert.equal(count, 1);
  });
}

test('trata HTML de infraestrutura sem expor a resposta', async () => {
  const request = createHttpClient(
    base,
    async () =>
      new Response('<html>internal proxy error</html>', { status: 502 }),
  );
  await assert.rejects(
    request('health/'),
    (error: unknown) =>
      error instanceof ApiError &&
      error.code === 'invalid_response' &&
      error.status === 502 &&
      !error.message.includes('proxy'),
  );
});

test('distingue indisponibilidade, timeout e cancelamento', async () => {
  const offline = createHttpClient(base, async () => {
    throw new TypeError('fetch failed');
  });
  await assert.rejects(
    offline('health/'),
    (error: unknown) =>
      error instanceof ApiError && error.code === 'network_error',
  );
  const slow: typeof fetch = async (_url, init) =>
    new Promise((_resolve, reject) => {
      if (init?.signal?.aborted) reject(new Error('aborted'));
      else
        init?.signal?.addEventListener(
          'abort',
          () => reject(new Error('aborted')),
          { once: true },
        );
    });
  await assert.rejects(
    createHttpClient(base, slow, 5)('health/'),
    (error: unknown) => error instanceof ApiError && error.code === 'timeout',
  );
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    createHttpClient(base, slow)('health/', { signal: controller.signal }),
    (error: unknown) => error instanceof ApiError && error.code === 'cancelled',
  );
});

test('aceita 204 e impede caminhos externos', async () => {
  const request = createHttpClient(
    base,
    async () => new Response(null, { status: 204 }),
  );
  assert.equal(await request('auth/logout/', { method: 'POST' }), undefined);
  await assert.rejects(
    request('https://other.test/'),
    (error: unknown) =>
      error instanceof ApiError && error.code === 'configuration_error',
  );
});

test('restringe Idempotency-Key à contratação e rejeita chave vazia/longa/injeção', async () => {
  let calls = 0;
  const request = createHttpClient(base, async () => {
    calls++;
    return Response.json({});
  });
  for (const key of ['', 'x'.repeat(129), 'key\r\nAuthorization: other']) {
    await assert.rejects(
      request('assinaturas/', { method: 'POST', idempotencyKey: key }),
      (error: unknown) => (error as ApiError).code === 'configuration_error',
    );
  }
  await assert.rejects(
    request('auth/login/', { method: 'POST', idempotencyKey: 'key' }),
  );
  await assert.rejects(request('assinaturas/', { idempotencyKey: 'key' }));
  assert.equal(calls, 0);
});
