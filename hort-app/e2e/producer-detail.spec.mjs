import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

test('perfil da horta recupera falhas, abre o plano certo e pagina produtos reais', async ({
  page,
  request,
}, testInfo) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  const auth = await request.post('http://127.0.0.1:8214/api/v1/auth/login/', {
    data: fixture.accounts.producer,
  });
  expect(auth.ok()).toBe(true);
  const tokens = await auth.json();
  const headers = { Authorization: `Bearer ${tokens.access}` };
  const product = await request.get(
    `http://127.0.0.1:8214/api/v1/products/${fixture.productId}/`,
    { headers },
  );
  expect(product.ok()).toBe(true);
  const producer = (await product.json()).produtor;
  for (const name of [
    'Banana',
    'Cebola',
    'Tomate',
    ...Array.from(
      { length: 20 },
      (_, i) => `Produto de teste ${String(i).padStart(2, '0')}`,
    ),
    'Zulu final',
  ]) {
    const created = await request.post(
      'http://127.0.0.1:8214/api/v1/products/',
      {
        headers,
        data: {
          name,
          description: 'Produto sintético para verificar a vitrine da horta.',
          category: 'legume',
          price: '2.00',
          stock: 5,
          unit: 'kg',
          is_active: true,
        },
      },
    );
    expect(created.status()).toBe(201);
  }
  await connectAPI(page);
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.customer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.customer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  // Fail one read, then recover through the actual UI and actual backend.
  const pattern = `**/api/v1/produtores/${producer}/`;
  await page.route(pattern, async (route) => {
    await page.unroute(pattern);
    await route.abort('failed');
  });
  await page
    .getByRole('button', {
      name: 'Ver planos de Horta sintética beta',
      exact: true,
    })
    .click();
  await expect(page.getByRole('alert')).toContainText(
    'Não foi possível carregar os dados.',
  );
  await page
    .getByRole('button', { name: 'Tentar novamente', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Horta sintética beta', exact: true }),
  ).toBeVisible();
  const plan = page.getByRole('button', {
    name: /^Ver plano Beta MOB-23: contratação,/,
  });
  await expect(plan).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('horta-393.png'),
    fullPage: true,
  });
  await plan.click();
  await expect(
    page.getByRole('heading', {
      name: 'Beta MOB-23: contratação',
      exact: true,
    }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('plano-393.png'),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Fechar detalhe do plano' }).click();
  await expect(
    page.getByRole('button', { name: 'Fechar detalhe do plano' }),
  ).toHaveCount(0);
  await plan.click();
  const closePlan = page.getByRole('button', {
    name: 'Fechar detalhe do plano',
  });
  await expect(closePlan).toBeVisible();
  // Tapping content must keep the card open; only the backdrop dismisses it.
  await page
    .getByRole('heading', { name: 'Beta MOB-23: contratação', exact: true })
    .click();
  await expect(closePlan).toBeVisible();
  await page
    .getByTestId('plan-modal-backdrop')
    .click({ position: { x: 4, y: 4 } });
  await expect(closePlan).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.screenshot({
    path: testInfo.outputPath('horta-320.png'),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole('button', { name: 'Ver todos os produtos', exact: true })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/catalogo/hortas/${producer}/produtos/?$`),
  );
  // The profile also contains this heading and these product buttons. Scope
  // actions to the destination list so a transitioning profile cannot match.
  const products = page.getByTestId('producer-products-list');
  await expect(products).toBeVisible();
  await expect(
    products.getByRole('heading', { name: 'Produtos da horta', exact: true }),
  ).toBeVisible();
  await products
    .getByRole('button', {
      name: 'Ver produto Cebola, R$ 2,00 por kg',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Cebola', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Produto sintético para verificar a vitrine da horta.', {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Fechar detalhe do produto', exact: true })
    .click();
  await expect(products).toBeVisible();
  const more = products.getByRole('button', {
    name: 'Carregar mais produtos',
    exact: true,
  });
  await more.scrollIntoViewIfNeeded();
  const nextPage = `**/api/v1/produtores/${producer}/produtos/?page=2&**`;
  await page.route(nextPage, async (route) => {
    await page.unroute(nextPage);
    await route.abort('failed');
  });
  await more.click();
  await products
    .getByRole('button', { name: 'Tentar novamente', exact: true })
    .click();
  const last = products.getByRole('button', {
    name: 'Ver produto Zulu final, R$ 2,00 por kg',
    exact: true,
  });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeVisible();
  await expect(more).toHaveCount(0);
});
