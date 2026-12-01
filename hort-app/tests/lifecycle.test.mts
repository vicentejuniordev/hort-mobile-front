import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { QueryObserver, focusManager } from '@tanstack/react-query';
import { observeForeground } from '../src/shared/lib/observeForeground.ts';
import { createPrivateQueryCache } from '../src/shared/query/cache.ts';
import { planResourceOptions } from '../src/features/plans/model.ts';
import type { SessionState } from '../src/shared/session/manager.ts';

function focusSource(initial: boolean) {
  let focused = initial;
  const listeners = new Set<(focused: boolean) => void>();
  return {
    isFocused: () => focused,
    subscribe(listener: (focused: boolean) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit(value: boolean) {
      focused = value;
      listeners.forEach((listener) => listener(value));
    },
  };
}

test('rota visível lê uma vez, cancela ao suspender e relê uma vez ao retornar', () => {
  const source = focusSource(true);
  const signals: AbortSignal[] = [];
  const dispose = observeForeground(() => {
    const controller = new AbortController();
    signals.push(controller.signal);
    return () => controller.abort();
  }, source);
  source.emit(true);
  assert.equal(signals.length, 1);
  source.emit(false);
  source.emit(false);
  assert.equal(signals[0].aborted, true);
  source.emit(true);
  source.emit(true);
  assert.equal(signals.length, 2);
  assert.equal(signals[1].aborted, false);
  dispose();
  assert.equal(signals[1].aborted, true);
  source.emit(false);
  source.emit(true);
  assert.equal(signals.length, 2);
});

test('rota montada em segundo plano aguarda retorno; desmontagem remove a inscrição', () => {
  const source = focusSource(false);
  let calls = 0;
  let cancellations = 0;
  const dispose = observeForeground(() => {
    calls++;
    return () => {
      cancellations++;
    };
  }, source);
  assert.equal(calls, 0);
  source.emit(true);
  assert.equal(calls, 1);
  dispose();
  dispose();
  assert.equal(cancellations, 1);
  source.emit(true);
  assert.equal(calls, 1);
});

function cache() {
  const state: SessionState = {
    status: 'authenticated',
    error: '',
    notice: '',
    session: {
      generation: 1,
      mode: 'produtor',
      user: {
        id: 1,
        nome: 'Teste',
        email: 'test@example.test',
        perfis: ['produtor'],
      },
    },
  };
  return createPrivateQueryCache({
    getSnapshot: () => state,
    subscribe: () => () => {},
  });
}

test('plano recente é reutilizado; invalidação de escrita exige nova leitura', async () => {
  const { client, dispose } = cache();
  let calls = 0;
  const options = planResourceOptions('1:1:produtor', 'plan', 1, async () => ({
    id: ++calls,
  }));
  try {
    assert.deepEqual(await client.fetchQuery(options), { id: 1 });
    assert.deepEqual(await client.fetchQuery(options), { id: 1 });
    assert.equal(calls, 1);
    await client.invalidateQueries({
      queryKey: ['private', '1:1:produtor'],
      refetchType: 'none',
    });
    assert.deepEqual(await client.fetchQuery(options), { id: 2 });
  } finally {
    dispose();
  }
});

test('retomada consulta só dados vencidos e observados; não repete foco ou erro em loop', async () => {
  const { client, dispose } = cache();
  let calls = 0;
  let hiddenCalls = 0;
  const queryKey = ['private', '1:1:produtor', 'visible'];
  const observer = new QueryObserver(client, {
    queryKey,
    queryFn: async () => ++calls,
  });
  client.mount();
  focusManager.setFocused(true);
  const unsubscribe = observer.subscribe(() => {});
  try {
    await client.fetchQuery({ queryKey, queryFn: async () => ++calls });
    await client.fetchQuery({
      queryKey: ['private', 'hidden'],
      queryFn: async () => ++hiddenCalls,
    });
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await setImmediate();
    assert.equal(calls, 1);
    client.setQueryData(queryKey, 1, { updatedAt: Date.now() - 31_000 });
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await setImmediate();
    assert.equal(calls, 2);
    assert.equal(hiddenCalls, 1);
    focusManager.setFocused(true);
    await setImmediate();
    assert.equal(calls, 2);
    observer.setOptions({
      queryKey,
      retry: false,
      staleTime: 0,
      queryFn: async () => {
        calls++;
        throw Error('offline');
      },
    });
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await setImmediate();
    assert.equal(calls, 3);
    await setImmediate();
    assert.equal(calls, 3);
    assert.equal(observer.getCurrentResult().isError, true);
  } finally {
    unsubscribe();
    client.unmount();
    dispose();
    focusManager.setFocused(undefined);
  }
});
