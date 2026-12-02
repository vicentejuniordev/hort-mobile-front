import { mkdir, readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { connectAPI } from './support.mjs';

// Opt-in capture of review material, always against the disposable backend.
// These are web captures at a mobile viewport, not native device evidence.
test('captura material de distribuição com dados sintéticos', async ({
  page,
}) => {
  test.skip(!process.env.HORT_RELEASE_SCREENSHOTS_DIR, 'Captura sob demanda.');
  const directory = process.env.HORT_RELEASE_SCREENSHOTS_DIR;
  await mkdir(directory, { recursive: true });
  const fixture = JSON.parse(
    await readFile(process.env.HORT_E2E_MANIFEST, 'utf8'),
  );
  await connectAPI(page);
  const capture = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${directory}/${name}.png` });
  };
  await page.goto('/boas-vindas');
  await expect(
    page.getByRole('button', { name: 'Vamos lá!', exact: true }),
  ).toBeVisible();
  await capture('01-boas-vindas');
  await page.goto('/login');
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(fixture.accounts.customer.email);
  await page
    .getByLabel('Senha', { exact: true })
    .fill(fixture.accounts.customer.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await capture('02-home');
  await page
    .getByRole('button', {
      name: 'Ver todos os planos disponíveis',
      exact: true,
    })
    .click();
  await expect(
    page.getByRole('textbox', { name: 'Buscar planos', exact: true }),
  ).toBeVisible();
  const offer = page.getByRole('button', {
    name: /^Ver plano Beta MOB-23: contratação,/,
  });
  await expect(offer).toBeVisible();
  await capture('02-catalogo');
  await offer.click();
  const subscribe = page.getByRole('button', {
    name: 'Assinar Plano',
    exact: true,
  });
  await expect(subscribe).toBeVisible();
  await capture('03-plano');
  await subscribe.click();
  await expect(
    page.getByRole('button', { name: 'Revisar contratação', exact: true }),
  ).toBeVisible();
  await capture('04-programacao');
});
