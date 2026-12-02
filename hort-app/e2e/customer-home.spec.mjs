import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

test('home usa produtores reais, salva favoritos e abre os planos do estabelecimento', async ({
  page,
}, testInfo) => {
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  const writes = [];
  await connectAPI(page, writes);
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.customer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.customer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  const business = page.getByRole('button', {
    name: 'Ver planos de Horta sintética beta',
    exact: true,
  });
  await expect(business).toBeVisible();
  await expect(
    page.getByText('Rua sintética, 1', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Hortas perto de você' }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('home-393.png'),
    fullPage: true,
  });

  await page
    .getByRole('button', {
      name: 'Adicionar Horta sintética beta aos favoritos',
    })
    .click();
  await expect(
    page.getByRole('button', {
      name: 'Remover Horta sintética beta dos favoritos',
    }),
  ).toBeEnabled();
  await page.reload();
  // Web sessions intentionally live in memory. Sign in again to verify that
  // the favorite survived both a new session and a cleared query cache.
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.customer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.customer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(
    page.getByRole('button', {
      name: 'Remover Horta sintética beta dos favoritos',
    }),
  ).toBeEnabled();
  expect(
    writes.some(
      (w) =>
        w.path.endsWith('/favorito/') &&
        w.method === 'POST' &&
        w.status === 200,
    ),
  ).toBe(true);

  await page.getByRole('button', { name: 'Orgânicos', exact: true }).click();
  await expect(business).toBeVisible();
  await page.getByRole('button', { name: 'Hortifrútis', exact: true }).click();
  await expect(business).toHaveCount(0);
  await expect(
    page.getByText(
      'Ainda não há estabelecimentos com planos disponíveis nessa cidade.',
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Hortas', exact: true }).click();
  await expect(business).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.screenshot({
    path: testInfo.outputPath('home-320.png'),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const capsule = page.getByTestId('customer-home-indicator');
  const box = await capsule.boundingBox();
  expect(box.width / box.height).toBeGreaterThanOrEqual(2);
  expect(
    await capsule.evaluate((node) =>
      parseFloat(getComputedStyle(node).borderRadius),
    ),
  ).toBeGreaterThanOrEqual(box.height / 2);

  await business.click();
  await expect(
    page.getByRole('heading', { name: 'Horta sintética beta', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Ver plano Beta MOB-23: contratação,/ }),
  ).toBeVisible();
});
