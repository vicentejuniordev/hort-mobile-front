import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';
function moneyPlus(base, added) {
  const cents = BigInt(base.replace('.', '')) + BigInt(added.replace('.', ''));
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

async function setup(page, request) {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  const base = 'http://127.0.0.1:8214/api/v1/';
  async function token(role) {
    const response = await request.post(base + 'auth/login/', {
      data: fixture.accounts[role],
    });
    expect(response.ok()).toBe(true);
    return (await response.json()).access;
  }
  const producerHeaders = {
    Authorization: `Bearer ${await token('producer')}`,
  };
  const beforeResponse = await request.get(base + 'produtor/resumo/', {
    headers: producerHeaders,
  });
  expect(beforeResponse.ok()).toBe(true);
  const before = await beforeResponse.json();
  const [year, month, day] = before.data_referencia.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay() || 7;
  const customerHeaders = {
    Authorization: `Bearer ${await token('customer')}`,
    'Idempotency-Key': `producer-delivery-${Date.now()}`,
  };
  const purchase = await request.post(base + 'assinaturas/', {
    headers: customerHeaders,
    data: {
      plano: fixture.plans.purchase.id,
      programacoes: fixture.plans.purchase.baskets.map((cesta, index) => ({
        cesta,
        dia_semana: ((weekday - 1 + index) % 7) + 1,
      })),
    },
  });
  expect(purchase.status()).toBe(201);
  const subscription = await purchase.json();
  const programacao = subscription.programacoes.find(
    (row) => row.cesta === fixture.plans.purchase.baskets[0],
  ).id;
  const payload = { programacao, data_prevista: before.data_referencia };
  const writes = [];
  await connectAPI(page, writes);
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.producer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.producer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Suas cestas ativas', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: /^Ver cestas pendentes de hoje:/ })
    .click();
  const row = page.getByTestId(
    `producer-delivery-${programacao}-${payload.data_prevista}`,
  );
  await expect(page).toHaveURL(/\/entregas(?:\?|$)/);
  await expect(row).toBeVisible();
  return { before, row, payload, base, producerHeaders, writes };
}

test('produtor conclui entrega, registra recebimento e consulta os ganhos sem duplicação', async ({
  page,
  request,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 852 });
  const state = await setup(page, request);
  await state.row
    .getByRole('button', { name: 'Concluir entrega', exact: true })
    .click();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  expect(
    state.writes.filter((write) => write.path.endsWith('/entregas/concluir/')),
  ).toHaveLength(0);
  await state.row
    .getByRole('button', { name: 'Concluir entrega', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Confirmar conclusão', exact: true })
    .click();
  await expect(
    page.getByText('Entrega concluída.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Concluídas', exact: true }).click();
  await state.row
    .getByRole('button', { name: 'Registrar recebimento', exact: true })
    .click();
  await page.getByLabel('Valor recebido (R$)', { exact: true }).fill('0');
  await page
    .getByRole('button', { name: 'Confirmar recebimento', exact: true })
    .click();
  await expect(
    page.getByText(
      'Informe um valor maior que zero, com até duas casas decimais.',
      { exact: true },
    ),
  ).toBeVisible();
  expect(
    state.writes.filter((write) => write.path.endsWith('/entregas/receber/')),
  ).toHaveLength(0);
  await page.getByLabel('Valor recebido (R$)', { exact: true }).fill('6,25');
  await page.screenshot({
    path: testInfo.outputPath('receipt-confirmation-320.png'),
    animations: 'disabled',
  });
  await page
    .getByRole('button', { name: 'Confirmar recebimento', exact: true })
    .click();
  await expect(
    page.getByText('Recebimento registrado.', { exact: true }),
  ).toBeVisible();
  await expect(
    state.row.getByText('Recebido: R$ 6,25', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Recebimentos', exact: true }).click();
  await expect(
    page.getByText('Total recebido nesta data', { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('receipts-320.png') });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole('button', { name: 'Dia anterior', exact: true }).click();
  await expect(
    page.getByText('Nenhum recebimento registrado nesta data.', {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByTestId('producer-deliveries-screen')
    .getByRole('button', { name: 'Voltar', exact: true })
    .click();
  const gain = page.getByRole('button', {
    name: /^Ver ganhos de hoje:/,
  });
  await expect(gain).toContainText(
    `R$ ${moneyPlus(state.before.ganhos_hoje, '6.25').replace('.', ',')}`,
  );
  await page.screenshot({
    path: testInfo.outputPath('producer-gains-home-320.png'),
    animations: 'disabled',
  });
  await gain.click();
  await expect(
    page.getByRole('button', { name: 'Recebimentos', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    state.row.getByText('Recebido: R$ 6,25', { exact: true }),
  ).toBeVisible();
  await page
    .getByTestId('producer-deliveries-screen')
    .getByRole('button', { name: 'Voltar', exact: true })
    .click();
  await page
    .getByRole('button', {
      name: /^Ver entregas concluídas de hoje:/,
    })
    .click();
  await expect(
    page.getByRole('button', { name: 'Concluídas', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(state.row.getByText('Concluída', { exact: true })).toBeVisible();
  const first = await request.post(state.base + 'produtor/entregas/concluir/', {
    headers: state.producerHeaders,
    data: state.payload,
  });
  expect(first.ok()).toBe(true);
  const receipt = await request.post(
    state.base + 'produtor/entregas/receber/',
    {
      headers: state.producerHeaders,
      data: { ...state.payload, valor: '6.25' },
    },
  );
  expect(receipt.ok()).toBe(true);
  const conflict = await request.post(
    state.base + 'produtor/entregas/receber/',
    {
      headers: state.producerHeaders,
      data: { ...state.payload, valor: '7.00' },
    },
  );
  expect(conflict.status()).toBe(409);
  const summary = await (
    await request.get(state.base + 'produtor/resumo/', {
      headers: state.producerHeaders,
    })
  ).json();
  expect(summary.ganhos_hoje).toBe(moneyPlus(state.before.ganhos_hoje, '6.25'));
  expect(summary.entregas_concluidas_hoje).toBe(
    state.before.entregas_concluidas_hoje + 1,
  );
});

test('resposta perdida de recebimento é verificada sem repetir o lançamento', async ({
  page,
  request,
}) => {
  const state = await setup(page, request);
  await state.row
    .getByRole('button', { name: 'Concluir entrega', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Confirmar conclusão', exact: true })
    .click();
  await expect(
    page.getByText('Entrega concluída.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Concluídas', exact: true }).click();
  await state.row
    .getByRole('button', { name: 'Registrar recebimento', exact: true })
    .click();
  let posts = 0;
  await page.route('**/api/v1/produtor/entregas/receber/', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    posts++;
    const input = route.request();
    const headers = { ...input.headers() };
    delete headers.host;
    delete headers.origin;
    const response = await fetch(state.base + 'produtor/entregas/receber/', {
      method: 'POST',
      headers,
      body: input.postData(),
    });
    expect(response.status).toBe(200);
    await route.abort('failed');
  });
  await page.getByLabel('Valor recebido (R$)', { exact: true }).fill('0,10');
  await page
    .getByRole('button', { name: 'Confirmar recebimento', exact: true })
    .click();
  await expect(
    page.getByText(
      'A resposta não foi confirmada. Atualize os registros para verificar o resultado antes de tentar novamente.',
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Atualizar registros', exact: true })
    .click();
  await expect(
    state.row.getByText('Recebido: R$ 0,10', { exact: true }),
  ).toBeVisible();
  expect(posts).toBe(1);
  const summary = await (
    await request.get(state.base + 'produtor/resumo/', {
      headers: state.producerHeaders,
    })
  ).json();
  expect(summary.ganhos_hoje).toBe(moneyPlus(state.before.ganhos_hoje, '0.10'));
});
