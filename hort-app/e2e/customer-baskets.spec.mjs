import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

test('cestas mostram composição e programação; valores e gestão ficam no perfil', async ({
  page,
  request,
}, testInfo) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  const auth = await request.post('http://127.0.0.1:8214/api/v1/auth/login/', {
    data: fixture.accounts.customer,
  });
  expect(auth.ok()).toBe(true);
  const token = (await auth.json()).access;
  const response = await request.get(
    `http://127.0.0.1:8214/api/v1/assinaturas/${fixture.history.active}/`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  expect(response.ok()).toBe(true);
  const subscription = await response.json();
  const basket = subscription.plano_atual.cestas[0];
  await connectAPI(page);
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.customer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.customer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByTestId('customer-baskets-tab').click();
  const list = page.getByTestId('customer-baskets-list');
  await expect(
    list.getByRole('heading', { name: 'Minhas Cestas', exact: true }),
  ).toBeVisible();
  const card = list.getByTestId(
    `customer-basket-${subscription.id}-${basket.id}`,
  );
  await expect(card.getByText('Ativa', { exact: true })).toBeVisible();
  await expect(
    card.getByText('🥦 1 item na cesta', { exact: true }),
  ).toBeVisible();
  await expect(
    list.getByText(/Valor contratado|Renovação prevista|Assinatura #/),
  ).toHaveCount(0);
  await expect(
    list.getByRole('button', { name: /Editar|Excluir|Cancelar/ }),
  ).toHaveCount(0);
  const cancelled = list.getByTestId(
    `customer-basket-${fixture.history.cancelled}-${basket.id}`,
  );
  await expect(cancelled.getByText('Cancelada', { exact: true })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('baskets-393.png'),
    fullPage: true,
  });
  await card.getByRole('button', { name: /^Ver cesta/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Itens da cesta', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Beta MOB-23: couve', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(card).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('baskets-320.png'),
    fullPage: true,
  });
  await page.getByTestId('customer-profile-tab').click();
  await page
    .getByRole('button', { name: 'Minhas assinaturas', exact: true })
    .click();
  await expect(page).toHaveURL(/\/perfil\/assinaturas\/?$/);
  await expect(
    page.getByRole('heading', { name: 'Minhas assinaturas', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', {
      name: 'Retomar contratação salva',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: `Ver assinatura #${subscription.id}`,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/perfil/assinaturas/${subscription.id}/?$`),
  );
  await expect(
    page.getByRole('heading', { name: 'Detalhes da assinatura', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Valor preservado da contratação', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Cancelar assinatura', exact: true }),
  ).toBeVisible();
});
